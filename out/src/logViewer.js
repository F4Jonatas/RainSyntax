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
 * @file logViewer.js
 * @module logViewer
 */

const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { StringDecoder } = require("string_decoder");

/**
 * Maximum number of bytes read from the end of the file on the first read.
 * @type {number}
 */
const INITIAL_TAIL_BYTES = 64 * 1024;

/**
 * Delay used to merge bursts of file change events.
 * @type {number}
 */
const DEBOUNCE_MS = 50;

/**
 * PowerShell script that listens to the Application event log and prints one
 * JSON line for every Rainmeter.exe crash (Application Error, event ID 1000).
 * It blocks on Wait-Event, so there is no polling.
 * @type {string}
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

/** @type {vscode.LogOutputChannel|null} */
let channel = null;

/** @type {{stop: function(): void}|null} */
let tailer = null;

/** @type {import("child_process").ChildProcess|null} */
let crashProcess = null;

/**
 * Last line read from the log, used as context when a crash is reported.
 * @type {string}
 */
let lastLine = "";

/**
 * Returns the default location of Rainmeter.log.
 *
 * @returns {string} Default path, or an empty string when APPDATA is unset.
 */
function getDefaultRainmeterLogPath() {
	if (!process.env.APPDATA) {
		return "";
	}
	return path.join(process.env.APPDATA, "Rainmeter", "Rainmeter.log");
}

/**
 * Returns the log path chosen by the user, or the default one.
 *
 * @param {vscode.ExtensionContext} context Extension context.
 * @returns {string} Log file path (may be empty).
 */
function getLogPath(context) {
	return context.globalState.get("rainmeterLogPath") || getDefaultRainmeterLogPath();
}

/**
 * Maps a Rainmeter log line to a VS Code log level.
 *
 * @param {string} line Raw log line.
 * @returns {("error"|"warn"|"info"|"debug")} Log level method name.
 */
