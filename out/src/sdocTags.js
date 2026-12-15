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
 * SDoc (Skin Documentation) tag definitions and hover support.
 *
 * SDoc is a comment convention for Rainmeter skins. Every tag lives inside a
 * regular `;` comment, so it never changes how Rainmeter parses a skin.
 *
 * @file sdocTags.js
 * @module sdocTags
 */

const vscode = require("vscode");

/**
 * Matches a `;` comment line that starts with an SDoc tag.
 * Group 1 is the comment prefix, group 2 is the tag (with "@").
 * @type {RegExp}
 */
const TAG_LINE = /^(\s*;\s*)(@[A-Za-z]+)/;

/**
 * Description of one tag in one scope.
 * @typedef {Object} TagInfo
 * @property {string} syntax Usage syntax shown in the tooltip.
 * @property {boolean} required Whether the tag is required in its scope.
 * @property {string} text Short description (Portuguese).
 * @property {string} [values] Accepted values, when the tag has an enum.
 * @property {string} [example] One-line example.
 */

/**
 * Tag table. Keys are tag names without "@"; each value maps a scope
 * ("file", "section" or "option") to the tag description in that scope.
 * The same tag can mean different things in different scopes.
 * @type {Object<string, Object<string, TagInfo>>}
 */
const SDOC_TAGS = {
	file: {
		file: {
			syntax: "; @file NomeDoArquivo.ini",
			required: false,
			text:
				"Inicia o bloco de metadados do arquivo. Fica no topo do `.ini`.",
			example: "; @file waves.ini",
		},
	},
	version: {
		file: {
			syntax: "; @version x.y",
			required: false,
			text: "Versão do arquivo.",
			example: "; @version 1.1",
		},
	},
	author: {
		file: {
			syntax: "; @author Nome",
			required: false,
			text: "Autor do arquivo.",
			example: "; @author F4Jonatas",
		},
	},
	license: {
		file: {
			syntax: "; @license Licença",
			required: false,
			text: "Licença do arquivo.",
			example: "; @license GPL v2.0",
		},
	},
	section: {
		section: {
			syntax: "; @section NomeDaSecao",
			required: true,
			text:
				"Inicia o bloco de documentação de uma seção. O valor é o nome exato da seção, sem colchetes, e deve bater com o `[Cabeçalho]` que vem abaixo.",
			example: "; @section measureAudio",
		},
	},
	brief: {
		section: {
			syntax: "; @brief Texto curto.",
			required: true,
			text:
				"Resumo de uma linha, de preferência uma frase, terminada em ponto. Não duplique o `@description`.",
			example: "; @brief Measure pai que captura o áudio de saída.",
		},
		file: {
			syntax: "; @brief Texto curto.",
			required: false,
			text: "Resumo de uma linha do arquivo.",
		},
	},
	description: {
		section: {
			syntax: "; @description Texto livre",
			required: false,
			text:
				"Explicação detalhada da seção: papel no skin, ligações com outras seções, decisões de design e limitações. Pode ocupar várias linhas `;`.",
		},
		option: {
			syntax: "; @description Texto",
			required: true,
			text:
				"Explica o que a opção faz **neste skin** e como usá-la. Não copie a documentação oficial do Rainmeter.",
		},
	},
	kind: {
		section: {
			syntax: "; @kind Meter | Measure | Plugin | System | Variables | Group",
			required: false,
			text:
				"Classifica a seção em uma categoria de primeiro nível. `System` = `[Rainmeter]`/`[Metadata]`; `Variables` = `[Variables]`; `Group` = seção sintética que agrupa outras.",
			values: "Meter, Measure, Plugin, System, Variables, Group",
			example: "; @kind Measure",
		},
	},
	subkind: {
		section: {
			syntax: "; @subkind Tipo",
			required: false,
			text:
				"Tipo específico dentro do `@kind` (tipo de meter ou valor de `Measure=`). Use o nome exato.",
			example: "; @subkind Shape",
		},
	},
	role: {
		section: {
			syntax: "; @role Papel",
			required: false,
			text:
				"Papel da seção no fluxo de dados do skin. Não é um enum fechado. Sugestões: Produtor, Consumidor, Engine, Visual, Controlador, Container.",
			example: "; @role Produtor (fonte de dados para measures filhas)",
		},
	},
	parent: {
		section: {
			syntax: "; @parent NomeDaSecaoPai",
			required: false,
			text:
				"Documenta a relação `Parent=` (apenas em measures filhas). Sem colchetes; deve bater com o valor de `Parent=`.",
			example: "; @parent measureAudio",
		},
	},
	children: {
		section: {
			syntax: "; @children nome1, nome2",
			required: false,
			text:
				"Inverso de `@parent`: lista as seções que dependem desta, separadas por vírgula e sem colchetes.",
			example: "; @children band1, band2, band3",
		},
	},
	container: {
		section: {
			syntax: "; @container NomeDoContainer",
			required: false,
			text:
				"Documenta a relação `Container=` (apenas em meters). Sem colchetes; deve bater com o valor de `Container=`.",
			example: "; @container image-container",
		},
	},
	depends: {
		section: {
			syntax: "; @depends nome1, #VARIAVEL#",
			required: false,
			text:
				"O que precisa existir antes desta seção funcionar: seções (sem colchetes) e/ou variáveis (`#Nome#`). Inclui dependências indiretas, ao contrário de `@parent`.",
			example: "; @depends measureAudio, #CENTER_Y#",
		},
	},
	provides: {
		section: {
			syntax: "; @provides Texto",
			required: false,
			text:
				"O que esta seção expõe para as outras: valor/banda (measure), visual (meter) ou recorte (container).",
			example: "; @provides FFT e níveis por banda",
		},
	},
	update: {
		section: {
			syntax: "; @update Texto",
			required: false,
			text:
				"Como `Update`/`UpdateDivider` afeta a seção. Recomendada quando `UpdateDivider` não é `1` (ex.: `-1`, controlado por bang).",
			example: "; @update UpdateDivider=-1 (redesenho via Lua)",
		},
	},
	related: {
		section: {
			syntax: "; @related nome1, nome2",
			required: false,
			text:
				"Seções relacionadas (irmãs, opostas, alternativas). Navegação cruzada, sem hierarquia.",
			example: "; @related band2, band3",
		},
	},
	since: {
		section: {
			syntax: "; @since versão",
			required: false,
			text:
				"Versão da skin em que a seção foi introduzida. Deve ser menor ou igual a `[Metadata] Version=`.",
			example: "; @since 1.1",
		},
	},
	deprecated: {
		section: {
			syntax: "; @deprecated Motivo e alternativa",
			required: false,
			text:
				"Marca a seção como obsoleta. Informe o motivo e a alternativa recomendada.",
			example: "; @deprecated Use [bandN]; será removida em 2.0.",
		},
		option: {
			syntax: "; @deprecated Motivo e alternativa",
			required: false,
			text:
				"Marca a opção como obsoleta. Informe o motivo e a alternativa recomendada.",
			example: "; @deprecated Substituída por FftSize.",
		},
	},
	todo: {
		section: {
			syntax: "; @todo Pendência",
			required: false,
			text:
				"Dívida técnica, melhoria futura ou bug conhecido. Pode haver vários, um por linha.",
			example: "; @todo Tornar FFTSize configurável em runtime.",
		},
		file: {
			syntax: "; @todo Pendência",
			required: false,
			text: "Pendência global do arquivo.",
		},
		option: {
			syntax: "; @todo Pendência",
			required: false,
			text: "Pendência desta opção.",
		},
	},
	example: {
		section: {
			syntax: "; @example Texto ou snippet",
			required: false,
			text:
				"Exemplo mínimo de uso isolado da seção. Para várias linhas, use linhas `;` consecutivas alinhadas.",
			example: "; @example [band1] Parent=measureAudio",
		},
		option: {
			syntax: "; @example Key=Value",
			required: false,
			text:
				"Exemplo de uso da opção. Útil quando ela aceita vários formatos ou valores especiais.",
			example: "; @example FftSize=4096",
		},
	},
	see: {
		section: {
			syntax: "; @see URI ou [secao]",
			required: false,
			text:
				"Link para a documentação oficial do Rainmeter ou referência interna (`[secao]`). Pode haver vários, um por linha.",
			example:
				"; @see https://docs.rainmeter.net/manual/measures/audiolevel/",
		},
		option: {
			syntax: "; @see URI",
			required: false,
			text:
				"Link para a documentação oficial desta opção. Prefira âncoras específicas (`#FftSize`).",
		},
		file: {
			syntax: "; @see URI ou arquivo",
			required: false,
			text: "Link ou arquivo relacionado.",
		},
	},
	option: {
		option: {
			syntax: "; @option NomeDaOpcao",
			required: true,
			text:
				"Inicia o bloco de documentação de uma opção. O valor é o nome exato da chave, sem `=`. Aceita intervalo (`Shape3..Shape22`).",
			example: "; @option FftSize",
		},
	},
	type: {
		option: {
			syntax: "; @type tipo [(detalhe)]",
			required: false,
			text:
				"Tipo de dado esperado pela opção. Aceita detalhe entre parênteses.",
			values:
				"string, number, formula, path, color, boolean, action, regex",
			example: "; @type number (potência de 2)",
		},
	},
	default: {
		option: {
			syntax: "; @default Valor",
			required: false,
			text:
				"Valor padrão **do Rainmeter** quando a opção é omitida (não o valor usado no seu skin). Não use em variáveis.",
			example: "; @default 4096",
		},
	},
};

