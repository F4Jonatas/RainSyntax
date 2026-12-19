/*
 * SPDX-License-Identifier: GPL-2.0-only
 *
 * Copyright (C) 2026 F4Jonatas
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 2 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 */

/**
 * Rainmeter tasks for the workspace.
 *
 * Adds ready-made entries to `.vscode/tasks.json` of the workspace folder:
 * refresh the skin being edited, refresh every skin, start, stop and restart
 * Rainmeter, and open its Log window. The tasks read the executable from the
 * `rainSyntax.rainmeterPath` setting, so they follow the extension settings.
 *
 * @file tasks.ts
 * @module tasks
 */

import * as path from "path";
import * as vscode from "vscode";
import { getSkinContext } from "./variables";

/** Command used by the tasks to get the config name of the active file. */
export const CURRENT_CONFIG_COMMAND = "rainSyntax.currentConfig";

/** Command that adds the tasks to the workspace. */
export const ADD_TASKS_COMMAND = "rainSyntax.addTasks";

/** Executable placeholder resolved by VS Code when the task runs. */
const EXE = "${config:rainSyntax.rainmeterPath}";

/** Id of the extension that shows the tasks as a tree, with icons, colors and groups. */
export const FAST_TASKS_ID = "batyan-soft.fast-tasks";

/** Look of a task in the Fast Tasks tree. */
interface TaskStyle {
	/** Codicon id. */
	icon: string;
	/** Theme color id. */
	color: string;
	/** Folder of the tree that holds the task. */
	group: string;
	/** What the task does, shown by VS Code when picking a task. */
	detail: string;
}

/** Shape of a task written to `tasks.json`. */
interface TaskEntry {
	label: string;
	detail: string;
	type: "process";
	command: string;
	args: string[];
	problemMatcher: never[];
	presentation: { reveal: "silent" | "never"; clear: boolean };
	icon: { id: string; color: string };
	view: { parentLabel: string };
}

/**
 * Builds a task that runs the Rainmeter executable with arguments.
 *
 * @param label Task name.
 * @param style Look and description of the task.
 * @param args Arguments for Rainmeter.exe.
 * @returns The task entry.
 */
function rainmeterTask(label: string, style: TaskStyle, args: string[]): TaskEntry {
	return buildTask(label, style, EXE, args);
}

/**
 * Builds a task that runs a PowerShell command.
 *
 * @param label Task name.
 * @param style Look and description of the task.
 * @param script PowerShell script.
 * @returns The task entry.
 */
function powershellTask(label: string, style: TaskStyle, script: string): TaskEntry {
	return buildTask(label, style, "powershell", ["-NoProfile", "-Command", script]);
}

/**
 * Builds a task entry.
 *
 * @param label Task name.
 * @param style Look and description of the task.
 * @param command Program to run.
 * @param args Arguments of the program.
 * @returns The task entry.
 */
function buildTask(label: string, style: TaskStyle, command: string, args: string[]): TaskEntry {
	return {
		label,
		detail: style.detail,
		type: "process",
		command,
		args,
		problemMatcher: [],
		presentation: { reveal: "silent", clear: true },
		icon: { id: style.icon, color: style.color },
		view: { parentLabel: style.group },
	};
}

/**
 * Lists the tasks added to the workspace.
 *
 * Everything written to `tasks.json` is in English, so a task is recognized
 * when the command runs again.
 *
 * @returns The tasks.
 */
