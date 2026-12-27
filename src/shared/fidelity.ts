/**
 * Deterministic fidelity checks for prompt enhancement.
 *
 * The model is allowed to improve wording, structure and clarity. Literals that
 * carry meaning which must survive a rewrite verbatim (code, URLs, paths,
 * placeholders, quoted text, identifiers and numbers) are extracted with fixed
 * rules and compared as a multiset. No model, locale or I/O is involved.
 *
 * Extraction precedence is deliberate: a literal inside a higher-priority span
 * (for example a URL inside inline code) is covered by that whole span.
 */

export type FidelityKind =
	| 'fenced-code'
	| 'inline-code'
	| 'url'
	| 'placeholder'
	| 'quoted'
	| 'path'
	| 'identifier'
	| 'number'

export interface FidelityToken {
	kind: FidelityKind
	value: string
}

export interface FidelityMismatch extends FidelityToken {
	/** Occurrences required by the original draft. */
	expected: number
	/** Occurrences found verbatim in the enhanced text. */
	actual: number
}

export interface FidelityReport {
	ok: boolean
	/** Protected literal occurrences checked in the original draft. */
	checked: number
	mismatches: FidelityMismatch[]
}

interface Span extends FidelityToken {
	start: number
	end: number
}

interface Candidate {
	start: number
	end: number
	value?: string
}

function overlaps(spans: Span[], start: number, end: number): boolean {
	return spans.some((span) => start < span.end && end > span.start)
}

function addSpan(spans: Span[], kind: FidelityKind, start: number, end: number, value?: string): void {
	if (end <= start || overlaps(spans, start, end)) return
	spans.push({ kind, value: value ?? '', start, end })
}

function scan(text: string, spans: Span[], kind: FidelityKind, pattern: RegExp, map?: (match: RegExpExecArray) => Candidate | null): void {
	pattern.lastIndex = 0
	let match: RegExpExecArray | null
	while ((match = pattern.exec(text)) !== null) {
		if (match[0].length === 0) {
			pattern.lastIndex += 1
			continue
		}
		const candidate = map ? map(match) : { start: match.index, end: match.index + match[0].length }
		if (!candidate) continue
		const value = candidate.value ?? text.slice(candidate.start, candidate.end)
		addSpan(spans, kind, candidate.start, candidate.end, value)
	}
}

function trimTrailing(raw: string, chars: string): string {
	let end = raw.length
	while (end > 0 && chars.includes(raw[end - 1] ?? '')) end -= 1
	return raw.slice(0, end)
}

function trimUrl(raw: string): string {
	let end = raw.length
	const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
	while (end > 0) {
		const ch = raw[end - 1] ?? ''
		if ('.,;:!?。，；：！？、'.includes(ch)) {
			end -= 1
			continue
		}
		const opener = pairs[ch]
		if (opener) {
			const slice = raw.slice(0, end)
			const opens = slice.split(opener).length - 1
			const closes = slice.split(ch).length - 1
			if (closes > opens) {
				end -= 1
				continue
			}
		}
		break
	}
	return raw.slice(0, end)
}

