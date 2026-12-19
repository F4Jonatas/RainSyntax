/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Extension entry point.
 *
 * @file extension.ts
 * @module extension
 */

import * as vscode from "vscode";
import { provideCompletionItems } from "./autocomplete";
import { autoRefresh } from "./autorefresh";
import { colorProvider, colorSelector } from "./colorFunctions";
import { formatRainmeterFile } from "./formatter";
import { createHoverProvider, describeBuiltinVariable } from "./hoverProvider";
import {
	changeLogPath,
	migrateLegacyLogPath,
	openLogViewerPanel,
	startLogViewer,
} from "./logViewer";
import { createFoldingProvider } from "./sectionFoldingProvider";
import { registerRainmeterCommands } from "./settings";
import { registerSettingsPanel } from "./settingsPanel";
import { registerSidebar } from "./sidebar";
import { validateDocument } from "./validation";
import { provideVariableCompletions, provideVariableDefinition } from "./variables";
import { registerVariablesView } from "./variablesView";

/** Selector of the files handled by the language features. */
const RAINMETER_FILES: vscode.DocumentSelector = { scheme: "file", language: "rainmeter" };

/**
 * Formats a whole document.
 *
 * @param document Document to format.
 * @returns Edit that replaces the full text with the formatted text.
 */
function formatWholeDocument(document: vscode.TextDocument): vscode.TextEdit {
	const fullText = document.getText();
	return vscode.TextEdit.replace(
		new vscode.Range(document.positionAt(0), document.positionAt(fullText.length)),
		formatRainmeterFile(fullText),
	);
}

/**
 * Creates a status bar button.
 *
 * @param priority Position priority (higher is further left).
 * @param text Button text.
 * @param tooltip Button tooltip.
 * @param command Command run on click.
 * @returns The shown status bar item.
 */
function createStatusButton(
	priority: number,
	text: string,
	tooltip: string,
	command: string,
): vscode.StatusBarItem {
	const button = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		priority,
	);
	button.text = text;
	button.tooltip = tooltip;
	button.command = command;
	button.show();
	return button;
}

/**
 * This method is called when the extension is activated.
 *
 * @param context Extension context.
 */
export function activate(context: vscode.ExtensionContext): void {
	console.log("RainSyntax extension is now active!");

	void migrateLegacyLogPath(context).then(() => startLogViewer(context));

	const diagnosticsCollection = vscode.languages.createDiagnosticCollection("rainmeter");

	const validate = (document: vscode.TextDocument): void => {
		if (document.languageId === "rainmeter") {
			diagnosticsCollection.set(document.uri, validateDocument(document));
		}
	};
	vscode.workspace.textDocuments.forEach(validate);

	context.subscriptions.push(
		diagnosticsCollection,
		vscode.languages.registerCompletionItemProvider(
			RAINMETER_FILES,
			{
				provideCompletionItems: (document, position) =>
					provideVariableCompletions(document, position, describeBuiltinVariable)
						?? provideCompletionItems(document, position),
			},
			"=",
			"#",
		),
		vscode.workspace.onDidChangeTextDocument((event) => validate(event.document)),
		vscode.workspace.onDidOpenTextDocument(validate),
		vscode.workspace.onDidCloseTextDocument((document) =>
			diagnosticsCollection.delete(document.uri)
		),
		vscode.languages.registerColorProvider(colorSelector, colorProvider),
		vscode.languages.registerHoverProvider(RAINMETER_FILES, createHoverProvider()),
		vscode.languages.registerDefinitionProvider(RAINMETER_FILES, {
			provideDefinition: (document, position) =>
				provideVariableDefinition(document, position),
		}),
		vscode.languages.registerFoldingRangeProvider(
			RAINMETER_FILES,
			createFoldingProvider(),
		),
		vscode.languages.registerDocumentFormattingEditProvider(RAINMETER_FILES, {
			provideDocumentFormattingEdits: (document) => [formatWholeDocument(document)],
		}),
		vscode.commands.registerCommand("rainSyntax.formatRainmeterFile", () => {
			const editor = vscode.window.activeTextEditor;
			if (editor) {
				const edit = formatWholeDocument(editor.document);
				void editor.edit((builder) => builder.replace(edit.range, edit.newText));
			}
		}),
		vscode.commands.registerCommand(
			"rainSyntax.openLogViewer",
			() => openLogViewerPanel(context),
		),
		vscode.commands.registerCommand("rainSyntax.changeLogPath", () => changeLogPath()),
		createStatusButton(
			100,
			vscode.l10n.t(" 💧 RainSyntax Settings"),
			vscode.l10n.t("Click to open RainSyntax Settings"),
			"rainSyntax.openSettings",
		),
		createStatusButton(
			99,
			vscode.l10n.t("📄 Rainmeter Logs"),
			vscode.l10n.t("Open Rainmeter Logs"),
			"rainSyntax.openLogViewer",
		),
	);

	autoRefresh(context);
	registerRainmeterCommands(context);
	registerSettingsPanel(context);
	registerSidebar(context);
	registerVariablesView(context);
}

/** This method is called when the extension is deactivated. */
export function deactivate(): void {}