function getLogLevel(line) {
	const prefix = /^\s*(ERRO|WARN|NOTE|DBUG)\b/.exec(line);
	if (prefix) {
		return { ERRO: "error", WARN: "warn", NOTE: "info", DBUG: "debug" }[prefix[1]];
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
 * @param {string} line Raw log line.
 * @returns {void}
 */
function writeLine(line) {
	lastLine = line;
	channel[getLogLevel(line)](line);
}

/**
 * Creates a reader that follows a file and reports only new complete lines.
 *
 * The parent directory is watched (not the file) so that creation, deletion
 * and truncation of the log are all handled.
 *
 * @param {string} filePath File to follow.
 * @param {function(string): void} onLine Called once per new line.
 * @param {function(string): void} onError Called with a message on watch errors.
 * @returns {{stop: function(): void}} Handle used to stop following the file.
 */
function createTailer(filePath, onLine, onError) {
	const decoder = new StringDecoder("utf8");
	const baseName = path.basename(filePath).toLowerCase();
	let offset = 0;
	let remainder = "";
	let firstRead = true;
	let reading = false;
	let pending = false;
	let timer = null;
	let watcher = null;
	let stopped = false;

	/**
	 * Splits decoded text into lines and reports the complete ones.
	 * @param {string} text Decoded text.
	 * @returns {void}
	 */
	function emit(text) {
		const parts = (remainder + text).split("\n");
		remainder = parts.pop();
		for (const part of parts) {
			const line = part.replace(/\r$/, "");
			if (line.trim()) {
				onLine(line);
			}
		}
	}

	/**
	 * Reads the bytes appended since the previous read.
	 * @returns {Promise<void>}
	 */
	async function readNew() {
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
						text = text.replace(/^﻿/, "");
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
			if (error.code !== "ENOENT") {
				onError(`Could not read ${filePath}: ${error.message}`);
			}
		} finally {
			reading = false;
			if (pending && !stopped) {
				pending = false;
				readNew();
			}
		}
	}

	/**
	 * Schedules a read, merging bursts of change events.
	 * @returns {void}
	 */
	function schedule() {
		clearTimeout(timer);
		timer = setTimeout(readNew, DEBOUNCE_MS);
	}

	try {
		watcher = fs.watch(path.dirname(filePath), (_event, name) => {
			if (!name || name.toLowerCase() === baseName) {
				schedule();
			}
		});
		watcher.on("error", (error) => onError(`Log watcher error: ${error.message}`));
	} catch (error) {
		onError(`Could not watch ${path.dirname(filePath)}: ${error.message}`);
	}

	readNew();

	return {
		stop() {
			stopped = true;
			clearTimeout(timer);
			if (watcher) {
				watcher.close();
			}
		},
	};
}

/**
 * Starts listening for Rainmeter.exe crashes (Windows only).
 *
 * @returns {void}
 */
function startCrashWatcher() {
	if (process.platform !== "win32" || crashProcess) {
		return;
	}

	const encoded = Buffer.from(CRASH_SCRIPT, "utf16le").toString("base64");
	crashProcess = spawn(
		"powershell.exe",
		["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
		{ windowsHide: true }
	);

	let buffer = "";
	crashProcess.stdout.setEncoding("utf8");
	crashProcess.stdout.on("data", (chunk) => {
		buffer += chunk;
		const lines = buffer.split("\n");
		buffer = lines.pop();
		for (const raw of lines) {
			reportCrash(raw.trim());
		}
	});
	crashProcess.stderr.setEncoding("utf8");
	crashProcess.stderr.on("data", (chunk) => {
		channel.warn(`Crash watcher: ${chunk.trim()}`);
	});
	crashProcess.on("error", (error) => {
		channel.warn(`Crash watcher could not start: ${error.message}`);
		crashProcess = null;
	});
	crashProcess.on("exit", () => {
		crashProcess = null;
	});
}

/**
 * Writes a crash event to the output channel.
 *
 * @param {string} json One JSON line produced by the crash script.
 * @returns {void}
 */
function reportCrash(json) {
	if (!json) {
		return;
	}
	try {
		const crash = JSON.parse(json);
		channel.error(
			`[FATAL] Rainmeter.exe crashed: exception ${crash.code} in ${crash.module} ` +
				`at offset ${crash.offset} (pid ${crash.pid}, ${crash.time}). ` +
				`Last log line: ${lastLine || "n/a"}`
		);
	} catch (error) {
		channel.warn(`Crash watcher: unexpected output: ${json}`);
	}
}

/**
 * (Re)starts following the configured Rainmeter.log.
 *
 * @param {vscode.ExtensionContext} context Extension context.
 * @returns {void}
 */
function startTailer(context) {
	if (tailer) {
		tailer.stop();
		tailer = null;
	}

	const logPath = getLogPath(context);
	if (!logPath) {
		channel.warn(
			"Rainmeter.log path is unknown (APPDATA is not set). Run \"RainSyntax: Change Rainmeter Log Path\"."
		);
		return;
	}

	channel.info(`Following ${logPath}`);
	tailer = createTailer(logPath, writeLine, (message) => channel.warn(message));
}

/**
 * Creates the output channel and starts the readers, once.
 *
 * @param {vscode.ExtensionContext} context Extension context.
 * @returns {void}
 */
function ensureStarted(context) {
	if (channel) {
		return;
	}

	channel = vscode.window.createOutputChannel("Rainmeter Logs", { log: true });
	context.subscriptions.push({
		dispose() {
			if (tailer) {
				tailer.stop();
			}
			if (crashProcess) {
				crashProcess.kill();
			}
			channel.dispose();
			channel = null;
			tailer = null;
			crashProcess = null;
		},
	});

	startTailer(context);
	startCrashWatcher();
}

/**
 * Opens the Rainmeter log output channel and starts following the log.
 *
 * @param {vscode.ExtensionContext} context Extension context.
 * @returns {void}
 */
function openLogViewerPanel(context) {
	ensureStarted(context);
	channel.show();
}

/**
 * Lets the user pick a custom Rainmeter.log and restarts following it.
 *
 * @param {vscode.ExtensionContext} context Extension context.
 * @returns {Promise<void>}
 */
async function changeLogPath(context) {
	const file = await vscode.window.showOpenDialog({
		canSelectMany: false,
		openLabel: "Select Rainmeter.log",
		filters: { Log: ["log"], All: ["*"] },
	});
	if (!file || !file[0]) {
		return;
	}

	await context.globalState.update("rainmeterLogPath", file[0].fsPath);
	vscode.window.showInformationMessage(
		`Custom Rainmeter.log path saved: ${file[0].fsPath}`
	);
	if (channel) {
		startTailer(context);
	}
}

module.exports = { openLogViewerPanel, changeLogPath };
