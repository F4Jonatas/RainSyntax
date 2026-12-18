/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Formats Rainmeter INI files by aligning keys, fixing indentation, and organizing sections.
 * Ensures sections are preserved and no extra newlines are added.
 * @param text - The content of the Rainmeter INI file.
 * @returns - The formatted content.
 */
function formatRainmeterFile(text: string): string {
	const lines = text.split("\n");
	const formattedLines: string[] = [];
	let currentSection: string | null = null;

	for (let line of lines) {
		line = line.trim(); // Remove leading and trailing whitespaces

		// Ignore completely empty lines
		if (line === "") {
			continue;
		}

		// Check if the line is a section (e.g., [SectionName])
		const sectionMatch = line.match(/^\[.*\]$/);
		if (sectionMatch) {
			currentSection = line;
			if (
				formattedLines.length > 0
				&& !formattedLines[formattedLines.length - 1].endsWith("\n")
			) {
				formattedLines.push(""); // Add a blank line between sections
			}
			formattedLines.push(currentSection); // Add section name
			continue;
		}

		// Process key-value pairs (e.g., Key=Value)
		const keyValueMatch = line.match(/^([^=]+)=(.*)$/);
		if (keyValueMatch) {
			const key = keyValueMatch[1].trim();
			const value = keyValueMatch[2].trim();
			formattedLines.push(`${key}=${value}`); // Add key-value pair without extra spaces
			continue;
		}

		// Push comments or invalid lines as-is
		formattedLines.push(line);
	}

	// Join the formatted lines and return the result
	return formattedLines.join("\n").trim() + "\n";
}

export { formatRainmeterFile };
