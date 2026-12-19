/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Diagnostics for skin files. Valid keys come from `optionData.ts`.
 *
 * @file validation.ts
 * @module validation
 */

import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { OPTIONS, validKeysFor } from "./optionData";
import { buildVariableIndex, resolveIncludePath, type VariableIndex } from "./variables";

/** Meter types whose keys are validated. */
const VALIDATED_METERS = ["String", "Image"];

/** Keys that may carry a number (`MeasureName2`) and must have a value. */
const NUMBERED_KEY = /^(MeasureName|LineColor|Scale|InlineSetting|InlinePattern)\d*$/i;

/** Longest section name Rainmeter accepts. */
const MAX_SECTION_NAME = 255;

/** A `Key=Value` line. */
interface KeyLine {
	key: string;
	value: string;
	line: number;
}

/** A section with its lines. */
interface Section {
	name: string;
	keys: KeyLine[];
	/** Type from the first `Meter=` line, when the section is a meter. */
	meterType?: string;
}

/**
 * Creates a diagnostic on part of a line.
 *
 * @param line Zero-based line.
 * @param start First column.
 * @param end Column after the last one.
 * @param message Text of the diagnostic.
 * @param severity Severity of the diagnostic.
 * @returns The diagnostic.
 */
function diagnose(
	line: number,
	start: number,
	end: number,
	message: string,
	severity: vscode.DiagnosticSeverity,
): vscode.Diagnostic {
	return new vscode.Diagnostic(new vscode.Range(line, start, line, end), message, severity);
}

/**
 * Lists the options accepted by a meter type, for the error message.
 *
 * @param scope Meter type or `shared`.
 * @returns Key names.
 */
function keysOfScope(scope: string): string[] {
	return OPTIONS.filter((option) => option.scope.some((entry) => entry === scope)).map((
		option,
	) => option.key);
}

/**
 * Checks an `@include` line.
 *
 * @param document Document being validated.
 * @param line Zero-based line.
 * @param text Text of the line.
 * @param included Files already included by this document.
 * @param getIndex Gives the variable index, built on first use.
 * @returns Diagnostics for the line.
 */
