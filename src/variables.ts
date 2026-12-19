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
 * Detection and resolution of Rainmeter variables (`#Name#`).
 *
 * User variables live in `[Variables]` sections of the current file, of files
 * pulled in with `@include`, or of other files of the same skin. Built-in
 * variables are resolved from the location of the file and from the settings.
 *
 * @file variables.ts
 * @module variables
 */

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as vscode from "vscode";
import { readSettings } from "./config";

/** Maximum nesting level when expanding variables inside values. */
const MAX_EXPAND_DEPTH = 10;

/** Maximum depth of `@include` chains. */
const MAX_INCLUDE_DEPTH = 16;

/** Limits of the scan for other files of the same skin. */
const SCAN_MAX_DEPTH = 5;
const SCAN_MAX_FILES = 300;
const SCAN_MAX_BYTES = 1024 * 1024;

/** How long (ms) the scan of other skin files is reused. */
const SCAN_TTL_MS = 5000;

/** Skin file extensions read by the scan. */
const SKIN_EXTENSIONS = new Set([".ini", ".inc", ".nek"]);

/** Reference to a variable found in a line of text. */
export interface VariableRef {
	/** Variable name, without the `#` delimiters and without escape asterisks. */
	name: string;
	/** Whether the reference uses the escaped form `#*Name*#`. */
	escaped: boolean;
	/** Range of the whole reference, delimiters included. */
	range: vscode.Range;
}

/** Definition of a user variable. */
export interface VariableDef {
	/** Variable name as written in the file. */
	name: string;
	/** Raw value as written in the file. */
	value: string;
	/** Absolute path of the file that defines the variable. */
	file: string;
	/** Zero-based line of the definition. */
	line: number;
	/** Zero-based column where the key starts. */
	character: number;
}

/** Values derived from the location of a file and from the settings. */
export interface SkinContext {
	/** Absolute path of the file being analysed. */
	filePath: string;
	/** Folder of the file, with trailing separator. */
	currentPath: string;
	/** Whether the file is inside the Skins folder. */
	insideSkins: boolean;
	skinsPath: string;
	/** Root config folder (first folder under Skins), with trailing separator. */
	rootConfigPath?: string;
	rootConfig?: string;
	/** Config name, e.g. `illustro\Clock`. */
	currentConfig?: string;
	resourcesPath?: string;
	programPath: string;
	programDrive: string;
	settingsPath: string;
	pluginsPath: string;
	addonsPath: string;
	/** Text editor from `Rainmeter.ini`, when set. */
	configEditor?: string;
}

/** Result of resolving a built-in variable. */
export interface BuiltinValue {
	/** Real value, when it can be computed outside Rainmeter. */
	value?: string;
	/** Explanation shown next to (or instead of) the value. */
	note?: string;
}

/** Variables visible from a document. */
export interface VariableIndex {
	context: SkinContext;
	/** Effective definition of each variable (last read wins), keyed by lowercase name. */
	effective: Map<string, VariableDef>;
	/** Every definition read through the document, in reading order. */
	all: Map<string, VariableDef[]>;
	/** Definitions found in other files of the skin that the document does not include. */
	elsewhere: Map<string, VariableDef[]>;
}

/** Parsed content of a skin file. */
interface ParsedFile {
	variables: VariableDef[];
	includes: { raw: string; line: number }[];
	/** Sequence of definitions and includes, in file order. */
	order: ({ kind: "var"; index: number } | { kind: "include"; index: number })[];
}

/** Ends of a path with a trailing separator. */
function withSep(value: string): string {
	return value.endsWith(path.sep) ? value : value + path.sep;
}

/** Case-insensitive comparison of paths, as Windows does. */
function samePath(a: string, b: string): boolean {
	return path.normalize(a).toLowerCase() === path.normalize(b).toLowerCase();
}

