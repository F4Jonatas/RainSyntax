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
 * Outline ("Code Structure") of a skin file: one symbol per section, with the
 * options (keys) of each section as children. The options of `[Variables]` are
 * shown as variables.
 *
 * @file documentSymbols.ts
 * @module documentSymbols
 */

import * as vscode from "vscode";

/** A section found in the document. */
interface SectionInfo {
	name: string;
	headerLine: number;
	headerStart: number;
	lastLine: number;
	meter?: string;
	measure?: string;
	hasMeterStyle: boolean;
	options: { name: string; value: string; line: number; start: number }[];
}

/**
 * Chooses the symbol kind that tells the type of a section.
 *
 * @param section Section to classify.
 * @returns The symbol kind.
 */
function kindOf(section: SectionInfo): vscode.SymbolKind {
	const name = section.name.toLowerCase();
	if (name === "variables") {
		return vscode.SymbolKind.Namespace;
	}
	if (name === "rainmeter" || name === "metadata") {
		return vscode.SymbolKind.Module;
	}
	if (section.meter !== undefined) {
		return vscode.SymbolKind.Class;
	}
	if (section.measure !== undefined) {
		return vscode.SymbolKind.Function;
	}
	if (section.hasMeterStyle) {
		return vscode.SymbolKind.Class;
	}
	return vscode.SymbolKind.Struct;
}

/**
 * Builds the detail text shown next to a section.
 *
 * @param section Section to describe.
 * @returns The detail text.
 */
function detailOf(section: SectionInfo): string {
	if (section.meter !== undefined) {
		return `Meter ${section.meter}`;
	}
	if (section.measure !== undefined) {
		return `Measure ${section.measure}`;
	}
	return "";
}

/**
 * Lists the sections of a document as outline symbols.
 *
 * @param document Document to read.
 * @returns One symbol per section.
 */
export function provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
	const sections: SectionInfo[] = [];
	let current: SectionInfo | undefined;

	for (let line = 0; line < document.lineCount; line++) {
		const text = document.lineAt(line).text;
		const trimmed = text.trim();
		if (trimmed === "" || trimmed.startsWith(";")) {
			continue;
		}

		const header = trimmed.match(/^\[([^\]]+)\]$/);
		if (header) {
			current = {
				name: header[1],
				headerLine: line,
				headerStart: text.indexOf("[") + 1,
				lastLine: line,
				hasMeterStyle: false,
				options: [],
			};
			sections.push(current);
			continue;
		}

		if (!current) {
			continue;
		}
		current.lastLine = line;

		const eq = trimmed.indexOf("=");
		if (eq <= 0) {
			continue;
		}
		const key = trimmed.slice(0, eq).trim();
		const value = trimmed.slice(eq + 1).trim();
		switch (key.toLowerCase()) {
			case "meter":
				current.meter ??= value;
				break;
			case "measure":
				current.measure ??= value;
				break;
			case "meterstyle":
				current.hasMeterStyle = true;
				break;
		}
		current.options.push({ name: key, value, line, start: text.indexOf(key) });
	}

	return sections.map((section) => {
		const range = new vscode.Range(
			section.headerLine,
			0,
			section.lastLine,
			document.lineAt(section.lastLine).text.length,
		);
		const selection = new vscode.Range(
			section.headerLine,
			section.headerStart,
			section.headerLine,
			section.headerStart + section.name.length,
		);
		const symbol = new vscode.DocumentSymbol(
			section.name,
			detailOf(section),
			kindOf(section),
			range,
			selection,
		);
		const optionKind = section.name.toLowerCase() === "variables"
			? vscode.SymbolKind.Variable
			: vscode.SymbolKind.Property;
		symbol.children = section.options.map((variable) => {
			const lineRange = document.lineAt(variable.line).range;
			return new vscode.DocumentSymbol(
				variable.name,
				variable.value,
				optionKind,
				lineRange,
				new vscode.Range(
					variable.line,
					variable.start,
					variable.line,
					variable.start + variable.name.length,
				),
			);
		});
		return symbol;
	});
}
