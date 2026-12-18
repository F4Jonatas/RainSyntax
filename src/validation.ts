/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

import * as fs from "fs";
import * as vscode from "vscode";
import { buildVariableIndex, resolveIncludePath } from "./variables";

function validateDocument(document: vscode.TextDocument): vscode.Diagnostic[] {
	const diagnostics: vscode.Diagnostic[] = [];
	const text = document.getText();
	const lines = text.split(/\r?\n/);

	const sectionHeaders = new Set<string>();
	let currentSection: string | null = null;
	const keysInCurrentSection = new Set<string>();

	let hasRainmeterSection = false;
	let hasVariablesSection = false;

	const includedFiles = new Set<string>();
	let variableIndex: ReturnType<typeof buildVariableIndex> | undefined;
	// =======================================================Validate for Meter Keys======================================================================//
	const validateMeterKeys = (
		lines: string[],
		diagnostics: vscode.Diagnostic[],
		validKeys: string[],
		meterType: string,
		sharedKeys: string[] = [],
	) => {
		let inTargetMeter = false;
		let currentSection: string | null = null;

		const allValidKeys = [...validKeys, ...sharedKeys];

		lines.forEach((line, index) => {
			const trimmedLine = line.trim();

			if (
				!trimmedLine
				|| trimmedLine.startsWith(";")
				|| trimmedLine.toLowerCase().startsWith("@include")
			) {
				return;
			}

			if (trimmedLine.startsWith("[") && trimmedLine.endsWith("]")) {
				currentSection = trimmedLine.slice(1, -1);
				inTargetMeter = false;
				return;
			}

			if (
				currentSection
				&& trimmedLine.toLowerCase() === `meter=${meterType.toLowerCase()}`
			) {
				inTargetMeter = true;
				return;
			}

			if (inTargetMeter) {
				const keyValue = trimmedLine.split("=", 2).map((s) => s.trim());
				if (keyValue.length !== 2) return;

				const [key, value] = keyValue;

				if (key.toLowerCase().startsWith("@include")) return;

				if (/^MeasureName\d*$/.test(key)) {
					handleKeyPattern(key, value, diagnostics, index, "MeasureName");
					return;
				}
				if (/^LineColor\d*$/.test(key)) {
					handleKeyPattern(key, value, diagnostics, index, "LineColor");
					return;
				}
				if (/^Scale\d*$/.test(key)) {
					handleKeyPattern(key, value, diagnostics, index, "Scale");
					return;
				}

				if (/^InlineSetting\d*$/.test(key)) {
					handleKeyPattern(key, value, diagnostics, index, "InlineSetting");
					return;
				}

				if (/^InlinePattern\d*$/.test(key)) {
					handleKeyPattern(key, value, diagnostics, index, "InlinePattern");
					return;
				}

				if (
					key
					&& !allValidKeys.map((k) => k.toLowerCase()).includes(key.toLowerCase())
				) {
					const range = new vscode.Range(
						new vscode.Position(index, 0),
						new vscode.Position(index, key.length),
					);

					diagnostics.push(
						new vscode.Diagnostic(
							range,
							vscode.l10n.t(
								"Invalid key '{0}' in [{1}]. Valid keys for {2} are: {3} (shared keys: {4}).",
								key,
								String(currentSection),
								meterType,
								validKeys.join(", "),
								sharedKeys.join(", "),
							),
							vscode.DiagnosticSeverity.Error,
						),
					);
				}
			}
		});
	};

	const handleKeyPattern = (
		key: string,
		value: string,
		diagnostics: vscode.Diagnostic[],
		lineIndex: number,
		keyPrefix: string,
	) => {
		if (!value) {
			diagnostics.push(
				new vscode.Diagnostic(
					new vscode.Range(
						new vscode.Position(lineIndex, 0),
						new vscode.Position(lineIndex, key.length),
					),
					vscode.l10n.t(
						"Key '{0}' (part of the '{1}' pattern) must have a value.",
						key,
						keyPrefix,
					),
					vscode.DiagnosticSeverity.Warning,
				),
			);
		}
	};

	const sharedKeys = [
		"ToolTipText",
		"ToolTipTitle",
		"ToolTipIcon",
		"ToolTipType",
		"ToolTipWidth",
		"ToolTipHidden",
		"LeftMouseUpAction",
		"LeftMouseDownAction",
		"RightMouseUpAction",
		"RightMouseDownAction",
		"MouseOverAction",
		"MouseLeaveAction",
		"LeftMouseDoubleClickAction",
		"RightMouseDoubleClickAction",
		"MiddleMouseDoubleClickAction",
		"X1MouseUpAction",
		"X1MouseDownAction",
		"X2MouseUpAction",
		"X2MouseDownAction",
		"X1MouseDoubleClickAction",
		"X2MouseDoubleClickAction",
		"MouseScrollDownAction",
		"MouseScrollUpAction",
		"MouseScrollDownAction",
		"MouseScrollLeftAction",
		"MouseScrollRightAction",
		"OnUpdateAction",
		"Container",
		"W",
		"H",
		"X",
		"Y",
		"DynamicVariables",
		"Hidden",
		"MouseActionCursor",
		"MouseActionCursorName",
		"MeterStyle",
		"Group",
		"DragGroup",
		"Padding",
		"UpdateDivider",
		"TransformationMatrix",
		"AntiAlias",
		"GradientAngle",
		"SolidColor",
		"SolidColor1",
		"SolidColor2",
		"BevelColor",
		"BevelColor1",
		"BevelColor2",
		"BevelType",
		"MeasureName",
		"RegExpSubstitute",
		"Substitute",
		"Antialias",
	];

	const validStringMeterKeys = [
		"Text",
		"FontSize",
		"FontColor",
		"FontFace",
		"StringStyle",
		"StringAlign",
		"ClipString",
		"FontFace",
		"FontColor",
		"FontWeight",
		"AutoScale",
		"InlineSetting",
		"InlinePattern",
		"StringEffect",
		"ClipStringW",
		"ClipStringH",
		"TrailingSpaces",
		"Angle",
		"Percentual",
		"NumOfDecimals",
		"StringCase",
		"FontEffectColor",
		"Scale",
		"Substitute",
		"Tile",
		"Postfix",
		"Prefix",
	];

	const validImageMeterKeys = [
		"ImageName",
		"ImagePath",
		"ImageTint",
		"ImageRotate",
		"ImageFlip",
		"ImageCrop",
		"ImageDivide",
		"Greyscale",
		"ImageAlpha",
		"UseExifOrientation",
		"ColorMatrix1",
		"ColorMatrix2",
		"ColorMatrix3",
		"ColorMatrix4",
		"ColorMatrix5",
		"MaskImageName",
		"MaskImagePath",
		"MaskImageFlip",
		"MaskImageRotate",
		"PreserveAspectRatio",
		"ScaleMargins",
		"Tile",
	];

	validateMeterKeys(
		lines,
		diagnostics,
		validStringMeterKeys,
		"String",
		sharedKeys,
	);
	validateMeterKeys(
		lines,
		diagnostics,
		validImageMeterKeys,
		"Image",
		sharedKeys,
	);

	// =======================================================Main validation logic======================================================================//
	lines.forEach((line, index) => {
		const trimmedLine = line.trim();

		if (!trimmedLine || trimmedLine.startsWith(";")) return;

		if (trimmedLine.startsWith("[")) {
			if (!trimmedLine.endsWith("]")) {
				diagnostics.push(
					new vscode.Diagnostic(
						new vscode.Range(
							new vscode.Position(index, 0),
							new vscode.Position(index, line.length),
						),
						vscode.l10n.t("Section header must end with ']'."),
						vscode.DiagnosticSeverity.Warning,
					),
				);
			} else {
				const sectionName = trimmedLine.slice(1, -1);
				if (sectionName.length > 255) {
					diagnostics.push(
						new vscode.Diagnostic(
							new vscode.Range(
								new vscode.Position(index, 1),
								new vscode.Position(index, trimmedLine.length - 1),
							),
							vscode.l10n.t(
								"Section name is too long. Maximum allowed length is 255 characters.",
							),
							vscode.DiagnosticSeverity.Error,
						),
					);
				}
				/*
        if (!/^[a-zA-Z0-9_\-]+$/.test(sectionName)) {
          diagnostics.push(
            new vscode.Diagnostic(
              new vscode.Range(
                new vscode.Position(index, 1),
                new vscode.Position(index, trimmedLine.length - 1)
              ),
              vscode.l10n.t("Section header contains invalid characters. Only alphanumeric, underscores, and hyphens are allowed."),
              vscode.DiagnosticSeverity.Error
            )
          );
        }*/
				if (sectionHeaders.has(sectionName)) {
					diagnostics.push(
						new vscode.Diagnostic(
							new vscode.Range(
								new vscode.Position(index, 1),
								new vscode.Position(index, trimmedLine.length - 1),
							),
							vscode.l10n.t("Duplicate section header: [{0}].", sectionName),
							vscode.DiagnosticSeverity.Warning,
						),
					);
				} else {
					sectionHeaders.add(sectionName);
				}

				if (sectionName.toLowerCase() === "rainmeter") {
					hasRainmeterSection = true;
				}
				if (sectionName.toLowerCase() === "variables") {
					hasVariablesSection = true;
				}

				currentSection = sectionName;
				keysInCurrentSection.clear();
			}
			return;
		}

		const [key, value] = trimmedLine.split("=", 2);

		if (key?.trim().toLowerCase().startsWith("@include")) {
			const rawPath = value?.trim().replace(/"/g, "") ?? "";
			if (rawPath === "") {
				return;
			}

			variableIndex ??= buildVariableIndex(document);
			const variables = variableIndex;
			const target = resolveIncludePath(
				rawPath,
				document.uri.fsPath,
				variables.context,
				(name) => variables.effective.get(name.toLowerCase())?.value,
			);
			const resolvedPath = target.path;
			const hasUnsupported = target.unresolved.length > 0;

			if (hasUnsupported) {
				diagnostics.push(
					new vscode.Diagnostic(
						new vscode.Range(
							new vscode.Position(index, key.length + 1),
							new vscode.Position(index, line.length),
						),
						vscode.l10n.t(
							"Path contains unsupported macros: {0}. Macros remain unresolved.",
							rawPath,
						),
						vscode.DiagnosticSeverity.Hint,
					),
				);
				return;
			}

			if (!fs.existsSync(resolvedPath)) {
				diagnostics.push(
					new vscode.Diagnostic(
						new vscode.Range(
							new vscode.Position(index, key.length + 1),
							new vscode.Position(index, line.length),
						),
						vscode.l10n.t(
							"Included file not found: {0} (Resolved: {1}). Ensure the macro resolves to a valid file path.",
							rawPath,
							resolvedPath,
						),
						vscode.DiagnosticSeverity.Error,
					),
				);
			} else if (includedFiles.has(resolvedPath)) {
				diagnostics.push(
					new vscode.Diagnostic(
						new vscode.Range(
							new vscode.Position(index, 0),
							new vscode.Position(index, line.length),
						),
						vscode.l10n.t(
							"Circular include detected for file: {0} (Resolved: {1}).",
							rawPath,
							resolvedPath,
						),
						vscode.DiagnosticSeverity.Error,
					),
				);
			} else {
				includedFiles.add(resolvedPath);
			}
			return;
		}
		if (!key || value === undefined) {
			diagnostics.push(
				new vscode.Diagnostic(
					new vscode.Range(
						new vscode.Position(index, 0),
						new vscode.Position(index, line.length),
					),
					vscode.l10n.t("Key-value pair is malformed. Ensure the format is 'Key=Value'."),
					vscode.DiagnosticSeverity.Error,
				),
			);
		} else if (keysInCurrentSection.has(key)) {
			diagnostics.push(
				new vscode.Diagnostic(
					new vscode.Range(
						new vscode.Position(index, 0),
						new vscode.Position(index, key.length),
					),
					vscode.l10n.t(
						"Duplicate key '{0}' found in section [{1}].",
						key,
						String(currentSection),
					),
					vscode.DiagnosticSeverity.Warning,
				),
			);
		} else {
			keysInCurrentSection.add(key);
		}
	});

	if (!hasRainmeterSection) {
		diagnostics.push(
			new vscode.Diagnostic(
				new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 0)),
				vscode.l10n.t("Missing required section: [Rainmeter]."),
				vscode.DiagnosticSeverity.Error,
			),
		);
	}
	if (!hasVariablesSection) {
		diagnostics.push(
			new vscode.Diagnostic(
				new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 0)),
				vscode.l10n.t("Missing recommended section: [Variables]."),
				vscode.DiagnosticSeverity.Warning,
			),
		);
	}

	return diagnostics;
}

export { validateDocument };