function validateInclude(
	document: vscode.TextDocument,
	line: number,
	text: string,
	included: Set<string>,
	getIndex: () => VariableIndex,
): vscode.Diagnostic[] {
	const eq = text.indexOf("=");
	const rawPath = eq < 0 ? "" : text.slice(eq + 1).trim().replace(/"/g, "");
	if (rawPath === "") {
		return [];
	}

	const index = getIndex();
	const target = resolveIncludePath(
		rawPath,
		document.uri.fsPath,
		index.context,
		(name) => index.effective.get(name.toLowerCase())?.value,
	);
	const start = eq + 1;

	if (target.unresolved.length > 0) {
		return [
			diagnose(
				line,
				start,
				text.length,
				vscode.l10n.t(
					"Path contains unsupported macros: {0}. Macros remain unresolved.",
					rawPath,
				),
				vscode.DiagnosticSeverity.Hint,
			),
		];
	}
	if (!fs.existsSync(target.path)) {
		return [
			diagnose(
				line,
				start,
				text.length,
				vscode.l10n.t(
					"Included file not found: {0} (Resolved: {1}). Ensure the macro resolves to a valid file path.",
					rawPath,
					target.path,
				),
				vscode.DiagnosticSeverity.Error,
			),
		];
	}

	const resolved = path.normalize(target.path).toLowerCase();
	const self = path.normalize(document.uri.fsPath).toLowerCase();
	if (resolved === self || included.has(resolved)) {
		return [
			diagnose(
				line,
				0,
				text.length,
				vscode.l10n.t(
					"Circular include detected for file: {0} (Resolved: {1}).",
					rawPath,
					target.path,
				),
				vscode.DiagnosticSeverity.Error,
			),
		];
	}
	included.add(resolved);
	return [];
}

/**
 * Validates a skin document.
 *
 * @param document Document to validate.
 * @returns The diagnostics found.
 */
export function validateDocument(document: vscode.TextDocument): vscode.Diagnostic[] {
	const diagnostics: vscode.Diagnostic[] = [];
	const lines = document.getText().split(/\r?\n/);
	const isSkinFile = /\.ini$/i.test(document.uri.fsPath);

	const sections: Section[] = [];
	const sectionNames = new Set<string>();
	const included = new Set<string>();
	let index: VariableIndex | undefined;
	const getIndex = (): VariableIndex => (index ??= buildVariableIndex(document));

	let current: Section | undefined;
	let keysSeen = new Set<string>();

	lines.forEach((line, number) => {
		const trimmed = line.trim();
		if (trimmed === "" || trimmed.startsWith(";")) {
			return;
		}

		if (trimmed.startsWith("[")) {
			if (!trimmed.endsWith("]")) {
				diagnostics.push(
					diagnose(
						number,
						0,
						line.length,
						vscode.l10n.t("Section header must end with ']'."),
						vscode.DiagnosticSeverity.Warning,
					),
				);
				return;
			}
			const name = trimmed.slice(1, -1);
			if (name.length > MAX_SECTION_NAME) {
				diagnostics.push(
					diagnose(
						number,
						1,
						trimmed.length - 1,
						vscode.l10n.t(
							"Section name is too long. Maximum allowed length is 255 characters.",
						),
						vscode.DiagnosticSeverity.Error,
					),
				);
			}
			// Rainmeter ignores the case of section names.
			if (sectionNames.has(name.toLowerCase())) {
				diagnostics.push(
					diagnose(
						number,
						1,
						trimmed.length - 1,
						vscode.l10n.t("Duplicate section header: [{0}].", name),
						vscode.DiagnosticSeverity.Warning,
					),
				);
			}
			sectionNames.add(name.toLowerCase());
			current = { name, keys: [] };
			sections.push(current);
			keysSeen = new Set<string>();
			return;
		}

		const eq = trimmed.indexOf("=");
		const key = eq < 0 ? trimmed : trimmed.slice(0, eq).trim();

		if (/^@include/i.test(key)) {
			diagnostics.push(...validateInclude(document, number, line, included, getIndex));
			return;
		}

		if (eq <= 0) {
			diagnostics.push(
				diagnose(
					number,
					0,
					line.length,
					vscode.l10n.t("Key-value pair is malformed. Ensure the format is 'Key=Value'."),
					vscode.DiagnosticSeverity.Error,
				),
			);
			return;
		}

		const value = trimmed.slice(eq + 1).trim();
		if (keysSeen.has(key.toLowerCase())) {
			diagnostics.push(
				diagnose(
					number,
					0,
					key.length,
					vscode.l10n.t(
						"Duplicate key '{0}' found in section [{1}].",
						key,
						current?.name ?? "",
					),
					vscode.DiagnosticSeverity.Warning,
				),
			);
		}
		keysSeen.add(key.toLowerCase());

		if (current) {
			current.keys.push({ key, value, line: number });
			if (key.toLowerCase() === "meter" && current.meterType === undefined) {
				current.meterType = value;
			}
		}
	});

	for (const section of sections) {
		if (!section.meterType) {
			continue;
		}
		const type = VALIDATED_METERS.find(
			(name) => name.toLowerCase() === section.meterType?.toLowerCase(),
		);
		const valid = type ? validKeysFor(type) : undefined;
		if (!type || !valid) {
			continue;
		}

		for (const { key, value, line } of section.keys) {
			if (NUMBERED_KEY.test(key)) {
				if (!value) {
					diagnostics.push(
						diagnose(
							line,
							0,
							key.length,
							vscode.l10n.t(
								"Key '{0}' (part of the '{1}' pattern) must have a value.",
								key,
								key.replace(/\d+$/, ""),
							),
							vscode.DiagnosticSeverity.Warning,
						),
					);
				}
				continue;
			}
			if (key.toLowerCase() === "meter" || valid.has(key.toLowerCase())) {
				continue;
			}
			diagnostics.push(
				diagnose(
					line,
					0,
					key.length,
					vscode.l10n.t(
						"Invalid key '{0}' in [{1}]. Valid keys for {2} are: {3} (shared keys: {4}).",
						key,
						section.name,
						type,
						keysOfScope(type).join(", "),
						keysOfScope("shared").join(", "),
					),
					vscode.DiagnosticSeverity.Error,
				),
			);
		}
	}

	if (isSkinFile) {
		if (!sectionNames.has("rainmeter")) {
			diagnostics.push(
				diagnose(
					0,
					0,
					0,
					vscode.l10n.t("Missing required section: [Rainmeter]."),
					vscode.DiagnosticSeverity.Error,
				),
			);
		}
		if (!sectionNames.has("variables")) {
			diagnostics.push(
				diagnose(
					0,
					0,
					0,
					vscode.l10n.t("Missing recommended section: [Variables]."),
					vscode.DiagnosticSeverity.Warning,
				),
			);
		}
	}

	return diagnostics;
}
