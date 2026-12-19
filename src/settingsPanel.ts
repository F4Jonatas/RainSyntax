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
 * Settings page of the extension.
 *
 * A webview with a navigation menu on the left and the settings of the
 * selected category on the right. Every change is saved at once as a normal
 * `rainSyntax.*` setting, so this page and the VS Code settings editor always
 * show the same values.
 *
 * @file settingsPanel.ts
 * @module settingsPanel
 */

import { randomBytes } from "crypto";
import * as vscode from "vscode";
import {
	affectsSetting,
	CONFIG_SECTION,
	DEFAULT_RAINMETER_PATH,
	getDefaultLogPath,
	readSettings,
	RefreshMode,
	SettingKey,
	updateSetting,
} from "./config";
import { CaseStyle } from "./formatter";
import { ADD_TASKS_COMMAND, FAST_TASKS_ID } from "./tasks";

/** Case styles offered by the format page. */
const CASE_STYLES: readonly CaseStyle[] = [
	"preserve",
	"camelCase",
	"PascalCase",
	"UPPERCASE",
	"flatcase",
];

/** Identifier of the webview panel. */
const PANEL_TYPE = "rainSyntax.settings";

/** Message sent by the page to the extension. */
type PageMessage =
	| { type: "ready" }
	| { type: "set"; key: SettingKey; value: unknown }
	| { type: "browse"; key: "rainmeterPath" | "logPath" }
	| { type: "reset"; key: "rainmeterPath" | "logPath" }
	| { type: "openVsCodeSettings" }
	| { type: "addTasks" }
	| { type: "installFastTasks" };

/** Settings page, shown in a single editor tab. */
class SettingsPanel {
	private static current: SettingsPanel | undefined;

	private readonly panel: vscode.WebviewPanel;
	private readonly disposables: vscode.Disposable[] = [];
	private readonly extensionId: string;

	/**
	 * Shows the page, creating it when it is not open yet.
	 *
	 * @param context Extension context.
	 */
	static show(context: vscode.ExtensionContext): void {
		if (SettingsPanel.current) {
			SettingsPanel.current.panel.reveal();
			return;
		}
		const panel = vscode.window.createWebviewPanel(
			PANEL_TYPE,
			vscode.l10n.t("RainSyntax Settings"),
			vscode.ViewColumn.One,
			{ enableScripts: true },
		);
		SettingsPanel.current = new SettingsPanel(panel, context);
	}

	private constructor(panel: vscode.WebviewPanel, context: vscode.ExtensionContext) {
		this.panel = panel;
		this.extensionId = context.extension.id;
		panel.iconPath = vscode.Uri.joinPath(context.extensionUri, "images", "RainSyntax.png");
		panel.webview.html = this.render();

		this.disposables.push(
			panel.onDidDispose(() => this.dispose()),
			panel.webview.onDidReceiveMessage((message: PageMessage) => {
				void this.handle(message);
			}),
			vscode.workspace.onDidChangeWorkspaceFolders(() => this.postState()),
			vscode.extensions.onDidChange(() => this.postState()),
			vscode.workspace.onDidChangeConfiguration((event) => {
				if (affectsSetting(event)) {
					this.postState();
				}
			}),
		);
	}

	private dispose(): void {
		SettingsPanel.current = undefined;
		while (this.disposables.length) {
			this.disposables.pop()?.dispose();
		}
	}

	/** Sends the current settings to the page. */
	private postState(): void {
		void this.panel.webview.postMessage({
			type: "state",
			settings: readSettings(),
			fastTasks: vscode.extensions.getExtension(FAST_TASKS_ID) !== undefined,
			workspace: (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.name),
			defaults: {
				rainmeterPath: DEFAULT_RAINMETER_PATH,
				logPath: getDefaultLogPath(),
			},
		});
	}

	/**
	 * Handles a message sent by the page.
	 *
	 * @param message Message from the page.
	 */
	private async handle(message: PageMessage): Promise<void> {
		switch (message.type) {
			case "ready":
				this.postState();
				break;
			case "set":
				await this.applyValue(message.key, message.value);
				break;
			case "browse":
				await this.browse(message.key);
				break;
			case "reset":
				await vscode.workspace
					.getConfiguration(CONFIG_SECTION)
					.update(message.key, undefined, vscode.ConfigurationTarget.Global);
				break;
			case "installFastTasks":
				await vscode.commands.executeCommand(
					"workbench.extensions.installExtension",
					FAST_TASKS_ID,
				);
				break;
			case "addTasks":
				await vscode.commands.executeCommand(ADD_TASKS_COMMAND);
				break;
			case "openVsCodeSettings":
				await vscode.commands.executeCommand(
					"workbench.action.openSettings",
					`@ext:${this.extensionId}`,
				);
				break;
		}
	}