export function rainmeterTasks(): TaskEntry[] {
	const skins = "Rainmeter: Skins";
	const app = "Rainmeter: Application";
	const debug = "Rainmeter: Debug";
	return [
		rainmeterTask("Rainmeter: Refresh skin", {
			icon: "refresh",
			color: "charts.blue",
			group: skins,
			detail: "Refreshes the skin of the active file (!Refresh).",
		}, ["!Refresh", `\${command:${CURRENT_CONFIG_COMMAND}}`]),
		rainmeterTask("Rainmeter: Refresh all skins", {
			icon: "sync",
			color: "charts.blue",
			group: skins,
			detail: "Refreshes every skin and rescans the Skins folder (!RefreshApp).",
		}, ["!RefreshApp"]),
		powershellTask(
			"Rainmeter: Restart Rainmeter",
			{
				icon: "debug-restart",
				color: "charts.orange",
				group: app,
				detail: "Quits Rainmeter, waits two seconds and starts it again.",
			},
			`& '${EXE}' !Quit; Start-Sleep -Seconds 2; Start-Process -FilePath '${EXE}'`,
		),
		powershellTask("Rainmeter: Start Rainmeter", {
			icon: "play",
			color: "charts.green",
			group: app,
			detail: "Starts the Rainmeter process.",
		}, `Start-Process -FilePath '${EXE}'`),
		rainmeterTask("Rainmeter: Stop Rainmeter", {
			icon: "debug-stop",
			color: "charts.red",
			group: app,
			detail: "Quits the Rainmeter process (!Quit).",
		}, ["!Quit"]),
		rainmeterTask("Rainmeter: Open log window", {
			icon: "output",
			color: "charts.purple",
			group: debug,
			detail: "Opens the Log tab of the Rainmeter Debug window.",
		}, ["!About", "Log"]),
	];
}

/**
 * Tells whether a workspace folder is open.
 *
 * @returns True when at least one folder is open.
 */
export function hasWorkspace(): boolean {
	return (vscode.workspace.workspaceFolders?.length ?? 0) > 0;
}

/**
 * Returns the config name of the active file, as Rainmeter expects it in `!Refresh`.
 *
 * Used as `${command:rainSyntax.currentConfig}` by the refresh task.
 *
 * @returns Config name such as `illustro\Clock`, or `undefined` with an error message.
 */
function currentConfig(): string | undefined {
	const document = vscode.window.activeTextEditor?.document;
	if (!document || document.uri.scheme !== "file") {
		void vscode.window.showErrorMessage(
			vscode.l10n.t("Open a file of the skin to refresh it."),
		);
		return undefined;
	}
	const config = getSkinContext(document.uri.fsPath).currentConfig;
	if (!config) {
		void vscode.window.showErrorMessage(
			vscode.l10n.t(
				"The file is not located within the Rainmeter 'Skins' folder. Unable to refresh.",
			),
		);
		return undefined;
	}
	return config;
}

/**
 * Indents every line of a text with tabs.
 *
 * @param text Text to indent.
 * @param tabs Number of tabs.
 * @returns Indented text.
 */
function indent(text: string, tabs: number): string {
	const prefix = "\t".repeat(tabs);
	return text.split("\n").map((line) => prefix + line).join("\n");
}

/**
 * Adds the missing tasks to the text of a `tasks.json` file.
 *
 * The file is edited as text so comments and formatting are kept.
 *
 * @param text Current content, or `undefined` when the file does not exist.
 * @returns The new content and the labels that were added, or `undefined` when the file has no `tasks` array.
 */