/** Whether `child` is `parent` or is inside it. */
function isInside(parent: string, child: string): boolean {
	const relative = path.relative(parent, child);
	return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

/**
 * Reads a text file the way Rainmeter does, including UTF-16 files.
 *
 * @param filePath Absolute path of the file.
 * @returns File text, or `undefined` when it cannot be read.
 */
function readTextFile(filePath: string): string | undefined {
	try {
		const stat = fs.statSync(filePath);
		if (!stat.isFile() || stat.size > SCAN_MAX_BYTES) {
			return undefined;
		}
		const buffer = fs.readFileSync(filePath);
		if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
			return buffer.subarray(2).toString("utf16le");
		}
		if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
			return buffer.subarray(3).toString("utf8");
		}
		return buffer.toString("utf8");
	} catch {
		return undefined;
	}
}

/**
 * Gets the text of a file, preferring the unsaved content of an open editor.
 *
 * @param filePath Absolute path of the file.
 * @returns File text, or `undefined` when it cannot be read.
 */
function getFileText(filePath: string): string | undefined {
	const open = vscode.workspace.textDocuments.find(
		(doc) => doc.uri.scheme === "file" && samePath(doc.uri.fsPath, filePath),
	);
	return open ? open.getText() : readTextFile(filePath);
}

/**
 * Reads the `[Rainmeter]` section of Rainmeter.ini.
 *
 * @param settingsPath Folder that holds Rainmeter.ini.
 * @returns Option map with lowercase keys.
 */
function readRainmeterIni(settingsPath: string): Map<string, string> {
	const options = new Map<string, string>();
	const text = readTextFile(path.join(settingsPath, "Rainmeter.ini"));
	if (text === undefined) {
		return options;
	}
	let inSection = false;
	for (const rawLine of text.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (line.startsWith("[")) {
			inSection = line.toLowerCase() === "[rainmeter]";
		} else if (inSection) {
			const eq = line.indexOf("=");
			if (eq > 0) {
				options.set(line.slice(0, eq).trim().toLowerCase(), line.slice(eq + 1).trim());
			}
		}
	}
	return options;
}

/**
 * Builds the values that depend on where a file is.
 *
 * @param filePath Absolute path of the file.
 * @returns The context of the file.
 */
export function getSkinContext(filePath: string): SkinContext {
	const settings = readSettings();
	const programPath = withSep(path.dirname(settings.rainmeterPath));
	const portable = fs.existsSync(path.join(programPath, "Rainmeter.ini"));
	const appData = process.env.APPDATA ?? path.join(os.homedir(), "AppData", "Roaming");
	const settingsPath = portable ? programPath : withSep(path.join(appData, "Rainmeter"));
	const ini = readRainmeterIni(settingsPath);

	const candidates: string[] = [];
	const iniSkinPath = ini.get("skinpath");
	if (iniSkinPath) {
		candidates.push(iniSkinPath);
	}
	const parts = path.dirname(filePath).split(path.sep);
	const skinsIndex = parts.findIndex((part) => part.toLowerCase() === "skins");
	if (skinsIndex >= 0) {
		candidates.push(parts.slice(0, skinsIndex + 1).join(path.sep));
	}
	const containing = candidates.find((candidate) => isInside(candidate, filePath));
	const skinsPath = withSep(
		containing ?? iniSkinPath ?? path.join(os.homedir(), "Documents", "Rainmeter", "Skins"),
	);

	const currentPath = withSep(path.dirname(filePath));
	const insideSkins = containing !== undefined;
	let rootConfig: string | undefined;
	let currentConfig: string | undefined;
	if (insideSkins) {
		const relative = path.relative(skinsPath, path.dirname(filePath));
		currentConfig = relative;
		rootConfig = relative.split(path.sep)[0] || undefined;
	}
	const rootConfigPath = rootConfig ? withSep(path.join(skinsPath, rootConfig)) : undefined;

	const root = path.parse(programPath).root;
	const programDrive = /^[A-Za-z]:\\?$/.test(root) ? root.slice(0, 2) : root;

	return {
		filePath,
		currentPath,
		insideSkins,
		skinsPath,
		rootConfigPath,
		rootConfig,
		currentConfig,
		resourcesPath: rootConfigPath
			? path.join(rootConfigPath, "@Resources") + path.sep
			: undefined,
		programPath,
		programDrive,
		settingsPath,
		pluginsPath: path.join(programPath, "Plugins") + path.sep,
		addonsPath: path.join(settingsPath, "Addons") + path.sep,
		configEditor: ini.get("configeditor"),
	};
}