	/**
	 * Validates and saves a value sent by the page.
	 *
	 * @param key Setting name.
	 * @param value Value sent by the page.
	 */
	private async applyValue(key: SettingKey, value: unknown): Promise<void> {
		switch (key) {
			case "autoRefreshOnSave":
				if (typeof value === "boolean") {
					await updateSetting(key, value);
				}
				break;
			case "refreshMode":
				if (value === "all" || value === "specific") {
					await updateSetting(key, value as RefreshMode);
				}
				break;
			case "rainmeterPath":
				if (typeof value === "string" && value.trim() !== "") {
					await updateSetting(key, value.trim());
				}
				break;
			case "logPath":
				if (typeof value === "string") {
					await updateSetting(key, value.trim());
				}
				break;
			case "format.keyCase":
			case "format.variableCase":
			case "format.sectionCase":
				if (CASE_STYLES.includes(value as CaseStyle)) {
					await updateSetting(key, value as CaseStyle);
				}
				break;
			case "format.alignScope":
				if (value === "section" || value === "block") {
					await updateSetting(key, value);
				}
				break;
			case "format.indentKeys":
			case "format.alignEquals":
			case "format.spaceAroundEquals":
			case "format.formatFormulas":
				if (typeof value === "boolean") {
					await updateSetting(key, value);
				}
				break;
			case "format.sectionSpacing":
				if (
					typeof value === "number" && Number.isInteger(value) && value >= 0
					&& value <= 5
				) {
					await updateSetting(key, value);
				}
				break;
		}
	}

	/**
	 * Lets the user pick a file for a path setting.
	 *
	 * @param key Path setting to change.
	 */
	private async browse(key: "rainmeterPath" | "logPath"): Promise<void> {
		const isExecutable = key === "rainmeterPath";
		const file = await vscode.window.showOpenDialog({
			canSelectMany: false,
			openLabel: isExecutable
				? vscode.l10n.t("Select Rainmeter.exe")
				: vscode.l10n.t("Select Rainmeter.log"),
			filters: isExecutable
				? { Rainmeter: ["exe"], All: ["*"] }
				: { Log: ["log"], All: ["*"] },
		});
		if (file?.[0]) {
			await updateSetting(key, file[0].fsPath);
		}
	}

