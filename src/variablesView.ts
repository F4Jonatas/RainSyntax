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
 * "Rainmeter Variables" view of the Run and Debug sidebar. It lists the
 * variables visible from the active Rainmeter file, with their values.
 *
 * @file variablesView.ts
 * @module variablesView
 */

import * as path from "path";
import * as vscode from "vscode";
import {
	appendValue,
	buildVariableIndex,
	expandValue,
	listBuiltinVariables,
	sectionAt,
	type VariableDef,
	type VariableIndex,
} from "./variables";

/** Identifier of the view declared in package.json. */
export const VARIABLES_VIEW_ID = "rainSyntax.variables";

/** Context key that shows the view while a Rainmeter file is open. */
const CONTEXT_KEY = "rainSyntax.hasRainmeterFile";

/** Delay (ms) before the view is rebuilt after an edit. */
const REFRESH_DELAY_MS = 300;

/** A group of variables that share a source. */
interface GroupNode {
	kind: "group";
	label: string;
	description?: string;
	icon: string;
	children: Node[];
}

/** A user variable. */
interface VariableNode {
	kind: "variable";
	def: VariableDef;
	/** Whether another definition read later replaces this one. */
	overridden: boolean;
	resolved: string;
}

/** A built-in variable. */
interface BuiltinNode {
	kind: "builtin";
	name: string;
	value?: string;
	note?: string;
}

type Node = GroupNode | VariableNode | BuiltinNode;

/** Provides the nodes of the variables view. */
class VariablesProvider implements vscode.TreeDataProvider<Node> {
	private readonly changed = new vscode.EventEmitter<Node | undefined>();
	readonly onDidChangeTreeData = this.changed.event;

	private roots: Node[] = [];
	private document: vscode.TextDocument | undefined;

	/** Message shown in place of the tree. */
	message: string | undefined;

	/** Rebuilds the tree from the active Rainmeter document. */
	refresh(): void {
		const editor = vscode.window.activeTextEditor;
		if (editor && editor.document.languageId === "rainmeter") {
			this.document = editor.document;
		} else if (this.document?.isClosed) {
			this.document = undefined;
		}

		if (this.document) {
			const section = editor && editor.document === this.document
				? sectionAt(this.document, editor.selection.active.line)
				: undefined;
			this.roots = this.buildRoots(this.document, section);
			this.message = undefined;
		} else {
			this.roots = [];
			this.message = vscode.l10n.t("Open a Rainmeter file to see its variables.");
		}
		this.changed.fire(undefined);
	}

	getChildren(element?: Node): Node[] {
		if (!element) {
			return this.roots;
		}
		return element.kind === "group" ? element.children : [];
	}

	getTreeItem(element: Node): vscode.TreeItem {
		if (element.kind === "group") {
			const item = new vscode.TreeItem(
				element.label,
				vscode.TreeItemCollapsibleState.Expanded,
			);
			item.description = element.description;
			item.iconPath = new vscode.ThemeIcon(element.icon);
			return item;
		}

		if (element.kind === "builtin") {
			const item = new vscode.TreeItem(`#${element.name}#`);
			item.description = element.value ?? vscode.l10n.t("runtime");
			item.tooltip = element.note
				? `${element.value ?? ""}\n${element.note}`.trim()
				: element.value;
			item.iconPath = new vscode.ThemeIcon("symbol-constant");
			return item;
		}

		const { def, overridden, resolved } = element;
		const item = new vscode.TreeItem(def.name);
		item.description = overridden
			? `${def.value} (${vscode.l10n.t("overridden")})`
			: def.value;
		const tooltip = new vscode.MarkdownString().appendMarkdown(
			`**#${def.name}#** — ${path.basename(def.file)}:${def.line + 1}\n\n`,
		);
		appendValue(tooltip, def.value);
		if (resolved !== def.value) {
			tooltip.appendMarkdown(vscode.l10n.t("Resolved:") + "\n\n");
			appendValue(tooltip, resolved);
		}
		item.tooltip = tooltip;
		item.iconPath = new vscode.ThemeIcon(overridden ? "circle-outline" : "symbol-variable");
		item.command = {
			command: "vscode.open",
			title: vscode.l10n.t("Go to definition"),
			arguments: [
				vscode.Uri.file(def.file),
				{
					selection: new vscode.Range(
						def.line,
						def.character,
						def.line,
						def.character + def.name.length,
					),
				} satisfies vscode.TextDocumentShowOptions,
			],
		};
		return item;
	}