/**
 * Resolves a built-in variable to its real value.
 *
 * @param name Variable name, without `#`.
 * @param context Context of the file.
 * @param section Section where the variable is used, for `CURRENTSECTION`.
 * @returns The value, or a note when the value is only known to Rainmeter at runtime.
 */
export function resolveBuiltin(
	name: string,
	context: SkinContext,
	section?: string,
): BuiltinValue | undefined {
	const outside = vscode.l10n.t("The file is outside the Rainmeter Skins folder.");
	switch (name.toUpperCase()) {
		case "@":
			return context.resourcesPath ? { value: context.resourcesPath } : { note: outside };
		case "CURRENTPATH":
			return { value: context.currentPath };
		case "CURRENTFILE":
			return /\.ini$/i.test(context.filePath)
				? { value: path.basename(context.filePath) }
				: {
					value: path.basename(context.filePath),
					note: vscode.l10n.t(
						"In an included file this is the name of the skin file that includes it.",
					),
				};
		case "ROOTCONFIGPATH":
			return context.rootConfigPath ? { value: context.rootConfigPath } : { note: outside };
		case "ROOTCONFIG":
			return context.rootConfig ? { value: context.rootConfig } : { note: outside };
		case "CURRENTCONFIG":
			return context.currentConfig !== undefined
				? { value: context.currentConfig }
				: { note: outside };
		case "SKINSPATH":
			return { value: context.skinsPath };
		case "SETTINGSPATH":
			return { value: context.settingsPath };
		case "PROGRAMPATH":
			return { value: context.programPath };
		case "PROGRAMDRIVE":
			return { value: context.programDrive };
		case "PLUGINSPATH":
			return { value: context.pluginsPath };
		case "ADDONSPATH":
			return { value: context.addonsPath };
		case "CONFIGEDITOR":
			return context.configEditor
				? { value: context.configEditor }
				: {
					note: vscode.l10n.t(
						"Not set in Rainmeter.ini: Rainmeter uses the editor associated with .ini files (Notepad by default).",
					),
				};
		case "CRLF":
			return { value: "\\n", note: vscode.l10n.t("A line break in String meters.") };
		case "CURRENTSECTION":
			return section
				? { value: section }
				: { note: vscode.l10n.t("The file has no section at this position.") };
		default:
			if (/^[PV]?(WORKAREA|SCREENAREA)(X|Y|WIDTH|HEIGHT)(@\d+)?$/i.test(name)) {
				return {
					note: vscode.l10n.t(
						"Depends on the monitor and is resolved by Rainmeter when the skin loads. Deprecated: prefer the [$Display...] variables.",
					),
				};
			}
			return undefined;
	}
}

/**
 * Finds the variable reference under a position.
 *
 * @param lineText Text of the line.
 * @param line Zero-based line number.
 * @param character Zero-based column.
 * @returns The reference, or `undefined` when the position is not on a variable.
 */
export function findVariableRef(
	lineText: string,
	line: number,
	character: number,
): VariableRef | undefined {
	const pattern = /#(\*?)([^#\s\[\]=;*]+)(\*?)#/g;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(lineText)) !== null) {
		const start = match.index;
		const end = start + match[0].length;
		if (character >= start && character <= end) {
			return {
				name: match[2],
				escaped: match[1] === "*",
				range: new vscode.Range(line, start, line, end),
			};
		}
	}
	return undefined;
}

/**
 * Parses the variables and `@include` lines of a skin file.
 *
 * @param text File text.
 * @param filePath Absolute path of the file.
 * @returns Parsed content.
 */
