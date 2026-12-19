/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Formats Rainmeter INI files: trims keys and values, keeps comments untouched
 * and separates sections with one blank line. A comment placed right above a
 * section stays attached to it.
 *
 * @param text Content of the Rainmeter INI file.
 * @returns The formatted content.
 */
function formatRainmeterFile(text: string): string {
	const out: string[] = [];
	let blankPending = false;

	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim();

		if (line === "") {
			blankPending = out.length > 0;
			continue;
		}

		if (/^\[.*\]$/.test(line)) {
			// Move back over the comment block that belongs to this section.
			let start = out.length;
			while (start > 0 && out[start - 1].startsWith(";")) {
				start--;
			}
			if (start > 0 && out[start - 1] !== "") {
				out.splice(start, 0, "");
			}
			out.push(line);
			blankPending = false;
			continue;
		}

		if (blankPending && out[out.length - 1] !== "") {
			out.push("");
		}
		blankPending = false;

		if (line.startsWith(";")) {
			out.push(line);
			continue;
		}

		const pair = line.match(/^([^=]+)=(.*)$/);
		out.push(pair ? `${pair[1].trim()}=${pair[2].trim()}` : line);
	}

	return out.join("\n") + "\n";
}

export { formatRainmeterFile };
