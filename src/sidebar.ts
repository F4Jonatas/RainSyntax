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
 * Sidebar menu of the extension (Activity Bar container "RainSyntax").
 *
 * Every item is an action. Items without a command are placeholders for
 * future features and are shown as disabled.
 *
 * @file sidebar.ts
 * @module sidebar
 */

import * as vscode from "vscode";

/** Identifier of the tree view declared in package.json. */
export const MENU_VIEW_ID = "rainSyntax.menu";

/** One entry of the sidebar menu. */
class MenuItem extends vscode.TreeItem {
	/**
	 * @param label Text shown for the item.
	 * @param icon Codicon id.
	 * @param command Command run on click; omit for a disabled item.
	 * @param disabledHint Description and tooltip of a disabled item.
	 */
	constructor(label: string, icon: string, command?: string, disabledHint?: string) {
		super(label, vscode.TreeItemCollapsibleState.None);
		if (command) {
			this.command = { command, title: label };
			this.iconPath = new vscode.ThemeIcon(icon);
			this.contextValue = "enabled";
		} else {
			this.iconPath = new vscode.ThemeIcon(
				icon,
				new vscode.ThemeColor("disabledForeground"),
			);
			this.description = vscode.l10n.t("Coming soon");
			this.tooltip = disabledHint;
			this.contextValue = "disabled";
		}
	}
}

/** Provides the items of the sidebar menu. */
class MenuProvider implements vscode.TreeDataProvider<MenuItem> {
	getTreeItem(element: MenuItem): vscode.TreeItem {
		return element;
	}

	getChildren(): MenuItem[] {
		return [
			new MenuItem(vscode.l10n.t("Settings"), "gear", "rainSyntax.openSettings"),
			new MenuItem(
				vscode.l10n.t("Layout"),
				"layout",
				undefined,
				vscode.l10n.t("Planned feature, not available yet."),
			),
		];
	}
}

/**
 * Registers the sidebar menu.
 *
 * @param context Extension context.
 */
export function registerSidebar(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.window.createTreeView(MENU_VIEW_ID, {
			treeDataProvider: new MenuProvider(),
		}),
	);
}
