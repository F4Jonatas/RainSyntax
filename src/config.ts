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
 * Typed access to the `rainSyntax.*` settings.
 *
 * @file config.ts
 * @module config
 */

import * as path from "path";
import * as vscode from "vscode";
import { AlignScope, CaseStyle, DEFAULT_FORMAT_OPTIONS, FormatOptions } from "./formatter";

/** Configuration section that holds every extension setting. */
export const CONFIG_SECTION = "rainSyntax";

/** Default location of the Rainmeter executable. */
export const DEFAULT_RAINMETER_PATH = "C:\\Program Files\\Rainmeter\\Rainmeter.exe";

/** Which skins are refreshed after saving a file. */
export type RefreshMode = "all" | "specific";

/** Setting keys and the type of their values. */
export interface SettingsValues {
	autoRefreshOnSave: boolean;
	refreshMode: RefreshMode;
	rainmeterPath: string;
	logPath: string;
	"format.keyCase": CaseStyle;
	"format.variableCase": CaseStyle;
	"format.sectionCase": CaseStyle;
	"format.indentKeys": boolean;
	"format.alignEquals": boolean;
	"format.alignScope": AlignScope;
	"format.spaceAroundEquals": boolean;
	"format.formatFormulas": boolean;
	"format.sectionSpacing": number;
}

/** Name of a setting. */
export type SettingKey = keyof SettingsValues;

/**
 * Reads the current value of every setting.
 *
 * @returns Current settings, with defaults applied.
 */
export function readSettings(): SettingsValues {
	const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
	return {
		autoRefreshOnSave: config.get<boolean>("autoRefreshOnSave", true),
		refreshMode: config.get<RefreshMode>("refreshMode", "all"),
		rainmeterPath: config.get<string>("rainmeterPath", DEFAULT_RAINMETER_PATH),
		logPath: config.get<string>("logPath", ""),
		"format.keyCase": config.get("format.keyCase", DEFAULT_FORMAT_OPTIONS.keyCase),
		"format.variableCase": config.get(
			"format.variableCase",
			DEFAULT_FORMAT_OPTIONS.variableCase,
		),
		"format.sectionCase": config.get("format.sectionCase", DEFAULT_FORMAT_OPTIONS.sectionCase),
		"format.indentKeys": config.get("format.indentKeys", DEFAULT_FORMAT_OPTIONS.indentKeys),
		"format.alignEquals": config.get("format.alignEquals", DEFAULT_FORMAT_OPTIONS.alignEquals),
		"format.alignScope": config.get("format.alignScope", DEFAULT_FORMAT_OPTIONS.alignScope),
		"format.spaceAroundEquals": config.get(
			"format.spaceAroundEquals",
			DEFAULT_FORMAT_OPTIONS.spaceAroundEquals,
		),
		"format.formatFormulas": config.get(
			"format.formatFormulas",
			DEFAULT_FORMAT_OPTIONS.formatFormulas,
		),
		"format.sectionSpacing": config.get(
			"format.sectionSpacing",
			DEFAULT_FORMAT_OPTIONS.sectionSpacing,
		),
	};
}

/**
 * Reads the formatter settings.
 *
 * @param editorOptions Indentation chosen in the editor; tabs are used when omitted.
 * @returns Options for the formatter.
 */
export function readFormatOptions(editorOptions?: vscode.FormattingOptions): FormatOptions {
	const settings = readSettings();
	const spaces = editorOptions?.insertSpaces === true;
	return {
		keyCase: settings["format.keyCase"],
		variableCase: settings["format.variableCase"],
		sectionCase: settings["format.sectionCase"],
		indentKeys: settings["format.indentKeys"],
		indent: spaces ? " ".repeat(editorOptions?.tabSize ?? 4) : "\t",
		alignEquals: settings["format.alignEquals"],
		alignScope: settings["format.alignScope"],
		spaceAroundEquals: settings["format.spaceAroundEquals"],
		formatFormulas: settings["format.formatFormulas"],
		sectionSpacing: settings["format.sectionSpacing"],
	};
}

/**
 * Saves a setting for the user (global scope).
 *
 * @param key Setting name.
 * @param value New value.
 * @returns Promise that resolves when the setting is saved.
 */
export function updateSetting<K extends SettingKey>(
	key: K,
	value: SettingsValues[K],
): Thenable<void> {
	return vscode.workspace
		.getConfiguration(CONFIG_SECTION)
		.update(key, value, vscode.ConfigurationTarget.Global);
}

/**
 * Tells whether a configuration change touches one of the extension settings.
 *
 * @param event Configuration change event.
 * @param key Optional setting name; any setting when omitted.
 * @returns True when the change affects the setting.
 */
export function affectsSetting(
	event: vscode.ConfigurationChangeEvent,
	key?: SettingKey,
): boolean {
	return event.affectsConfiguration(key ? `${CONFIG_SECTION}.${key}` : CONFIG_SECTION);
}

/**
 * Returns the default location of Rainmeter.log.
 *
 * @returns Default path, or an empty string when APPDATA is unset.
 */
export function getDefaultLogPath(): string {
	if (!process.env.APPDATA) {
		return "";
	}
	return path.join(process.env.APPDATA, "Rainmeter", "Rainmeter.log");
}

/**
 * Returns the log file to follow: the custom path, or the default one.
 *
 * @returns Log file path (may be empty).
 */
export function getLogPath(): string {
	return readSettings().logPath.trim() || getDefaultLogPath();
}
