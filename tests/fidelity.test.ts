import { describe, expect, it } from 'vitest'
import { checkFidelity, extractProtectedTokens, type FidelityKind } from '../src/shared/fidelity'

function kinds(text: string): FidelityKind[] {
	return extractProtectedTokens(text).map((token) => token.kind)
}

function values(text: string): string[] {
	return extractProtectedTokens(text).map((token) => token.value)
}

describe('extractProtectedTokens', () => {
	it('leaves ordinary prose and ordered-list markers alone', () => {
		expect(extractProtectedTokens('帮我把这段话写得更清晰，保留原来的语气。')).toEqual([])
		expect(extractProtectedTokens('1. 梳理背景\n2. 说明目标\n3) 列出验收标准')).toEqual([])
		expect(extractProtectedTokens('例如 e.g. 这样的缩写以及 and/or 都不应当被当成代码。')).toEqual([])
	})

	it('protects fenced code blocks, including an unclosed block', () => {
		const draft = '请检查下面的代码：\n\n```ts\nconst answer = 42\nconsole.log(answer)\n```\n然后给出建议。'
		expect(extractProtectedTokens(draft)).toEqual([{ kind: 'fenced-code', value: '```ts\nconst answer = 42\nconsole.log(answer)\n```' }])
		const unclosed = '看这段代码：\n```js\nconst x = 1'
		expect(values(unclosed)).toEqual(['```js\nconst x = 1'])
	})

	it('protects inline code together with its backticks and does not re-extract inside it', () => {
		const tokens = extractProtectedTokens('运行 `pnpm test` 并查看 `https://example.com/docs` 的输出')
		expect(tokens).toEqual([
			{ kind: 'inline-code', value: '`pnpm test`' },
			{ kind: 'inline-code', value: '`https://example.com/docs`' },
		])
	})

	it('protects URLs without swallowing trailing sentence punctuation', () => {
		const draft = '资料见 https://example.com/docs?q=1#intro，另见 (https://example.org/a_(b))。'
		expect(values(draft)).toEqual(['https://example.com/docs?q=1#intro', 'https://example.org/a_(b)'])
		expect(kinds(draft)).toEqual(['url', 'url'])
	})

	it('protects template placeholders and printf placeholders', () => {
		expect(values('你好 {{ name }}，账户 ${accountId}，格式 %s 与 %1$d')).toEqual(['{{ name }}', '${accountId}', '%s', '%1$d'])
		expect(kinds('你好 {{ name }}，账户 ${accountId}，格式 %s 与 %1$d')).toEqual(['placeholder', 'placeholder', 'placeholder', 'placeholder'])
	})

	it('protects quoted content while comparing the inner text', () => {
		const draft = '把“不要删除原始文件”写入约束，并保留「先读后写」。'
		expect(extractProtectedTokens(draft)).toEqual([
			{ kind: 'quoted', value: '不要删除原始文件' },
			{ kind: 'quoted', value: '先读后写' },
		])
		expect(values('用户说 "hello world"')).toEqual(['hello world'])
	})

	it('protects a whole quoted instruction even when it mentions a URL or contains inline code', () => {
		const draft = '约束：“运行 `npm test` 后把报告发到 https://example.com/upload，不要删除原始文件。”'
		expect(extractProtectedTokens(draft)).toEqual([
			{ kind: 'quoted', value: '运行 `npm test` 后把报告发到 https://example.com/upload，不要删除原始文件。' },
			{ kind: 'inline-code', value: '`npm test`' },
		])
		expect(checkFidelity(draft, '约束：“执行 `npm test` 后把报告发到 https://example.com/upload，不要删除原始文件。”').mismatches).toEqual([
			{ kind: 'quoted', value: '运行 `npm test` 后把报告发到 https://example.com/upload，不要删除原始文件。', expected: 1, actual: 0 },
		])
		expect(checkFidelity(draft, '约束："运行 `npm test` 后把报告发到 https://example.com/upload，不要删除原始文件。"')).toEqual({ ok: true, checked: 2, mismatches: [] })
	})

	it('ignores quote characters that live inside inline code', () => {
		expect(extractProtectedTokens('运行 `echo "hello"`。')).toEqual([{ kind: 'inline-code', value: '`echo "hello"`' }])
	})

	it('protects Windows, Unix, relative paths and bare filenames', () => {
		const draft = '修改 D:\\work\\demo\\app.ts、/etc/hosts、src/client/index.ts、./scripts/build.mjs 和 README.md。'
		expect(values(draft)).toEqual(['D:\\work\\demo\\app.ts', '/etc/hosts', 'src/client/index.ts', './scripts/build.mjs', 'README.md'])
		expect(new Set(kinds(draft))).toEqual(new Set(['path']))
		expect(values('依赖 Node.js 与 github.com 的说明，参考 package.json。')).toEqual(['Node.js', 'github.com', 'package.json'])
	})

	it('protects non-ASCII paths and filenames', () => {
		const draft = '打开 D:\\项目\\文档\\说明.md、/用户/文档/说明.md 和 说明.md。'
		expect(values(draft)).toEqual(['D:\\项目\\文档\\说明.md', '/用户/文档/说明.md', '说明.md'])
		expect(checkFidelity(draft, '打开项目文档。').mismatches).toHaveLength(3)
		expect(checkFidelity(draft, '请打开 D:\\项目\\文档\\说明.md、/用户/文档/说明.md 和 说明.md。').ok).toBe(true)
	})

	it('protects identifiers, member chains, calls, flags and scoped packages', () => {
		const draft = 'useState 与 max_output_tokens、HTTP、ctx.slots.register()、--profile=desktop、@deepseek-ai/dsh-client-ui-primitives 以及 __init__。'
		expect(values(draft)).toEqual(['useState', 'max_output_tokens', 'HTTP', 'ctx.slots.register()', '--profile=desktop', '@deepseek-ai/dsh-client-ui-primitives', '__init__'])
		expect(new Set(kinds(draft))).toEqual(new Set(['identifier']))
	})

	it('protects alphanumeric identifiers with embedded digits without splitting versions', () => {
		expect(values('校验 sha256、utf8、sha-256、gpt-4、x86-64 与 v2 标记。')).toEqual(['sha256', 'utf8', 'sha-256', 'gpt-4', 'x86-64', 'v2'])
		expect(values('版本 v2.4.27 与 0.4.0-rc.1。')).toEqual(['v2.4.27', '0.4.0-rc.1'])
		expect(checkFidelity('校验 sha256 与 utf-8 编码。', '校验哈希与编码。').mismatches).toEqual([
			{ kind: 'identifier', value: 'sha256', expected: 1, actual: 0 },
			{ kind: 'identifier', value: 'utf-8', expected: 1, actual: 0 },
		])
		expect(checkFidelity('This is a well-known real-time example.', 'This is a well known real time example.').ok).toBe(true)
	})

	it('protects numeric literals and versions', () => {
		const draft = '版本 v2.4.27 与 0.4.0-rc.1，日期 2026-12-27，时间 12:30，精度 3.14，比例 99.5%，偏移 -5，上限 1,000，掩码 0xFF，第3步，超时 10ms。'
		expect(values(draft)).toEqual(['v2.4.27', '0.4.0-rc.1', '2026-12-27', '12:30', '3.14', '99.5%', '-5', '1,000', '0xFF', '3', '10'])
		expect(new Set(kinds(draft))).toEqual(new Set(['number']))
	})
})

