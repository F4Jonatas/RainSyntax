/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Quick commands that change single settings.
 *
 * @file settings.ts
 * @module settings
 */

import * as vscode from "vscode";
import { readSettings, updateSetting } from "./config";

/**
 * Registers commands related to Rainmeter.
 *
 * @param context Extension context.
 */
function registerRainmeterCommands(context: vscode.ExtensionContext): void {
	const toggleAutoRefreshCommand = vscode.commands.registerCommand(
		"rainSyntax.toggleAutoRefresh",
		async () => {
			const newSetting = !readSettings().autoRefreshOnSave;
			await updateSetting("autoRefreshOnSave", newSetting);
			void vscode.window.showInformationMessage(
				newSetting
					? vscode.l10n.t("Auto Refresh is now enabled")
					: vscode.l10n.t("Auto Refresh is now disabled"),
			);
		},
	);

	const changeRainmeterPathCommand = vscode.commands.registerCommand(
		"rainSyntax.changeRainmeterPath",
		async () => {
			const newPath = await vscode.window.showInputBox({
				prompt: vscode.l10n.t("Enter the path to your Rainmeter executable"),
				value: readSettings().rainmeterPath,
				validateInput: (input) =>
					input.trim() === "" ? vscode.l10n.t("Path cannot be empty!") : null,
			});

			if (newPath) {
				await updateSetting("rainmeterPath", newPath);
				void vscode.window.showInformationMessage(
					vscode.l10n.t("Rainmeter path set to: {0}", newPath),
				);
			}
		},
	);

	const changeRefreshModeCommand = vscode.commands.registerCommand(
		"rainSyntax.changeRefreshMode",
		async () => {
			const refreshAll = vscode.l10n.t("Refresh All Skins");
			const refreshSpecific = vscode.l10n.t("Refresh Specific Skin");
			const selection = await vscode.window.showQuickPick(
				[refreshAll, refreshSpecific],
				{ placeHolder: vscode.l10n.t("Select the Rainmeter refresh mode") },
			);

			if (selection) {
				await updateSetting(
					"refreshMode",
					selection === refreshAll ? "all" : "specific",
				);
				void vscode.window.showInformationMessage(
					vscode.l10n.t("Rainmeter refresh mode set to: {0}", selection),
				);
			}
		},
	);

	context.subscriptions.push(
		toggleAutoRefreshCommand,
		changeRainmeterPathCommand,
		changeRefreshModeCommand,
	);
}

export { registerRainmeterCommands };