/**
 * Finds the scope of the comment block that contains a line.
 *
 * A block is a run of consecutive `;` comment lines. Its scope comes from the
 * first scope-defining tag found: `@option`, then `@section`, then `@file`.
 *
 * @param {vscode.TextDocument} document Active document.
 * @param {number} line Zero-based line number inside the block.
 * @returns {("option"|"section"|"file"|null)} Scope, or null when unknown.
 */
function findBlockScope(document, line) {
	const isComment = (n) => document.lineAt(n).text.trim().startsWith(";");

	let start = line;
	while (start > 0 && isComment(start - 1)) {
		start--;
	}
	let end = line;
	while (end < document.lineCount - 1 && isComment(end + 1)) {
		end++;
	}

	const found = new Set();
	for (let n = start; n <= end; n++) {
		const match = TAG_LINE.exec(document.lineAt(n).text);
		if (match) {
			found.add(match[2]);
		}
	}

	if (found.has("@option")) {
		return "option";
	}
	if (found.has("@section")) {
		return "section";
	}
	if (found.has("@file")) {
		return "file";
	}
	return null;
}

/**
 * Builds the tooltip content for a tag.
 *
 * @param {string} name Tag name without "@".
 * @param {TagInfo} info Tag description for the current scope.
 * @param {string} scope Scope label.
 * @returns {vscode.MarkdownString} Tooltip content.
 */