function extractFencedCode(text: string, spans: Span[]): void {
	const openFence = /^[ \t]{0,3}(`{3,}|~{3,})([^\n]*)$/gm
	let match: RegExpExecArray | null
	while ((match = openFence.exec(text)) !== null) {
		const fence = match[1] ?? ''
		const info = match[2] ?? ''
		const start = match.index
		if (overlaps(spans, start, start + match[0].length)) continue
		if (fence[0] === '`' && info.includes('`')) continue
		const lineEnd = text.indexOf('\n', start)
		if (lineEnd === -1) {
			addSpan(spans, 'fenced-code', start, text.length, text.slice(start))
			break
		}
		const char = fence[0] === '`' ? '`' : '~'
		const closeFence = new RegExp(`^[ \\t]{0,3}${char}{${fence.length},}[ \\t]*$`, 'gm')
		closeFence.lastIndex = lineEnd + 1
		const close = closeFence.exec(text)
		if (!close) {
			// An unclosed fence is still a code block in Markdown; protect the rest.
			addSpan(spans, 'fenced-code', start, text.length, text.slice(start))
			break
		}
		const end = close.index + close[0].length
		addSpan(spans, 'fenced-code', start, end, text.slice(start, end))
		openFence.lastIndex = end
	}
}

const QUOTE_PATTERNS: RegExp[] = [
	/"([^"\n]{1,500})"/g,
	/“([^”\n]{1,500})”/g,
	/「([^」\n]{1,500})」/g,
	/『([^』\n]{1,500})』/g,
	/‘([^’\n]{1,500})’/g,
]

function insideCodeSpan(spans: Span[], start: number, end: number): boolean {
	return spans.some((span) => (span.kind === 'fenced-code' || span.kind === 'inline-code') && start >= span.start && end <= span.end)
}

/**
 * Quoted text is one protected unit: its inner content must survive as a whole,
 * even when it mentions a URL or contains inline code. Code spans are extracted
 * first, so quotes inside code are ignored; a quote wrapping inline code keeps
 * both tokens (the outer quote and the nested code span).
 */
function extractQuotes(text: string, spans: Span[]): void {
	for (const pattern of QUOTE_PATTERNS) {
		pattern.lastIndex = 0
		let match: RegExpExecArray | null
		while ((match = pattern.exec(text)) !== null) {
			const inner = match[1] ?? ''
			if (inner.trim() === '') continue
			const start = match.index + 1
			const end = start + inner.length
			if (insideCodeSpan(spans, start, end)) continue
			spans.push({ kind: 'quoted', value: inner, start, end })
		}
	}
}

function extractPaths(text: string, spans: Span[]): void {
	const trimPath = (match: RegExpExecArray): Candidate => {
		const raw = trimTrailing(match[0], '.')
		return { start: match.index, end: match.index + raw.length }
	}
	// Absolute Windows drive path (Unicode-aware for non-ASCII folder/file names).
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_])[A-Za-z]:[\\/][\p{L}\p{N}_.@+\-~%\\/]+/gu, trimPath)
	// UNC share.
	scan(text, spans, 'path', /\\\\[\p{L}\p{N}_.@+\-~]+(?:\\[\p{L}\p{N}_.@+\-~]+)+/gu, trimPath)
	// Home-relative and explicitly relative paths.
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_.])~[\\/][\p{L}\p{N}_.@+\-~%\\/]+/gu, trimPath)
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_.])\.{1,2}[\\/][\p{L}\p{N}_.@+\-~%\\/]+/gu, trimPath)
	// Unix absolute path with at least two segments.
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_.\\/])\/(?:[\p{L}\p{N}_.@+\-~%]+\/)+[\p{L}\p{N}_.@+\-~%]+/gu, trimPath)
	// Relative multi-segment path: require an extension or two separators to avoid
	// treating ordinary prose such as "and/or" as a path.
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_.\\/])(?:[\p{L}\p{N}_.@+\-~%]+[\\/])+[\p{L}\p{N}_.@+\-~%]+/gu, (match) => {
		const raw = trimTrailing(match[0], '.')
		const slashes = (raw.match(/[\\/]/g) ?? []).length
		if (slashes < 2 && !raw.includes('\\') && !raw.includes('.')) return null
		return { start: match.index, end: match.index + raw.length }
	})
	// Bare filename or host-like name (README.md, package.json, Node.js, github.com).
	scan(text, spans, 'path', /(?<![\p{L}\p{N}_@./\\+\-])[\p{L}\p{N}_@+\-]{2,}(?:\.[\p{L}\p{N}_-]+)*\.[A-Za-z][A-Za-z0-9]{0,4}(?![\p{L}\p{N}_]|\.\w)/gu)
}

const ABBREVIATIONS = new Set(['e.g', 'i.e'])

function extractIdentifiers(text: string, spans: Span[]): void {
	// Scoped package names.
	scan(text, spans, 'identifier', /(?<![\w@./-])@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*/g)
	// CLI long options, including --key=value.
	scan(text, spans, 'identifier', /(?<![\w-])--[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*(?:=[A-Za-z0-9_.@+\-~:/\\]+)?/g)
	// Function calls, including dotted calls and the empty argument list.
	scan(text, spans, 'identifier', /\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\(\)/g)
	// Dunder names such as __init__.
	scan(text, spans, 'identifier', /(?<![\w$])__[A-Za-z0-9_]+__(?![\w$])/g)
	// snake_case and SCREAMING_SNAKE_CASE.
	scan(text, spans, 'identifier', /\b_*[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+\b/g)
	// Hyphenated identifiers that contain digits (utf-8, sha-256, gpt-4, x86-64).
	// Plain hyphenated prose without digits is intentionally left free to reword.
	// Runs before numeric extraction so the digits do not split the identifier,
	// and before acronym/camel rules so UTF-8 is not reduced to UTF plus 8.
	scan(text, spans, 'identifier', /\b(?=[A-Za-z0-9_-]*\d)[A-Za-z][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)+\b/g)
	// ALLCAPS acronyms.
	scan(text, spans, 'identifier', /\b[A-Z]{2,}[0-9]*\b/g)
	// Dotted member chains (ctx.slots.register); skip short abbreviations like e.g.
	scan(text, spans, 'identifier', /\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+\b/g, (match) => {
		if (ABBREVIATIONS.has(match[0].toLowerCase())) return null
		return { start: match.index, end: match.index + match[0].length }
	})
	// camelCase and PascalCase names (useState, GitHub, TypeScript).
	scan(text, spans, 'identifier', /\b(?:[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*|[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*)\b/g)
}

function isOrderedListMarker(text: string, start: number, end: number): boolean {
	const lineStart = text.lastIndexOf('\n', start - 1) + 1
	if (text.slice(lineStart, start).trim() !== '') return false
	const token = text.slice(start, end)
	if (!/^-?\d+$/.test(token)) return false
	const next = text[end] ?? ''
	return '.．)）、'.includes(next)
}

function extractNumbers(text: string, spans: Span[]): void {
	// Dates and ISO timestamps stay one literal.
	scan(text, spans, 'number', /(?<!\d)\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T ]\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?(?!\d)/g)
	scan(text, spans, 'number', /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)/g)
	// Semver-like versions and v-prefixed versions.
	scan(text, spans, 'number', /(?<![\w.])v?\d+\.\d+(?:\.\d+)+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?(?:\+[0-9A-Za-z.-]+)?%?(?![\w.])/g)
	scan(text, spans, 'number', /(?<![\w.])v\d+(?:\.\d+)+(?:[-+][0-9A-Za-z.-]+)?(?![\w.])/g)
	// Radix literals.
	scan(text, spans, 'number', /(?<![\w.])-?0[xX][0-9A-Fa-f]+(?![\w.])/g)
	scan(text, spans, 'number', /(?<![\w.])-?0[bB][01]+(?![\w.])/g)
	scan(text, spans, 'number', /(?<![\w.])-?0[oO][0-7]+(?![\w.])/g)
	// Thousands separators.
	scan(text, spans, 'number', /(?<![\w.])-?\d{1,3}(?:,\d{3})+(?:\.\d+)?%?(?![\w.])/g)
	// Decimals, integers, percentages and negative numbers.
	scan(text, spans, 'number', /(?<![\w.])-?(?:\d+(?:\.\d+)?|\.\d+)%?/g, (match) => {
		const start = match.index
		const end = start + match[0].length
		if (isOrderedListMarker(text, start, end)) return null
		return { start, end }
	})
}

function extractAlphanumericIdentifiers(text: string, spans: Span[]): void {
	// Words mixing letters and digits (sha256, utf8, v2, GPT4). Runs after version
	// and number extraction so semver fragments such as rc1 are already covered
	// by their whole version token.
	scan(text, spans, 'identifier', /\b(?=[A-Za-z0-9_]*\d)[A-Za-z][A-Za-z0-9_]*\b(?!\.(?:\d|[A-Za-z]))/g)
}

export function extractProtectedTokens(text: string): FidelityToken[] {
	const spans: Span[] = []
	// 1. Whole code blocks.
	extractFencedCode(text, spans)
	// 2. Inline code spans (including their backticks).
	scan(text, spans, 'inline-code', /(`+)([^`\n]+?)\1/g)
	// 3. Quoted text (compare inner content so quote style may change). This
	//    runs before URL/placeholder extraction so the whole quoted instruction
	//    is checked, not only a literal nested inside it.
	extractQuotes(text, spans)
	// 4. URLs, with trailing sentence punctuation removed.
	scan(text, spans, 'url', /\b(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>"'`，。；：！？、）】」』《》]+/gi, (match) => {
		const raw = trimUrl(match[0])
		return { start: match.index, end: match.index + raw.length }
	})
	// 5. Template placeholders.
	scan(text, spans, 'placeholder', /\{\{[^{}\n]+\}\}/g)
	scan(text, spans, 'placeholder', /\$\{[^{}\n]+\}/g)
	scan(text, spans, 'placeholder', /(?<![\w%])%(?:\d+\$)?[sdif](?![\w])/g)
	// 6. Paths and filenames.
	extractPaths(text, spans)
	// 7. Code identifiers and CLI flags.
	extractIdentifiers(text, spans)
	// 8. Numeric literals (ordered-list markers excluded).
	extractNumbers(text, spans)
	// 9. Alphanumeric identifiers with embedded digits (kept after numbers so
	//    version tokens such as 0.4.0-rc.1 stay whole).
	extractAlphanumericIdentifiers(text, spans)
	return spans
		.sort((a, b) => a.start - b.start)
		.map(({ kind, value }) => ({ kind, value }))
}

function countTokens(tokens: FidelityToken[]): Map<string, { kind: FidelityKind; value: string; count: number }> {
	const counts = new Map<string, { kind: FidelityKind; value: string; count: number }>()
	for (const token of tokens) {
		const key = `${token.kind}\u0000${token.value}`
		const entry = counts.get(key)
		if (entry) entry.count += 1
		else counts.set(key, { kind: token.kind, value: token.value, count: 1 })
	}
	return counts
}

/**
 * Check that every protected literal from `original` still appears verbatim in
 * `enhanced`. Wording outside those literals is free to change.
 */
export function checkFidelity(original: string, enhanced: string): FidelityReport {
	const expected = extractProtectedTokens(original)
	if (expected.length === 0) return { ok: true, checked: 0, mismatches: [] }
	const actual = countTokens(extractProtectedTokens(enhanced))
	const mismatches: FidelityMismatch[] = []
	for (const [key, entry] of countTokens(expected)) {
		const found = actual.get(key)?.count ?? 0
		if (found < entry.count) {
			mismatches.push({ kind: entry.kind, value: entry.value, expected: entry.count, actual: found })
		}
	}
	return { ok: mismatches.length === 0, checked: expected.length, mismatches }
}