	/**
	 * Builds the HTML of the page.
	 *
	 * @returns Page HTML.
	 */
	private render(): string {
		const nonce = randomBytes(16).toString("hex");
		const t = (text: string): string => escapeHtml(text);

		const csp = [
			"default-src 'none'",
			`style-src 'nonce-${nonce}'`,
			`script-src 'nonce-${nonce}'`,
		].join("; ");

		return /* html */ `<!DOCTYPE html>
<html lang="${escapeHtml(vscode.env.language)}">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${t(vscode.l10n.t("RainSyntax Settings"))}</title>
<style nonce="${nonce}">
	* { box-sizing: border-box; }
	body {
		margin: 0;
		padding: 0;
		color: var(--vscode-foreground);
		background: var(--vscode-editor-background);
		font-family: var(--vscode-font-family);
		font-size: var(--vscode-font-size);
	}
	.layout { display: flex; min-height: 100vh; }
	nav {
		width: 210px;
		flex-shrink: 0;
		padding: 24px 12px;
		border-right: 1px solid var(--vscode-panel-border);
	}
	nav h1 { margin: 0 0 16px 12px; font-size: 1.3em; font-weight: 600; }
	.nav-title {
		margin: 20px 0 6px 12px;
		font-size: 0.8em;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--vscode-descriptionForeground);
	}
	nav button {
		display: block;
		width: 100%;
		padding: 7px 12px;
		border: 0;
		border-radius: 3px;
		text-align: left;
		color: var(--vscode-foreground);
		background: transparent;
		font: inherit;
		cursor: pointer;
	}
	nav button:hover { background: var(--vscode-list-hoverBackground); }
	nav button.active {
		color: var(--vscode-list-activeSelectionForeground);
		background: var(--vscode-list-activeSelectionBackground);
	}
	main { flex: 1; max-width: 760px; padding: 24px 32px; }
	.page { display: none; }
	.page.active { display: block; }
	h2 { margin: 0 0 4px; font-size: 1.6em; font-weight: 600; }
	.muted { margin: 0 0 20px; color: var(--vscode-descriptionForeground); }
	.field { margin-bottom: 22px; }
	.field > label, .field > .label { display: block; margin-bottom: 4px; font-weight: 600; }
	.hint { margin: 4px 0 0; color: var(--vscode-descriptionForeground); font-size: 0.92em; }
	.check { display: flex; align-items: center; gap: 8px; }
	.check input { margin: 0; }
	.row { display: flex; gap: 8px; }
	input[type="text"], input[type="number"], select {
		width: 100%;
		padding: 5px 8px;
		color: var(--vscode-input-foreground);
		background: var(--vscode-input-background);
		border: 1px solid var(--vscode-input-border, transparent);
		border-radius: 2px;
		font: inherit;
	}
	input[type="text"]:focus, input[type="number"]:focus, select:focus {
		outline: 1px solid var(--vscode-focusBorder);
		outline-offset: -1px;
	}
	.btn {
		flex-shrink: 0;
		padding: 5px 12px;
		color: var(--vscode-button-secondaryForeground);
		background: var(--vscode-button-secondaryBackground);
		border: 0;
		border-radius: 2px;
		font: inherit;
		cursor: pointer;
	}
	.btn:hover { background: var(--vscode-button-secondaryHoverBackground); }
	.btn:disabled { opacity: 0.5; cursor: default; }
</style>
</head>
<body>
<div class="layout">
	<nav>
		<h1>RainSyntax</h1>
		<button type="button" class="active" data-page="general">${
			t(vscode.l10n.t("General"))
		}</button>
		<button type="button" data-page="rainmeter">${t(vscode.l10n.t("Rainmeter"))}</button>
		<button type="button" data-page="logs">${t(vscode.l10n.t("Logs"))}</button>
		<button type="button" data-page="format">${t(vscode.l10n.t("Format"))}</button>
		<button type="button" data-page="workspace">${t(vscode.l10n.t("Workspace"))}</button>
		<div class="nav-title">${t(vscode.l10n.t("Help"))}</div>
		<button type="button" id="openVsCodeSettings">${
			t(vscode.l10n.t("VS Code Settings"))
		}</button>
	</nav>
	<main>
		<section class="page active" id="page-general">
			<h2>${t(vscode.l10n.t("General"))}</h2>
			<p class="muted">${
				t(vscode.l10n.t("How skins are refreshed after you save a file."))
			}</p>
			<div class="field">
				<label class="check"><input type="checkbox" id="autoRefreshOnSave"> ${
					t(vscode.l10n.t("Refresh Rainmeter after saving"))
				}</label>
				<p class="hint">${
					t(vscode.l10n.t("Runs a refresh each time a .ini, .inc or .nek file is saved."))
				}</p>
			</div>
			<div class="field">
				<label for="refreshMode">${t(vscode.l10n.t("Refresh mode"))}</label>
				<select id="refreshMode">
					<option value="all">${t(vscode.l10n.t("Refresh All Skins"))}</option>
					<option value="specific">${t(vscode.l10n.t("Refresh Specific Skin"))}</option>
				</select>
				<p class="hint">${
					t(vscode.l10n.t(
						"The specific mode refreshes only the skin folder of the saved .ini file.",
					))
				}</p>
			</div>
		</section>
		<section class="page" id="page-rainmeter">
			<h2>${t(vscode.l10n.t("Rainmeter"))}</h2>
			<p class="muted">${t(vscode.l10n.t("Where Rainmeter is installed."))}</p>
			<div class="field">
				<label for="rainmeterPath">${t(vscode.l10n.t("Rainmeter executable"))}</label>
				<div class="row">
					<input type="text" id="rainmeterPath" spellcheck="false">
					<button type="button" class="btn" data-browse="rainmeterPath">${
						t(vscode.l10n.t("Browse"))
					}</button>
					<button type="button" class="btn" data-reset="rainmeterPath">${
						t(vscode.l10n.t("Reset"))
					}</button>
				</div>
				<p class="hint">${
					t(vscode.l10n.t("Full path of Rainmeter.exe, used to send refresh commands."))
				}</p>
			</div>
		</section>
		<section class="page" id="page-logs">
			<h2>${t(vscode.l10n.t("Logs"))}</h2>
			<p class="muted">${t(vscode.l10n.t("Where the Rainmeter log is read from."))}</p>
			<div class="field">
				<label for="logPath">${t(vscode.l10n.t("Rainmeter.log path"))}</label>
				<div class="row">
					<input type="text" id="logPath" spellcheck="false">
					<button type="button" class="btn" data-browse="logPath">${
						t(vscode.l10n.t("Browse"))
					}</button>
					<button type="button" class="btn" data-reset="logPath">${
						t(vscode.l10n.t("Reset"))
					}</button>
				</div>
				<p class="hint">${
					t(vscode.l10n.t("Leave empty to use the default location."))
				} <span id="logDefault"></span></p>
			</div>
		</section>
		<section class="page" id="page-format">
			<h2>${t(vscode.l10n.t("Format"))}</h2>
			<p class="muted">${t(vscode.l10n.t("How .ini, .inc and .nek files are formatted."))}</p>
			${
				caseField(
					"format.keyCase",
					vscode.l10n.t("Options (keys)"),
					vscode.l10n.t(
						"Only the case changes. Names with _ or - are never renamed, because Rainmeter sees them as different names.",
					),
				)
			}
			${
				caseField(
					"format.variableCase",
					vscode.l10n.t("Variables"),
					vscode.l10n.t(
						"Names inside [Variables]. References such as #Name# are not changed.",
					),
				)
			}
			${
				caseField(
					"format.sectionCase",
					vscode.l10n.t("Sections"),
					vscode.l10n.t("Names between brackets, such as [MeterName]."),
				)
			}
			${
				checkField(
					"format.indentKeys",
					vscode.l10n.t("Indent the keys of each section"),
					vscode.l10n.t("Uses the indentation of the editor (tabs or spaces)."),
				)
			}
			${
				checkField(
					"format.alignEquals",
					vscode.l10n.t("Align the = signs and the values"),
					"",
				)
			}
			<div class="field">
				<label for="format.alignScope">${t(vscode.l10n.t("Alignment scope"))}</label>
				<select id="format.alignScope">
					<option value="section">${t(vscode.l10n.t("Whole section"))}</option>
					<option value="block">${t(vscode.l10n.t("Block of consecutive keys"))}</option>
				</select>
			</div>
			${
				checkField(
					"format.spaceAroundEquals",
					vscode.l10n.t("Space on each side of the ="),
					"",
				)
			}
			${
				checkField(
					"format.formatFormulas",
					vscode.l10n.t("Space the formulas"),
					vscode.l10n.t(
						"Writes ( 7.8 * #Scale# ) instead of (7.8*#Scale#). Only values that are entirely a formula are changed.",
					),
				)
			}
			<div class="field">
				<label for="format.sectionSpacing">${
					t(vscode.l10n.t("Blank lines between sections"))
				}</label>
				<input type="number" id="format.sectionSpacing" min="0" max="5" step="1">
			</div>
		</section>
		<section class="page" id="page-workspace">
			<h2>${t(vscode.l10n.t("Workspace"))}</h2>
			<p class="muted">${
				t(vscode.l10n.t("Tasks for the folder you have open in VS Code."))
			}</p>
			<div class="field">
				<div class="label">${t(vscode.l10n.t("Open folders"))}</div>
				<p class="hint" id="workspaceState"></p>
			</div>
			<div class="field">
				<div class="label">${t(vscode.l10n.t("Rainmeter tasks"))}</div>
				<button type="button" class="btn" id="addTasks">${
					t(vscode.l10n.t("Add Rainmeter tasks"))
				}</button>
				<p class="hint">${
					t(vscode.l10n.t(
						"Adds to .vscode/tasks.json: refresh the skin, refresh all skins, start, stop and restart Rainmeter, and open its Log window. Tasks already there are kept.",
					))
				}</p>
			</div>
			<div class="field">
				<div class="label">Fast Tasks</div>
				<button type="button" class="btn" id="installFastTasks">${
					t(vscode.l10n.t("Install Fast Tasks"))
				}</button>
				<p class="hint">${
					t(vscode.l10n.t(
						"Recommended: shows these tasks as a tree with icons, colors and groups. It is also added to .vscode/extensions.json.",
					))
				}</p>
			</div>
		</section>
	</main>
</div>
<script nonce="${nonce}">
	const vscode = acquireVsCodeApi();
	const $ = (id) => document.getElementById(id);
	const post = (message) => vscode.postMessage(message);

	function showPage(name) {
		document.querySelectorAll(".page").forEach((el) => el.classList.toggle("active", el.id === "page-" + name));
		document.querySelectorAll("nav button[data-page]").forEach((el) => el.classList.toggle("active", el.dataset.page === name));
		vscode.setState({ page: name });
	}

	document.querySelectorAll("nav button[data-page]").forEach((el) =>
		el.addEventListener("click", () => showPage(el.dataset.page)));
	$("openVsCodeSettings").addEventListener("click", () => post({ type: "openVsCodeSettings" }));
	document.querySelectorAll("[data-browse]").forEach((el) =>
		el.addEventListener("click", () => post({ type: "browse", key: el.dataset.browse })));
	document.querySelectorAll("[data-reset]").forEach((el) =>
		el.addEventListener("click", () => post({ type: "reset", key: el.dataset.reset })));

	const FORMAT_SELECTS = ["format.keyCase", "format.variableCase", "format.sectionCase", "format.alignScope"];
	const FORMAT_CHECKS = ["format.indentKeys", "format.alignEquals", "format.spaceAroundEquals", "format.formatFormulas"];
	FORMAT_SELECTS.forEach((key) =>
		$(key).addEventListener("change", (e) => post({ type: "set", key: key, value: e.target.value })));
	FORMAT_CHECKS.forEach((key) =>
		$(key).addEventListener("change", (e) => post({ type: "set", key: key, value: e.target.checked })));
	$("format.sectionSpacing").addEventListener("change", (e) =>
		post({ type: "set", key: "format.sectionSpacing", value: Number(e.target.value) }));
	$("installFastTasks").addEventListener("click", () => post({ type: "installFastTasks" }));
	$("addTasks").addEventListener("click", () => post({ type: "addTasks" }));
	$("autoRefreshOnSave").addEventListener("change", (e) =>
		post({ type: "set", key: "autoRefreshOnSave", value: e.target.checked }));
	$("refreshMode").addEventListener("change", (e) =>
		post({ type: "set", key: "refreshMode", value: e.target.value }));
	["rainmeterPath", "logPath"].forEach((key) =>
		$(key).addEventListener("change", (e) => post({ type: "set", key: key, value: e.target.value })));

	window.addEventListener("message", (event) => {
		const message = event.data;
		if (message.type !== "state") { return; }
		const s = message.settings;
		$("autoRefreshOnSave").checked = s.autoRefreshOnSave;
		$("refreshMode").value = s.refreshMode;
		$("rainmeterPath").value = s.rainmeterPath;
		$("logPath").value = s.logPath;
		$("logPath").placeholder = message.defaults.logPath;
		FORMAT_SELECTS.forEach((key) => { $(key).value = s[key]; });
		FORMAT_CHECKS.forEach((key) => { $(key).checked = s[key]; });
		$("format.sectionSpacing").value = s["format.sectionSpacing"];
		$("addTasks").disabled = message.workspace.length === 0;
		$("installFastTasks").disabled = message.fastTasks;
		$("installFastTasks").textContent = message.fastTasks ? ${
			JSON.stringify(vscode.l10n.t("Fast Tasks is installed"))
		} : ${JSON.stringify(vscode.l10n.t("Install Fast Tasks"))};
		$("workspaceState").textContent = message.workspace.length === 0
			? ${JSON.stringify(vscode.l10n.t("No folder is open."))}
			: message.workspace.join(", ");
		$("logDefault").textContent = message.defaults.logPath ? "(" + message.defaults.logPath + ")" : "";
	});

	const saved = vscode.getState();
	if (saved && saved.page) { showPage(saved.page); }
	post({ type: "ready" });
</script>
</body>
</html>`;
	}
}