function buildTagTooltip(name, info, scope) {
	const md = new vscode.MarkdownString();
	md.appendMarkdown(`**@${name}** — SDoc (${scope})\n\n`);
	md.appendMarkdown(`${info.text}\n\n`);
	md.appendMarkdown(
		`- Obrigatória: ${info.required ? "sim" : "não"}\n`
	);
	if (info.values) {
		md.appendMarkdown(`- Valores: \`${info.values}\`\n`);
	}
	md.appendCodeblock(info.syntax, "rainmeter");
	if (info.example) {
		md.appendMarkdown("Exemplo:\n");
		md.appendCodeblock(info.example, "rainmeter");
	}
	return md;
}

/**
 * Provides a hover for an SDoc tag under the cursor.
 *
 * Only `;` comment lines that start with a tag are handled. Unknown tags get
 * a warning-style tooltip, never an error (SDoc spec, rule 8.14).
 *
 * @param {vscode.TextDocument} document Active document.
 * @param {vscode.Position} position Cursor position.
 * @returns {vscode.Hover|null} Hover, or null when the cursor is not on a tag.
 */
function provideSdocHover(document, position) {
	const text = document.lineAt(position.line).text;
	const match = TAG_LINE.exec(text);
	if (!match) {
		return null;
	}

	const tag = match[2];
	const startCol = match[1].length;
	const endCol = startCol + tag.length;
	if (position.character < startCol || position.character > endCol) {
		return null;
	}

	const range = new vscode.Range(
		position.line,
		startCol,
		position.line,
		endCol
	);
	const name = tag.slice(1);
	const byScope = SDOC_TAGS[name];

	if (!byScope) {
		return new vscode.Hover(
			new vscode.MarkdownString(
				`**${tag}** — tag SDoc desconhecida. Tags desconhecidas geram aviso, não erro.`
			),
			range
		);
	}

	const scope = findBlockScope(document, position.line);
	let info = scope ? byScope[scope] : undefined;
	let usedScope = scope;

	if (!info) {
		// Scope unknown or tag not valid there: fall back to the first scope.
		usedScope = Object.keys(byScope)[0];
		info = byScope[usedScope];
	}

	return new vscode.Hover(buildTagTooltip(name, info, usedScope), range);
}

module.exports = { SDOC_TAGS, findBlockScope, provideSdocHover };