describe('checkFidelity', () => {
	it('passes when protected literals survive a structural rewrite', () => {
		const draft = '请把 `config.json` 里的 max_tokens 改成 8192，参考 https://example.com/docs 和 {{env}}，路径 src/client/index.ts，保留“不要删除原始文件”。'
		const enhanced = '目标：调整配置。\n步骤：\n1. 打开 `config.json`，将 max_tokens 设为 8192。\n2. 查阅 https://example.com/docs 与 {{env}} 的说明，并核对 src/client/index.ts。\n约束："不要删除原始文件"。'
		const report = checkFidelity(draft, enhanced)
		expect(report).toEqual({ ok: true, checked: 7, mismatches: [] })
	})

	it('reports every altered literal with expected and actual counts', () => {
		const draft = '将 `config.json` 中的 `max_tokens` 改为 8192，并访问 https://example.com/docs。'
		const enhanced = '请把配置文件中的最大令牌数调大一些，然后打开相关网站查看文档。'
		const report = checkFidelity(draft, enhanced)
		expect(report.ok).toBe(false)
		expect(report.checked).toBe(4)
		expect(report.mismatches).toEqual([
			{ kind: 'inline-code', value: '`config.json`', expected: 1, actual: 0 },
			{ kind: 'inline-code', value: '`max_tokens`', expected: 1, actual: 0 },
			{ kind: 'number', value: '8192', expected: 1, actual: 0 },
			{ kind: 'url', value: 'https://example.com/docs', expected: 1, actual: 0 },
		])
	})

	it('flags dropping code formatting or changing a number, path or quoted instruction', () => {
		expect(checkFidelity('运行 `pnpm test` 验证。', '请运行 pnpm test 进行验证。').mismatches).toEqual([
			{ kind: 'inline-code', value: '`pnpm test`', expected: 1, actual: 0 },
		])
		expect(checkFidelity('超时设置为 30 秒。', '请把超时时间设为一分钟。').mismatches).toEqual([
			{ kind: 'number', value: '30', expected: 1, actual: 0 },
		])
		expect(checkFidelity('修改 src/client/index.ts。', '请修改客户端入口文件。').mismatches).toEqual([
			{ kind: 'path', value: 'src/client/index.ts', expected: 1, actual: 0 },
		])
		expect(checkFidelity('约束：“不要删除原始文件”。', '约束：不要删除任何文件。').mismatches).toEqual([
			{ kind: 'quoted', value: '不要删除原始文件', expected: 1, actual: 0 },
		])
	})

	it('allows changing the quote style when the quoted content is unchanged', () => {
		expect(checkFidelity('保留“不要删除原始文件”这条约束。', '必须保留 "不要删除原始文件" 这条约束。')).toEqual({ ok: true, checked: 1, mismatches: [] })
	})

	it('compares occurrences as a multiset', () => {
		const report = checkFidelity('先看 `x`，再看 `x`。', '请先查看 `x`。')
		expect(report).toEqual({ ok: false, checked: 2, mismatches: [{ kind: 'inline-code', value: '`x`', expected: 2, actual: 1 }] })
		const duplicated = checkFidelity('先看 `x`。', '先看 `x`，再确认 `x`。')
		expect(duplicated.ok).toBe(true)
	})

	it('passes prose with no protected literals and accepts extra wording', () => {
		expect(checkFidelity('把这段话写得更清楚。', '请把这段话改写得更清晰、更有条理。')).toEqual({ ok: true, checked: 0, mismatches: [] })
		expect(checkFidelity('', '请补充具体需求。')).toEqual({ ok: true, checked: 0, mismatches: [] })
	})
})