function parseSkinText(text: string, filePath: string): ParsedFile {
	const parsed: ParsedFile = { variables: [], includes: [], order: [] };
	let inVariables = false;
	const lines = text.split(/\r?\n/);
	for (let index = 0; index < lines.length; index++) {
		const raw = lines[index];
		const trimmed = raw.trim();
		if (trimmed === "" || trimmed.startsWith(";")) {
			continue;
		}
		if (trimmed.startsWith("[")) {
			inVariables = trimmed.toLowerCase().startsWith("[variables]");
			continue;
		}
		const eq = trimmed.indexOf("=");
		if (eq <= 0) {
			continue;
		}
		const key = trimmed.slice(0, eq).trim();
		const value = trimmed.slice(eq + 1).trim();
		if (/^@include/i.test(key)) {
			parsed.includes.push({ raw: value, line: index });
			parsed.order.push({ kind: "include", index: parsed.includes.length - 1 });
		} else if (inVariables) {
			parsed.variables.push({
				name: key,
				value,
				file: filePath,
				line: index,
				character: Math.max(0, raw.indexOf(key)),
			});
			parsed.order.push({ kind: "var", index: parsed.variables.length - 1 });
		}
	}
	return parsed;
}

/**
 * Replaces `#Name#` references with their values.
 *
 * @param text Text with references.
 * @param context Context used for built-in variables.
 * @param lookup Finds the raw value of a user variable.
 * @param depth Current nesting level.
 * @returns The expanded text; unknown references are kept as written.
 */
function expandText(
	text: string,
	context: SkinContext,
	lookup: (name: string) => string | undefined,
	depth = 0,
): string {
	if (depth >= MAX_EXPAND_DEPTH) {
		return text;
	}
	return text.replace(/#(\*?)([^#\s\[\]=;*]+)(\*?)#/g, (whole, _open, name: string) => {
		const user = lookup(name);
		if (user !== undefined) {
			return expandText(user, context, lookup, depth + 1);
		}
		const builtin = resolveBuiltin(name, context);
		return builtin?.value ?? whole;
	});
}

/**
 * Resolves the path written in an `@include` line.
 *
 * @param raw Text after the `=`.
 * @param includingFile File that holds the line.
 * @param context Context of the analysed document.
 * @param lookup Finds the raw value of a user variable.
 * @returns Absolute path, and the references that could not be resolved.
 */
