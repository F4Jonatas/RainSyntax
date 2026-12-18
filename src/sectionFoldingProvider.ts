/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

import * as vscode from "vscode";

/**
 * Provides folding ranges for Rainmeter INI files
 * Detects sections [SectionName] and allows folding of their content
 */
class RainmeterFoldingProvider {
	provideFoldingRanges(document: vscode.TextDocument): vscode.FoldingRange[] {
		const foldingRanges: vscode.FoldingRange[] = [];
		const text = document.getText();
		const lines = text.split("\n");

		let currentSectionStart = -1;

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i].trim();

			// Check if this line is a section header [SectionName]
			if (this.isSectionHeader(line)) {
				// If we were already in a section, close the previous section
				if (currentSectionStart !== -1) {
					let endLine = i - 1;

					// Exclude trailing empty lines and comment lines
					while (endLine > currentSectionStart && this.isIgnorableLine(lines[endLine])) {
						endLine--;
					}

					if (endLine > currentSectionStart) {
						foldingRanges.push(new vscode.FoldingRange(
							currentSectionStart,
							endLine,
							vscode.FoldingRangeKind.Region,
						));
					}
				}

				// Start tracking this new section
				currentSectionStart = i;
			}
		}

		// Handle the last section if there is one
		if (currentSectionStart !== -1) {
			let endLine = lines.length - 1;

			// Exclude trailing empty lines and comment lines
			while (endLine > currentSectionStart && this.isIgnorableLine(lines[endLine])) {
				endLine--;
			}

			if (endLine > currentSectionStart) {
				foldingRanges.push(new vscode.FoldingRange(
					currentSectionStart,
					endLine,
					vscode.FoldingRangeKind.Region,
				));
			}
		}

		// Also handle region folding (;#region / ;#endregion)
		this.addRegionFolding(lines, foldingRanges);

		return foldingRanges;
	}

	/**
	 * Check if a line is a section header like [SectionName]
	 */
	isSectionHeader(line: string): boolean {
		return /^\s*\[[^\]]+\]\s*$/.test(line);
	}

	/**
	 * Check if a line is ignorable for folding (empty or comment)
	 */
	isIgnorableLine(line: string): boolean {
		const trimmed = line.trim();
		return trimmed === "" || /^\s*;/.test(trimmed);
	}

	/**
	 * Add folding for ;#region / ;#endregion comments
	 */
	addRegionFolding(lines: string[], foldingRanges: vscode.FoldingRange[]): void {
		const regionStack: number[] = [];

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i].trim();

			if (/^\s*;\s*#region\b/.test(line)) {
				regionStack.push(i);
			} else if (/^\s*;\s*#endregion\b/.test(line)) {
				if (regionStack.length > 0) {
					const startLine = regionStack.pop() as number;
					foldingRanges.push(new vscode.FoldingRange(
						startLine,
						i,
						vscode.FoldingRangeKind.Region,
					));
				}
			}
		}
	}
}

function createFoldingProvider(): vscode.FoldingRangeProvider {
	return new RainmeterFoldingProvider();
}

export { createFoldingProvider };