	/**
	 * Builds the groups of the tree.
	 *
	 * @param document Document that is analysed.
	 * @param section Section at the cursor, for `CURRENTSECTION`.
	 * @returns Root nodes.
	 */
	private buildRoots(document: vscode.TextDocument, section?: string): Node[] {
		const index = buildVariableIndex(document);
		const roots: Node[] = [];

		const byFile = new Map<string, VariableDef[]>();
		for (const defs of index.all.values()) {
			for (const def of defs) {
				const list = byFile.get(def.file);
				if (list) {
					list.push(def);
				} else {
					byFile.set(def.file, [def]);
				}
			}
		}
		const current = document.uri.fsPath;
		const files = [...byFile.keys()].sort((a, b) =>
			a === current ? -1 : b === current ? 1 : a.localeCompare(b)
		);
		for (const file of files) {
			roots.push(this.fileGroup(file, byFile.get(file) ?? [], index, file === current));
		}

		const elsewhere = new Map<string, VariableDef[]>();
		for (const defs of index.elsewhere.values()) {
			for (const def of defs) {
				const list = elsewhere.get(def.file);
				if (list) {
					list.push(def);
				} else {
					elsewhere.set(def.file, [def]);
				}
			}
		}
		const other: GroupNode = {
			kind: "group",
			label: vscode.l10n.t("Other skin files"),
			icon: "files",
			children: [...elsewhere.keys()].sort().map((file) =>
				this.fileGroup(file, elsewhere.get(file) ?? [], index, false)
			),
		};
		if (other.children.length > 0) {
			roots.push(other);
		}

		roots.push({
			kind: "group",
			label: vscode.l10n.t("Built-in variables"),
			icon: "symbol-namespace",
			children: listBuiltinVariables(index.context, section).map((entry) => ({
				kind: "builtin" as const,
				...entry,
			})),
		});
		return roots;
	}

	/** Builds the group of the variables defined by one file. */
	private fileGroup(
		file: string,
		defs: VariableDef[],
		index: VariableIndex,
		isCurrent: boolean,
	): GroupNode {
		return {
			kind: "group",
			label: path.basename(file),
			description: isCurrent ? vscode.l10n.t("current file") : path.dirname(file),
			icon: isCurrent ? "file-code" : "file",
			children: defs
				.sort((a, b) => a.line - b.line)
				.map((def) => ({
					kind: "variable" as const,
					def,
					overridden: index.effective.get(def.name.toLowerCase()) !== def,
					resolved: expandValue(def.value, index),
				})),
		};
	}
}

/**
 * Registers the variables view in the Run and Debug sidebar.
 *
 * @param context Extension context.
 */
export function registerVariablesView(context: vscode.ExtensionContext): void {
	const provider = new VariablesProvider();
	const view = vscode.window.createTreeView(VARIABLES_VIEW_ID, { treeDataProvider: provider });

	const updateContext = (): void => {
		const open = vscode.workspace.textDocuments.some((doc) => doc.languageId === "rainmeter");
		void vscode.commands.executeCommand("setContext", CONTEXT_KEY, open);
	};

	let timer: ReturnType<typeof setTimeout> | undefined;
	const refresh = (): void => {
		if (timer) {
			clearTimeout(timer);
		}
		timer = setTimeout(() => {
			provider.refresh();
			view.message = provider.message;
		}, REFRESH_DELAY_MS);
	};

	context.subscriptions.push(
		view,
		vscode.window.onDidChangeActiveTextEditor(() => {
			updateContext();
			refresh();
		}),
		vscode.window.onDidChangeTextEditorSelection((event) => {
			if (event.textEditor.document.languageId === "rainmeter") {
				refresh();
			}
		}),
		vscode.workspace.onDidChangeTextDocument((event) => {
			if (event.document.languageId === "rainmeter") {
				refresh();
			}
		}),
		vscode.workspace.onDidSaveTextDocument(refresh),
		vscode.workspace.onDidOpenTextDocument(updateContext),
		vscode.workspace.onDidCloseTextDocument(() => {
			updateContext();
			refresh();
		}),
		{
			dispose(): void {
				if (timer) {
					clearTimeout(timer);
				}
			},
		},
	);

	updateContext();
	provider.refresh();
	view.message = provider.message;
}
