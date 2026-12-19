/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Rainmeter log output.
 *
 * Streams `Rainmeter.log` into a native VS Code log output channel. Only the
 * bytes appended since the last read are processed. Crashes of `Rainmeter.exe`
 * are pushed from the Windows Application event log and written to the same
 * channel as errors tagged `[FATAL]`.
 *
 * @file logViewer.ts
 * @module logViewer
 */

import { ChildProcessWithoutNullStreams, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { StringDecoder } from "string_decoder";
import * as vscode from "vscode";
import { affectsSetting, getLogPath, readSettings, updateSetting } from "./config";

/** Maximum number of bytes read from the end of the file on the first read. */
const INITIAL_TAIL_BYTES = 64 * 1024;

/** Delay used to merge bursts of file change events. */
const DEBOUNCE_MS = 50;

/** Key used by older versions to store the custom log path. */
const LEGACY_LOG_PATH_KEY = "rainmeterLogPath";

/**
 * PowerShell script that listens to the Application event log and prints one
 * JSON line for every Rainmeter.exe crash (Application Error, event ID 1000).
 * It blocks on Wait-Event, so there is no polling.
 */
const CRASH_SCRIPT = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$xpath = "*[System[Provider[@Name='Application Error'] and (EventID=1000)]] and *[EventData[Data[1]='Rainmeter.exe']]"
$query = New-Object System.Diagnostics.Eventing.Reader.EventLogQuery('Application', [System.Diagnostics.Eventing.Reader.PathType]::LogName, $xpath)
$watcher = New-Object System.Diagnostics.Eventing.Reader.EventLogWatcher($query)
Register-ObjectEvent -InputObject $watcher -EventName EventRecordWritten -SourceIdentifier RainSyntaxCrash | Out-Null
$watcher.Enabled = $true
while ($true) {
	$evt = Wait-Event -SourceIdentifier RainSyntaxCrash
	$rec = $evt.SourceEventArgs.EventRecord
	if ($rec) {
		$p = $rec.Properties
		[pscustomobject]@{
			time = $rec.TimeCreated.ToString('o')
			module = [string]$p[3].Value
			code = [string]$p[6].Value
			offset = [string]$p[7].Value
			pid = [string]$p[8].Value
		} | ConvertTo-Json -Compress | Write-Output
		[Console]::Out.Flush()
	}
	Remove-Event -EventIdentifier $evt.EventIdentifier
}
`;

/** Log level methods of the output channel used for Rainmeter lines. */
type LogLevel = "error" | "warn" | "info" | "debug";

/** Handle used to stop following a file. */
interface Tailer {
	stop(): void;
}

/** One crash event printed by the PowerShell script. */
interface CrashEvent {
	time: string;
	module: string;
	code: string;
	offset: string;
	pid: string;
}

let channel: vscode.LogOutputChannel | null = null;
let tailer: Tailer | null = null;
let crashProcess: ChildProcessWithoutNullStreams | null = null;

/** Last line read from the log, used as context when a crash is reported. */
let lastLine = "";

/**
 * Extracts a readable message from an unknown error value.
 *
 * @param error Caught value.
 * @returns Error message.
 */
function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/**
 * Maps a Rainmeter log line to a VS Code log level.
 *
 * @param line Raw log line.
 * @returns Log level method name.
 */
function getLogLevel(line: string): LogLevel {
	const levels: Record<string, LogLevel> = {
		ERRO: "error",
		WARN: "warn",
		NOTE: "info",
		DBUG: "debug",
	};
	const prefix = /^\s*(ERRO|WARN|NOTE|DBUG)\b/.exec(line);
	if (prefix) {
		return levels[prefix[1]];
	}
	if (/\bERRO\b/.test(line)) {
		return "error";
	}
	if (/\bWARN\b/.test(line)) {
		return "warn";
	}
	if (/\b(DBUG|DEBUG)\b/i.test(line)) {
		return "debug";
	}
	return "info";
}

/**
 * Writes one Rainmeter log line to the output channel.
 *
 * @param line Raw log line.
 */
function writeLine(line: string): void {
	lastLine = line;
	const level = getLogLevel(line);
	if (level === "debug" && channel && channel.logLevel > vscode.LogLevel.Debug) {
		notifyHiddenDebug();
	}
	channel?.[level](line);
}

/** Whether the user was already told that debug lines are hidden. */
let hiddenDebugNotified = false;

/**
 * Tells the user, once per session, that Rainmeter debug lines are hidden by
 * the log level of the output channel (VS Code drops them before showing).
 */
function notifyHiddenDebug(): void {
	if (hiddenDebugNotified) {
		return;
	}
	hiddenDebugNotified = true;
	const action = vscode.l10n.t("Set Log Level");
	void vscode.window
		.showInformationMessage(
			vscode.l10n.t(
				"Rainmeter wrote debug lines, but the \"Rainmeter Logs\" channel hides them. Set its log level to Debug.",
			),
			action,
		)
		.then((choice) => {
			if (choice === action) {
				void vscode.commands.executeCommand("workbench.action.setLogLevel");
			}
		});
}

/**
 * Creates a reader that follows a file and reports only new complete lines.
 *
 * The parent directory is watched (not the file) so that creation, deletion
 * and truncation of the log are all handled.
 *
 * @param filePath File to follow.
 * @param onLine Called once per new line.
 * @param onError Called with a message on watch errors.
 * @returns Handle used to stop following the file.
 */
function createTailer(
	filePath: string,
	onLine: (line: string) => void,
	onError: (message: string) => void,
): Tailer {
	const decoder = new StringDecoder("utf8");
	const baseName = path.basename(filePath).toLowerCase();
	let offset = 0;
	let remainder = "";
	let firstRead = true;
	let reading = false;
	let pending = false;
	let timer: NodeJS.Timeout | undefined;
	let watcher: fs.FSWatcher | null = null;
	let stopped = false;

	/**
	 * Splits decoded text into lines and reports the complete ones.
	 *
	 * @param text Decoded text.
	 */
	function emit(text: string): void {
		const parts = (remainder + text).split("\n");
		remainder = parts.pop() ?? "";
		for (const part of parts) {
			const line = part.replace(/\r$/, "");
			if (line.trim()) {
				onLine(line);
			}
		}
	}

	/** Reads the bytes appended since the previous read. */
	async function readNew(): Promise<void> {
		if (reading) {
			pending = true;
			return;
		}
		reading = true;
		try {
			const stat = await fs.promises.stat(filePath);
			let dropPartialLine = false;

			if (firstRead) {
				firstRead = false;
				offset = Math.max(0, stat.size - INITIAL_TAIL_BYTES);
				dropPartialLine = offset > 0;
			} else if (stat.size < offset) {
				// File was cleared or replaced: start over.
				offset = 0;
				remainder = "";
			}

			const length = stat.size - offset;
			if (length > 0) {
				const handle = await fs.promises.open(filePath, "r");
				try {
					const buffer = Buffer.alloc(length);
					const { bytesRead } = await handle.read(buffer, 0, length, offset);
					const startedAtZero = offset === 0;
					offset += bytesRead;

					let text = decoder.write(buffer.subarray(0, bytesRead));
					if (startedAtZero) {
						text = text.replace(/^\uFEFF/, "");
					}
					if (dropPartialLine) {
						const newline = text.indexOf("\n");
						text = newline === -1 ? "" : text.slice(newline + 1);
					}
					if (!stopped) {
						emit(text);
					}
				} finally {
					await handle.close();
				}
			}
		} catch (error) {
			// A missing file is normal (Rainmeter not started or logging off).
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
				onError(
					vscode.l10n.t("Could not read {0}: {1}", filePath, errorMessage(error)),
				);
			}
		} finally {
			reading = false;
			if (pending && !stopped) {
				pending = false;
				void readNew();
			}
		}
	}

	/** Schedules a read, merging bursts of change events. */
	function schedule(): void {
		clearTimeout(timer);
		timer = setTimeout(() => void readNew(), DEBOUNCE_MS);
	}

	try {
		watcher = fs.watch(path.dirname(filePath), (_event, name) => {
			if (!name || name.toLowerCase() === baseName) {
				schedule();
			}
		});
		watcher.on(
			"error",
			(error) => onError(vscode.l10n.t("Log watcher error: {0}", errorMessage(error))),
		);
	} catch (error) {
		onError(
			vscode.l10n.t(
				"Could not watch {0}: {1}",
				path.dirname(filePath),
				errorMessage(error),
			),
		);
	}

	void readNew();

	return {
		stop(): void {
			stopped = true;
			clearTimeout(timer);
			watcher?.close();
		},
	};
}

/**
 * Writes a crash event to the output channel.
 *
 * @param json One JSON line produced by the crash script.
 */
function reportCrash(json: string): void {
	if (!json) {
		return;
	}
	try {
		const crash = JSON.parse(json) as CrashEvent;
		channel?.error(
			"[FATAL] "
				+ vscode.l10n.t(
					"Rainmeter.exe crashed: exception {0} in {1} at offset {2} (pid {3}, {4}). Last log line: {5}",
					crash.code,
					crash.module,
					crash.offset,
					crash.pid,
					crash.time,
					lastLine || "n/a",
				),
		);
	} catch {
		channel?.warn(vscode.l10n.t("Crash watcher: unexpected output: {0}", json));
	}
}

/** Starts listening for Rainmeter.exe crashes (Windows only). */
function startCrashWatcher(): void {
	if (process.platform !== "win32" || crashProcess) {
		return;
	}

	const encoded = Buffer.from(CRASH_SCRIPT, "utf16le").toString("base64");
	const child = spawn(
		"powershell.exe",
		["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
		{ windowsHide: true },
	);
	crashProcess = child;

	let buffer = "";
	child.stdout.setEncoding("utf8");
	child.stdout.on("data", (chunk: string) => {
		buffer += chunk;
		const lines = buffer.split("\n");
		buffer = lines.pop() ?? "";
		for (const raw of lines) {
			reportCrash(raw.trim());
		}
	});
	child.stderr.setEncoding("utf8");
	child.stderr.on("data", (chunk: string) => {
		channel?.warn(vscode.l10n.t("Crash watcher: {0}", chunk.trim()));
	});
	child.on("error", (error) => {
		channel?.warn(
			vscode.l10n.t("Crash watcher could not start: {0}", errorMessage(error)),
		);
		crashProcess = null;
	});
	child.on("exit", () => {
		crashProcess = null;
	});
}

/** (Re)starts following the configured Rainmeter.log. */
function startTailer(): void {
	if (tailer) {
		tailer.stop();
		tailer = null;
	}

	const logPath = getLogPath();
	if (!logPath) {
		channel?.warn(
			vscode.l10n.t(
				"Rainmeter.log path is unknown (APPDATA is not set). Set rainSyntax.logPath or run \"RainSyntax: Change Rainmeter Log Path\".",
			),
		);
		return;
	}

	channel?.info(vscode.l10n.t("Following {0}", logPath));
	tailer = createTailer(logPath, writeLine, (message) => channel?.warn(message));
}

/**
 * Creates the output channel and starts the readers, once.
 *
 * @param context Extension context.
 */
function ensureStarted(context: vscode.ExtensionContext): void {
	if (channel) {
		return;
	}

	channel = vscode.window.createOutputChannel("Rainmeter Logs", { log: true });
	context.subscriptions.push(
		vscode.workspace.onDidChangeConfiguration((event) => {
			if (channel && affectsSetting(event, "logPath")) {
				startTailer();
			}
		}),
		{
			dispose(): void {
				tailer?.stop();
				crashProcess?.kill();
				channel?.dispose();
				channel = null;
				tailer = null;
				crashProcess = null;
			},
		},
	);

	startTailer();
	startCrashWatcher();
}

/**
 * Moves the log path stored by older versions into the `rainSyntax.logPath`
 * setting, once.
 *
 * @param context Extension context.
 */
export async function migrateLegacyLogPath(
	context: vscode.ExtensionContext,
): Promise<void> {
	const legacy = context.globalState.get<string>(LEGACY_LOG_PATH_KEY);
	if (!legacy) {
		return;
	}
	if (!readSettings().logPath) {
		await updateSetting("logPath", legacy);
	}
	await context.globalState.update(LEGACY_LOG_PATH_KEY, undefined);
}

/**
 * Creates the "Rainmeter Logs" output channel and starts following the log, so
 * the channel is listed in the Output panel without any extra step.
 *
 * @param context Extension context.
 */
export function startLogViewer(context: vscode.ExtensionContext): void {
	ensureStarted(context);
}

/**
 * Shows the Rainmeter log output channel, starting it first when needed.
 *
 * @param context Extension context.
 */
export function openLogViewerPanel(context: vscode.ExtensionContext): void {
	ensureStarted(context);
	channel?.show();
}

/** Lets the user pick a custom Rainmeter.log; the setting change restarts the reader. */
export async function changeLogPath(): Promise<void> {
	const file = await vscode.window.showOpenDialog({
		canSelectMany: false,
		openLabel: vscode.l10n.t("Select Rainmeter.log"),
		filters: { Log: ["log"], All: ["*"] },
	});
	if (!file?.[0]) {
		return;
	}

	await updateSetting("logPath", file[0].fsPath);
	void vscode.window.showInformationMessage(
		vscode.l10n.t("Custom Rainmeter.log path saved: {0}", file[0].fsPath),
	);
}