export function resolveIncludePath(
	raw: string,
	includingFile: string,
	context: SkinContext,
	lookup: (name: string) => string | undefined,
): { path: string; unresolved: string[] } {
	const cleaned = raw.trim().replace(/"/g, "");
	const expanded = expandText(cleaned, context, lookup);
	const unresolved = expanded.match(/#\*?[^#\s\[\]=;*]+\*?#/g) ?? [];
	const base = path.dirname(includingFile);
	const resolved = path.isAbsolute(expanded) ? expanded : path.resolve(base, expanded);
	return { path: resolved, unresolved };
}

/** Pushes a definition into a map of lists. */
function addDef(target: Map<string, VariableDef[]>, def: VariableDef): void {
	const key = def.name.toLowerCase();
	const list = target.get(key);
	if (list) {
		list.push(def);
	} else {
		target.set(key, [def]);
	}
}

/** Cache of the scan of other skin files, keyed by folder. */
const scanCache = new Map<string, { time: number; defs: VariableDef[]; files: string[] }>();

/**
 * Collects the files of a skin folder.
 *
 * @param folder Folder to walk.
 * @param depth Current depth.
 * @param out Accumulator.
 */
function walkSkinFiles(folder: string, depth: number, out: string[]): void {
	if (depth > SCAN_MAX_DEPTH || out.length >= SCAN_MAX_FILES) {
		return;
	}
	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(folder, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		if (out.length >= SCAN_MAX_FILES) {
			return;
		}
		const full = path.join(folder, entry.name);
		if (entry.isDirectory()) {
			if (entry.name !== "node_modules" && !entry.name.startsWith(".")) {
				walkSkinFiles(full, depth + 1, out);
			}
		} else if (SKIN_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
			out.push(full);
		}
	}
}

/**
 * Reads the `[Variables]` of every file of the skin folder.
 *
 * @param folder Root config folder, or the folder of the file.
 * @returns Definitions found, in no particular order.
 */
function scanSkinFolder(folder: string): { defs: VariableDef[]; files: string[] } {
	const cached = scanCache.get(folder);
	if (cached && Date.now() - cached.time < SCAN_TTL_MS) {
		return cached;
	}
	const files: string[] = [];
	walkSkinFiles(folder, 0, files);
	const defs: VariableDef[] = [];
	for (const file of files) {
		const text = readTextFile(file);
		if (text !== undefined) {
			defs.push(...parseSkinText(text, file).variables);
		}
	}
	const entry = { time: Date.now(), defs, files };
	scanCache.set(folder, entry);
	return entry;
}

/**
 * Builds the variables visible from a document.
 *
 * @param document Document being analysed.
 * @returns The index of variables.
 */
export function buildVariableIndex(document: vscode.TextDocument): VariableIndex {
	const context = getSkinContext(document.uri.fsPath);
	const effective = new Map<string, VariableDef>();
	const all = new Map<string, VariableDef[]>();
	const visited = new Set<string>();

	const lookup = (name: string): string | undefined => effective.get(name.toLowerCase())?.value;

	const readFile = (filePath: string, depth: number): void => {
		const key = path.normalize(filePath).toLowerCase();
		if (visited.has(key) || depth > MAX_INCLUDE_DEPTH) {
			return;
		}
		visited.add(key);
		const isCurrent = samePath(filePath, document.uri.fsPath);
		const text = isCurrent ? document.getText() : getFileText(filePath);
		if (text === undefined) {
			return;
		}
		const parsed = parseSkinText(text, filePath);
		for (const item of parsed.order) {
			if (item.kind === "var") {
				const def = parsed.variables[item.index];
				effective.set(def.name.toLowerCase(), def);
				addDef(all, def);
			} else {
				const include = parsed.includes[item.index];
				const target = resolveIncludePath(include.raw, filePath, context, lookup);
				if (target.unresolved.length === 0) {
					readFile(target.path, depth + 1);
				}
			}
		}
	};
	readFile(document.uri.fsPath, 0);

	const elsewhere = new Map<string, VariableDef[]>();
	const scanFolder = context.rootConfigPath ?? context.currentPath;
	for (const def of scanSkinFolder(scanFolder).defs) {
		if (!visited.has(path.normalize(def.file).toLowerCase())) {
			addDef(elsewhere, def);
		}
	}

	return { context, effective, all, elsewhere };
}

/**
 * Expands the variables inside a value of the index.
 *
 * @param value Raw value.
 * @param index Index of variables.
 * @returns The value with references replaced.
 */
export function expandValue(value: string, index: VariableIndex): string {
	return expandText(
		value,
		index.context,
		(name) => index.effective.get(name.toLowerCase())?.value,
	);
}

/**
 * Gets the name of the section that holds a line.
 *
 * @param document Document to read.
 * @param line Zero-based line number.
 * @returns Section name without brackets, or `undefined` before the first section.
 */
export function sectionAt(document: vscode.TextDocument, line: number): string | undefined {
	for (let current = line; current >= 0; current--) {
		const match = document.lineAt(current).text.match(/^\s*\[([^\]]+)\]/);
		if (match) {
			return match[1];
		}
	}
	return undefined;
}

/**
 * Builds a link that opens a definition in the editor.
 *
 * @param def Definition to link.
 * @returns Markdown link text.
 */
function definitionLink(def: VariableDef): string {
	const uri = vscode.Uri.file(def.file).with({ fragment: `L${def.line + 1}` });
	return `[${path.basename(def.file)}:${def.line + 1}](${uri.toString()})`;
}

/**
 * Wraps text in an inline code span, choosing a fence that the text cannot close.
 *
 * @param text Text to wrap.
 * @returns Markdown inline code.
 */
function inlineCode(text: string): string {
	const runs = text.match(/`+/g) ?? [];
	const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
	const fence = "`".repeat(longest + 1);
	const pad = text.startsWith("`") || text.endsWith("`") ? " " : "";
	return `${fence}${pad}${text}${pad}${fence}`;
}

/**
 * Returns the kind of filesystem entry an absolute path points to.
 *
 * @param value Candidate path, optionally quoted.
 * @returns The cleaned path and its kind, or `undefined` when it is not an existing absolute path.
 */
function existingPath(value: string): { path: string; directory: boolean } | undefined {
	const cleaned = value.trim().replace(/^"(.*)"$/, "$1");
	if (cleaned === "" || cleaned.includes("#") || !path.isAbsolute(cleaned)) {
		return undefined;
	}
	try {
		return { path: cleaned, directory: fs.statSync(cleaned).isDirectory() };
	} catch {
		return undefined;
	}
}

/**
 * Appends a variable value as plain inline code instead of highlighted syntax.
 *
 * Existing files become links that open them, existing folders become links
 * that reveal them in the file manager.
 *
 * @param md Markdown string to append to.
 * @param value Value to show.
 * @returns The same markdown string.
 */
export function appendValue(md: vscode.MarkdownString, value: string): vscode.MarkdownString {
	if (value === "") {
		return md.appendMarkdown(`*${vscode.l10n.t("(empty)")}*\n\n`);
	}
	const target = existingPath(value);
	if (!target) {
		return md.appendMarkdown(`${inlineCode(value)}\n\n`);
	}
	const uri = vscode.Uri.file(target.path);
	if (target.directory) {
		const args = encodeURIComponent(JSON.stringify([uri]));
		md.isTrusted = { enabledCommands: ["revealFileInOS"] };
		return md.appendMarkdown(`[${inlineCode(value)}](command:revealFileInOS?${args})\n\n`);
	}
	return md.appendMarkdown(`[${inlineCode(value)}](${uri.toString()})\n\n`);
}

/**
 * Builds the hover of a variable reference.
 *
 * @param document Document under the cursor.
 * @param position Position under the cursor.
 * @param describeBuiltin Gives the documentation text of a built-in variable.
 * @returns The hover, or `undefined` when the position is not on a variable.
 */
export function provideVariableHover(
	document: vscode.TextDocument,
	position: vscode.Position,
	describeBuiltin: (name: string) => string | undefined,
): vscode.Hover | undefined {
	const ref = findVariableRef(
		document.lineAt(position.line).text,
		position.line,
		position.character,
	);
	if (!ref) {
		return undefined;
	}
	const index = buildVariableIndex(document);
	const key = ref.name.toLowerCase();
	const md = new vscode.MarkdownString();
	md.supportHtml = false;

	const effective = index.effective.get(key);
	if (effective) {
		const expanded = expandValue(effective.value, index);
		md.appendMarkdown(`**#${effective.name}#** — ${definitionLink(effective)}\n\n`);
		md.appendMarkdown(vscode.l10n.t("Value:") + "\n\n");
		appendValue(md, effective.value);
		if (expanded !== effective.value) {
			md.appendMarkdown(vscode.l10n.t("Resolved:") + "\n\n");
			appendValue(md, expanded);
		}
		const others = (index.all.get(key) ?? []).filter((def) => def !== effective);
		if (others.length > 0) {
			md.appendMarkdown(
				vscode.l10n.t("Also defined in: {0}", others.map(definitionLink).join(", ")),
			);
		}
		if (ref.escaped) {
			md.appendMarkdown("\n\n" + vscode.l10n.t("Escaped form: the value is not expanded."));
		}
		return new vscode.Hover(md, ref.range);
	}

	const builtin = resolveBuiltin(ref.name, index.context, sectionAt(document, position.line));
	if (builtin) {
		md.appendMarkdown(`**#${ref.name.toUpperCase()}#**\n\n`);
		const description = describeBuiltin(ref.name);
		if (description) {
			md.appendMarkdown(description + "\n\n");
		}
		if (builtin.value !== undefined) {
			md.appendMarkdown(vscode.l10n.t("Result:") + "\n\n");
			appendValue(md, builtin.value);
		}
		if (builtin.note) {
			md.appendMarkdown(builtin.note);
		}
		return new vscode.Hover(md, ref.range);
	}

	const elsewhere = index.elsewhere.get(key);
	const knownBuiltin = elsewhere ? undefined : describeBuiltin(ref.name);
	if (knownBuiltin) {
		md.appendMarkdown(`**#${ref.name.toUpperCase()}#**\n\n${knownBuiltin}\n\n`);
		md.appendMarkdown(vscode.l10n.t("The value is only known to Rainmeter at runtime."));
		return new vscode.Hover(md, ref.range);
	}
	if (elsewhere) {
		md.appendMarkdown(`**#${elsewhere[0].name}#**\n\n`);
		md.appendMarkdown(
			vscode.l10n.t(
				"Defined in other files of this skin that are not included by this file: {0}",
				elsewhere.map(definitionLink).join(", "),
			),
		);
		return new vscode.Hover(md, ref.range);
	}

	return new vscode.Hover(
		vscode.l10n.t(
			"Unknown placeholder: {0}. Make sure it's defined in your variables or settings.",
			`#${ref.name}#`,
		),
		ref.range,
	);
}

/**
 * Finds where the variable or the included file under a position is defined.
 *
 * @param document Document under the cursor.
 * @param position Position under the cursor.
 * @returns Locations to jump to, or `undefined` when there is nothing to open.
 */
export function provideVariableDefinition(
	document: vscode.TextDocument,
	position: vscode.Position,
): vscode.Location[] | undefined {
	const lineText = document.lineAt(position.line).text;
	const toLocation = (def: VariableDef): vscode.Location =>
		new vscode.Location(
			vscode.Uri.file(def.file),
			new vscode.Range(def.line, def.character, def.line, def.character + def.name.length),
		);

	const ref = findVariableRef(lineText, position.line, position.character);
	if (ref) {
		const index = buildVariableIndex(document);
		const key = ref.name.toLowerCase();
		const effective = index.effective.get(key);
		if (effective) {
			const all = index.all.get(key) ?? [effective];
			return (all.length > 1 ? all : [effective]).map(toLocation);
		}
		const elsewhere = index.elsewhere.get(key);
		if (elsewhere) {
			return elsewhere.map(toLocation);
		}
	}

	const include = lineText.match(/^\s*@include\w*\s*=\s*(.*)$/i);
	if (include) {
		const index = buildVariableIndex(document);
		const lookup = (name: string): string | undefined =>
			index.effective.get(name.toLowerCase())?.value;
		const target = resolveIncludePath(include[1], document.uri.fsPath, index.context, lookup);
		if (target.unresolved.length === 0 && fs.existsSync(target.path)) {
			return [new vscode.Location(vscode.Uri.file(target.path), new vscode.Position(0, 0))];
		}
	}
	return undefined;
}

/** Built-in variables offered by the completion, besides the user variables. */
const BUILTIN_COMPLETIONS = [
	"@",
	"CURRENTPATH",
	"CURRENTFILE",
	"ROOTCONFIGPATH",
	"ROOTCONFIG",
	"CURRENTCONFIG",
	"SKINSPATH",
	"SETTINGSPATH",
	"PROGRAMPATH",
	"PROGRAMDRIVE",
	"PLUGINSPATH",
	"ADDONSPATH",
	"CONFIGEDITOR",
	"CRLF",
	"CURRENTSECTION",
	"CURRENTCONFIGX",
	"CURRENTCONFIGY",
	"CURRENTCONFIGWIDTH",
	"CURRENTCONFIGHEIGHT",
	"WORKAREAX",
	"WORKAREAY",
	"WORKAREAWIDTH",
	"WORKAREAHEIGHT",
	"SCREENAREAX",
	"SCREENAREAY",
	"SCREENAREAWIDTH",
	"SCREENAREAHEIGHT",
];

/**
 * Offers the variables that can be inserted at the cursor after a `#`.
 *
 * @param document Document being edited.
 * @param position Cursor position.
 * @param describeBuiltin Gives the documentation text of a built-in variable.
 * @returns Completion items, or `undefined` when the cursor is not inside a `#...` reference.
 */
export function provideVariableCompletions(
	document: vscode.TextDocument,
	position: vscode.Position,
	describeBuiltin: (name: string) => string | undefined,
): vscode.CompletionItem[] | undefined {
	const lineText = document.lineAt(position.line).text;
	const prefix = lineText.slice(0, position.character);
	const eq = prefix.indexOf("=");
	if (eq < 0) {
		return undefined;
	}
	// Complete references are removed so that a closing `#` is not taken for an opening one.
	const open = prefix
		.slice(eq + 1)
		.replace(/#(\*?)([^#\s\[\]=;*]+)(\*?)#/g, (whole) => " ".repeat(whole.length));
	const match = open.match(/#(\*?)([^#\s\[\]=;*]*)$/);
	if (!match) {
		return undefined;
	}
	const partial = match[2];
	const start = position.character - partial.length;
	const range = new vscode.Range(position.line, start, position.line, position.character);
	const closes = lineText.charAt(position.character) === "#";
	const index = buildVariableIndex(document);

	const items: vscode.CompletionItem[] = [];
	const seen = new Set<string>();
	const add = (item: vscode.CompletionItem, key: string): void => {
		item.range = range;
		item.insertText = closes ? key : `${key}#`;
		item.filterText = key;
		seen.add(key.toLowerCase());
		items.push(item);
	};

	const section = sectionAt(document, position.line);
	for (const def of index.effective.values()) {
		const item = new vscode.CompletionItem(def.name, vscode.CompletionItemKind.Variable);
		item.detail = `${path.basename(def.file)}:${def.line + 1}`;
		item.documentation = appendValue(
			new vscode.MarkdownString(),
			expandValue(def.value, index),
		);
		item.sortText = `0${def.name}`;
		add(item, def.name);
	}
	for (const [lower, defs] of index.elsewhere) {
		if (!seen.has(lower)) {
			const def = defs[0];
			const item = new vscode.CompletionItem(def.name, vscode.CompletionItemKind.Variable);
			item.detail = vscode.l10n.t("Other skin file: {0}", path.basename(def.file));
			item.documentation = appendValue(new vscode.MarkdownString(), def.value);
			item.sortText = `1${def.name}`;
			add(item, def.name);
		}
	}
	for (const name of BUILTIN_COMPLETIONS) {
		if (seen.has(name.toLowerCase())) {
			continue;
		}
		const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Constant);
		const builtin = resolveBuiltin(name, index.context, section);
		item.detail = builtin?.value ?? vscode.l10n.t("Resolved by Rainmeter at runtime");
		const description = describeBuiltin(name);
		if (description) {
			item.documentation = new vscode.MarkdownString(description);
		}
		item.sortText = `2${name}`;
		add(item, name);
	}
	return items;
}

/** A built-in variable with its real value. */
export interface BuiltinEntry {
	name: string;
	value?: string;
	note?: string;
}

/**
 * Lists the built-in variables with the value they have for a document.
 *
 * @param context Context of the document.
 * @param section Section where the cursor is, for `CURRENTSECTION`.
 * @returns One entry per built-in variable.
 */
export function listBuiltinVariables(context: SkinContext, section?: string): BuiltinEntry[] {
	return BUILTIN_COMPLETIONS.map((name) => ({ name, ...resolveBuiltin(name, context, section) }));
}
