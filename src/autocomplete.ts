/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Value completion for `Key=` lines. The values come from `optionData.ts`.
 *
 * @file autocomplete.ts
 * @module autocomplete
 */

import * as vscode from "vscode";
import { COLOR_SUGGESTIONS, findOption, type ValueItem, type ValueSpec } from "./optionData";

/**
 * Builds a completion item for a value.
 *
 * @param item Value to offer.
 * @param range Text that the item replaces.
 * @param order Position in the list, kept by the editor.
 * @returns The completion item.
 */
function toCompletionItem(
	item: ValueItem,
	range: vscode.Range,
	order: number,
): vscode.CompletionItem {
	const completion = new vscode.CompletionItem(item.label, vscode.CompletionItemKind.Value);
	completion.range = range;
	completion.sortText = String(order).padStart(4, "0");
	if (item.insert !== undefined) {
		completion.insertText = item.insert;
	}
	if (item.doc) {
		completion.documentation = new vscode.MarkdownString(item.doc);
	}
	return completion;
}

/**
 * Builds the completion items of a value specification.
 *
 * @param spec Values accepted by the option.
 * @param range Text that the items replace.
 * @returns The completion items.
 */
function buildItems(spec: ValueSpec, range: vscode.Range): vscode.CompletionItem[] {
	switch (spec.kind) {
		case "list":
			return spec.items.map((item, order) => toCompletionItem(item, range, order));
		case "colors":
			return COLOR_SUGGESTIONS.map((item, order) => toCompletionItem(item, range, order));
		case "snippet": {
			const item = new vscode.CompletionItem(spec.label, vscode.CompletionItemKind.Snippet);
			item.range = range;
			item.insertText = new vscode.SnippetString(spec.snippet);
			item.documentation = new vscode.MarkdownString(spec.doc);
			item.filterText = "";
			return [item];
		}
	}
}

/**
 * Offers the values of the option on the cursor line.
 *
 * @param document Document being edited.
 * @param position Cursor position.
 * @returns Completion items, or `undefined` when the line is not a `Key=` line.
 */
export function provideCompletionItems(
	document: vscode.TextDocument,
	position: vscode.Position,
): vscode.CompletionItem[] | undefined {
	const before = document.lineAt(position.line).text.slice(0, position.character);
	const match = before.match(/^\s*([A-Za-z][A-Za-z0-9_.]*)\s*=(\s*)(.*)$/);
	if (!match) {
		return undefined;
	}

	const spec = findOption(match[1])?.values;
	if (!spec) {
		return undefined;
	}

	const typed = match[3];
	const range = new vscode.Range(
		position.line,
		position.character - typed.length,
		position.line,
		position.character,
	);
	return buildItems(spec, range);
}
