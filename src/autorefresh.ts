/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

import { exec } from "child_process";
import * as path from "path";
import * as util from "util";
import * as vscode from "vscode";
import { readSettings } from "./config";
const execAsync = util.promisify(exec);

/**
 * Extracts a readable message from an unknown error value.
 * @param error Caught value.
 * @returns Error message.
 */
function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/**
 * Initializes Rainmeter-related listeners, such as auto-refresh on file save.
 * @param context
 */
function autoRefresh(context: vscode.ExtensionContext) {
	const saveListener = vscode.workspace.onDidSaveTextDocument(
		async (document) => {
			const { autoRefreshOnSave, refreshMode } = readSettings();

			if (!autoRefreshOnSave || document.languageId !== "rainmeter") {
				return;
			}

			const isRunning = await RainmeterUtils.isRunning();
			if (!isRunning) {
				vscode.window.showWarningMessage(
					vscode.l10n.t(
						"Rainmeter is not running. Please start Rainmeter to enable skin refreshing.",
					),
				);
				return;
			}

			const filePath = document.uri.fsPath;
			if (refreshMode === "specific" && filePath.endsWith(".ini")) {
				RainmeterUtils.refreshSpecificSkin(filePath);
			} else if (
				[".ini", ".inc", ".nek"].some((ext) => filePath.endsWith(ext))
			) {
				RainmeterUtils.refreshAllSkins();
			}
		},
	);

	context.subscriptions.push(saveListener);
}

/**
 * Rainmeter utility functions.
 */
const RainmeterUtils = {
	/**
	 * Checks if Rainmeter is running.
	 * @returns True if running, false otherwise.
	 */
	async isRunning() {
		if (process.platform !== "win32") {
			vscode.window.showErrorMessage(
				vscode.l10n.t("Rainmeter is only supported on Windows systems."),
			);
			return false;
		}

		try {
			const { stdout } = await execAsync(
				"C:\\Windows\\System32\\tasklist.exe /FI \"IMAGENAME eq Rainmeter.exe\"",
			);
			return stdout.toLowerCase().includes("rainmeter.exe");
		} catch (error) {
			console.error(`Error checking Rainmeter status: ${errorMessage(error)}`);
			return false;
		}
	},

	/**
	 * Refreshes a specific Rainmeter skin.
	 * @param filePath
	 */
	async refreshSpecificSkin(filePath: string) {
		const { rainmeterPath } = readSettings();

		if (!rainmeterPath) {
			vscode.window.showErrorMessage(
				vscode.l10n.t(
					vscode.l10n.t(
						"Rainmeter path is not configured. Please set it in the settings.",
					),
				),
			);
			return;
		}

		const skinsIndex = filePath.toLowerCase().indexOf("\\skins\\");
		if (skinsIndex === -1) {
			vscode.window.showErrorMessage(
				vscode.l10n.t(
					"The file is not located within the Rainmeter 'Skins' folder. Unable to refresh.",
				),
			);
			return;
		}

		const relativePath = filePath.substring(skinsIndex + 7);
		const iniFolderPath = relativePath
			.split(path.sep)
			.slice(0, -1)
			.join(path.sep);

		try {
			const command = `"${rainmeterPath}" !Refresh "${iniFolderPath}"`;
			await execAsync(command);
			vscode.window.showInformationMessage(
				vscode.l10n.t(
					"Rainmeter skin \"{0}\" refreshed successfully!",
					iniFolderPath,
				),
			);
		} catch (error) {
			console.error(`Error refreshing specific skin: ${errorMessage(error)}`);
			vscode.window.showErrorMessage(
				vscode.l10n.t(
					"Failed to refresh Rainmeter skin \"{0}\". Ensure the skin exists and Rainmeter is running.",
					iniFolderPath,
				),
			);
		}
	},

	async refreshAllSkins() {
		const { rainmeterPath } = readSettings();

		if (!rainmeterPath) {
			vscode.window.showErrorMessage(
				"Rainmeter path is not configured. Please set it in the settings.",
			);
			return;
		}

		try {
			const command = `"${rainmeterPath}" !RefreshApp`;
			await execAsync(command);
			vscode.window.showInformationMessage(
				vscode.l10n.t("All Rainmeter skins refreshed successfully!"),
			);
		} catch (error) {
			console.error(`Error refreshing all skins: ${errorMessage(error)}`);
			vscode.window.showErrorMessage(
				vscode.l10n.t(
					"Failed to refresh all Rainmeter skins. Ensure Rainmeter is running.",
				),
			);
		}
	},
};

export { autoRefresh };