export function mergeTasks(
	text: string | undefined,
): { text: string; added: string[] } | undefined {
	const existing = text ?? "";
	const missing = rainmeterTasks().filter((task) =>
		!existing.includes(JSON.stringify(task.label))
	);
	const entries = missing.map((task) => indent(JSON.stringify(task, null, "\t"), 2));

	if (text === undefined) {
		return {
			text: `{\n\t"version": "2.0.0",\n\t"tasks": [\n${entries.join(",\n")}\n\t]\n}\n`,
			added: missing.map((task) => task.label),
		};
	}
	if (missing.length === 0) {
		return { text, added: [] };
	}
	const open = /"tasks"\s*:\s*\[/.exec(text);
	if (!open) {
		return undefined;
	}
	const at = open.index + open[0].length;
	return {
		text: `${text.slice(0, at)}\n${entries.join(",\n")},${text.slice(at)}`,
		added: missing.map((task) => task.label),
	};
}

/**
 * Adds the Fast Tasks extension to the text of an `extensions.json` file.
 *
 * The file is edited as text so comments and formatting are kept.
 *
 * @param text Current content, or `undefined` when the file does not exist.
 * @returns The new content, the same text when the extension is already listed, or `undefined` when the file has no `recommendations` array.
 */
export function mergeRecommendation(text: string | undefined): string | undefined {
	if (text === undefined) {
		return `{\n\t"recommendations": [\n\t\t"${FAST_TASKS_ID}"\n\t]\n}\n`;
	}
	if (text.includes(`"${FAST_TASKS_ID}"`)) {
		return text;
	}
	const open = /"recommendations"\s*:\s*\[/.exec(text);
	if (!open) {
		return undefined;
	}
	const at = open.index + open[0].length;
	return `${text.slice(0, at)}\n\t\t"${FAST_TASKS_ID}",${text.slice(at)}`;
}

/**
 * Reads a text file of the workspace.
 *
 * @param file File to read.
 * @returns The text, or `undefined` when the file does not exist.
 */
async function readText(file: vscode.Uri): Promise<string | undefined> {
	try {
		return new TextDecoder().decode(await vscode.workspace.fs.readFile(file));
	} catch {
		return undefined;
	}
}

/**
 * Chooses the workspace folder that receives the tasks.
 *
 * @returns The folder, or `undefined` when none is open or the pick was cancelled.
 */
async function pickFolder(): Promise<vscode.WorkspaceFolder | undefined> {
	const folders = vscode.workspace.workspaceFolders ?? [];
	if (folders.length <= 1) {
		return folders[0];
	}
	return vscode.window.showWorkspaceFolderPick({
		placeHolder: vscode.l10n.t("Choose the folder that receives the Rainmeter tasks"),
	});
}

/**
 * Lists Fast Tasks in `.vscode/extensions.json` of a workspace folder.
 *
 * @param folder Workspace folder.
 * @returns Promise that resolves when the file is up to date.
 */
async function recommendFastTasks(folder: vscode.WorkspaceFolder): Promise<void> {
	const file = vscode.Uri.joinPath(folder.uri, ".vscode", "extensions.json");
	const current = await readText(file);
	const updated = mergeRecommendation(current);
	if (updated !== undefined && updated !== current) {
		await vscode.workspace.fs.writeFile(file, new TextEncoder().encode(updated));
	}
}

/**
 * Adds the Rainmeter tasks to `.vscode/tasks.json` of a workspace folder.
 *
 * @returns Promise that resolves when the file is written or the user is told why not.
 */
async function addTasks(): Promise<void> {
	if (!hasWorkspace()) {
		const open = vscode.l10n.t("Open Folder");
		const choice = await vscode.window.showWarningMessage(
			vscode.l10n.t("Open a folder or workspace to add Rainmeter tasks."),
			open,
		);
		if (choice === open) {
			await vscode.commands.executeCommand("workbench.action.files.openFolder");
		}
		return;
	}
	const folder = await pickFolder();
	if (!folder) {
		return;
	}

	const file = vscode.Uri.joinPath(folder.uri, ".vscode", "tasks.json");
	const merged = mergeTasks(await readText(file));
	const openFile = vscode.l10n.t("Open tasks.json");
	if (!merged) {
		const choice = await vscode.window.showErrorMessage(
			vscode.l10n.t("tasks.json has no \"tasks\" array. Add it and run the command again."),
			openFile,
		);
		if (choice === openFile) {
			await vscode.window.showTextDocument(file);
		}
		return;
	}
	await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(folder.uri, ".vscode"));
	await recommendFastTasks(folder);
	if (merged.added.length === 0) {
		void vscode.window.showInformationMessage(
			vscode.l10n.t("The Rainmeter tasks are already in tasks.json."),
		);
		return;
	}
	await vscode.workspace.fs.writeFile(file, new TextEncoder().encode(merged.text));
	const choice = await vscode.window.showInformationMessage(
		vscode.l10n.t(
			"Added {0} Rainmeter tasks to {1}. Run them with Terminal > Run Task.",
			merged.added.length,
			path.join(folder.name, ".vscode", "tasks.json"),
		),
		openFile,
	);
	if (choice === openFile) {
		await vscode.window.showTextDocument(file);
	}
}

/**
 * Registers the commands related to the workspace tasks.
 *
 * @param context Extension context.
 */
export function registerTasks(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand(ADD_TASKS_COMMAND, () => addTasks()),
		vscode.commands.registerCommand(CURRENT_CONFIG_COMMAND, () => currentConfig()),
	);
}