/**
 * Builds the select of a letter case setting.
 *
 * @param id Setting name, also used as the element id.
 * @param label Visible label.
 * @param hint Help text under the field.
 * @returns HTML of the field.
 */
function caseField(id: string, label: string, hint: string): string {
	const options = CASE_STYLES.map((style) => {
		const text = style === "preserve" ? vscode.l10n.t("Keep as written") : style;
		return `<option value="${style}">${escapeHtml(text)}</option>`;
	}).join("");
	return `<div class="field">
				<label for="${id}">${escapeHtml(label)}</label>
				<select id="${id}">${options}</select>
				<p class="hint">${escapeHtml(hint)}</p>
			</div>`;
}

/**
 * Builds the checkbox of a boolean setting.
 *
 * @param id Setting name, also used as the element id.
 * @param label Visible label.
 * @param hint Help text under the field; omitted when empty.
 * @returns HTML of the field.
 */
function checkField(id: string, label: string, hint: string): string {
	return `<div class="field">
				<label class="check"><input type="checkbox" id="${id}"> ${
					escapeHtml(label)
				}</label>${hint ? `\n\t\t\t\t<p class="hint">${escapeHtml(hint)}</p>` : ""}
			</div>`;
}

/**
 * Escapes text for safe use in HTML.
 *
 * @param text Text to escape.
 * @returns Escaped text.
 */
function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

/**
 * Registers the command that opens the settings page.
 *
 * @param context Extension context.
 */
export function registerSettingsPanel(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand(
			"rainSyntax.openSettings",
			() => SettingsPanel.show(context),
		),
	);
}
