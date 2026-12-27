window.__ModuleLoader__.load({
	id: "dsh-prompt-studio",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  NS: () => NS,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/EnhanceButton.tsx
var import_react3 = require("react");
var import_react_dom = require("react-dom");

// src/shared/validate.ts
function isInvisibleCodePoint(cp) {
  return cp >= 8203 && cp <= 8205 || cp === 65279 || cp >= 8234 && cp <= 8238 || cp >= 8294 && cp <= 8297;
}
function scanText(text) {
  let count = 0;
  let visibleNonBlank = false;
  for (const ch of text) {
    count++;
    const code = ch.codePointAt(0) ?? 0;
    if (!isInvisibleCodePoint(code) && !/\s/.test(ch)) visibleNonBlank = true;
  }
  return { count, visibleNonBlank };
}
function checkInputText(text, maxChars) {
  const { count, visibleNonBlank } = scanText(text);
  if (!visibleNonBlank) {
    return { ok: false, code: "empty" };
  }
  if (count > maxChars) {
    return { ok: false, code: "too-long", count, max: maxChars };
  }
  return { ok: true };
}

// src/shared/protocol.ts
var ENHANCE_ENDPOINT = "/prompt-enhance/enhance";
var ENHANCE_STREAM_ENDPOINT = "/prompt-enhance/enhance-stream";
var PROMPT_ENHANCE_ROW_IDS = [
  "prompt-enhance",
  "dsh-prompt-enhance",
  "web-ui-prompt-enhance",
  // Package name after the Prompt Studio rename; kept last so legacy ids win.
  "dsh-prompt-studio"
];

// src/client/enhance-client.ts
var EnhanceClientError = class extends Error {
  constructor(detail) {
    super(detail.message);
    this.detail = detail;
  }
};
function jsonBody(body) {
  return new TextEncoder().encode(JSON.stringify(body));
}
var KNOWN_ERROR_CODES = /* @__PURE__ */ new Set([
  "rejected",
  "rate-limit",
  "concurrency-limit",
  "cooldown",
  "timeout",
  "upstream",
  "unconfigured",
  "internal"
]);
function parseError(value) {
  const record = value;
  if (record !== null && typeof record === "object") {
    const code = typeof record.code === "string" && KNOWN_ERROR_CODES.has(record.code) ? record.code : "internal";
    const message = typeof record.message === "string" && record.message !== "" ? record.message : void 0;
    const params = record.params !== null && typeof record.params === "object" ? record.params : void 0;
    return { code, ...message !== void 0 ? { message } : {}, ...params !== void 0 ? { params } : {} };
  }
  return { code: "internal", message: "\u5BBF\u4E3B\u670D\u52A1\u8FD4\u56DE\u5F02\u5E38\u3002" };
}
var FIDELITY_KINDS = /* @__PURE__ */ new Set(["fenced-code", "inline-code", "url", "placeholder", "quoted", "path", "identifier", "number"]);
function parseFidelity(value) {
  const record = value;
  if (record === null || typeof record !== "object" || typeof record.ok !== "boolean" || typeof record.checked !== "number" || !Number.isFinite(record.checked) || record.checked < 0 || !Array.isArray(record.mismatches)) return void 0;
  const mismatches = [];
  for (const item of record.mismatches) {
    const entry = item;
    if (entry === null || typeof entry !== "object" || typeof entry.kind !== "string" || !FIDELITY_KINDS.has(entry.kind) || typeof entry.value !== "string" || typeof entry.expected !== "number" || !Number.isFinite(entry.expected) || entry.expected < 0 || typeof entry.actual !== "number" || !Number.isFinite(entry.actual) || entry.actual < 0) return void 0;
    mismatches.push({ kind: entry.kind, value: entry.value, expected: entry.expected, actual: entry.actual });
  }
  return { ok: record.ok, checked: record.checked, mismatches };
}
function parseResult(value) {
  const record = value;
  if (record !== null && typeof record === "object" && typeof record.text === "string" && record.text !== "" && typeof record.provider === "string" && record.provider !== "" && typeof record.model === "string" && record.model !== "" && typeof record.elapsedMs === "number" && Number.isFinite(record.elapsedMs)) {
    const result = { text: record.text, provider: record.provider, model: record.model, elapsedMs: record.elapsedMs };
    if (record.fidelity !== void 0) {
      const fidelity = parseFidelity(record.fidelity);
      if (fidelity === void 0) {
        throw new EnhanceClientError({ code: "internal", message: "\u5BBF\u4E3B\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u4FDD\u771F\u6821\u9A8C\u7ED3\u679C\u3002" });
      }
      result.fidelity = fidelity;
    }
    return result;
  }
  throw new EnhanceClientError({ code: "internal", message: "\u5BBF\u4E3B\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u7ED3\u679C\u3002" });
}
async function readEnvelope(response) {
  let parsed;
  try {
    parsed = await response.json();
  } catch {
    throw new EnhanceClientError({ code: "internal", message: "\u5BBF\u4E3B\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u54CD\u5E94\u3002" });
  }
  const envelope = parsed;
  if (envelope !== null && typeof envelope === "object" && envelope.ok === true) {
    return parseResult(envelope.value);
  }
  if (envelope !== null && typeof envelope === "object" && envelope.error !== void 0) {
    throw new EnhanceClientError(parseError(envelope.error));
  }
  throw new EnhanceClientError({ code: "internal", message: `\u5BBF\u4E3B\u670D\u52A1\u8FD4\u56DE\u5F02\u5E38\uFF08HTTP ${response.status}\uFF09\u3002` });
}
async function rejectionOf(response) {
  try {
    const parsed = await response.json();
    if (parsed !== null && typeof parsed === "object" && parsed.error !== void 0) {
      return new EnhanceClientError(parseError(parsed.error));
    }
  } catch {
  }
  return new EnhanceClientError({ code: "internal", message: `\u5BBF\u4E3B\u670D\u52A1\u62D2\u7EDD\u4E86\u8BF7\u6C42\uFF08HTTP ${response.status}\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002` });
}
function takeFrames(buffer) {
  const frames = [];
  let rest = buffer;
  for (let index = rest.indexOf("\n\n"); index !== -1; index = rest.indexOf("\n\n")) {
    const raw = rest.slice(0, index);
    rest = rest.slice(index + 2);
    let event = "message";
    const data = [];
    for (const line of raw.split("\n")) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trim());
    }
    if (data.length > 0) frames.push({ event, data: data.join("\n") });
  }
  return { frames, rest };
}
function parseFrame(frame) {
  if (frame.event !== "delta" && frame.event !== "done" && frame.event !== "error") return void 0;
  let parsed;
  try {
    parsed = JSON.parse(frame.data);
  } catch {
    return void 0;
  }
  const record = parsed;
  if (record === null || typeof record !== "object" || record.type !== frame.event) return void 0;
  return record;
}
async function requestEnhanceStream(body, options) {
  let response;
  try {
    response = await fetch(ENHANCE_STREAM_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: jsonBody(body),
      signal: options.signal
    });
  } catch (error) {
    if (options.signal?.aborted) {
      throw new EnhanceClientError({ code: "internal", message: "\u5DF2\u53D6\u6D88\u589E\u5F3A\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002" });
    }
    void error;
    throw new EnhanceClientError({ code: "internal", message: "\u65E0\u6CD5\u8FDE\u63A5\u5BBF\u4E3B\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4 dsh web \u6B63\u5728\u8FD0\u884C\u540E\u91CD\u8BD5\u3002" });
  }
  const contentType = String(response.headers.get("content-type") ?? "").toLowerCase();
  if (!response.ok) throw await rejectionOf(response);
  const stream = response.body;
  if (stream === null || stream === void 0 || !contentType.includes("event-stream")) {
    void Promise.resolve().then(() => stream?.cancel()).catch(() => {
    });
    return requestEnhance(body, options.signal);
  }
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const { frames, rest } = takeFrames(buffer);
      buffer = rest;
      for (const frame of frames) {
        const event = parseFrame(frame);
        if (event === void 0) continue;
        if (event.type === "delta") options.onDelta(event.text);
        else if (event.type === "done") return parseResult(event.value);
        else throw new EnhanceClientError(parseError(event.error));
      }
    }
  } finally {
    void Promise.resolve().then(() => reader.cancel()).catch(() => {
    });
  }
  throw new EnhanceClientError({ code: "internal", message: "\u5BBF\u4E3B\u670D\u52A1\u63D0\u524D\u5173\u95ED\u4E86\u589E\u5F3A\u6D41\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002" });
}
async function requestEnhance(body, signal) {
  let response;
  try {
    response = await fetch(ENHANCE_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: jsonBody(body),
      signal
    });
  } catch (error) {
    if (signal?.aborted) {
      throw new EnhanceClientError({ code: "internal", message: "\u5DF2\u53D6\u6D88\u589E\u5F3A\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002" });
    }
    void error;
    throw new EnhanceClientError({ code: "internal", message: "\u65E0\u6CD5\u8FDE\u63A5\u5BBF\u4E3B\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4 dsh web \u6B63\u5728\u8FD0\u884C\u540E\u91CD\u8BD5\u3002" });
  }
  return readEnvelope(response);
}

// src/client/draft-write.ts
function writeDraft(actions, text, commandToken) {
  if (commandToken === void 0 || commandToken === "") {
    actions.setDraft(text);
    return;
  }
  const writeDocument = actions.setDraft;
  try {
    writeDocument({ text, references: [], command: { token: commandToken } });
  } catch {
    actions.setDraft(text);
  }
}

// src/client/ResultPanel.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var retryable = (code) => code === "upstream" || code === "timeout" || code === "internal";
var UPSTREAM_ERROR_KEYS = {
  auth: "error.upstream.auth",
  "invalid-credential": "error.upstream.invalidCredential",
  "rate-limit": "error.upstream.rateLimit",
  quota: "error.upstream.quota",
  empty: "error.upstream.empty",
  "context-window": "error.upstream.contextWindow",
  "tool-call": "error.upstream.toolCall",
  "max-tokens": "error.upstream.maxTokens"
};
function localizedErrorMessage(t, code, params) {
  if (code === "rejected" && typeof params?.count === "number" && typeof params?.max === "number") {
    return t("error.tooLong", { count: params.count, max: params.max });
  }
  if (code === "upstream" && typeof params?.reason === "string") {
    const specific = UPSTREAM_ERROR_KEYS[params.reason];
    if (specific !== void 0) return t(specific);
  }
  switch (code) {
    case "rejected":
      return t("error.rejected");
    case "rate-limit":
      return t("error.rateLimit", params);
    case "concurrency-limit":
      return t("error.concurrencyLimit", params);
    case "cooldown":
      return t("error.cooldown", params);
    case "timeout":
      return t("error.timeout", params);
    case "unconfigured":
      return t("error.unconfigured");
    case "upstream":
      return t("error.upstream");
    default:
      return t("error.internal");
  }
}
function fallbackCopy(text) {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}
var FIDELITY_KIND_KEYS = {
  "fenced-code": "panel.fidelity.kind.fencedCode",
  "inline-code": "panel.fidelity.kind.inlineCode",
  url: "panel.fidelity.kind.url",
  placeholder: "panel.fidelity.kind.placeholder",
  quoted: "panel.fidelity.kind.quoted",
  path: "panel.fidelity.kind.path",
  identifier: "panel.fidelity.kind.identifier",
  number: "panel.fidelity.kind.number"
};
function clipLiteral(value) {
  return value.length > 200 ? value.slice(0, 197) + "\u2026" : value;
}
function ResultPanel(props) {
  const { state, t, onApply, onCancel, onRetry } = props;
  const [copied, setCopied] = (0, import_react.useState)("idle");
  const panelRef = (0, import_react.useRef)(null);
  const fidelity = state.phase === "result" ? state.result?.fidelity : void 0;
  const fidelityFailed = fidelity !== void 0 && !fidelity.ok;
  const applyBlocked = state.phase === "result" && (state.stale === true || fidelityFailed);
  (0, import_react.useEffect)(() => {
    const onKeyDown = (event) => {
      if (event.isComposing) return;
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key === "Tab") {
        const panel = panelRef.current;
        if (panel === null) return;
        const focusables = panel.querySelectorAll('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])');
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (first === void 0 || last === void 0) return;
        const active = document.activeElement;
        const atRoot = active === panel;
        if (event.shiftKey && (active === first || atRoot)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);
  const openerRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    return () => {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener === null || !opener.isConnected) return;
      const active = document.activeElement;
      if (active === null || active === document.body) opener.focus();
    };
  }, []);
  const copy = (0, import_react.useCallback)(() => {
    if (state.result === void 0) return;
    const text = state.result.text;
    const done = (ok) => setCopied(ok ? "ok" : "failed");
    if (navigator.clipboard !== void 0) {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(fallbackCopy(text)));
      return;
    }
    done(fallbackCopy(text));
  }, [state.result]);
  const formatMs = (ms) => ms < 1e3 ? `${ms}ms` : `${(ms / 1e3).toFixed(1)}s`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-overlay", onMouseDown: (event) => {
    if (event.target === event.currentTarget) onCancel();
  }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "section",
    {
      ref: panelRef,
      className: "dsh-pe-panel",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": t("panel.title"),
      tabIndex: -1,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "dsh-pe-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
            "\u2728 ",
            t("panel.title")
          ] }),
          state.phase === "result" && state.result !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-pe-meta", children: [
            t("panel.model", { provider: state.result.provider, model: state.result.model }),
            " \xB7 ",
            t("panel.elapsed", { ms: formatMs(state.result.elapsedMs) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-pe-close", "aria-label": t("panel.close"), onClick: onCancel, children: "\u2715" })
        ] }),
        state.phase === "loading" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-loading", children: state.streaming === void 0 || state.streaming === "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-spin", "aria-hidden": true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t("panel.loading") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-hint", children: t("panel.loading.hint") })
        ] }) : (
          // Incremental view: the text already generated, replaced by the
          // normalized full body the moment the call settles.
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-stream", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-col-title", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-pe-spin small", "aria-hidden": true }),
              t("panel.streaming")
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "dsh-pe-col-text", children: state.streaming })
          ] })
        ) }),
        state.phase === "error" && state.error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-error", children: state.error.localized !== void 0 ? (
          // Client-side guard failures carry their own pre-localized copy.
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: state.error.localized })
        ) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: localizedErrorMessage(t, state.error.code, state.error.params) }),
          state.error.message !== void 0 && state.error.message !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-error-detail", children: state.error.message })
        ] }) }),
        state.phase === "result" && state.result !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-col", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-col-title", children: t("panel.original") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "dsh-pe-col-text", children: state.original })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-col", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-col-title", children: t("panel.enhanced") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "dsh-pe-col-text", children: state.result.text })
          ] })
        ] }),
        state.phase === "result" && state.stale && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-stale", role: "alert", children: [
          "\u26A0 ",
          t("panel.stale.warn")
        ] }),
        fidelityFailed && fidelity !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-stale dsh-pe-fidelity", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-pe-fidelity-head", children: [
            "\u26A0 ",
            t("panel.fidelity.warn", { count: fidelity.mismatches.length })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dsh-pe-fidelity-list", children: fidelity.mismatches.map((mismatch, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-pe-fidelity-kind", children: t(FIDELITY_KIND_KEYS[mismatch.kind]) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "dsh-pe-fidelity-value", title: mismatch.value, children: clipLiteral(mismatch.value) }),
            (mismatch.expected > 1 || mismatch.actual > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-pe-fidelity-count", children: t("panel.fidelity.count", { expected: mismatch.expected, actual: mismatch.actual }) })
          ] }, mismatch.kind + ":" + index)) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-pe-fidelity-hint", children: t("panel.fidelity.hint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", { className: "dsh-pe-foot", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-pe-grow" }),
          state.phase === "error" && retryable(state.error?.code) && onRetry !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-pe-btn-action plain", onClick: onRetry, children: t("panel.retry") }),
          state.phase === "result" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-pe-btn-action plain", onClick: copy, children: copied === "ok" ? t("panel.copied") : copied === "failed" ? t("panel.copyFailed") : t("panel.copy") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-pe-btn-action primary", disabled: applyBlocked, title: applyBlocked ? t("panel.apply.blocked") : void 0, onClick: onApply, children: t("panel.apply") })
          ] }),
          state.phase !== "result" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-pe-btn-action plain", onClick: onCancel, children: state.phase === "loading" ? t("panel.cancel") : t("panel.close") })
        ] })
      ]
    }
  ) });
}

// src/client/undo-stack.ts
function totalOf(stacks) {
  let n = 0;
  for (const stack of stacks.values()) n += stack.length;
  return n;
}
function createUndoStack(maxDepth = 3, maxTotalEntries = 60) {
  const stacks = /* @__PURE__ */ new Map();
  return {
    push(sessionId, entry) {
      const stack = stacks.get(sessionId) ?? [];
      stack.push(entry);
      while (stack.length > maxDepth) stack.shift();
      stacks.delete(sessionId);
      stacks.set(sessionId, stack);
      while (totalOf(stacks) > maxTotalEntries) {
        const oldest = stacks.keys().next().value;
        if (oldest === void 0) break;
        stacks.delete(oldest);
      }
    },
    peek(sessionId) {
      const stack = stacks.get(sessionId);
      return stack === void 0 || stack.length === 0 ? void 0 : stack[stack.length - 1];
    },
    pop(sessionId) {
      const stack = stacks.get(sessionId);
      const entry = stack?.pop();
      if (stack !== void 0 && stack.length === 0) stacks.delete(sessionId);
      return entry;
    },
    clear(sessionId) {
      stacks.delete(sessionId);
    },
    depth(sessionId) {
      return stacks.get(sessionId)?.length ?? 0;
    }
  };
}

// src/client/ui-state.ts
var listeners = /* @__PURE__ */ new Set();
var panelState;
var version = 0;
function notify() {
  version++;
  for (const listener of listeners) listener();
}
var pendingDeltaText = "";
var pendingDeltaSession;
var pendingDeltaScheduled = false;
function flushPendingDelta() {
  pendingDeltaScheduled = false;
  if (pendingDeltaText === "" || pendingDeltaSession === void 0) return;
  const sessionId = pendingDeltaSession;
  const text = pendingDeltaText;
  pendingDeltaText = "";
  pendingDeltaSession = void 0;
  if (panelState === void 0 || panelState.sessionId !== sessionId || panelState.phase !== "loading") return;
  panelState = { ...panelState, streaming: (panelState.streaming ?? "") + text };
  notify();
}
function scheduleDeltaFlush() {
  if (pendingDeltaScheduled) return;
  pendingDeltaScheduled = true;
  queueMicrotask(flushPendingDelta);
}
var undoStore = createUndoStack(3);
function pushUndo(sessionId, entry) {
  undoStore.push(sessionId, entry);
  notify();
}
function peekUndo(sessionId) {
  return undoStore.peek(sessionId);
}
function popUndo(sessionId) {
  const entry = undoStore.pop(sessionId);
  notify();
  return entry;
}
var sessions = /* @__PURE__ */ new Map();
var lastMountedSession;
function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function getVersion() {
  return version;
}
function getPanel() {
  return panelState;
}
function abortOf(state) {
  try {
    state?.abort?.();
  } catch {
  }
}
function openLoading(state) {
  abortOf(panelState);
  panelState = { ...state, phase: "loading" };
  notify();
}
function settleResult(sessionId, result) {
  if (panelState?.sessionId !== sessionId || panelState.phase !== "loading") return;
  panelState = { sessionId, phase: "result", original: panelState.original, ...panelState.prefix === void 0 ? {} : { prefix: panelState.prefix }, result };
  notify();
}
function settleError(sessionId, error) {
  if (panelState?.sessionId !== sessionId || panelState.phase !== "loading") return;
  panelState = { sessionId, phase: "error", original: panelState.original, ...panelState.prefix === void 0 ? {} : { prefix: panelState.prefix }, error };
  notify();
}
function appendDelta(sessionId, text) {
  if (text === "") return;
  if (panelState === void 0 || panelState.sessionId !== sessionId || panelState.phase !== "loading") return;
  pendingDeltaText += text;
  pendingDeltaSession = sessionId;
  scheduleDeltaFlush();
}
function openError(sessionId, original, error) {
  abortOf(panelState);
  panelState = { sessionId, phase: "error", original, error };
  notify();
}
function setStale(sessionId, stale) {
  if (panelState?.sessionId !== sessionId || panelState.phase !== "result" || panelState.stale === stale) return;
  panelState = { ...panelState, stale };
  notify();
}
function closePanel() {
  abortOf(panelState);
  if (panelState === void 0) return;
  panelState = void 0;
  notify();
}
function registerSession(sessionId, entry) {
  sessions.set(sessionId, entry);
  lastMountedSession = sessionId;
  notify();
  return () => {
    if (sessions.get(sessionId) === entry) sessions.delete(sessionId);
    if (lastMountedSession === sessionId) {
      const keys = [...sessions.keys()];
      lastMountedSession = keys[keys.length - 1];
    }
    if (panelState?.sessionId === sessionId) closePanel();
    undoStore.clear(sessionId);
    notify();
  };
}
function shortcutTarget() {
  const active = document.activeElement;
  if (active !== null && active instanceof Element) {
    let node = active;
    for (let depth = 0; depth < 8 && node !== null; depth++) {
      if (node === document.body || node === document.documentElement) break;
      for (const entry of sessions.values()) {
        if (entry.root !== null && (node === entry.root || node.contains(entry.root))) {
          const found = entry;
          return () => found.run();
        }
      }
      node = node.parentElement;
    }
  }
  const fallback = lastMountedSession !== void 0 ? sessions.get(lastMountedSession) : void 0;
  return fallback === void 0 ? void 0 : () => fallback.run();
}

// src/client/settings.ts
var DEFAULT_CLIENT_SETTINGS = {
  enabled: true,
  maxInputChars: 12e3,
  shortcut: "ctrl+alt+e",
  streaming: true
};
var listeners2 = /* @__PURE__ */ new Set();
var current = DEFAULT_CLIENT_SETTINGS;
function setClientSettings(next) {
  current = next;
  for (const listener of listeners2) listener();
}
function getClientSettings() {
  return current;
}
function subscribeClientSettings(listener) {
  listeners2.add(listener);
  return () => {
    listeners2.delete(listener);
  };
}
function decodeClientSettings(section) {
  const record = section;
  if (record === null || typeof record !== "object") return DEFAULT_CLIENT_SETTINGS;
  return {
    enabled: typeof record.enabled === "boolean" ? record.enabled : DEFAULT_CLIENT_SETTINGS.enabled,
    maxInputChars: typeof record.maxInputChars === "number" && Number.isFinite(record.maxInputChars) && record.maxInputChars > 0 ? Math.floor(record.maxInputChars) : DEFAULT_CLIENT_SETTINGS.maxInputChars,
    shortcut: typeof record.shortcut === "string" ? record.shortcut : DEFAULT_CLIENT_SETTINGS.shortcut,
    streaming: typeof record.streaming === "boolean" ? record.streaming : DEFAULT_CLIENT_SETTINGS.streaming
  };
}

// src/client/session-key.ts
var import_react2 = require("react");
var fallbackSeq = 0;
var zoneKeys = /* @__PURE__ */ new WeakMap();
function fallbackKeyOf(share) {
  if (share === void 0) return `pe:mount:${++fallbackSeq}`;
  const known = zoneKeys.get(share);
  if (known !== void 0) return known;
  const minted = `pe:zone:${++fallbackSeq}`;
  zoneKeys.set(share, minted);
  return minted;
}
function useSessionKey(maybeSessionId, share) {
  const fallback = (0, import_react2.useRef)(void 0);
  if (maybeSessionId !== void 0 && maybeSessionId !== "") return maybeSessionId;
  if (fallback.current === void 0) fallback.current = fallbackKeyOf(share);
  return fallback.current;
}
function serverSessionId(maybeSessionId) {
  return maybeSessionId !== void 0 && maybeSessionId !== "" ? maybeSessionId : void 0;
}

// src/client/EnhanceButton.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function countOf(value) {
  return Array.isArray(value) ? value.length : 0;
}
function stringOf(value) {
  return typeof value === "string" ? value : "";
}
function leadingCommandOf(draft) {
  const match = /^\/[^\s/]+/.exec(draft);
  return match === null ? void 0 : match[0];
}
function EnhanceButton(props) {
  const { t, sessionId, useInput, inputActions } = props;
  const uiKey = useSessionKey(sessionId, inputActions);
  const wireId = serverSessionId(sessionId);
  const draft = useInput((state) => stringOf(state.draft));
  const phase = useInput((state) => state.phase);
  const occurrenceCount = useInput((state) => countOf(state.occurrences));
  const attachmentCount = useInput((state) => {
    const record = state;
    return countOf(record.attachmentIds) + countOf(record.imageIds);
  });
  const claimToken = useInput((state) => {
    const claim = state.claim;
    return claim !== null && typeof claim === "object" && typeof claim.token === "string" && claim.token !== "" ? claim.token : void 0;
  });
  const settings = (0, import_react3.useSyncExternalStore)(subscribeClientSettings, getClientSettings);
  const panel = (0, import_react3.useSyncExternalStore)(subscribe, getPanel);
  const rootRef = (0, import_react3.useRef)(null);
  const busy = panel !== void 0 && panel.sessionId === uiKey && panel.phase === "loading";
  const anyBusy = panel !== void 0 && panel.phase === "loading";
  const otherBusy = anyBusy && !busy;
  const start = (0, import_react3.useCallback)(() => {
    if (anyBusy) return;
    if (!settings.enabled) {
      const disabled = t("error.disabled");
      openError(uiKey, draft, { code: "rejected", localized: disabled });
      return;
    }
    if (attachmentCount > 0 && draft.trim() === "") {
      const attachmentsOnly = t("error.attachmentsOnly");
      openError(uiKey, draft, { code: "rejected", localized: attachmentsOnly });
      return;
    }
    if (phase !== "plain" && phase !== "claimed") {
      const busyPhase = t("error.phase");
      openError(uiKey, draft, { code: "rejected", localized: busyPhase });
      return;
    }
    let prefix = "";
    let body = draft;
    if (phase === "claimed") {
      const spelling = (claimToken ?? leadingCommandOf(draft))?.trimEnd();
      if (spelling === void 0 || spelling === "" || !draft.startsWith(spelling)) {
        const unsupported = t("error.commandUnsupported");
        openError(uiKey, draft, { code: "rejected", localized: unsupported });
        return;
      }
      prefix = spelling;
      body = draft.slice(spelling.length).replace(/^\s+/, "");
      if (body.trim() === "") {
        const commandEmpty = t("error.commandEmpty");
        openError(uiKey, draft, { code: "rejected", localized: commandEmpty });
        return;
      }
    }
    const check = checkInputText(body, settings.maxInputChars);
    if (!check.ok) {
      const message = check.code === "empty" ? t("error.empty") : t("error.tooLong", { count: check.count, max: check.max });
      openError(uiKey, draft, { code: "rejected", localized: message });
      return;
    }
    if (occurrenceCount > 0) {
      const occurrences = t("error.occurrences");
      openError(uiKey, draft, { code: "rejected", localized: occurrences });
      return;
    }
    const controller = new AbortController();
    openLoading({ sessionId: uiKey, original: draft, ...prefix === "" ? {} : { prefix }, abort: () => controller.abort() });
    const settle = (result) => settleResult(uiKey, result);
    const fail = (error) => {
      const detail = error instanceof EnhanceClientError ? error.detail : { code: "internal", message: error instanceof Error ? error.message : String(error) };
      settleError(uiKey, detail);
    };
    if (settings.streaming) {
      requestEnhanceStream({ sessionId: wireId, text: body }, {
        signal: controller.signal,
        onDelta: (delta) => appendDelta(uiKey, delta)
      }).then(settle, fail);
      return;
    }
    requestEnhance({ sessionId: wireId, text: body }, controller.signal).then(settle, fail);
  }, [anyBusy, claimToken, draft, attachmentCount, occurrenceCount, phase, settings, uiKey, wireId, t]);
  const runRef = (0, import_react3.useRef)(start);
  (0, import_react3.useEffect)(() => {
    runRef.current = start;
  });
  (0, import_react3.useEffect)(() => {
    const entry = {
      root: rootRef.current,
      run: () => runRef.current()
    };
    return registerSession(uiKey, entry);
  }, [uiKey]);
  (0, import_react3.useEffect)(() => {
    if (panel !== void 0 && panel.sessionId === uiKey && panel.phase === "result") {
      setStale(uiKey, draft !== panel.original);
    }
  }, [draft, panel, uiKey]);
  const apply2 = (0, import_react3.useCallback)(() => {
    if (panel === void 0 || panel.phase !== "result" || panel.result === void 0) return;
    if (draft !== panel.original) return;
    if (panel.result.fidelity?.ok === false) return;
    const next = panel.prefix === void 0 || panel.prefix === "" ? panel.result.text : `${panel.prefix} ${panel.result.text}`;
    const token = panel.prefix !== void 0 && panel.prefix !== "" && claimToken !== void 0 ? panel.prefix : void 0;
    pushUndo(uiKey, { original: draft, applied: next, ...token === void 0 ? {} : { prefix: token } });
    writeDraft(inputActions, next, token);
    closePanel();
  }, [claimToken, draft, inputActions, panel, uiKey]);
  if (!settings.enabled) return null;
  const owned = panel !== void 0 && panel.sessionId === uiKey ? panel : void 0;
  const visiblePanel = owned !== void 0 && owned.phase === "result" ? { ...owned, stale: draft !== owned.original } : owned;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        ref: rootRef,
        type: "button",
        className: `dsh-pe-btn${busy ? " is-busy" : ""}`,
        title: busy ? t("button.busy") : otherBusy ? t("button.otherBusy") : t("button.title"),
        "aria-label": otherBusy ? t("button.otherBusy") : t("button.title"),
        "aria-disabled": otherBusy || void 0,
        onClick: start,
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-pe-btn-icon", "aria-hidden": true, children: busy ? "\u25CC" : "\u2728" })
      }
    ),
    visiblePanel !== void 0 && (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        ResultPanel,
        {
          state: visiblePanel,
          t,
          onApply: apply2,
          onCancel: () => closePanel(),
          onRetry: visiblePanel.phase === "error" ? start : void 0
        }
      ),
      document.body
    )
  ] });
}

// src/client/UndoBar.tsx
var import_react4 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
function UndoBar(props) {
  const { t, sessionId, useInput, inputActions } = props;
  const uiKey = useSessionKey(sessionId, inputActions);
  const draft = useInput((state) => {
    const value = state.draft;
    return typeof value === "string" ? value : "";
  });
  (0, import_react4.useSyncExternalStore)(subscribe, getVersion);
  const entry = peekUndo(uiKey);
  (0, import_react4.useEffect)(() => {
    if (entry !== void 0 && entry.applied !== draft) popUndo(uiKey);
  }, [draft, entry, uiKey]);
  if (entry === void 0 || entry.applied !== draft) return null;
  const undo = () => {
    writeDraft(inputActions, entry.original, entry.prefix);
    popUndo(uiKey);
  };
  const dismiss = () => {
    popUndo(uiKey);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-pe-undo", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-pe-undo-check", "aria-hidden": true, children: "\u2713" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("undo.applied") }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-pe-undo-link", onClick: undo, children: t("undo.undo") }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-pe-undo-x", "aria-label": t("undo.dismiss"), onClick: dismiss, children: "\u2715" })
  ] });
}

// src/client/locales.ts
var zh = {
  "button.title": "\u63D0\u793A\u8BCD\u589E\u5F3A\uFF08\u91CD\u5199\u4E3A\u7ED3\u6784\u5316\u63D0\u793A\u8BCD\uFF09",
  "button.busy": "\u6B63\u5728\u589E\u5F3A\u2026",
  "button.otherBusy": "\u53E6\u4E00\u4E2A\u4F1A\u8BDD\u6B63\u5728\u589E\u5F3A\u4E2D\uFF1B\u8BF7\u7B49\u5B83\u5B8C\u6210\u6216\u5148\u5173\u95ED\u5176\u7ED3\u679C\u9762\u677F\u3002",
  "panel.title": "\u63D0\u793A\u8BCD\u589E\u5F3A",
  "panel.loading": "\u6B63\u5728\u589E\u5F3A\uFF0C\u7A0D\u5019\u2026",
  "panel.streaming": "\u6B63\u5728\u751F\u6210\uFF08\u8FB9\u5199\u8FB9\u663E\u793A\uFF09\u2026",
  "panel.loading.hint": "\u539F\u6587\u4FDD\u7559\u5728\u8F93\u5165\u6846\u4E2D\uFF0C\u4E0D\u4F1A\u88AB\u52A8\u4FEE\u6539\u3002",
  "panel.cancel": "\u53D6\u6D88",
  "panel.original": "\u539F\u59CB\u63D0\u793A\u8BCD",
  "panel.enhanced": "\u589E\u5F3A\u7ED3\u679C",
  "panel.apply": "\u56DE\u586B\u5230\u8F93\u5165\u6846",
  "panel.copy": "\u590D\u5236\u7ED3\u679C",
  "panel.copied": "\u5DF2\u590D\u5236",
  "panel.copyFailed": "\u590D\u5236\u5931\u8D25",
  "panel.close": "\u5173\u95ED",
  "panel.retry": "\u91CD\u8BD5",
  "panel.stale.warn": "\u8349\u7A3F\u5728\u589E\u5F3A\u671F\u95F4\u6709\u6539\u52A8\u2014\u2014\u589E\u5F3A\u7ED3\u679C\u57FA\u4E8E\u589E\u5F3A\u524D\u7684\u6587\u672C\u3002\u4E3A\u907F\u514D\u8986\u76D6\u4F60\u7684\u6700\u65B0\u8F93\u5165\uFF0C\u5DF2\u963B\u6B62\u56DE\u586B\uFF1B\u5F53\u524D\u8349\u7A3F\u4FDD\u6301\u4E0D\u53D8\u3002\u8BF7\u5173\u95ED\u9762\u677F\u540E\u91CD\u65B0\u589E\u5F3A\u3002",
  "panel.fidelity.warn": "\u4FDD\u771F\u6821\u9A8C\u672A\u901A\u8FC7\uFF1A\u4EE5\u4E0B {count} \u9879\u5E94\u9010\u5B57\u4FDD\u7559\u7684\u5185\u5BB9\u5728\u589E\u5F3A\u7ED3\u679C\u4E2D\u7F3A\u5931\u6216\u5DF2\u88AB\u6539\u52A8\uFF0C\u5DF2\u963B\u6B62\u56DE\u586B\u3002",
  "panel.fidelity.hint": "\u5F53\u524D\u8349\u7A3F\u4FDD\u6301\u4E0D\u53D8\u3002\u53EF\u4EE5\u590D\u5236\u7ED3\u679C\u81EA\u884C\u6838\u5BF9\uFF0C\u6216\u5173\u95ED\u9762\u677F\u540E\u91CD\u8BD5\u3002",
  "panel.fidelity.count": "\u9700\u8981 {expected} \u5904\uFF0C\u4EC5\u4FDD\u7559 {actual} \u5904",
  "panel.fidelity.kind.fencedCode": "\u4EE3\u7801\u5757",
  "panel.fidelity.kind.inlineCode": "\u884C\u5185\u4EE3\u7801",
  "panel.fidelity.kind.url": "\u94FE\u63A5",
  "panel.fidelity.kind.placeholder": "\u5360\u4F4D\u7B26",
  "panel.fidelity.kind.quoted": "\u5F15\u53F7\u5185\u5BB9",
  "panel.fidelity.kind.path": "\u8DEF\u5F84\u6216\u6587\u4EF6\u540D",
  "panel.fidelity.kind.identifier": "\u6807\u8BC6\u7B26",
  "panel.fidelity.kind.number": "\u6570\u5B57\u6216\u7248\u672C",
  "panel.apply.blocked": "\u5DF2\u963B\u6B62\u56DE\u586B\uFF1A\u8BF7\u5148\u5904\u7406\u4E0A\u9762\u7684\u8B66\u544A\u3002",
  "panel.model": "\u6A21\u578B\uFF1A{provider} / {model}",
  "panel.elapsed": "\u8017\u65F6 {ms}",
  "undo.applied": "\u5DF2\u7528\u589E\u5F3A\u7ED3\u679C\u66FF\u6362\u539F\u63D0\u793A\u8BCD",
  "undo.undo": "\u64A4\u9500",
  "undo.dismiss": "\u5173\u95ED\u63D0\u793A",
  "error.empty": "\u8F93\u5165\u6846\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u8F93\u5165\u8981\u589E\u5F3A\u7684\u63D0\u793A\u8BCD\u3002",
  "error.tooLong": "\u5185\u5BB9\u5171 {count} \u4E2A\u5B57\u7B26\uFF0C\u8D85\u8FC7 {max} \u4E2A\u5B57\u7B26\u4E0A\u9650\uFF08\u6309 Unicode \u5B57\u7B26\u6570\u7EDF\u8BA1\uFF0C\u4E0D\u662F token \u6570\uFF09\u3002\u4E3A\u907F\u514D\u6539\u53D8\u539F\u610F\u4E0D\u4F1A\u81EA\u52A8\u622A\u65AD\uFF0C\u8BF7\u7CBE\u7B80\u540E\u518D\u8BD5\u3002",
  "error.attachmentsOnly": "\u8F93\u5165\u6846\u53EA\u9644\u52A0\u4E86\u9644\u4EF6\uFF08\u56FE\u7247\u6216\u6587\u4EF6\uFF09\uFF0C\u8BF7\u8865\u5145\u8981\u589E\u5F3A\u7684\u6587\u672C\u3002",
  "error.occurrences": "\u8F93\u5165\u5185\u5BB9\u5305\u542B\u547D\u4EE4\u6216\u6587\u4EF6\u5F15\u7528\uFF0C\u6682\u4E0D\u652F\u6301\u589E\u5F3A\uFF1B\u8BF7\u5148\u79FB\u9664\u540E\u518D\u8BD5\u3002",
  "error.commandEmpty": "\u547D\u4EE4\u540E\u9762\u8FD8\u6CA1\u6709\u5185\u5BB9\uFF1A\u8BF7\u5148\u5728\u547D\u4EE4\u540E\u9762\u8F93\u5165\u8981\u589E\u5F3A\u7684\u63D0\u793A\u8BCD\u3002",
  "error.commandUnsupported": "\u65E0\u6CD5\u8BC6\u522B\u8F93\u5165\u6846\u5F00\u5934\u7684\u547D\u4EE4\uFF0C\u6682\u4E0D\u652F\u6301\u589E\u5F3A\uFF1B\u8BF7\u5148\u79FB\u9664\u547D\u4EE4\u518D\u8BD5\u3002",
  "error.phase": "\u5F53\u524D\u8F93\u5165\u6B63\u88AB\u5360\u7528\uFF08\u63D0\u4EA4\u4E2D\uFF09\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
  "error.disabled": "\u63D0\u793A\u8BCD\u589E\u5F3A\u5DF2\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u5173\u95ED\u3002",
  "error.rejected": "\u589E\u5F3A\u8BF7\u6C42\u88AB\u62D2\u7EDD\u3002",
  "error.timeout": "\u589E\u5F3A\u8D85\u65F6\uFF08{seconds} \u79D2\uFF09\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002",
  "error.unconfigured": "\u5C1A\u672A\u786E\u5B9A\u589E\u5F3A\u7528\u7684\u6A21\u578B\uFF1A\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u6210\u5BF9\u586B\u5199 provider/model\uFF0C\u6216\u5148\u5728\u5F53\u524D\u4F1A\u8BDD\u53D1\u9001\u4E00\u6761\u6D88\u606F\uFF08\u5C06\u8DDF\u968F\u4F1A\u8BDD\u6A21\u578B\uFF09\u3002",
  "error.upstream": "\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002",
  "error.internal": "\u589E\u5F3A\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u539F\u8F93\u5165\u672A\u6539\u52A8\u3002",
  "error.rateLimit": "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF1A\u6BCF\u5206\u949F\u6700\u591A {limit} \u6B21\u589E\u5F3A\uFF0C\u8BF7\u5728 {retryAfterSeconds} \u79D2\u540E\u518D\u8BD5\u3002",
  "error.concurrencyLimit": "\u5DF2\u6709 {max} \u4E2A\u589E\u5F3A\u6B63\u5728\u8FDB\u884C\uFF0C\u8BF7\u7B49\u5176\u4E2D\u4E00\u4E2A\u5B8C\u6210\u540E\u518D\u8BD5\u3002",
  "error.cooldown": "\u8FDE\u7EED {failures} \u6B21\u589E\u5F3A\u5931\u8D25\uFF0C\u5DF2\u6682\u505C\u8C03\u7528\u4EE5\u514D\u6301\u7EED\u51B2\u51FB\u6A21\u578B\u670D\u52A1\uFF1B\u8BF7 {retryAfterSeconds} \u79D2\u540E\u91CD\u8BD5\uFF0C\u6216\u5148\u68C0\u67E5\u8BBE\u7F6E\u91CC\u7684\u6A21\u578B\u914D\u7F6E\u3002",
  "error.upstream.auth": "\u9274\u6743\u5931\u8D25\uFF1A\u8BF7\u68C0\u67E5\u8BE5 provider \u7684 API Key \u914D\u7F6E\u3002",
  "error.upstream.invalidCredential": "\u9274\u6743\u5931\u8D25\uFF1A\u5B58\u50A8\u7684 API Key \u4E0D\u53EF\u7528\uFF0C\u8BF7\u4FEE\u6B63\u540E\u91CD\u8BD5\u3002",
  "error.upstream.rateLimit": "\u6A21\u578B\u670D\u52A1\u9650\u6D41\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  "error.upstream.quota": "\u6A21\u578B\u670D\u52A1\u914D\u989D/\u4F59\u989D\u4E0D\u8DB3\uFF0C\u8BF7\u68C0\u67E5\u8D26\u6237\u3002",
  "error.upstream.empty": "\u6A21\u578B\u8FD4\u56DE\u4E86\u7A7A\u54CD\u5E94\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  "error.upstream.contextWindow": "\u8F93\u5165\u8D85\u51FA\u6A21\u578B\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF0C\u8BF7\u7CBE\u7B80\u539F\u6587\u6216\u66F4\u6362\u6A21\u578B\u3002",
  "error.upstream.toolCall": "\u6A21\u578B\u8BF7\u6C42\u4E86\u5DE5\u5177\u8C03\u7528\uFF0C\u63D0\u793A\u8BCD\u589E\u5F3A\u53EA\u9700\u8981\u7EAF\u6587\u672C\uFF1B\u8BF7\u66F4\u6362\u6A21\u578B\u540E\u91CD\u8BD5\u3002",
  "error.upstream.maxTokens": "\u91CD\u5199\u7ED3\u679C\u8FBE\u5230\u8F93\u51FA\u4E0A\u9650\uFF08maxOutputTokens\uFF09\uFF0C\u8BF7\u5728\u8BBE\u7F6E\u4E2D\u8C03\u5927\u4E0A\u9650\u6216\u7CBE\u7B80\u539F\u6587\u540E\u91CD\u8BD5\u3002"
};
var en = {
  "button.title": "Enhance prompt (rewrite into a structured prompt)",
  "button.busy": "Enhancing\u2026",
  "button.otherBusy": "Another session is enhancing right now \u2014 wait for it, or close its result panel first.",
  "panel.title": "Prompt Enhance",
  "panel.loading": "Enhancing, please wait\u2026",
  "panel.streaming": "Generating (shown as it is written)\u2026",
  "panel.loading.hint": "Your draft stays untouched until you apply the result.",
  "panel.cancel": "Cancel",
  "panel.original": "Original prompt",
  "panel.enhanced": "Enhanced result",
  "panel.apply": "Fill into input box",
  "panel.copy": "Copy result",
  "panel.copied": "Copied",
  "panel.copyFailed": "Copy failed",
  "panel.close": "Close",
  "panel.retry": "Retry",
  "panel.stale.warn": "The draft changed while enhancing \u2014 the result is based on the pre-enhance text. To avoid overwriting your latest input, applying is blocked and the current draft is unchanged. Close the panel and enhance again.",
  "panel.fidelity.warn": "Fidelity check failed: protected content was not preserved verbatim ({count} item(s) below are missing or altered). Applying has been blocked.",
  "panel.fidelity.hint": "Your current draft is unchanged. You can copy the result for manual review, or close the panel and try again.",
  "panel.fidelity.count": "expected {expected}, found {actual}",
  "panel.fidelity.kind.fencedCode": "Code block",
  "panel.fidelity.kind.inlineCode": "Inline code",
  "panel.fidelity.kind.url": "URL",
  "panel.fidelity.kind.placeholder": "Placeholder",
  "panel.fidelity.kind.quoted": "Quoted text",
  "panel.fidelity.kind.path": "Path or filename",
  "panel.fidelity.kind.identifier": "Identifier",
  "panel.fidelity.kind.number": "Number or version",
  "panel.apply.blocked": "Applying is blocked: resolve the warning above first.",
  "panel.model": "Model: {provider} / {model}",
  "panel.elapsed": "{ms} elapsed",
  "undo.applied": "Original prompt replaced by the enhanced version",
  "undo.undo": "Undo",
  "undo.dismiss": "Dismiss",
  "error.empty": "The input box is empty \u2014 type a prompt to enhance first.",
  "error.tooLong": "The draft is {count} characters, above the {max} cap (Unicode characters, not tokens). It is never auto-truncated (that would change your meaning) \u2014 please shorten it.",
  "error.attachmentsOnly": "The composer only has attachments; add the text you want enhanced.",
  "error.occurrences": "The draft contains commands or file references, which are not supported yet \u2014 remove them first.",
  "error.commandEmpty": "Nothing after the command yet \u2014 type the prompt you want enhanced after it first.",
  "error.commandUnsupported": "The command at the start of the draft is not recognized, so the enhancement is not supported there \u2014 remove it first.",
  "error.phase": "The input box is busy (submitting) \u2014 try again in a moment.",
  "error.disabled": "Prompt enhance is disabled in the plugin settings.",
  "error.rejected": "The enhance request was rejected.",
  "error.timeout": "The enhancement timed out ({seconds}s). Retry; your draft is untouched.",
  "error.unconfigured": "No model resolved for the enhancement: pair provider/model in the plugin settings, or send a message in the current session first (the enhancement will follow the session model).",
  "error.upstream": "The model provider returned an error. Retry; your draft is untouched.",
  "error.internal": "Enhancement failed. Retry; your draft is untouched.",
  "error.rateLimit": "Too many requests \u2014 at most {limit} enhancements per minute; retry in {retryAfterSeconds} seconds.",
  "error.concurrencyLimit": "{max} enhancements are already running \u2014 wait for one to finish, then retry.",
  "error.cooldown": "{failures} enhancements failed in a row; calls are paused to stop hammering the model service. Retry in {retryAfterSeconds}s, or check the model settings first.",
  "error.upstream.auth": "Authentication failed \u2014 check the API key configured for this provider.",
  "error.upstream.invalidCredential": "Authentication failed \u2014 the stored API key is invalid; fix it and retry.",
  "error.upstream.rateLimit": "The model provider is rate-limiting; retry later.",
  "error.upstream.quota": "The model provider reports a quota/balance issue \u2014 check your account.",
  "error.upstream.empty": "The model returned an empty response; retry.",
  "error.upstream.contextWindow": "The input exceeds the model context window \u2014 shorten it or switch models.",
  "error.upstream.toolCall": "The model requested tool calls, but prompt enhance needs plain text \u2014 switch models and retry.",
  "error.upstream.maxTokens": "The rewrite hit the output cap (maxOutputTokens) \u2014 raise it in settings or shorten the draft."
};
var dictionaries = { zh, en };
var NS = "prompt-enhance";

// src/client/styles.ts
var STYLE_ID = "dsh-prompt-studio-styles";
var CSS = `
.dsh-pe-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--dsh-pe-z-index, 1000);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.32);
  padding: 24px 16px;
}
.dsh-pe-panel {
  --pe-bg: #1f2127;
  --pe-fg: #e6e8ee;
  --pe-fg-dim: rgba(230, 232, 238, 0.55);
  --pe-border: rgba(127, 127, 127, 0.35);
  --pe-separator: rgba(127, 127, 127, 0.25);
  --pe-hover: rgba(127, 127, 127, 0.18);
  --pe-danger: #ffb4a8;
  --pe-warn-fg: #e8c07d;
  --pe-warn-border: rgba(230, 158, 60, 0.35);
  --pe-warn-bg: rgba(230, 158, 60, 0.12);
  display: flex;
  flex-direction: column;
  width: min(880px, 100%);
  max-height: min(70vh, 640px);
  border-radius: 12px;
  border: 1px solid var(--pe-border);
  background: var(--pe-bg);
  color: var(--pe-fg);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
  overflow: hidden;
  outline: none;
}
@media (prefers-color-scheme: light) {
  .dsh-pe-panel {
    --pe-bg: #ffffff;
    --pe-fg: #1c1e24;
    --pe-fg-dim: rgba(28, 30, 36, 0.55);
    --pe-border: rgba(0, 0, 0, 0.18);
    --pe-separator: rgba(0, 0, 0, 0.12);
    --pe-hover: rgba(0, 0, 0, 0.08);
    --pe-danger: #a63a2e;
    --pe-warn-fg: #8a5a00;
    --pe-warn-border: rgba(176, 122, 0, 0.4);
    --pe-warn-bg: rgba(230, 158, 60, 0.15);
  }
}
.dsh-pe-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--pe-separator);
  font-size: 13px;
  font-weight: 600;
}
.dsh-pe-head .dsh-pe-meta { margin-left: auto; font-weight: 400; font-size: 11px; opacity: 0.6; }
.dsh-pe-close {
  border: none; background: transparent; color: inherit; opacity: 0.6;
  font-size: 15px; cursor: pointer; padding: 2px 6px; border-radius: 4px;
}
.dsh-pe-close:hover { opacity: 1; background: var(--pe-hover); }
.dsh-pe-body { display: flex; flex: 1; min-height: 0; }
.dsh-pe-col {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.dsh-pe-col + .dsh-pe-col { border-left: 1px solid var(--pe-separator); }
.dsh-pe-col-title {
  padding: 8px 14px 6px;
  font-size: 11px;
  letter-spacing: 0.04em;
  opacity: 0.55;
}
.dsh-pe-col-text {
  flex: 1;
  margin: 0;
  padding: 0 14px 12px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
}
.dsh-pe-error {
  padding: 20px 16px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--pe-danger);
  white-space: pre-wrap;
}
.dsh-pe-error .dsh-pe-error-detail {
  margin-top: 8px;
  font-size: 12px;
  opacity: 0.75;
  color: inherit;
}
.dsh-pe-loading {
  display: flex; flex-direction: column; gap: 8px;
  align-items: center; justify-content: center;
  flex: 1; padding: 28px 16px; font-size: 13px;
}
.dsh-pe-loading .dsh-pe-hint { font-size: 11px; opacity: 0.55; }
/* Incremental view: the streamed text takes the whole body, left-aligned. */
.dsh-pe-stream {
  display: flex; flex-direction: column;
  flex: 1; min-height: 0; width: 100%;
}
.dsh-pe-stream .dsh-pe-col-title {
  display: flex; align-items: center; gap: 6px;
  padding-left: 0;
}
.dsh-pe-spin.small { width: 11px; height: 11px; border-width: 1px; }
.dsh-pe-spin {
  width: 22px; height: 22px; border-radius: 50%;
  border: 2px solid var(--pe-separator); border-top-color: #6ea8ff;
  animation: dsh-pe-spin 0.9s linear infinite;
}
.dsh-pe-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--pe-separator);
}
.dsh-pe-foot .dsh-pe-grow { flex: 1; }
.dsh-pe-btn-action {
  border: none; border-radius: 6px; padding: 6px 14px;
  font-size: 12px; cursor: pointer; line-height: 1;
}
.dsh-pe-btn-action.primary { background: #3f76e1; color: #fff; }
.dsh-pe-btn-action.primary:hover:not(:disabled) { background: #4d82ec; }
.dsh-pe-btn-action.plain { background: var(--pe-hover); color: inherit; }
.dsh-pe-btn-action.plain:hover { background: rgba(127, 127, 127, 0.3); }
.dsh-pe-btn-action:disabled { opacity: 0.5; cursor: not-allowed; }

.dsh-pe-stale {
  padding: 8px 14px;
  font-size: 12px;
  line-height: 1.5;
  border-top: 1px solid var(--pe-warn-border);
  background: var(--pe-warn-bg);
  color: var(--pe-warn-fg);
}

/* Fidelity failures list the protected literals that would be lost or changed. */
.dsh-pe-fidelity {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dsh-pe-fidelity-head { font-weight: 600; }
.dsh-pe-fidelity-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 160px;
  overflow: auto;
}
.dsh-pe-fidelity-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}
.dsh-pe-fidelity-kind { flex: none; font-weight: 600; }
.dsh-pe-fidelity-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  background: var(--pe-hover);
  border-radius: 4px;
  padding: 1px 5px;
  white-space: pre-wrap;
  word-break: break-word;
}
.dsh-pe-fidelity-count { opacity: 0.8; }
.dsh-pe-fidelity-hint { opacity: 0.85; }

.dsh-pe-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  opacity: 0.75;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
}
.dsh-pe-btn:hover:not(:disabled) { opacity: 1; background: var(--pe-hover); }
.dsh-pe-btn:disabled { opacity: 0.45; cursor: default; }
.dsh-pe-btn .dsh-pe-btn-icon { font-size: 14px; }
.dsh-pe-btn.is-busy .dsh-pe-btn-icon { animation: dsh-pe-spin 1s linear infinite; }
@keyframes dsh-pe-spin { to { transform: rotate(360deg); } }

.dsh-pe-undo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 4px;
  font-size: 12px;
  color: inherit;
  opacity: 0.85;
}
.dsh-pe-undo .dsh-pe-undo-check { color: #7ed491; }
.dsh-pe-undo-link {
  border: none; background: var(--pe-hover); color: inherit;
  border-radius: 5px; padding: 3px 10px; font-size: 12px; cursor: pointer;
}
.dsh-pe-undo-link:hover { background: rgba(127,127,127,0.3); }
.dsh-pe-undo-x {
  border: none; background: transparent; color: inherit; opacity: 0.55;
  cursor: pointer; padding: 0 4px; font-size: 12px;
}
.dsh-pe-undo-x:hover { opacity: 1; }
`;
function ensureStyles() {
  if (document.getElementById(STYLE_ID) !== null) return false;
  const element = document.createElement("style");
  element.id = STYLE_ID;
  element.textContent = CSS;
  document.head.appendChild(element);
  return true;
}

// src/client/shortcut.ts
var MODIFIER_ALIASES = /* @__PURE__ */ new Map([
  ["ctrl", "ctrl"],
  ["control", "ctrl"],
  ["alt", "alt"],
  ["option", "alt"],
  ["shift", "shift"],
  ["meta", "meta"],
  ["cmd", "meta"],
  ["command", "meta"],
  ["win", "meta"],
  ["super", "meta"]
]);
var isKeyToken = (token) => /^[a-z0-9]$/.test(token) || /^f([1-9]|1[0-2])$/.test(token);
function codeFor(token) {
  if (/^[a-z]$/.test(token)) return `Key${token.toUpperCase()}`;
  if (/^[0-9]$/.test(token)) return `Digit${token}`;
  return `F${token.slice(1)}`;
}
function parseShortcut(spec) {
  if (spec === void 0) return null;
  const tokens = spec.trim().toLowerCase().split("+").map((token) => token.trim()).filter((token) => token !== "");
  if (tokens.length === 0 || tokens.length > 5) return null;
  const modifiers = { ctrl: false, alt: false, shift: false, meta: false };
  const last = tokens[tokens.length - 1] ?? "";
  if (!isKeyToken(last)) return null;
  for (const token of tokens.slice(0, -1)) {
    const modifier = MODIFIER_ALIASES.get(token);
    if (modifier === void 0) return null;
    modifiers[modifier] = true;
  }
  if (!modifiers.ctrl && !modifiers.alt && !modifiers.meta) return null;
  return { ...modifiers, key: last, code: codeFor(last) };
}
function matchesShortcut(event, combo) {
  if (combo === null) return false;
  return event.ctrlKey === combo.ctrl && event.altKey === combo.alt && event.shiftKey === combo.shift && event.metaKey === combo.meta && (event.code === combo.code || event.key.toLowerCase() === combo.key);
}

// src/client/settings-source.ts
var RANK = {
  none: 0,
  legacyScope: 1,
  binder: 2,
  configForms: 3
};
function sectionOf(snapshot2) {
  if (snapshot2 === null || typeof snapshot2 !== "object") return void 0;
  const record = snapshot2;
  if (record.status === "unavailable") return void 0;
  return record.value;
}
function servedNamespaces(forms) {
  try {
    const namespaces = forms.describe?.()?.getSnapshot?.()?.view?.namespaces;
    return Array.isArray(namespaces) ? namespaces.map((entry) => String(entry?.ns ?? "")) : [];
  } catch {
    return [];
  }
}
function installClientSettingsSource(ctx, options) {
  let rank = RANK.none;
  const adopt = (next, section) => {
    if (section === void 0 || next < rank) return;
    rank = next;
    options.onSection(section);
  };
  const adoptSnapshot = (next, form) => {
    try {
      const section = sectionOf(form.getSnapshot?.());
      if (section !== void 0) adopt(next, section);
    } catch {
    }
  };
  ctx.inject(["configForms"], (formsCtx) => {
    const forms = formsCtx.configForms;
    if (forms === void 0 || typeof forms.get !== "function") return;
    let boundId;
    let unsubscribeForm;
    const resolveEntryId = () => {
      const served = servedNamespaces(forms);
      return options.rowIds.find((id) => served.includes(id)) ?? served.find((ns) => ns.includes("prompt-enhance")) ?? options.rowIds[0];
    };
    const bind = () => {
      const entryId = resolveEntryId();
      if (entryId === void 0 || entryId === boundId) return;
      let form;
      try {
        form = forms.get?.(entryId);
      } catch {
        return;
      }
      if (form === void 0) return;
      try {
        unsubscribeForm?.();
      } catch {
      }
      unsubscribeForm = void 0;
      boundId = entryId;
      adoptSnapshot(RANK.configForms, form);
      try {
        unsubscribeForm = form.subscribe?.(() => adoptSnapshot(RANK.configForms, form));
      } catch {
        unsubscribeForm = void 0;
      }
    };
    bind();
    ctx.effect(() => () => {
      try {
        unsubscribeForm?.();
      } catch {
      }
    }, "prompt-enhance: settings form mirror");
    try {
      const watch = forms.describe?.()?.subscribe?.(() => bind());
      if (typeof watch === "function") {
        ctx.effect(() => () => {
          try {
            watch();
          } catch {
          }
        }, "prompt-enhance: settings namespace watch");
      }
    } catch {
    }
  });
  ctx.inject(["webUiSettings"], (binderCtx) => {
    const binder = binderCtx.webUiSettings;
    if (binder === void 0 || typeof binder.bind !== "function") return;
    let bound;
    for (const namespace of options.rowIds) {
      try {
        bound = binder.bind({ namespace });
      } catch {
        bound = void 0;
      }
      if (bound !== void 0) break;
    }
    if (bound === void 0) return;
    adoptSnapshot(RANK.binder, bound);
    let unsubscribe;
    try {
      unsubscribe = bound.subscribe?.(() => adoptSnapshot(RANK.binder, bound));
    } catch {
      unsubscribe = void 0;
    }
    ctx.effect(() => () => {
      try {
        unsubscribe?.();
      } catch {
      }
    }, "prompt-enhance: settings binder mirror");
  });
  ctx.inject(["settingsScope"], (scopeCtx) => {
    const scopeCtxLike = scopeCtx;
    const scope = scopeCtxLike.settingsScope;
    if (scope === void 0 || typeof scope.bind !== "function") return;
    let bound;
    try {
      bound = scope.bind({ namespace: options.rowIds[0] ?? "prompt-enhance", decode: (value) => value });
    } catch {
      return;
    }
    adoptSnapshot(RANK.legacyScope, bound);
    let unsubscribe;
    try {
      unsubscribe = bound.subscribe?.(() => adoptSnapshot(RANK.legacyScope, bound));
    } catch {
      unsubscribe = void 0;
    }
    ctx.effect(() => () => {
      try {
        unsubscribe?.();
      } catch {
      }
    }, "prompt-enhance: settings scope mirror");
  });
}

// src/client/input-enhance/locales.ts
var NS2 = "dsh-input-enhance";
var zh2 = {
  "home.resizeInput": "\u62D6\u52A8\u8C03\u6574\u8F93\u5165\u533A\u5BBD\u5EA6",
  "settings.nav": "\u8F93\u5165\u6846\u589E\u5F3A",
  "input.historyHint": "\u2191\u2193 \u7FFB\u5386\u53F2",
  "input.prediction.tab": "Tab \u91C7\u7EB3",
  "input.prediction.more": "Alt+\u2193 \u5207\u6362",
  "input.prediction.dismiss": "Esc \u5FFD\u7565",
  "composer.title": "\u8F93\u5165\u6846\u589E\u5F3A",
  "composer.desc": "\u667A\u80FD\u8F93\u5165\u9884\u6D4B\u4E0E \u2191/\u2193 \u5386\u53F2\u53EC\u56DE\u8303\u56F4\u8BBE\u7F6E\uFF1B\u8F93\u5165\u6846\u5BBD\u5EA6\u624B\u67C4\u7B49\u80FD\u529B\u4FDD\u6301\u5E38\u9A7B\u3002",
  "composer.prediction": "\u667A\u80FD\u8F93\u5165\u9884\u6D4B",
  "composer.predictionHint": "\u5173\u95ED\u3001\u4EC5\u6253\u5B57\u505C\u987F\u7EED\u5199\u3001\u6216\u540C\u65F6\u542F\u7528\u7A7A\u6846\u63A8\u6D4B\u4E0E\u7EED\u5199\uFF1B\u6309 Tab \u91C7\u7EB3\u3002",
  "composer.predictionLocked": "\u5DF2\u5728\u5F53\u524D Profile \u7684\u63D2\u4EF6\u914D\u7F6E\u4E2D\u5173\u95ED\uFF08\u63D2\u4EF6\u914D\u7F6E \u2192 \u63D0\u793A\u8BCD\u5DE5\u4F5C\u53F0 \u2192 \u8F93\u5165\u6846\u589E\u5F3A \xB7 \u667A\u80FD\u8F93\u5165\u9884\u6D4B\uFF1B\u6216\u5728 cordis.patch.yml \u4E3A prompt-enhance \u8BBE\u7F6E composerPrediction: on\uFF09\uFF0C\u6B64\u5904\u4E0D\u53EF\u5F00\u542F\u3002",
  "composer.predictionConflict": "\u68C0\u6D4B\u5230\u5F53\u524D Profile \u5DF2\u542F\u7528\u5916\u90E8\u63D2\u4EF6 {plugin}\uFF0C\u5DF2\u81EA\u52A8\u907F\u8BA9\u5173\u95ED\u5185\u7F6E\u9884\u6D4B\u4EE5\u907F\u514D\u91CD\u590D\u8C03\u7528\u4E0E Tab \u51B2\u7A81\uFF1B\u53EF\u5728\u63D2\u4EF6\u914D\u7F6E\u4E2D\u628A\u8F93\u5165\u6846\u589E\u5F3A \xB7 \u667A\u80FD\u8F93\u5165\u9884\u6D4B\u8BBE\u4E3A on\uFF08\u6216 cordis.patch.yml \u4E2D prompt-enhance \u7684 composerPrediction: on\uFF09\u5F3A\u5236\u5F00\u542F\u3002",
  "composer.modeOff": "\u5173\u95ED",
  "composer.modeContinue": "\u4EC5\u7EED\u5199",
  "composer.modeAll": "\u63A8\u6D4B+\u7EED\u5199",
  "composer.predictionModel": "\u9884\u6D4B\u8C03\u7528\u6A21\u578B",
  "composer.predictionModelHint": "\u9ED8\u8BA4\u8DDF\u968F\u5F53\u524D\u4F1A\u8BDD\uFF1B\u53EF\u6307\u5B9A\u4E13\u5C5E\u8F7B\u91CF\u5C0F\u6A21\u578B\u4EE5\u964D\u4F4E\u5EF6\u8FDF\u4E0E Token \u8D39\u7528\u3002",
  "composer.modelFollowSession": "\u8DDF\u968F\u5F53\u524D\u4F1A\u8BDD (\u9ED8\u8BA4)",
  "composer.effortAuto": "\u81EA\u52A8\u6700\u4F4E\u6863 (\u63A8\u8350)",
  "composer.historyScope": "\u5386\u53F2\u53EC\u56DE\u8303\u56F4",
  "composer.historyScopeHint": "\u4EC5\u5728\u5F53\u524D\u4F1A\u8BDD\u5185\u53EC\u56DE\uFF0C\u6216\u4E0E\u540C\u4E00\u5DE5\u4F5C\u533A\u7684\u6240\u6709\u4F1A\u8BDD\u5171\u4EAB\u3002",
  "composer.historyScopeSession": "\u5F53\u524D\u4F1A\u8BDD",
  "composer.historyScopeWorkspace": "\u5F53\u524D\u5DE5\u4F5C\u533A"
};
var en2 = {
  "home.resizeInput": "Drag to resize the input area",
  "settings.nav": "Input Enhancements",
  "input.historyHint": "\u2191\u2193 History",
  "input.prediction.tab": "Tab accept",
  "input.prediction.more": "Alt+\u2193 cycle",
  "input.prediction.dismiss": "Esc dismiss",
  "composer.title": "Composer Enhancements",
  "composer.desc": "Configure inline prediction and \u2191/\u2193 history scope; other composer features like width handles remain active.",
  "composer.prediction": "Inline prediction",
  "composer.predictionHint": "Off, typing pause continuation only, or both prediction and continuation; press Tab to accept.",
  "composer.predictionLocked": "Disabled by this Profile's plugin config (Plugins \u2192 Prompt Studio \u2192 Input Enhancements \xB7 Inline prediction; or set composerPrediction: on for prompt-enhance in cordis.patch.yml); it cannot be enabled here.",
  "composer.predictionConflict": "Detected active {plugin} in this Profile; built-in prediction automatically yielded to avoid duplicate calls and Tab races (set Input Enhancements \xB7 Inline prediction to on in plugin settings, or composerPrediction: on for prompt-enhance in cordis.patch.yml to override).",
  "composer.modeOff": "Off",
  "composer.modeContinue": "Continuation only",
  "composer.modeAll": "Prediction & continuation",
  "composer.predictionModel": "Prediction model",
  "composer.predictionModelHint": "Follows the active session by default; or specify a fast model to reduce latency and token usage.",
  "composer.modelFollowSession": "Follow current session (default)",
  "composer.effortAuto": "Auto lowest effort (recommended)",
  "composer.historyScope": "History scope",
  "composer.historyScopeHint": "Recall prompts from this conversation only, or share them across every conversation in the workspace.",
  "composer.historyScopeSession": "This conversation",
  "composer.historyScopeWorkspace": "Workspace"
};
var ja = {
  "home.resizeInput": "\u5165\u529B\u30A8\u30EA\u30A2\u306E\u5E45\u3092\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u8ABF\u6574",
  "settings.nav": "\u5165\u529B\u6B04\u306E\u62E1\u5F35",
  "input.historyHint": "\u2191\u2193 \u5C65\u6B74",
  "input.prediction.tab": "Tab \u63A1\u7528",
  "input.prediction.more": "Alt+\u2193 \u5207\u66FF",
  "input.prediction.dismiss": "Esc \u7121\u8996",
  "composer.title": "\u5165\u529B\u6B04\u306E\u62E1\u5F35",
  "composer.desc": "\u30A4\u30F3\u30E9\u30A4\u30F3\u5165\u529B\u4E88\u6E2C\u3068\u5C65\u6B74\uFF08\u2191/\u2193\uFF09\u306E\u547C\u3073\u51FA\u3057\u7BC4\u56F2\u3092\u8A2D\u5B9A\u3057\u307E\u3059\u3002\u5E45\u8ABF\u6574\u30CF\u30F3\u30C9\u30EB\u306A\u3069\u306E\u6A5F\u80FD\u306F\u5F15\u304D\u7D9A\u304D\u5229\u7528\u3067\u304D\u307E\u3059\u3002",
  "composer.prediction": "\u30B9\u30DE\u30FC\u30C8\u5165\u529B\u4E88\u6E2C",
  "composer.predictionHint": "\u7121\u52B9\u3001\u5165\u529B\u505C\u6B62\u6642\u306E\u7D9A\u304D\u306E\u307F\u3001\u307E\u305F\u306F\u4E88\u6E2C\uFF0B\u7D9A\u304D\u306E\u4E21\u65B9\u3002Tab \u3067\u63A1\u7528\u3002",
  "composer.predictionLocked": "\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u30D7\u30E9\u30B0\u30A4\u30F3\u8A2D\u5B9A\u3067\u7121\u52B9\u5316\u3055\u308C\u3066\u3044\u307E\u3059\uFF08\u30D7\u30E9\u30B0\u30A4\u30F3\u8A2D\u5B9A \u2192 Prompt Studio \u2192 \u5165\u529B\u6B04\u306E\u62E1\u5F35 \xB7 \u30B9\u30DE\u30FC\u30C8\u5165\u529B\u4E88\u6E2C\u3001\u307E\u305F\u306F cordis.patch.yml \u306E prompt-enhance \u306B composerPrediction: on\uFF09\u3002\u3053\u3053\u3067\u306F\u6709\u52B9\u306B\u3067\u304D\u307E\u305B\u3093\u3002",
  "composer.predictionConflict": "\u540C\u3058\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3067 {plugin} \u304C\u6709\u52B9\u306A\u305F\u3081\u3001\u4E8C\u91CD\u30EA\u30AF\u30A8\u30B9\u30C8\u3068 Tab \u7AF6\u5408\u3092\u9632\u3050\u3088\u3046\u5185\u8535\u4E88\u6E2C\u3092\u81EA\u52D5\u7121\u52B9\u5316\u3057\u307E\u3057\u305F\uFF08\u4E0A\u66F8\u304D\u3059\u308B\u5834\u5408\u306F \u30D7\u30E9\u30B0\u30A4\u30F3\u8A2D\u5B9A\u3067\u5165\u529B\u6B04\u306E\u62E1\u5F35 \xB7 \u30B9\u30DE\u30FC\u30C8\u5165\u529B\u4E88\u6E2C\u3092 on \u306B\u3059\u308B\u304B\u3001cordis.patch.yml \u306E prompt-enhance \u306B composerPrediction: on \u3092\u8A2D\u5B9A\uFF09\u3002",
  "composer.modeOff": "\u30AA\u30D5",
  "composer.modeContinue": "\u7D9A\u304D\u306E\u307F",
  "composer.modeAll": "\u4E88\u6E2C\uFF0B\u7D9A\u304D",
  "composer.predictionModel": "\u4E88\u6E2C\u30E2\u30C7\u30EB",
  "composer.predictionModelHint": "\u30C7\u30D5\u30A9\u30EB\u30C8\u3067\u306F\u73FE\u5728\u306E\u4F1A\u8A71\u306B\u8FFD\u5F93\u3057\u307E\u3059\u3002\u9AD8\u901F\u30E2\u30C7\u30EB\u3092\u6307\u5B9A\u3059\u308B\u3053\u3068\u3082\u53EF\u80FD\u3067\u3059\u3002",
  "composer.modelFollowSession": "\u73FE\u5728\u306E\u4F1A\u8A71\u306B\u5F93\u3046 (\u30C7\u30D5\u30A9\u30EB\u30C8)",
  "composer.effortAuto": "\u81EA\u52D5\u6700\u5C11\u63A8\u8AD6 (\u63A8\u5968)",
  "composer.historyScope": "\u5C65\u6B74\u306E\u547C\u3073\u51FA\u3057\u7BC4\u56F2",
  "composer.historyScopeHint": "\u73FE\u5728\u306E\u4F1A\u8A71\u306E\u307F\u3001\u307E\u305F\u306F\u540C\u3058\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u306E\u3059\u3079\u3066\u306E\u4F1A\u8A71\u3068\u5171\u6709\u3057\u307E\u3059\u3002",
  "composer.historyScopeSession": "\u73FE\u5728\u306E\u4F1A\u8A71",
  "composer.historyScopeWorkspace": "\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9"
};
var es = {
  "home.resizeInput": "Arrastra para ajustar el ancho del \xE1rea de entrada",
  "settings.nav": "Mejoras de entrada",
  "input.historyHint": "\u2191\u2193 Historial",
  "input.prediction.tab": "Tab aceptar",
  "input.prediction.more": "Alt+\u2193 alternar",
  "input.prediction.dismiss": "Esc descartar",
  "composer.title": "Mejoras de entrada",
  "composer.desc": "Configura la predicci\xF3n en l\xEDnea y el alcance del historial (\u2191/\u2193); otras funciones como el ajuste de ancho siguen activas.",
  "composer.prediction": "Predicci\xF3n de entrada en l\xEDnea",
  "composer.predictionHint": "Desactivado, solo continuaci\xF3n al pausar escritura, o ambos; pulse Tab para aceptar.",
  "composer.predictionLocked": "Deshabilitado por la configuraci\xF3n del perfil (Plugins \u2192 Prompt Studio \u2192 Entrada \xB7 Predicci\xF3n en l\xEDnea, o composerPrediction: on para prompt-enhance en cordis.patch.yml); no se puede habilitar aqu\xED.",
  "composer.predictionConflict": "Se detect\xF3 {plugin} activo en este perfil; la predicci\xF3n integrada cedi\xF3 autom\xE1ticamente para evitar llamadas duplicadas y conflictos con Tab (activa Entrada \xB7 Predicci\xF3n en l\xEDnea en los ajustes del plugin o define composerPrediction: on para prompt-enhance en cordis.patch.yml para anular).",
  "composer.modeOff": "Desactivado",
  "composer.modeContinue": "Solo continuaci\xF3n",
  "composer.modeAll": "Predicci\xF3n y continuaci\xF3n",
  "composer.predictionModel": "Modelo de predicci\xF3n",
  "composer.predictionModelHint": "Sigue la sesi\xF3n actual por defecto; o especifique un modelo r\xE1pido.",
  "composer.modelFollowSession": "Seguir sesi\xF3n actual (por defecto)",
  "composer.effortAuto": "Esfuerzo m\xEDnimo autom\xE1tico (recomendado)",
  "composer.historyScope": "Alcance del historial",
  "composer.historyScopeHint": "Recupera mensajes solo de esta conversaci\xF3n o comp\xE1rtelos con todas las conversaciones del espacio de trabajo.",
  "composer.historyScopeSession": "Esta conversaci\xF3n",
  "composer.historyScopeWorkspace": "Espacio de trabajo"
};
var fr = {
  "home.resizeInput": "Faites glisser pour redimensionner la zone de saisie",
  "settings.nav": "Am\xE9liorations de saisie",
  "input.historyHint": "\u2191\u2193 Historique",
  "input.prediction.tab": "Tab accepter",
  "input.prediction.more": "Alt+\u2193 faire d\xE9filer",
  "input.prediction.dismiss": "Esc rejeter",
  "composer.title": "Am\xE9liorations de saisie",
  "composer.desc": "Configurez la pr\xE9diction en ligne et la port\xE9e de l'historique (\u2191/\u2193) ; les autres fonctions comme les poign\xE9es de largeur restent actives.",
  "composer.prediction": "Pr\xE9diction de saisie en ligne",
  "composer.predictionHint": "D\xE9sactiv\xE9, continuation seule lors d'une pause de frappe, ou les deux ; Tab pour accepter.",
  "composer.predictionLocked": "D\xE9sactiv\xE9 dans la configuration du profil (Plugins \u2192 Prompt Studio \u2192 Entr\xE9e \xB7 Pr\xE9diction en ligne, ou composerPrediction: on pour prompt-enhance dans cordis.patch.yml) ; ne peut pas \xEAtre activ\xE9 ici.",
  "composer.predictionConflict": "Extension {plugin} active d\xE9tect\xE9e dans ce profil ; la pr\xE9diction int\xE9gr\xE9e s'est automatiquement effac\xE9e pour \xE9viter les doubles requ\xEAtes et conflits Tab (activez Pr\xE9diction de saisie en ligne dans les r\xE9glages du plugin, ou d\xE9finissez composerPrediction: on pour prompt-enhance dans cordis.patch.yml pour forcer).",
  "composer.modeOff": "D\xE9sactiv\xE9",
  "composer.modeContinue": "Continuer seulement",
  "composer.modeAll": "Pr\xE9diction et continuation",
  "composer.predictionModel": "Mod\xE8le de pr\xE9diction",
  "composer.predictionModelHint": "Suit la session actuelle par d\xE9faut ; ou sp\xE9cifiez un mod\xE8le rapide.",
  "composer.modelFollowSession": "Suivre la session actuelle (par d\xE9faut)",
  "composer.effortAuto": "Effort minimal automatique (recommand\xE9)",
  "composer.historyScope": "Port\xE9e de l'historique",
  "composer.historyScopeHint": "Rappelez les messages de cette conversation uniquement, ou partagez-les avec toutes les conversations de l'espace de travail.",
  "composer.historyScopeSession": "Cette conversation",
  "composer.historyScopeWorkspace": "Espace de travail"
};
var de = {
  "home.resizeInput": "Ziehen, um die Breite des Eingabebereichs anzupassen",
  "settings.nav": "Eingabe-Erweiterungen",
  "input.historyHint": "\u2191\u2193 Verlauf",
  "input.prediction.tab": "Tab \xFCbernehmen",
  "input.prediction.more": "Alt+\u2193 wechseln",
  "input.prediction.dismiss": "Esc verwerfen",
  "composer.title": "Eingabe-Erweiterungen",
  "composer.desc": "Inline-Vorhersage und Verlaufsbereich (\u2191/\u2193) konfigurieren; weitere Funktionen wie die Breitenanpassung bleiben aktiv.",
  "composer.prediction": "Intelligente Eingabevorhersage",
  "composer.predictionHint": "Aus, nur Fortsetzung bei Tipppausen oder beides; mit Tab \xFCbernehmen.",
  "composer.predictionLocked": "In der Profilkonfiguration deaktiviert (Plugins \u2192 Prompt Studio \u2192 Eingabe \xB7 Intelligente Eingabevorhersage oder composerPrediction: on f\xFCr prompt-enhance in cordis.patch.yml); kann hier nicht aktiviert werden.",
  "composer.predictionConflict": "Aktives {plugin} in diesem Profil erkannt; integrierte Vorhersage wurde automatisch deaktiviert, um doppelte Aufrufe und Tab-Konflikte zu vermeiden (zum \xDCberschreiben in den Plugin-Einstellungen \u201EIntelligente Eingabevorhersage\u201C auf on setzen oder composerPrediction: on f\xFCr prompt-enhance in cordis.patch.yml).",
  "composer.modeOff": "Aus",
  "composer.modeContinue": "Nur Fortsetzung",
  "composer.modeAll": "Vorhersage & Fortsetzung",
  "composer.predictionModel": "Vorhersagemodell",
  "composer.predictionModelHint": "Folgt standardm\xE4\xDFig der aktuellen Unterhaltung; oder ein schnelles Modell festlegen.",
  "composer.modelFollowSession": "Aktueller Unterhaltung folgen (Standard)",
  "composer.effortAuto": "Automatisch niedrigste Stufe (Empfohlen)",
  "composer.historyScope": "Verlaufsbereich",
  "composer.historyScopeHint": "Erinnerte Eingaben nur aus dieser Unterhaltung oder gemeinsam mit allen Unterhaltungen im Arbeitsbereich.",
  "composer.historyScopeSession": "Diese Unterhaltung",
  "composer.historyScopeWorkspace": "Arbeitsbereich"
};
var ru = {
  "home.resizeInput": "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0448\u0438\u0440\u0438\u043D\u0443 \u043F\u043E\u043B\u044F \u0432\u0432\u043E\u0434\u0430",
  "settings.nav": "\u0423\u043B\u0443\u0447\u0448\u0435\u043D\u0438\u044F \u043F\u043E\u043B\u044F \u0432\u0432\u043E\u0434\u0430",
  "input.historyHint": "\u2191\u2193 \u0418\u0441\u0442\u043E\u0440\u0438\u044F",
  "input.prediction.tab": "Tab \u043F\u0440\u0438\u043D\u044F\u0442\u044C",
  "input.prediction.more": "Alt+\u2193 \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C",
  "input.prediction.dismiss": "Esc \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C",
  "composer.title": "\u0423\u043B\u0443\u0447\u0448\u0435\u043D\u0438\u044F \u043F\u043E\u043B\u044F \u0432\u0432\u043E\u0434\u0430",
  "composer.desc": "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u0442\u0435 \u0443\u043C\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0432\u0432\u043E\u0434\u0430 \u0438 \u043E\u0431\u043B\u0430\u0441\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u0438 (\u2191/\u2193); \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0444\u0443\u043D\u043A\u0446\u0438\u0438, \u0432\u043A\u043B\u044E\u0447\u0430\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0448\u0438\u0440\u0438\u043D\u044B, \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u043C\u0438.",
  "composer.prediction": "\u0418\u043D\u0442\u0435\u043B\u043B\u0435\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0432\u0432\u043E\u0434\u0430",
  "composer.predictionHint": "\u041E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E, \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0432\u0442\u043E\u0434\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u0438 \u043F\u0430\u0443\u0437\u0435, \u0438\u043B\u0438 \u043E\u0431\u0430 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u0430; Tab \u0434\u043B\u044F \u043F\u0440\u0438\u043D\u044F\u0442\u0438\u044F.",
  "composer.predictionLocked": "\u041E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u043E\u0444\u0438\u043B\u044F (\u041F\u043B\u0430\u0433\u0438\u043D\u044B \u2192 Prompt Studio \u2192 \u0412\u0432\u043E\u0434 \xB7 \u0418\u043D\u0442\u0435\u043B\u043B\u0435\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0432\u0432\u043E\u0434\u0430 \u0438\u043B\u0438 composerPrediction: on \u0434\u043B\u044F prompt-enhance \u0432 cordis.patch.yml); \u0437\u0434\u0435\u0441\u044C \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E.",
  "composer.predictionConflict": "\u0412 \u044D\u0442\u043E\u043C \u043F\u0440\u043E\u0444\u0438\u043B\u0435 \u0430\u043A\u0442\u0438\u0432\u0435\u043D \u043F\u043B\u0430\u0433\u0438\u043D {plugin}; \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u0432\u043E \u0438\u0437\u0431\u0435\u0436\u0430\u043D\u0438\u0435 \u0434\u0432\u043E\u0439\u043D\u044B\u0445 \u0432\u044B\u0437\u043E\u0432\u043E\u0432 \u0438 \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u043E\u0432 Tab (\u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \xAB\u0418\u043D\u0442\u0435\u043B\u043B\u0435\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0432\u0432\u043E\u0434\u0430\xBB \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u043B\u0430\u0433\u0438\u043D\u0430 \u0438\u043B\u0438 \u0443\u043A\u0430\u0436\u0438\u0442\u0435 composerPrediction: on \u0434\u043B\u044F prompt-enhance \u0432 cordis.patch.yml, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u044C).",
  "composer.modeOff": "\u0412\u044B\u043A\u043B",
  "composer.modeContinue": "\u0422\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0435\u043D\u0438\u0435",
  "composer.modeAll": "\u041F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u0435 \u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0435\u043D\u0438\u0435",
  "composer.predictionModel": "\u041C\u043E\u0434\u0435\u043B\u044C \u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0430\u043D\u0438\u044F",
  "composer.predictionModelHint": "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0441\u043B\u0435\u0434\u0443\u0435\u0442 \u0437\u0430 \u0442\u0435\u043A\u0443\u0449\u0438\u043C \u0434\u0438\u0430\u043B\u043E\u0433\u043E\u043C; \u0438\u043B\u0438 \u0443\u043A\u0430\u0436\u0438\u0442\u0435 \u0431\u044B\u0441\u0442\u0440\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C.",
  "composer.modelFollowSession": "\u0421\u043B\u0435\u0434\u043E\u0432\u0430\u0442\u044C \u0437\u0430 \u0434\u0438\u0430\u043B\u043E\u0433\u043E\u043C (\u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E)",
  "composer.effortAuto": "\u0410\u0432\u0442\u043E \u043C\u0438\u043D\u0438\u043C\u0430\u043B\u044C\u043D\u043E\u0435 \u0440\u0430\u0441\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435 (\u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0443\u0435\u0442\u0441\u044F)",
  "composer.historyScope": "\u041E\u0431\u043B\u0430\u0441\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u0438",
  "composer.historyScopeHint": "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0432\u0432\u0435\u0434\u0451\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u044D\u0442\u043E\u0433\u043E \u0434\u0438\u0430\u043B\u043E\u0433\u0430 \u0438\u043B\u0438 \u0432\u0441\u0435\u0445 \u0434\u0438\u0430\u043B\u043E\u0433\u043E\u0432 \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438.",
  "composer.historyScopeSession": "\u042D\u0442\u043E\u0442 \u0434\u0438\u0430\u043B\u043E\u0433",
  "composer.historyScopeWorkspace": "\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u043E\u0431\u043B\u0430\u0441\u0442\u044C"
};
var pt = {
  "home.resizeInput": "Arraste para redimensionar a \xE1rea de entrada",
  "settings.nav": "Aprimoramentos de entrada",
  "input.historyHint": "\u2191\u2193 Hist\xF3rico",
  "input.prediction.tab": "Tab aceitar",
  "input.prediction.more": "Alt+\u2193 alternar",
  "input.prediction.dismiss": "Esc descartar",
  "composer.title": "Aprimoramentos de entrada",
  "composer.desc": "Configure a previs\xE3o em linha e o escopo do hist\xF3rico (\u2191/\u2193); outros recursos como o ajuste de largura continuam ativos.",
  "composer.prediction": "Previs\xE3o de entrada em linha",
  "composer.predictionHint": "Desativado, apenas continua\xE7\xE3o ao pausar, ou ambos; pressione Tab para aceitar.",
  "composer.predictionLocked": "Desativado pela configura\xE7\xE3o do perfil (Plugins \u2192 Prompt Studio \u2192 Entrada \xB7 Previs\xE3o de entrada em linha, ou composerPrediction: on para prompt-enhance em cordis.patch.yml); n\xE3o pode ser ativado aqui.",
  "composer.predictionConflict": "Plugin {plugin} ativo detectado neste perfil; a previs\xE3o integrada cedeu automaticamente para evitar chamadas duplicadas e disputas do Tab (ative Previs\xE3o de entrada em linha nas configura\xE7\xF5es do plugin ou defina composerPrediction: on para prompt-enhance em cordis.patch.yml para substituir).",
  "composer.modeOff": "Desativado",
  "composer.modeContinue": "Apenas continua\xE7\xE3o",
  "composer.modeAll": "Previs\xE3o e continua\xE7\xE3o",
  "composer.predictionModel": "Modelo de previs\xE3o",
  "composer.predictionModelHint": "Segue a conversa atual por padr\xE3o; ou especifique um modelo r\xE1pido.",
  "composer.modelFollowSession": "Seguir conversa atual (padr\xE3o)",
  "composer.effortAuto": "Esfor\xE7o m\xEDnimo autom\xE1tico (recomendado)",
  "composer.historyScope": "Escopo do hist\xF3rico",
  "composer.historyScopeHint": "Recupere mensagens apenas desta conversa ou compartilhe com todas as conversas do espa\xE7o de trabalho.",
  "composer.historyScopeSession": "Esta conversa",
  "composer.historyScopeWorkspace": "Espa\xE7o de trabalho"
};
var dictionaries2 = { zh: zh2, en: en2, ja, es, fr, de, ru, pt };

// src/client/input-enhance/composer/index.tsx
var import_react7 = require("react");

// src/composer/business-api.ts
var INPUT_ENHANCE_API_BASE = "/api/dsh-input-enhance";
var INPUT_ENHANCE_API_ENDPOINTS = Object.freeze({
  composer: `${INPUT_ENHANCE_API_BASE}/composer`,
  composerModels: `${INPUT_ENHANCE_API_BASE}/composer/models`,
  composerPrediction: `${INPUT_ENHANCE_API_BASE}/composer/prediction`,
  composerPredictionStream: `${INPUT_ENHANCE_API_BASE}/composer/prediction/stream`
});

// src/client/input-enhance/composer/ComposerPredictionOverlay.tsx
var import_react5 = __toESM(require("react"), 1);

// src/composer/composer-prediction-format.ts
var PREDICTION_CUES = {
  next: "Predict the user's next message.",
  continue: "Write only the continuation text."
};
var PREDICTION_LABELS = {
  conversation: "Conversation tail (oldest first):",
  tools: "Recent tool activity (oldest first):",
  draft: "Draft text ending at the caret:"
};
var NO_PREDICTION = "NONE";
function isNoPrediction(text) {
  return text.trim().toUpperCase() === NO_PREDICTION;
}
function predictionLineIdentity(text) {
  return text.replace(/[.:!?]+$/u, "").trim().toLocaleLowerCase();
}
var LABEL_IDENTITIES = Object.values(PREDICTION_LABELS).map(predictionLineIdentity);
var NO_PREDICTION_IDENTITY = predictionLineIdentity(NO_PREDICTION);
function isPredictionPromptEcho(identity, cueIdentity, partial = false) {
  if (identity === "") return true;
  const matches = (marker) => identity === marker || identity.startsWith(marker) && /[ .:!?]/u.test(identity.charAt(marker.length)) || partial && marker.startsWith(identity);
  return cueIdentity !== "" && matches(cueIdentity) || LABEL_IDENTITIES.some(matches) || partial && NO_PREDICTION_IDENTITY.startsWith(identity);
}

// src/client/input-enhance/composer/prediction-route-state.ts
var PREDICTION_ROUTE_STORAGE_KEY = "codex-ui.composer.prediction-route";
var currentRouteChoice = (() => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREDICTION_ROUTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.provider === "string" && typeof parsed.model === "string" && parsed.provider && parsed.model) {
      return {
        provider: parsed.provider.trim(),
        model: parsed.model.trim(),
        ...typeof parsed.reasoningEffort === "string" && parsed.reasoningEffort.trim() !== "" ? { reasoningEffort: parsed.reasoningEffort.trim() } : {}
      };
    }
    return null;
  } catch {
    return null;
  }
})();
var listeners3 = /* @__PURE__ */ new Set();
function getPredictionRoute() {
  return currentRouteChoice;
}
function setPredictionRoute(choice) {
  currentRouteChoice = choice;
  if (typeof window !== "undefined") {
    try {
      if (choice && choice.provider && choice.model) {
        window.localStorage.setItem(PREDICTION_ROUTE_STORAGE_KEY, JSON.stringify(choice));
      } else {
        window.localStorage.removeItem(PREDICTION_ROUTE_STORAGE_KEY);
      }
    } catch {
    }
  }
  listeners3.forEach((fn) => {
    try {
      fn();
    } catch {
    }
  });
}
function subscribePredictionRoute(listener) {
  listeners3.add(listener);
  return () => {
    listeners3.delete(listener);
  };
}

// src/client/input-enhance/composer/ComposerPredictionOverlay.tsx
var h = import_react5.default.createElement;
var ENDPOINT = INPUT_ENHANCE_API_ENDPOINTS.composerPredictionStream;
var SETTLE_MS = 600;
var TYPE_PAUSE_MS = 500;
var CONTINUE_MIN_CHARS = 3;
var MAX_DRAFT_CHARS = 4e3;
var STREAM_MIN_CHARS = 3;
var EDITOR_INSET_TOP = 4;
var EDITOR_INSET_LEFT = 14;
var EDITOR_INSET_RIGHT = 8;
var EDITOR_SCROLL_MARGIN = 4;
var FALLBACK_LINE_HEIGHT = 24;
var NO_GHOST = { mode: "next", items: [], index: 0, stream: "", active: false };
var NEXT_GHOST_STYLE = {
  position: "absolute",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  boxSizing: "border-box",
  fontFamily: "inherit",
  fontSize: "inherit",
  lineHeight: "inherit",
  color: "var(--dsw-alias-label-caption)",
  // 原生 placeholder 已由 PREDICTION_PLACEHOLDER_HIDE_CSS 隐藏，幽灵层无需实色底；
  // 实色背景会盖住闪烁的插入光标，让输入框看起来像失焦。
  background: "transparent",
  // 与插入光标保留间距，提示文字不与光标重叠；统一拆写内边距避免 React 混用简写导致重渲染丢失。
  // 右侧 6px 与 box.right（最小 8px）合计 14px，与输入区左侧 14px 保持对称，避免 Tab 键帽贴边。
  paddingTop: "0px",
  paddingRight: "6px",
  paddingBottom: "0px",
  paddingLeft: "2px",
  overflow: "hidden",
  whiteSpace: "nowrap",
  pointerEvents: "none",
  userSelect: "none",
  // Issue #108: 宿主 composer 卡内层绘制同级背景 (z-index: 2)，
  // 幽灵层必须提升至 zIndex: 8 才能正常浮现在输入框上层，避免被卡内层背景覆盖遮挡。
  zIndex: 8
};
var CONTINUE_GHOST_STYLE = {
  ...NEXT_GHOST_STYLE,
  gap: "6px",
  paddingTop: "0px",
  paddingRight: "4px",
  paddingBottom: "0px",
  paddingLeft: "3px",
  borderRadius: "4px",
  // 行内光标续写层级高于整句预测 (zIndex: 9 > 8)
  zIndex: 9
};
var TEXT_STYLE = {
  flex: "1 1 auto",
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  opacity: 0.9
};
var CONTINUE_TEXT_STYLE = {
  ...TEXT_STYLE,
  flex: "0 1 auto"
};
var KEYCAP_STYLE = {
  flex: "none",
  // 显式继承宿主 UI 字体，避免浏览器对 <kbd> 默认回退到 monospace 等宽字体。
  fontFamily: "inherit",
  fontWeight: 400,
  letterSpacing: "0",
  fontSize: "11px",
  lineHeight: "16px",
  padding: "0 6px",
  borderRadius: "4px",
  border: "1px solid var(--dsw-alias-border-l2)",
  color: "var(--dsw-alias-label-tertiary)",
  background: "transparent"
};
var BADGE_STYLE = {
  flex: "none",
  fontSize: "10px",
  lineHeight: "14px",
  color: "var(--dsw-alias-label-tertiary)",
  opacity: 0.8
};
function composerElementsNear(anchor) {
  if (typeof document === "undefined") return null;
  if (anchor === null || anchor === void 0 || !anchor.isConnected) return null;
  const card = anchor.closest("[data-composer-card]");
  if (card === null) return null;
  const editor = card.querySelector('[contenteditable="true"]') || card.querySelector('[role="textbox"]');
  return editor === null ? null : { card, editor };
}
var LETTER = /\p{L}/u;
var RTL_SCRIPT = /\p{Script=Arabic}|\p{Script=Hebrew}|\p{Script=Syriac}|\p{Script=Thaana}|\p{Script=Nko}|\p{Script=Samaritan}|\p{Script=Mandaic}|\p{Script=Adlam}|\p{Script=Hanifi_Rohingya}|\p{Script=Yezidi}|\p{Script=Imperial_Aramaic}|\p{Script=Phoenician}|\p{Script=Lydian}|\p{Script=Kharoshthi}|\p{Script=Old_South_Arabian}|\p{Script=Old_North_Arabian}|\p{Script=Manichaean}|\p{Script=Avestan}|\p{Script=Inscriptional_Parthian}|\p{Script=Inscriptional_Pahlavi}|\p{Script=Psalter_Pahlavi}|\p{Script=Old_Turkic}|\p{Script=Old_Hungarian}|\p{Script=Meroitic_Hieroglyphs}|\p{Script=Meroitic_Cursive}|\p{Script=Cypriot}|\p{Script=Mende_Kikakui}/u;
function isRtlStrong(character) {
  return character === "\u200F" || LETTER.test(character) && RTL_SCRIPT.test(character);
}
function isLtrStrong(character) {
  return character === "\u200E" || LETTER.test(character) && !RTL_SCRIPT.test(character);
}
function readCaret(editor) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const selection = window.getSelection();
  if (selection === null || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (range === null || !range.collapsed) return null;
  if (!editor.contains(range.startContainer)) return null;
  const prefixRange = document.createRange();
  prefixRange.selectNodeContents(editor);
  prefixRange.setEnd(range.startContainer, range.startOffset);
  const prefix = prefixRange.toString();
  const rect = caretRect(range);
  if (rect === null) return null;
  return { prefix, left: rect.left, top: rect.top, height: rect.height };
}
function caretRect(range) {
  let rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    const rects = range.getClientRects();
    if (rects.length > 0) rect = rects[0];
  }
  if (rect.width === 0 && rect.height === 0 || rect.top === 0 && rect.left === 0) {
    const fallback = rectBeforeCaret(range);
    if (fallback !== null) return fallback;
  }
  if (rect.width === 0 && rect.height === 0) return null;
  return { left: rect.left, top: rect.top, height: rect.height };
}
function rectBeforeCaret(range) {
  const node = range.startContainer;
  const offset = range.startOffset;
  if (typeof Node === "undefined" || node === null || node.nodeType !== Node.TEXT_NODE || offset <= 0) return null;
  const data = typeof node.data === "string" ? node.data : "";
  const start = offset >= 2 && /[\uDC00-\uDFFF]/u.test(data[offset - 1] ?? "") && /[\uD800-\uDBFF]/u.test(data[offset - 2] ?? "") ? offset - 2 : offset - 1;
  const probe = document.createRange();
  probe.setStart(node, start);
  probe.setEnd(node, offset);
  const rect = probe.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const previous = data.slice(start, offset);
  return { left: isRtlStrong(previous) ? rect.left : rect.right, top: rect.top, height: rect.height };
}
function caretAtEnd(editor, draft) {
  const caret = readCaret(editor);
  if (caret === null) return null;
  const draftText = collapse(draft.trimEnd());
  const prefix = collapse(caret.prefix.trimEnd());
  if (prefix === "") return null;
  return draftText === prefix ? caret : null;
}
function collapse(text) {
  return text.replace(/\s+/gu, " ").trim();
}
var EMPTY_COMPOSER_HINTS = /* @__PURE__ */ new Set(["", "none", '""', "''"]);
function hasComposerHint(editor) {
  try {
    const value = window.getComputedStyle(editor).getPropertyValue("--dsh-composer-hint").trim();
    return !EMPTY_COMPOSER_HINTS.has(value);
  } catch {
    return false;
  }
}
function isRtlContext(direction, draft) {
  const characters = Array.from(draft.slice(-MAX_DRAFT_CHARS));
  for (let index = characters.length - 1; index >= 0; index -= 1) {
    const character = characters[index];
    if (character === void 0) continue;
    if (isRtlStrong(character)) return true;
    if (isLtrStrong(character)) return false;
  }
  return direction === "rtl";
}
function lineTextRects(editor, caret) {
  const rects = [];
  try {
    const middle = caret.top + caret.height / 2;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      if (node.data === "") continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      if (typeof range.getClientRects !== "function") return rects;
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (rect.top <= middle && middle <= rect.bottom) rects.push({ left: rect.left, right: rect.right });
      }
    }
  } catch {
  }
  return rects;
}
function isTriggerToken(draft) {
  return /(?:^|\s)\/[^\s]*$/u.test(draft) || /(?:^|\s)@"?[^\s]*$/u.test(draft);
}
function streamingCandidate(stream, mode) {
  if (stream.trim().length < STREAM_MIN_CHARS) return "";
  const lines = stream.split("\n");
  const cue = predictionLineIdentity(PREDICTION_CUES[mode]);
  for (const [index, raw] of lines.entries()) {
    const line = cleanLine(raw);
    if (line === "") continue;
    if (isNoPrediction(line)) return "";
    if (isPredictionPromptEcho(predictionLineIdentity(line), cue, index === lines.length - 1)) continue;
    return line.length > 240 ? line.slice(0, 240) : line;
  }
  return "";
}
function cleanLine(line) {
  return line.trimStart().replace(/^(?:[-*•]|\d+[.)])\s+/u, "").replace(/^user\s*:\s*/iu, "").replace(/^["'`\u201c\u201d]+|["'`\u201c\u201d]+$/gu, "").replace(/\s+/gu, " ").trim();
}
function joinContinuation(draft, value) {
  if (draft === "" || value === "") return value;
  if (/\s$/u.test(draft)) return value.replace(/^\s+/u, "");
  if (/^\s/u.test(value)) return value;
  const last = draft.slice(-1);
  const first = value.slice(0, 1);
  if (isCjk(last) || isCjk(first)) return value;
  if (/[([{/\-—"'`]$/u.test(last)) return value;
  if (/^[,.;:!?)\]}%]/u.test(first)) return value;
  return ` ${value}`;
}
function isCjk(character) {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(character);
}
function sameBox(left, right) {
  return left !== null && left !== void 0 && left.top === right.top && left.left === right.left && left.height === right.height && left.right === right.right && left.maxWidth === right.maxWidth && left.paddingTop === right.paddingTop && left.paddingBottom === right.paddingBottom && left.paddingLeft === right.paddingLeft && left.paddingRight === right.paddingRight && left.direction === right.direction;
}
function parseSseText(text) {
  const events = [];
  for (const frame of text.split("\n\n")) {
    for (const line of frame.split("\n")) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "") continue;
      try {
        events.push(JSON.parse(payload));
      } catch {
      }
    }
  }
  return events;
}
async function consumeStream(body, signal, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let terminal = false;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      if (signal.aborted) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");
      while (boundary >= 0) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        for (const line of frame.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "") continue;
          try {
            const event = JSON.parse(payload);
            if (event.type === "done" || event.type === "error") terminal = true;
            onEvent(event);
          } catch {
          }
        }
        boundary = buffer.indexOf("\n\n");
      }
    }
    return terminal;
  } finally {
    if (signal.aborted) {
      try {
        await reader.cancel();
      } catch {
      }
    }
    reader.releaseLock();
  }
}
var PREDICTION_PLACEHOLDER_HIDE_CSS = '[data-composer-card]:has([data-composer-prediction]) [data-composer-placeholder]{visibility:hidden !important;}[data-composer-card]:has([data-composer-prediction]) [contenteditable="true"] p:last-child::after,[data-composer-card]:has([data-composer-prediction]) [role="textbox"] p:last-child::after{content:none !important;}';
function ComposerPredictionOverlay(props) {
  const { sessionId, useSession, useInput, inputActions, enabled = true, mode = "all", nextEnabled, continueEnabled, t } = props;
  const predictionsEnabled = enabled !== false;
  const allowNext = nextEnabled !== void 0 ? nextEnabled : predictionsEnabled && mode === "all";
  const allowContinue = continueEnabled !== void 0 ? continueEnabled : predictionsEnabled && (mode === "continue" || mode === "all");
  const draft = useInput ? useInput((state) => state === void 0 ? "" : state.draft || "") : "";
  const running = useSession ? useSession((state) => state?.running === true) : false;
  const [ghost, setGhost] = import_react5.default.useState(NO_GHOST);
  const [box, setBox] = import_react5.default.useState(null);
  const [compositionEnd, setCompositionEnd] = import_react5.default.useState(0);
  const anchorRef = import_react5.default.useRef(null);
  const elements = () => composerElementsNear(anchorRef.current);
  const abortRef = import_react5.default.useRef(null);
  const composingRef = import_react5.default.useRef(false);
  const dismissedRef = import_react5.default.useRef(null);
  const acceptRef = import_react5.default.useRef(null);
  const cycleRef = import_react5.default.useRef(null);
  const currentRef = import_react5.default.useRef("");
  const request = import_react5.default.useCallback(
    async (mode2, draftText) => {
      if (!sessionId || typeof sessionId !== "string" || !sessionId.trim()) return;
      if (typeof document !== "undefined" && document.hidden) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setGhost({ mode: mode2, items: [], index: 0, stream: "", active: true });
      const settle = (items) => {
        if (controller.signal.aborted) return;
        setGhost((previous) => {
          if (previous.mode !== mode2) return previous;
          if (items.length === 0) return NO_GHOST;
          return { mode: mode2, items, index: 0, stream: "", active: false };
        });
      };
      try {
        const selectedRoute = getPredictionRoute();
        const payload = { sessionId, mode: mode2, draft: draftText };
        if (selectedRoute && selectedRoute.provider && selectedRoute.model) {
          payload.route = selectedRoute;
        }
        const response = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "text/event-stream" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        if (!response.ok || controller.signal.aborted) {
          settle([]);
          return;
        }
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("text/event-stream")) {
          const payload2 = await response.json().catch(() => null);
          const items = Array.isArray(payload2?.suggestions) ? payload2.suggestions.filter((item) => typeof item === "string" && item !== "") : typeof payload2?.suggestion === "string" && payload2.suggestion !== "" ? [payload2.suggestion] : [];
          settle(items);
          return;
        }
        if (response.body === null) {
          const text = await response.text().catch(() => "");
          const done = parseSseText(text).find((event) => event.type === "done");
          settle(
            Array.isArray(done?.items) ? done.items.filter((item) => typeof item === "string" && item !== "") : []
          );
          return;
        }
        const terminal = await consumeStream(response.body, controller.signal, (event) => {
          if (controller.signal.aborted) return;
          if (event.type === "delta" && typeof event.text === "string") {
            setGhost(
              (previous) => previous.active && previous.mode === mode2 ? { ...previous, stream: previous.stream + event.text } : previous
            );
          } else if (event.type === "done") {
            const items = Array.isArray(event.items) ? event.items.filter((item) => typeof item === "string" && item !== "") : [];
            settle(items);
          } else if (event.type === "error") {
            settle([]);
          }
        });
        if (!terminal) settle([]);
      } catch {
        if (!controller.signal.aborted) settle([]);
      }
    },
    [sessionId]
  );
  import_react5.default.useEffect(() => {
    if (predictionsEnabled) return;
    abortRef.current?.abort();
    setGhost(NO_GHOST);
    setBox(null);
  }, [predictionsEnabled]);
  import_react5.default.useEffect(() => {
    if (!allowNext && ghost.mode === "next") {
      abortRef.current?.abort();
      setGhost(NO_GHOST);
      setBox(null);
    }
  }, [allowNext, ghost.mode]);
  import_react5.default.useEffect(() => {
    const onCompositionStart = () => {
      composingRef.current = true;
      abortRef.current?.abort();
      setGhost(NO_GHOST);
      setBox(null);
    };
    const onCompositionEnd = () => {
      composingRef.current = false;
      setCompositionEnd((value) => value + 1);
    };
    document.addEventListener("compositionstart", onCompositionStart, true);
    document.addEventListener("compositionend", onCompositionEnd, true);
    return () => {
      document.removeEventListener("compositionstart", onCompositionStart, true);
      document.removeEventListener("compositionend", onCompositionEnd, true);
    };
  }, []);
  import_react5.default.useEffect(() => {
    dismissedRef.current = null;
    abortRef.current?.abort();
    setGhost(NO_GHOST);
    setBox(null);
    return () => abortRef.current?.abort();
  }, [sessionId]);
  import_react5.default.useEffect(() => {
    abortRef.current?.abort();
    setGhost(NO_GHOST);
    if (dismissedRef.current !== null && dismissedRef.current.draft !== draft) {
      dismissedRef.current = null;
    }
  }, [draft]);
  import_react5.default.useEffect(() => {
    if (!running) return;
    abortRef.current?.abort();
    setGhost(NO_GHOST);
    dismissedRef.current = null;
  }, [running]);
  import_react5.default.useEffect(() => {
    if (sessionId === void 0 || sessionId === null) return void 0;
    if (!allowNext || running || draft !== "") return void 0;
    if (dismissedRef.current !== null && dismissedRef.current.draft === draft) return void 0;
    const timer = setTimeout(() => {
      if (composingRef.current) return;
      void request("next", "");
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [sessionId, running, draft, request, allowNext, compositionEnd]);
  import_react5.default.useEffect(() => {
    if (sessionId === void 0 || sessionId === null) return void 0;
    if (!allowContinue || draft.trim() === "" || draft.length < CONTINUE_MIN_CHARS) return void 0;
    if (isTriggerToken(draft)) return void 0;
    if (dismissedRef.current !== null && dismissedRef.current.draft === draft) return void 0;
    const timer = setTimeout(() => {
      if (composingRef.current) return;
      const found = elements();
      if (found === null) return;
      if (caretAtEnd(found.editor, draft) === null) return;
      if (hasComposerHint(found.editor)) return;
      void request("continue", draft.slice(-MAX_DRAFT_CHARS));
    }, TYPE_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [sessionId, draft, request, allowContinue, compositionEnd]);
  import_react5.default.useEffect(() => {
    const onVisibility = () => {
      if (!allowNext || document.hidden) return;
      if (draft !== "" || running) return;
      if (currentRef.current !== "" || dismissedRef.current !== null) return;
      if (sessionId === void 0 || sessionId === null) return;
      void request("next", "");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [draft, running, sessionId, request, allowNext]);
  const rawCandidate = ghost.items.length > 0 ? ghost.items[Math.min(ghost.index, ghost.items.length - 1)] ?? "" : streamingCandidate(ghost.stream, ghost.mode === "continue" ? "continue" : "next");
  const current2 = ghost.mode === "continue" ? joinContinuation(draft, rawCandidate) : rawCandidate;
  currentRef.current = current2;
  const hasCandidate = current2 !== "";
  const visible = predictionsEnabled && current2 !== "" && box !== null && (ghost.mode === "next" ? allowNext && draft === "" && !running : allowContinue && draft.trim() !== "" && !isTriggerToken(draft));
  import_react5.default.useLayoutEffect(() => {
    if (ghost.mode !== "next") return void 0;
    const measure = () => {
      const found2 = elements();
      if (found2 === null) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const cardRect = found2.card.getBoundingClientRect();
      const editorRect = found2.editor.getBoundingClientRect();
      if (editorRect.width <= 0 || editorRect.height <= 0) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const computed = window.getComputedStyle(found2.editor);
      const lineHeight = Number.parseFloat(computed.lineHeight);
      const paddingTop = Number.parseFloat(computed.paddingTop);
      const paddingLeft = Number.parseFloat(computed.paddingLeft);
      const topInset = Number.isFinite(paddingTop) ? paddingTop : EDITOR_INSET_TOP;
      const leftInset = Number.isFinite(paddingLeft) ? paddingLeft : EDITOR_INSET_LEFT;
      const next = {
        top: Math.max(0, Math.round(editorRect.top - cardRect.top + topInset)),
        left: Math.max(0, Math.round(editorRect.left - cardRect.left + leftInset)),
        right: Math.max(EDITOR_INSET_RIGHT, Math.round(cardRect.right - editorRect.right + EDITOR_SCROLL_MARGIN)),
        height: Number.isFinite(lineHeight) && lineHeight > 0 ? Math.round(lineHeight) : FALLBACK_LINE_HEIGHT
      };
      if (computed.direction === "rtl") {
        next.paddingLeft = "6px";
        next.paddingRight = "2px";
        next.direction = "rtl";
      }
      setBox((previous) => sameBox(previous, next) ? previous : next);
    };
    measure();
    const found = elements();
    let observer;
    if (found !== null && typeof ResizeObserver === "function") {
      observer = new ResizeObserver(measure);
      observer.observe(found.card);
      observer.observe(found.editor);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ghost.mode, draft, sessionId, running, hasCandidate]);
  import_react5.default.useLayoutEffect(() => {
    if (ghost.mode !== "continue") return void 0;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const found2 = elements();
      if (found2 === null) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const caret = caretAtEnd(found2.editor, draft);
      if (caret === null) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const editorRect = found2.editor.getBoundingClientRect();
      if (editorRect.width <= 0 || editorRect.height <= 0) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      if (hasComposerHint(found2.editor)) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const cardRect = found2.card.getBoundingClientRect();
      const computed = window.getComputedStyle(found2.editor);
      const lineHeight = Number.parseFloat(computed.lineHeight);
      const height = Number.isFinite(caret.height) && caret.height > 0 ? Math.round(caret.height) : Number.isFinite(lineHeight) && lineHeight > 0 ? Math.round(lineHeight) : FALLBACK_LINE_HEIGHT;
      const rtl = isRtlContext(computed.direction, draft);
      const left = Math.max(0, caret.left - cardRect.left);
      const lineRects = lineTextRects(found2.editor, caret);
      let maxWidth;
      if (rtl) {
        let limit = cardRect.left;
        for (const rect of lineRects) if (rect.right <= caret.left + 1) limit = Math.max(limit, rect.right);
        maxWidth = caret.left - limit - 16;
      } else {
        let limit = cardRect.right;
        for (const rect of lineRects) if (rect.left >= caret.left - 1) limit = Math.min(limit, rect.left);
        maxWidth = limit - (cardRect.left + left) - 16;
      }
      if (maxWidth < 48) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const top = caret.top - cardRect.top;
      if (top < 0 || top > cardRect.height - 8) {
        setBox((previous) => previous === null ? previous : null);
        return;
      }
      const next = rtl ? {
        top: Math.round(top),
        right: Math.max(0, Math.round(cardRect.right - caret.left)),
        maxWidth: Math.round(maxWidth),
        height,
        paddingTop: "0px",
        paddingRight: "3px",
        paddingBottom: "0px",
        paddingLeft: "4px",
        direction: "rtl"
      } : {
        top: Math.round(top),
        left: Math.round(left),
        maxWidth: Math.round(maxWidth),
        height
      };
      setBox((previous) => sameBox(previous, next) ? previous : next);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();
    document.addEventListener("selectionchange", schedule);
    document.addEventListener("scroll", schedule, true);
    const found = elements();
    window.addEventListener("resize", schedule);
    let observer;
    if (found !== null && typeof ResizeObserver === "function") {
      observer = new ResizeObserver(schedule);
      observer.observe(found.card);
      observer.observe(found.editor);
    }
    let mutations;
    if (found !== null && typeof MutationObserver === "function") {
      mutations = new MutationObserver(schedule);
      const filter = { attributes: true, attributeFilter: ["style", "class"] };
      mutations.observe(found.editor, filter);
      mutations.observe(found.card, filter);
    }
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", schedule);
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      mutations?.disconnect();
    };
  }, [ghost.mode, draft, sessionId, running, hasCandidate]);
  const accept = () => {
    const value = currentRef.current;
    if (value === "" || ghost.active) return;
    const expected = ghost.mode === "continue" ? draft + value : value;
    dismissedRef.current = { draft: expected };
    abortRef.current?.abort();
    setGhost(NO_GHOST);
    setBox(null);
    try {
      if (inputActions.insertText(value, inputActions.captureInsertion()) !== true) return;
    } catch {
      return;
    }
    try {
      const found = elements();
      if (found !== null && !found.card.contains(document.activeElement)) found.editor.focus();
    } catch {
    }
  };
  acceptRef.current = accept;
  const cycle = (delta) => {
    setGhost((previous) => {
      if (previous.items.length <= 1) return previous;
      const index = (previous.index + delta + previous.items.length) % previous.items.length;
      return { ...previous, index };
    });
  };
  cycleRef.current = cycle;
  import_react5.default.useEffect(() => {
    if (!visible) return void 0;
    const onKeyDown = (event) => {
      if (event.defaultPrevented) return;
      if (event.isComposing === true || event.keyCode === 229) return;
      const found = elements();
      if (found === null) return;
      const target = typeof Node !== "undefined" && event.target instanceof Node ? event.target : null;
      const inEditor = found.editor.contains(document.activeElement);
      const inCard = found.card.contains(document.activeElement) || target !== null && found.card.contains(target);
      if (!inCard) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismissedRef.current = { draft };
        abortRef.current?.abort();
        setGhost(NO_GHOST);
        setBox(null);
        return;
      }
      if (event.altKey && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        if (ghost.items.length <= 1) return;
        event.preventDefault();
        event.stopPropagation();
        cycleRef.current?.(event.key === "ArrowDown" ? 1 : -1);
        return;
      }
      if (event.key !== "Tab" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
      if (!inEditor || ghost.active) return;
      if (ghost.mode === "continue" && caretAtEnd(found.editor, draft) === null) return;
      if (ghost.mode === "continue" && hasComposerHint(found.editor)) {
        abortRef.current?.abort();
        setGhost(NO_GHOST);
        setBox(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      acceptRef.current?.();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [visible, draft, ghost.items.length, ghost.active, ghost.mode]);
  const anchor = h("span", {
    ref: anchorRef,
    "data-composer-prediction-anchor": "",
    "aria-hidden": "true",
    style: { display: "none" }
  });
  if (!visible || box === null) return anchor;
  return renderPredictionGhost({
    ghost,
    box,
    current: current2,
    t,
    anchor
  });
}
function renderPredictionGhost(options) {
  const { ghost, box, current: current2, t, anchor } = options;
  const continuation = ghost.mode === "continue";
  const style = continuation ? CONTINUE_GHOST_STYLE : NEXT_GHOST_STYLE;
  const showKeycap = !ghost.active && (!continuation || (box.maxWidth ?? 0) >= 96);
  const showBadge = ghost.items.length > 1;
  return h(
    import_react5.default.Fragment,
    null,
    h("style", null, PREDICTION_PLACEHOLDER_HIDE_CSS),
    h("span", { role: "status", "aria-live": "polite", "aria-atomic": "true", style: { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" } }, ghost.active ? "" : t("input.prediction.dismiss") || current2),
    h(
      "div",
      {
        style: { ...style, ...box, direction: box.direction === "rtl" ? "rtl" : "ltr" },
        "aria-hidden": "true",
        "data-composer-prediction": ghost.mode,
        title: current2
      },
      h("span", { style: continuation ? CONTINUE_TEXT_STYLE : TEXT_STYLE }, current2),
      showBadge ? h("span", { style: BADGE_STYLE, title: t("input.prediction.more") }, `${ghost.index + 1}/${ghost.items.length}`) : null,
      showKeycap ? h("kbd", { style: KEYCAP_STYLE, title: t("input.prediction.tab") }, "Tab") : null
    ),
    anchor ?? null
  );
}

// src/client/input-enhance/composer/composer-width.ts
var COMPOSER_MIN_WIDTH = 640;
var COMPOSER_EDGE_BUDGET = 176;
var HERO_WIDTH_VAR = "--die-hero-chat-width";
function initializeComposerWidth(storage) {
  const key = "dsh.conversation.contentWidth";
  try {
    const saved = Number(storage.getItem(key));
    if (Number.isFinite(saved) && saved > 0) return;
    storage.setItem(key, String(COMPOSER_MIN_WIDTH));
  } catch (error) {
    console.warn("[dsh-input-enhance] \u65E0\u6CD5\u521D\u59CB\u5316\u8F93\u5165\u533A\u5BBD\u5EA6\uFF0C\u5C06\u4F7F\u7528\u5BBF\u4E3B\u9ED8\u8BA4\u503C\u3002", error);
  }
}
function observeHeroWidthHandles(label) {
  const mounted = /* @__PURE__ */ new Map();
  const style = document.createElement("style");
  style.textContent = `[data-phase=hero]:has([data-conversation-scroll]){position:relative}[data-die-width-handle]{position:absolute;top:0;bottom:0;width:32px;padding:0;border:0;background:transparent;cursor:col-resize;touch-action:none;z-index:100;outline-offset:-5px}[data-die-width-handle=left]{right:calc(50% + var(--die-hero-chat-width, 640px) / 2 + 16px)}[data-die-width-handle=right]{left:calc(50% + var(--die-hero-chat-width, 640px) / 2 + 16px)}[data-die-width-handle]::after{content:'';position:absolute;top:calc(var(--die-pointer-y,50%) - 50px);height:100px;width:3px;left:14px;border-radius:3px;background:linear-gradient(transparent,var(--dsw-alias-scrollbar-hover-l1,#888),transparent);opacity:0}[data-die-width-handle]:hover::after,[data-die-width-handle]:focus-visible::after,[data-die-width-handle][data-dragging]::after{opacity:1}[data-phase=hero]:has([data-conversation-composer-overlay]) [data-die-width-handle]{display:none}`;
  document.head.append(style);
  const sync = () => {
    for (const [root, dispose] of mounted) {
      if (!root.isConnected || root.dataset.phase !== "hero") {
        dispose();
        mounted.delete(root);
      }
    }
    for (const root of document.querySelectorAll("[data-phase=hero]")) {
      if (mounted.has(root) || !root.querySelector("[data-conversation-scroll]")) continue;
      const body = root.querySelector('[class*="_body"]:has([data-conversation-scroll])') ?? root.querySelector('[class*="_body"]');
      const clamp = (value) => Math.min(Math.max(COMPOSER_MIN_WIDTH, value), Math.max(COMPOSER_MIN_WIDTH, root.clientWidth - COMPOSER_EDGE_BUDGET));
      const stored = () => {
        try {
          return localStorage.getItem("dsh.conversation.contentWidth") ?? void 0;
        } catch {
          return void 0;
        }
      };
      const current2 = () => {
        const own = root.style.getPropertyValue(HERO_WIDTH_VAR);
        const host = root.hasAttribute("data-die-hero-width") ? "" : body?.style.getPropertyValue("--dsh-chat-user-width") || getComputedStyle(root).getPropertyValue("--dsh-chat-user-width") || getComputedStyle(root).getPropertyValue("--dsh-chat-content-width");
        const raw = host || own || stored();
        return clamp(Number.parseFloat(raw ?? "") || COMPOSER_MIN_WIDTH);
      };
      const publish3 = (width, save) => {
        const value = clamp(width);
        root.style.setProperty(HERO_WIDTH_VAR, `${value}px`);
        root.dataset.dieHeroWidth = "";
        if (save) {
          try {
            localStorage.setItem("dsh.conversation.contentWidth", String(value));
          } catch (error) {
            console.warn("[dsh-input-enhance] \u65E0\u6CD5\u4FDD\u5B58\u8F93\u5165\u533A\u5BBD\u5EA6\u3002", error);
          }
        }
      };
      publish3(current2(), false);
      const abortDrags = [];
      const handles = ["left", "right"].map((side) => {
        const handle = document.createElement("button");
        handle.type = "button";
        handle.dataset.dieWidthHandle = side;
        handle.setAttribute("aria-label", label);
        let origin = 0;
        let initial = COMPOSER_MIN_WIDTH;
        let dragging = false;
        let pointerId;
        let last = COMPOSER_MIN_WIDTH;
        const delta = (event) => initial + (event.clientX - origin) * (side === "right" ? 2 : -2);
        const onWindowMove = (event) => {
          if (!dragging || event.pointerId !== pointerId) return;
          if (event.buttons === 0) {
            publish3(last, true);
            finish();
            return;
          }
          last = delta(event);
          publish3(last, false);
        };
        const onWindowEnd = (event) => {
          if (!dragging || event.pointerId !== pointerId) return;
          publish3(delta(event), true);
          finish();
        };
        const finish = () => {
          dragging = false;
          pointerId = void 0;
          delete handle.dataset.dragging;
          window.removeEventListener("pointermove", onWindowMove);
          window.removeEventListener("pointerup", onWindowEnd);
          window.removeEventListener("pointercancel", finish);
        };
        abortDrags.push(finish);
        handle.addEventListener("pointerdown", (event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          origin = event.clientX;
          initial = current2();
          last = initial;
          dragging = true;
          pointerId = event.pointerId;
          handle.dataset.dragging = "";
          try {
            handle.setPointerCapture(event.pointerId);
          } catch {
          }
          window.addEventListener("pointermove", onWindowMove);
          window.addEventListener("pointerup", onWindowEnd);
          window.addEventListener("pointercancel", finish);
        });
        handle.addEventListener("pointermove", (event) => {
          handle.style.setProperty("--die-pointer-y", `${event.clientY - handle.getBoundingClientRect().top}px`);
        });
        handle.addEventListener("lostpointercapture", (event) => {
          if (!dragging || event.pointerId !== pointerId) return;
          publish3(last, true);
          finish();
        });
        handle.addEventListener("keydown", (event) => {
          if (!["ArrowLeft", "ArrowRight", "Home"].includes(event.key)) return;
          event.preventDefault();
          const delta2 = (event.key === "ArrowRight" ? 1 : -1) * (side === "right" ? 1 : -1) * 20;
          publish3(event.key === "Home" ? COMPOSER_MIN_WIDTH : current2() + delta2, true);
        });
        root.append(handle);
        return handle;
      });
      mounted.set(root, () => {
        abortDrags.forEach((stop) => stop());
        handles.forEach((handle) => handle.remove());
        root.style.removeProperty(HERO_WIDTH_VAR);
        delete root.dataset.dieHeroWidth;
      });
    }
  };
  const observer = new MutationObserver(sync);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-phase"] });
  sync();
  return () => {
    observer.disconnect();
    mounted.forEach((dispose) => dispose());
    mounted.clear();
    style.remove();
  };
}

// src/client/input-enhance/composer/composer-style.ts
var COMPOSER_ENHANCE_STYLE = `
[data-phase=hero]:has([data-conversation-scroll]){container:die-new-conversation / inline-size}
[data-phase=hero] [class*="_body"]{--dsh-chat-user-width:inherit}
/* \u5FC5\u987B !important\uFF1A0.2.3 \u5BBF\u4E3B\u5728\u65B0\u5EFA\u9875\u4E5F\u4F1A\u628A\u504F\u597D\u884C\u5185\u53D1\u5E03\u5230\u6B63\u6587\u8282\u70B9\uFF08--dsh-chat-user-width\uFF09\uFF0C
   \u666E\u901A\u4F5C\u8005\u89C4\u5219\u538B\u4E0D\u8FC7\u884C\u5185\u58F0\u660E\uFF0C\u6620\u5C04\u4F1A\u53D8\u6210\u6B7B\u4EE3\u7801\uFF08\u62D6\u4E86\u6CA1\u53CD\u5E94\uFF09\u3002important \u53EA\u5728\u300C\u65B0\u5EFA\u9875 + \u63D2\u4EF6\u5DF2\u63A5\u7BA1\u5BBD\u5EA6\u300D
   \u65F6\u751F\u6548\uFF0C\u79BB\u5F00\u76F8\u4F4D\u6216\u6CE8\u9500\u65F6\u6807\u8BB0\u88AB\u79FB\u9664\uFF0C\u884C\u5185\u53D1\u5E03\u91CD\u65B0\u63A5\u7BA1\u3002 */
[data-die-hero-width][data-phase=hero] [class*="_body"]{--dsh-chat-user-width:var(--die-hero-chat-width)!important}
[data-phase=hero] [data-conversation-scroll][class]{--dsh-composer-side-clearance:16px;justify-content:flex-start;scrollbar-gutter:stable both-edges}
[data-phase=hero] [data-composer-seat]{flex:1 0 auto;min-height:100%}
[data-phase=hero] [data-composer-seat]>:has([class*="_composerHero"]){display:flex;flex:1;flex-direction:column}
[data-phase=hero] [class*="_composerHero"]{box-sizing:border-box;flex:1;width:100%;max-width:none;min-width:0;margin-inline:auto;gap:0;padding-bottom:32px}
[data-phase=hero] [class*="_composerHero"]>:first-child{box-sizing:border-box;flex:1;width:100%;max-width:768px;align-self:center;height:auto;min-height:340px;align-items:center;padding:32px 28px}
[data-phase=hero] [class*="_composerHero"]>:first-child>[class$="_stack"]{width:100%;max-width:none;min-width:0;align-items:center;gap:32px}
[data-phase=hero] [class*="_composerHero"] [class$="_headline"]{grid-template-columns:46px auto auto;font-size:34px;line-height:44px}
[data-phase=hero] [class*="_composerHero"] [class$="_fishHitbox"]{width:46px;height:46px}
[data-phase=hero] [class*="_composerHero"] [class$="_fishHitbox"]>svg{width:46px;height:auto}
@container die-new-conversation (width < 640px){
  [data-phase=hero] [class*="_composerHero"]>:first-child{padding:32px 24px;min-height:420px}
}
[data-conversation-scroll]{--dsh-composer-card-max-width:calc(var(--dsh-chat-content-width) + 32px);--dsh-composer-side-clearance:24px}
`;

// src/client/input-enhance/composer/InputHistoryDock.tsx
var import_react6 = require("react");

// src/client/input-enhance/composer/input-history.ts
var HISTORY_KEY = "michengai.codex-ui.input-history.v1";
var LEGACY_HISTORY_KEY = "michengai.btw.history.v1";
var MAX_STORAGE_LENGTH = 1e6;
var MAX_SCOPES = 100;
var InputHistory = class {
  constructor(storage, limit = 200, warn = console.warn) {
    this.storage = storage;
    this.limit = limit;
    this.warn = warn;
    __publicField(this, "scopes", /* @__PURE__ */ new Map());
    try {
      const current2 = storage?.getItem(HISTORY_KEY);
      const raw = current2 ?? storage?.getItem(LEGACY_HISTORY_KEY);
      if (!raw) return;
      if (raw.length > MAX_STORAGE_LENGTH) throw new Error("\u5386\u53F2\u6570\u636E\u8FC7\u5927");
      const data = JSON.parse(raw);
      if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error("\u5386\u53F2\u683C\u5F0F\u65E0\u6548");
      for (const [key, value] of Object.entries(data).slice(-MAX_SCOPES)) {
        if (Array.isArray(value)) this.scopes.set(key, value.filter((item) => typeof item === "string" && item.length <= 8e3).slice(-limit));
      }
      if (current2 === null || current2 === void 0) storage?.setItem(HISTORY_KEY, JSON.stringify(Object.fromEntries(this.scopes)));
    } catch {
      warn("\u8F93\u5165\u5386\u53F2\u8BFB\u53D6\u5931\u8D25\uFF0C\u672C\u6B21\u4F7F\u7528\u5185\u5B58\u5386\u53F2\u3002");
    }
  }
  list(scope) {
    return this.scopes.get(scope) ?? [];
  }
  add(scope, text) {
    if (!text.trim() || text.length > 8e3) return;
    const previous = this.scopes.get(scope) ?? [];
    if (previous.at(-1) === text) return;
    this.scopes.delete(scope);
    this.scopes.set(scope, [...previous, text].slice(-this.limit));
    while (this.scopes.size > MAX_SCOPES) this.scopes.delete(this.scopes.keys().next().value);
    let serialized = JSON.stringify(Object.fromEntries(this.scopes));
    while (serialized.length > MAX_STORAGE_LENGTH && this.scopes.size) {
      const oldest = this.scopes.keys().next().value;
      const entries = this.scopes.get(oldest);
      entries.shift();
      if (!entries.length) this.scopes.delete(oldest);
      serialized = JSON.stringify(Object.fromEntries(this.scopes));
    }
    try {
      this.storage?.setItem(HISTORY_KEY, serialized);
    } catch {
      this.warn("\u8F93\u5165\u5386\u53F2\u65E0\u6CD5\u4FDD\u5B58\u5230\u6D4F\u89C8\u5668\uFF0C\u672C\u6B21\u4ECD\u53EF\u4F7F\u7528\u3002");
    }
  }
};
var HistoryCursor = class {
  constructor() {
    __publicField(this, "index");
    __publicField(this, "original", "");
    __publicField(this, "displayed", "");
    __publicField(this, "entries", []);
  }
  reset() {
    this.index = void 0;
    this.entries = [];
  }
  move(direction, draft, entries) {
    if (this.index !== void 0 && draft !== this.displayed) this.reset();
    if (this.index === void 0) {
      if (direction !== -1 || draft !== "" || entries.length === 0) return void 0;
      this.original = draft;
      this.entries = [...entries];
      this.index = this.entries.length;
    }
    this.index = Math.max(0, Math.min(this.entries.length, this.index + direction));
    if (this.index === this.entries.length) {
      const restored = this.original;
      this.reset();
      return restored;
    }
    this.displayed = this.entries[this.index] ?? "";
    return this.displayed;
  }
};

// src/client/input-enhance/composer/history-scope.ts
var HISTORY_SCOPE_STORAGE_KEY = "codex-ui.composer.history-scope";
var HISTORY_SCOPE_STORAGE_EVENT = "codex-ui:history-scope-change";
var listeners4 = /* @__PURE__ */ new Set();
function safeStorage() {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {
  }
  return void 0;
}
function parseStoredHistoryScope(raw) {
  return raw === "workspace" ? "workspace" : "session";
}
var currentScope = parseStoredHistoryScope(safeStorage()?.getItem(HISTORY_SCOPE_STORAGE_KEY));
function getHistoryScope() {
  return currentScope;
}
function subscribeHistoryScope(listener) {
  listeners4.add(listener);
  return () => {
    listeners4.delete(listener);
  };
}
function publish() {
  for (const listener of [...listeners4]) {
    try {
      listener();
    } catch {
    }
  }
}
function setHistoryScope(scope) {
  currentScope = scope;
  try {
    safeStorage()?.setItem(HISTORY_SCOPE_STORAGE_KEY, scope);
  } catch {
  }
  publish();
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(new Event(HISTORY_SCOPE_STORAGE_EVENT));
    } catch {
    }
  }
}
function observeHistoryScope() {
  if (typeof window === "undefined") return () => {
  };
  const sync = () => {
    const next = parseStoredHistoryScope(safeStorage()?.getItem(HISTORY_SCOPE_STORAGE_KEY));
    if (next === currentScope) return;
    currentScope = next;
    publish();
  };
  const onStorage = (event) => {
    if (event.key !== null && event.key !== HISTORY_SCOPE_STORAGE_KEY) return;
    sync();
  };
  sync();
  window.addEventListener("storage", onStorage);
  window.addEventListener(HISTORY_SCOPE_STORAGE_EVENT, sync);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HISTORY_SCOPE_STORAGE_EVENT, sync);
  };
}

// src/client/input-enhance/composer/draft-attachments.ts
function hasDraftAttachments(state) {
  return (state.attachmentIds?.length ?? 0) > 0 || (state.imageIds?.length ?? 0) > 0;
}

// src/client/input-enhance/composer/input-history-keyboard.ts
function bindHistoryKeys(editor, adapter) {
  const cursor = new HistoryCursor();
  let composing = false;
  let writingHistory = false;
  const begin = () => {
    composing = true;
  };
  const end = () => {
    composing = false;
  };
  const changed = () => {
    if (!writingHistory) cursor.reset();
  };
  const keydown = (event) => {
    if (event.target !== editor && !editor.contains(event.target)) return;
    if (event.defaultPrevented || composing || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || adapter.blocked()) return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    const draft = adapter.draft();
    if (draft !== "" && !atHistoryBoundary(editor)) return;
    const next = cursor.move(event.key === "ArrowUp" ? -1 : 1, draft, adapter.entries());
    if (next === void 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    writingHistory = true;
    try {
      adapter.setDraft(next);
    } finally {
      writingHistory = false;
    }
  };
  editor.addEventListener("compositionstart", begin);
  editor.addEventListener("compositionend", end);
  editor.addEventListener("input", changed);
  editor.addEventListener("keydown", keydown, true);
  return () => {
    editor.removeEventListener("compositionstart", begin);
    editor.removeEventListener("compositionend", end);
    editor.removeEventListener("input", changed);
    editor.removeEventListener("keydown", keydown, true);
  };
}
function atHistoryBoundary(editor) {
  if (editor instanceof HTMLTextAreaElement) {
    return editor.selectionStart === editor.selectionEnd && (editor.selectionStart === 0 || editor.selectionEnd === editor.value.length);
  }
  const selection = editor.ownerDocument.getSelection();
  if (!selection?.isCollapsed || !selection.rangeCount || !editor.contains(selection.anchorNode)) return false;
  const caret = selection.getRangeAt(0);
  const before = editor.ownerDocument.createRange();
  before.selectNodeContents(editor);
  before.setEnd(caret.startContainer, caret.startOffset);
  const after = editor.ownerDocument.createRange();
  after.selectNodeContents(editor);
  after.setStart(caret.endContainer, caret.endOffset);
  return before.toString() === "" || after.toString() === "";
}
function findComposer(anchor) {
  let parent = anchor.parentElement;
  while (parent && parent !== document.body) {
    const editors = parent.querySelectorAll('textarea:not([disabled]), [data-lexical-editor="true"][contenteditable="true"]');
    if (editors.length === 1) return editors[0];
    if (editors.length > 1) return void 0;
    parent = parent.parentElement;
  }
  return void 0;
}

// src/client/input-enhance/composer/InputHistoryDock.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function InputHistoryHint({ t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("style", { children: `
    [data-composer-card] [data-input-scroll]{container:die-composer-input / inline-size}
    [data-composer-card] [data-composer-placeholder]{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
    [data-composer-card] [data-composer-placeholder]::after{
      content:${JSON.stringify(t("input.historyHint"))};
      color:var(--dsw-alias-label-caption);font-size:12px;line-height:18px;
      white-space:nowrap;flex:0 0 auto;margin-right:8px;
    }
    @container die-composer-input (max-width:560px){
      [data-composer-card] [data-composer-placeholder]::after{display:none}
    }
    @media(max-width:640px){
      [data-composer-card] [data-composer-placeholder]::after{display:none}
    }
  ` });
}
function InputHistoryDock({ ctx, sessionId, history, seen }) {
  const anchor = (0, import_react6.useRef)(null);
  const scopeMode = (0, import_react6.useSyncExternalStore)(subscribeHistoryScope, getHistoryScope, getHistoryScope);
  (0, import_react6.useEffect)(() => {
    const sessions2 = ctx.sessions;
    const binding = sessions2.binding(sessionId);
    if (binding === void 0) return;
    const scope = scopeMode === "workspace" ? sessions2.list.getSnapshot().byId[sessionId]?.cwd ?? sessionId : sessionId;
    const input = ctx.conversation.input.for(binding.ctx);
    const menu = ctx.inputTriggers.sessionOf(binding.ctx).menu;
    seen.set(binding, binding.eventSource.getSnapshot().revision);
    const collect = () => {
      const snapshot2 = binding.eventSource.getSnapshot();
      if (snapshot2.change.kind !== "replace" && snapshot2.revision <= (seen.get(binding) ?? -1)) return;
      seen.set(binding, snapshot2.revision);
      if (snapshot2.change.kind !== "append") return;
      for (const entry of snapshot2.change.entries) {
        if (entry.event.type !== "user/message" || entry.event.data.source?.kind !== "user") continue;
        const text = entry.event.data.content.filter((block) => block.type === "text").map((block) => block.text).join("");
        history.add(scope, text);
      }
    };
    const offEvents = binding.eventSource.subscribe(collect);
    let previous = input.state.getSnapshot();
    const offInput = input.state.subscribe(() => {
      const next = input.state.getSnapshot();
      if (previous.phase === "submitting" && next.phase === "plain" && next.draft === "" && !hasDraftAttachments(previous) && previous.occurrences.length === 0) {
        history.add(scope, previous.draft);
      }
      previous = next;
    });
    let editor;
    let offKeys = () => {
    };
    const connect = () => {
      const next = anchor.current === null ? void 0 : findComposer(anchor.current);
      if (next === editor) return;
      offKeys();
      editor = next;
      if (editor === void 0) return;
      offKeys = bindHistoryKeys(editor, {
        draft: () => input.state.getSnapshot().draft,
        entries: () => history.list(scope),
        setDraft: (text) => input.setDraft(text),
        blocked: () => {
          const state = input.state.getSnapshot();
          return state.phase === "adjudicating" || state.phase === "submitting" || hasDraftAttachments(state) || state.occurrences.length > 0 || menu.getSnapshot().open;
        }
      });
    };
    connect();
    const parent = anchor.current?.parentElement?.parentElement;
    const observer = new MutationObserver(connect);
    if (parent !== null && parent !== void 0) observer.observe(parent, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      offKeys();
      offInput();
      offEvents();
    };
  }, [ctx, sessionId, history, seen, scopeMode]);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { ref: anchor, hidden: true });
}
function registerInputHistory(ctx) {
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    console.warn("[dsh-input-enhance] \u6D4F\u89C8\u5668\u5B58\u50A8\u4E0D\u53EF\u7528\uFF0C\u4F7F\u7528\u5185\u5B58\u8F93\u5165\u5386\u53F2\u3002");
  }
  const history = new InputHistory(storage);
  const seen = /* @__PURE__ */ new WeakMap();
  const stopScope = observeHistoryScope();
  function Dock(props) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(InputHistoryDock, { ctx, sessionId: props.session.sessionId, history, seen });
  }
  const unregisterDock = ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
    name: "conversation.input.dock",
    id: "dsh-input-enhance-history",
    order: -100
  }, Dock));
  const unregisterHint = ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
    name: "conversation.input.dock",
    id: "dsh-input-enhance-history-hint",
    order: -100,
    locale: NS2
  }, InputHistoryHint));
  return () => {
    stopScope();
    unregisterDock();
    unregisterHint();
  };
}

// src/client/input-enhance/composer/prediction-state.ts
var PREDICTION_STORAGE_KEY = "codex-ui.composer.prediction";
var PREDICTION_STORAGE_EVENT = "codex-ui:prediction-change";
var listeners5 = /* @__PURE__ */ new Set();
function safeGetItem(key) {
  try {
    if (typeof localStorage !== "undefined") return localStorage.getItem(key);
  } catch {
  }
  return null;
}
function safeSetItem(key, value) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
  }
}
function parseStoredMode(raw) {
  if (raw === "off" || raw === "false" || raw === "0") return "off";
  if (raw === "continue") return "continue";
  return "all";
}
var subPluginEnabled = true;
var currentMode = parseStoredMode(safeGetItem(PREDICTION_STORAGE_KEY));
var hostAllowed = true;
var conflictWith = void 0;
function snapshot() {
  const effective = subPluginEnabled && hostAllowed && currentMode !== "off";
  return {
    subPluginEnabled,
    userEnabled: currentMode !== "off",
    mode: currentMode,
    hostAllowed,
    conflictWith,
    enabled: effective,
    nextEnabled: effective && currentMode === "all",
    continueEnabled: effective && (currentMode === "continue" || currentMode === "all")
  };
}
var cached = snapshot();
function publish2() {
  const next = snapshot();
  if (next.subPluginEnabled === cached.subPluginEnabled && next.userEnabled === cached.userEnabled && next.mode === cached.mode && next.hostAllowed === cached.hostAllowed && next.conflictWith === cached.conflictWith && next.enabled === cached.enabled && next.nextEnabled === cached.nextEnabled && next.continueEnabled === cached.continueEnabled) {
    return;
  }
  cached = next;
  for (const listener of [...listeners5]) {
    try {
      listener();
    } catch {
    }
  }
}
function getPredictionSettingsState() {
  return cached;
}
function subscribePredictionSettings(listener) {
  listeners5.add(listener);
  return () => listeners5.delete(listener);
}
function setPredictionMode(mode) {
  currentMode = mode;
  safeSetItem(PREDICTION_STORAGE_KEY, mode);
  publish2();
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(new Event(PREDICTION_STORAGE_EVENT));
    } catch {
    }
  }
}
function setHostPredictionAllowed(allowed, conflictPlugin) {
  hostAllowed = allowed;
  conflictWith = allowed ? void 0 : conflictPlugin;
  publish2();
}
function setSubPluginEnabled(enabled) {
  subPluginEnabled = enabled;
  publish2();
}
function observePredictionSettings() {
  if (typeof window === "undefined") return () => {
  };
  const onStorage = (event) => {
    if (event.key !== null && event.key !== PREDICTION_STORAGE_KEY) return;
    currentMode = parseStoredMode(safeGetItem(PREDICTION_STORAGE_KEY));
    publish2();
  };
  const onLocal = () => {
    currentMode = parseStoredMode(safeGetItem(PREDICTION_STORAGE_KEY));
    publish2();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PREDICTION_STORAGE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PREDICTION_STORAGE_EVENT, onLocal);
  };
}

// src/client/input-enhance/composer/index.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var PREDICTION_SLOT_ID = "dsh-input-enhance-prediction";
var PREDICTION_SLOT_ORDER = 50;
var COMPOSER_ENHANCEMENT_STYLE_ID = "dsh-input-enhance-composer-style";
function installComposerStyles(doc = document) {
  if (doc.getElementById(COMPOSER_ENHANCEMENT_STYLE_ID) !== null) return () => {
  };
  const style = doc.createElement("style");
  style.id = COMPOSER_ENHANCEMENT_STYLE_ID;
  style.textContent = COMPOSER_ENHANCE_STYLE;
  (doc.head ?? doc.documentElement).appendChild(style);
  return () => {
    if (style.parentNode !== null) style.remove();
  };
}
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return void 0;
  }
}
async function fetchComposerStatus() {
  try {
    const response = await fetch(INPUT_ENHANCE_API_ENDPOINTS.composer, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) return { enabled: false, prediction: false, explicitlyDisabled: false };
    const data = await response.json();
    const enabled = data?.enabled === true;
    const conflictWith2 = typeof data?.conflictWith === "string" && data.conflictWith.trim() !== "" ? data.conflictWith.trim() : void 0;
    return {
      enabled,
      prediction: data?.prediction !== false,
      explicitlyDisabled: data?.enabled === false,
      ...conflictWith2 !== void 0 ? { conflictWith: conflictWith2 } : {}
    };
  } catch {
    return { enabled: false, prediction: false, explicitlyDisabled: false };
  }
}
function observeComposerEnhancements(ctx) {
  let disposed = false;
  let cleanActive;
  let registerPrediction;
  let unregisterPrediction;
  const syncPredictionSlot = (allowed) => {
    if (!allowed) {
      unregisterPrediction?.();
      unregisterPrediction = void 0;
      return;
    }
    if (!unregisterPrediction && registerPrediction) {
      unregisterPrediction = registerPrediction();
    }
  };
  const activate = () => {
    const cleaners = [];
    const t = ctx.locale.bind(NS2);
    cleaners.push(installComposerStyles(document));
    const storage = browserStorage();
    if (storage) initializeComposerWidth(storage);
    cleaners.push(observeHeroWidthHandles(t("home.resizeInput")));
    cleaners.push(registerInputHistory(ctx));
    function PredictionSlot(props) {
      const prediction = (0, import_react7.useSyncExternalStore)(subscribePredictionSettings, getPredictionSettingsState, getPredictionSettingsState);
      if (!prediction.hostAllowed) return null;
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        ComposerPredictionOverlay,
        {
          ...props,
          enabled: prediction.enabled,
          mode: prediction.mode,
          nextEnabled: prediction.nextEnabled,
          continueEnabled: prediction.continueEnabled,
          ctx,
          t
        }
      );
    }
    registerPrediction = () => ctx.slots.inject("conversation.input.overlay", () => ctx.slots.register({
      name: "conversation.input.overlay",
      id: PREDICTION_SLOT_ID,
      order: PREDICTION_SLOT_ORDER,
      locale: NS2
    }, PredictionSlot));
    unregisterPrediction = registerPrediction();
    cleaners.push(() => {
      unregisterPrediction?.();
      unregisterPrediction = void 0;
      registerPrediction = void 0;
    });
    cleaners.push(observePredictionSettings());
    return () => {
      for (const clean of cleaners.reverse()) {
        try {
          clean();
        } catch {
        }
      }
      if (typeof document !== "undefined") {
        document.querySelectorAll("[data-die-width-handle]").forEach((el) => el.remove());
      }
    };
  };
  let retryTimer;
  let startupRetryCount = 0;
  const MAX_STARTUP_RETRIES = 3;
  const clearRetry = () => {
    if (retryTimer !== void 0) {
      clearTimeout(retryTimer);
      retryTimer = void 0;
    }
  };
  const sync = async (allowStartupRetry = false) => {
    if (disposed) return;
    const status = await fetchComposerStatus();
    if (disposed) return;
    setSubPluginEnabled(status.enabled);
    setHostPredictionAllowed(status.prediction, status.conflictWith);
    if (status.enabled) {
      clearRetry();
      startupRetryCount = 0;
      if (!cleanActive) cleanActive = activate();
      syncPredictionSlot(status.prediction);
      return;
    }
    cleanActive?.();
    cleanActive = void 0;
    if (status.explicitlyDisabled) {
      clearRetry();
      return;
    }
    if (allowStartupRetry && startupRetryCount < MAX_STARTUP_RETRIES) {
      startupRetryCount += 1;
      const delay = startupRetryCount * 1e3;
      clearRetry();
      retryTimer = setTimeout(() => {
        retryTimer = void 0;
        if (!disposed) void sync(true);
      }, delay);
      return;
    }
    clearRetry();
  };
  cleanActive = activate();
  void sync(true);
  const onFocus = () => {
    void sync();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocus);
  }
  let observer;
  if (typeof document !== "undefined") {
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
          for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
            if (node instanceof HTMLElement) {
              if (node.getAttribute("data-shortcut-modal") === "settings" || node.querySelector?.('[data-shortcut-modal="settings"]')) {
                void sync();
                return;
              }
            }
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  return () => {
    disposed = true;
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", onFocus);
    }
    observer?.disconnect();
    clearRetry();
    cleanActive?.();
    cleanActive = void 0;
  };
}

// src/client/input-enhance/composer/ComposerSettingsCard.tsx
var import_react10 = require("react");
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/input-enhance/section-card-styles.ts
var SECTION_CARD_CSS = `
.die-section-card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px 20px;
  background: var(--dsw-alias-bg-layer-2, #18181b);
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.08));
  border-radius: 12px;
  margin-bottom: 16px;
}
body:not([data-ds-dark-theme]) .die-section-card {
  background: var(--dsw-alias-bg-layer-2, #ffffff);
  border-color: var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
}
html[data-dsh-glass] .die-section-card {
  background: var(--dsw-alias-bg-layer-2, #18181b) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
html[data-dsh-glass] body:not([data-ds-dark-theme]) .die-section-card {
  background: var(--dsw-alias-bg-layer-2, #ffffff) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
}
.die-section-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.die-section-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}
.die-section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}
.die-section-desc {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
`;
var SETTINGS_ROW_CSS = `
.die-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.die-settings-row-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.die-settings-row-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
}
.die-settings-row-hint {
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-label-tertiary);
}
`;

// src/client/input-enhance/composer/PredictionModelPicker.tsx
var import_react9 = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/input-enhance/host-icons.ts
var import_react8 = __toESM(require("react"), 1);
var primitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
function createFallbackIcon(pathData) {
  return function FallbackIcon(props) {
    return import_react8.default.createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: props.size ?? 16,
        height: props.size ?? 16,
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: props.className
      },
      import_react8.default.createElement("path", { d: pathData })
    );
  };
}
var FALLBACK_CHECK = createFallbackIcon("M3 8.5l3.5 3.5 6.5-7");
var FALLBACK_DOWNLOAD = createFallbackIcon("M8 2v9m0 0l-3-3m3 3l3-3M3 13h10");
var FALLBACK_LIST_PEN = createFallbackIcon("M3 4h10M3 8h6M3 12h4m6-3l2 2-5 5H9v-2l5-5z");
var FALLBACK_LOADING = createFallbackIcon("M8 2a6 6 0 1 0 6 6");
var FALLBACK_REFRESH = createFallbackIcon("M2.5 8a5.5 5.5 0 1 0 1.2-3.4M2.5 3v3h3");
var FALLBACK_CHEVRON_DOWN = createFallbackIcon("M4 6l4 4 4-4");
function resolveHostIcon(icons, candidates, fallback) {
  for (const name of candidates) {
    const icon = icons[name];
    if (icon !== void 0) return icon;
  }
  if (fallback !== void 0) return fallback;
  throw new Error(`\u5BBF\u4E3B\u7F3A\u5C11\u56FE\u6807 ${candidates[0] ?? "(\u7A7A\u5019\u9009)"}`);
}
function hostIcon(modern, legacy, fallback) {
  return resolveHostIcon(
    primitives,
    [modern, legacy, modern.replace("Medium", "Regular"), modern.replace("OutlineMedium", "OutlineRegular")],
    fallback
  );
}
var IconCheckOutlineMedium = hostIcon("IconCheckOutlineMedium", "IconCheckOutline16", FALLBACK_CHECK);
var IconDownloadOutlineMedium = hostIcon("IconDownloadOutlineMedium", "IconDownloadOutline16", FALLBACK_DOWNLOAD);
var IconListPenOutlineMedium = hostIcon("IconListPenOutlineMedium", "IconListPenOutline16", FALLBACK_LIST_PEN);
var IconLoadingOutlineMedium = hostIcon("IconLoadingOutlineMedium", "IconLoadingOutline16", FALLBACK_LOADING);
var IconRefreshOutlineMedium = hostIcon("IconRefreshOutlineMedium", "IconRefreshOutline16", FALLBACK_REFRESH);
var IconChevronDownOutlineMedium = hostIcon("IconChevronDownOutlineMedium", "IconChevronDownOutline", FALLBACK_CHEVRON_DOWN);

// src/client/input-enhance/composer/PredictionModelPicker.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var cachedProviders = null;
function PredictionModelPicker({ t, disabled = false }) {
  const currentRoute = (0, import_react9.useSyncExternalStore)(subscribePredictionRoute, getPredictionRoute, getPredictionRoute);
  const [open, setOpen] = (0, import_react9.useState)(false);
  const [providers, setProviders] = (0, import_react9.useState)(() => cachedProviders ?? []);
  (0, import_react9.useEffect)(() => {
    if (!open) return;
    if (cachedProviders !== null) {
      setProviders(cachedProviders);
      return;
    }
    let cancelled = false;
    fetch(INPUT_ENHANCE_API_ENDPOINTS.composerModels).then((res) => res.ok ? res.json() : null).then((data) => {
      if (cancelled || !data?.ok || !Array.isArray(data.providers)) return;
      cachedProviders = data.providers;
      setProviders(data.providers);
    }).catch(() => {
    });
    return () => {
      cancelled = true;
    };
  }, [open]);
  const handleSelect = (id) => {
    setOpen(false);
    if (id === "__follow_session__") {
      setPredictionRoute(null);
      return;
    }
    if (id.startsWith("model::")) {
      const [, p, m] = id.split("::");
      if (p && m) {
        setPredictionRoute({ provider: p, model: m });
      }
      return;
    }
    if (id.startsWith("effort::")) {
      const [, p, m, eff] = id.split("::");
      if (p && m) {
        if (eff === "__auto__") {
          setPredictionRoute({ provider: p, model: m });
        } else {
          setPredictionRoute({ provider: p, model: m, reasoningEffort: eff });
        }
      }
    }
  };
  const triggerText = (() => {
    if (!currentRoute || !currentRoute.provider || !currentRoute.model) {
      return t("composer.modelFollowSession") || "\u8DDF\u968F\u5F53\u524D\u4F1A\u8BDD (\u9ED8\u8BA4)";
    }
    let foundModelName = currentRoute.model;
    for (const p of providers) {
      if (p.id === currentRoute.provider) {
        const m = p.models.find((item) => item.id === currentRoute.model);
        if (m?.name) foundModelName = m.name;
        break;
      }
    }
    if (currentRoute.reasoningEffort) {
      return `${foundModelName} \xB7 ${currentRoute.reasoningEffort}`;
    }
    return foundModelName;
  })();
  const selectedId = (() => {
    if (!currentRoute || !currentRoute.provider || !currentRoute.model) {
      return "__follow_session__";
    }
    if (currentRoute.reasoningEffort) {
      return `effort::${currentRoute.provider}::${currentRoute.model}::${currentRoute.reasoningEffort}`;
    }
    for (const p of providers) {
      if (p.id === currentRoute.provider) {
        const m = p.models.find((item) => item.id === currentRoute.model);
        if (m?.reasoning?.efforts && m.reasoning.efforts.length > 0) {
          return `effort::${currentRoute.provider}::${currentRoute.model}::__auto__`;
        }
        break;
      }
    }
    return `model::${currentRoute.provider}::${currentRoute.model}`;
  })();
  const items = [
    {
      id: "__follow_session__",
      label: t("composer.modelFollowSession") || "\u8DDF\u968F\u5F53\u524D\u4F1A\u8BDD (\u9ED8\u8BA4)"
    }
  ];
  if (providers.length > 0) {
    items.push({ type: "separator", id: "sep_follow" });
    for (const p of providers) {
      items.push({ type: "label", id: `group_${p.id}`, text: p.name });
      for (const m of p.models) {
        const efforts = m.reasoning?.efforts ?? [];
        if (efforts.length === 0) {
          items.push({
            id: `model::${p.id}::${m.id}`,
            label: m.name || m.id
          });
        } else {
          const submenuEntries = [
            {
              id: `effort::${p.id}::${m.id}::__auto__`,
              label: t("composer.effortAuto") || "\u81EA\u52A8\u6700\u4F4E\u6863 (\u63A8\u8350)"
            }
          ];
          for (const eff of efforts) {
            submenuEntries.push({
              id: `effort::${p.id}::${m.id}::${eff.id}`,
              label: eff.name ? `${eff.name} (${eff.id})` : eff.id
            });
          }
          items.push({
            id: `model_parent::${p.id}::${m.id}`,
            label: m.name || m.id,
            submenu: submenuEntries
          });
        }
      }
    }
  }
  const triggerButton = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    import_dsh_client_ui_primitives.Button,
    {
      variant: "outline",
      size: "sm",
      disabled,
      "aria-expanded": open,
      "aria-haspopup": "menu",
      className: `die-prediction-model-trigger ${open ? "is-open" : ""}`,
      onClick: () => {
        if (!disabled) setOpen((prev) => !prev);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "die-prediction-model-label", title: triggerText, children: triggerText }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          IconChevronDownOutlineMedium,
          {
            size: 12,
            className: `die-prediction-model-arrow ${open ? "is-rotated" : ""}`
          }
        )
      ]
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "die-prediction-model-picker-root", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("style", { children: `
        .die-prediction-model-picker-root {
          display: inline-flex;
          align-items: center;
          position: relative;
        }
        .die-prediction-model-trigger {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          min-width: 140px;
          max-width: 280px;
          height: 32px;
          padding: 0 10px;
          font-size: 13px;
          border-radius: 6px;
        }
        .die-prediction-model-label {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex: 1 1 auto;
          text-align: left;
        }
        .die-prediction-model-arrow {
          flex: 0 0 auto;
          transition: transform 150ms ease;
          opacity: 0.7;
        }
        .die-prediction-model-arrow.is-rotated {
          transform: rotate(180deg);
        }
      ` }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      import_dsh_client_ui_primitives.Menu,
      {
        open,
        anchor: triggerButton,
        items,
        selectedId,
        onClose: () => setOpen(false),
        onSelect: handleSelect,
        portal: true,
        dense: true,
        align: "end"
      }
    )
  ] });
}

// src/client/input-enhance/composer/ComposerSettingsCard.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function ComposerSettingsCard({ t }) {
  const state = (0, import_react10.useSyncExternalStore)(subscribePredictionSettings, getPredictionSettingsState, getPredictionSettingsState);
  const historyScope = (0, import_react10.useSyncExternalStore)(subscribeHistoryScope, getHistoryScope, getHistoryScope);
  if (!state.subPluginEnabled) {
    return null;
  }
  const lockedByHost = !state.hostAllowed;
  const lockedHint = state.conflictWith ? t("composer.predictionConflict").replace("{plugin}", state.conflictWith) : t("composer.predictionLocked");
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-section-card die-composer-settings", "aria-label": t("composer.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("style", { children: SECTION_CARD_CSS + SETTINGS_ROW_CSS }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "die-section-header", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-section-title-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h3", { className: "die-section-title", children: t("composer.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "die-section-desc", children: t("composer.desc") })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row-label", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-title", children: t("composer.prediction") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-hint", children: lockedByHost ? lockedHint : t("composer.predictionHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        import_dsh_client_ui_primitives2.SegmentedControl,
        {
          id: "die-prediction-mode",
          label: t("composer.prediction"),
          value: state.mode,
          disabled: lockedByHost,
          options: [
            { value: "off", label: t("composer.modeOff") },
            { value: "continue", label: t("composer.modeContinue") },
            { value: "all", label: t("composer.modeAll") }
          ],
          onChange: (nextMode) => {
            if (lockedByHost) return;
            setPredictionMode(nextMode);
          }
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row-label", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-title", children: t("composer.predictionModel") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-hint", children: t("composer.predictionModelHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(PredictionModelPicker, { t, disabled: lockedByHost || state.mode === "off" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "die-settings-row-label", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-title", children: t("composer.historyScope") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "die-settings-row-hint", children: t("composer.historyScopeHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        import_dsh_client_ui_primitives2.SegmentedControl,
        {
          id: "die-history-scope",
          label: t("composer.historyScope"),
          value: historyScope,
          options: [
            { value: "session", label: t("composer.historyScopeSession") },
            { value: "workspace", label: t("composer.historyScopeWorkspace") }
          ],
          onChange: (nextScope) => {
            setHistoryScope(nextScope);
          }
        }
      )
    ] })
  ] });
}

// src/client/input-enhance/InputEnhanceSettingsSection.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
var SECTION_CSS = `
.die-settings-section{box-sizing:border-box;width:100%;max-width:960px;margin:0 auto;padding:20px 24px 32px;display:flex;flex-direction:column;gap:16px;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family)}
`;
function InputEnhanceSettingsSection(props) {
  const { t } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "die-settings-section", "aria-label": t("settings.nav"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("style", { children: SECTION_CSS }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ComposerSettingsCard, { t })
  ] });
}

// src/client/index.tsx
var inject = [];
function report(step, error) {
  try {
    console.warn(`[prompt-enhance] ${step} failed; that feature stays off.`, error);
  } catch {
  }
  return () => {
  };
}
function apply(ctx) {
  ensureStyles();
  ctx.inject(["locale"], (localeCtx) => {
    ctx.effect(() => {
      try {
        return localeCtx.locale.register(NS, dictionaries);
      } catch (error) {
        return report("dictionary registration", error);
      }
    }, "dsh-prompt-studio: dictionaries");
  });
  ctx.inject(["locale"], (localeCtx) => {
    ctx.effect(() => {
      try {
        return localeCtx.locale.register(NS2, dictionaries2);
      } catch (error) {
        return report("input enhancement dictionary registration", error);
      }
    }, "dsh-input-enhance: dictionaries");
  });
  setClientSettings(decodeClientSettings(void 0));
  installClientSettingsSource(ctx, {
    rowIds: PROMPT_ENHANCE_ROW_IDS,
    onSection: (section) => setClientSettings(decodeClientSettings(section))
  });
  ctx.inject(["slots"], (slotsCtx) => {
    const slots = slotsCtx.slots;
    if (slots === void 0) return;
    return slots.inject("conversation.input.right", () => {
      try {
        return slots.register(
          { name: "conversation.input.right", id: "prompt-enhance", order: 60, locale: NS },
          EnhanceButton
        );
      } catch (error) {
        return report("composer enhance button slot", error);
      }
    });
  });
  ctx.inject(["slots"], (slotsCtx) => {
    const slots = slotsCtx.slots;
    if (slots === void 0) return;
    return slots.inject("conversation.input.dock", () => {
      try {
        return slots.register(
          { name: "conversation.input.dock", id: "prompt-enhance-undo", order: 90, locale: NS },
          UndoBar
        );
      } catch (error) {
        return report("undo bar slot", error);
      }
    });
  });
  ctx.inject(["slots", "locale"], (settingsCtx) => {
    const slots = settingsCtx.slots;
    if (slots === void 0) return;
    return slots.inject("settings.section", () => {
      try {
        return slots.register(
          {
            name: "settings.section",
            id: "dsh-input-enhance",
            order: 100,
            locale: NS2,
            label: () => settingsCtx.locale.bind(NS2)("settings.nav")
          },
          InputEnhanceSettingsSection
        );
      } catch (error) {
        return report("input enhancement settings section", error);
      }
    });
  });
  ctx.inject(["slots", "locale", "sessions", "conversation", "inputTriggers"], (composerCtx) => {
    ctx.effect(() => {
      try {
        return observeComposerEnhancements(composerCtx);
      } catch (error) {
        return report("input enhancement composer wiring", error);
      }
    }, "dsh-input-enhance: composer enhancements");
  });
  ctx.effect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing) return;
      const settings = getClientSettings();
      if (!settings.enabled) return;
      const combo = parseShortcut(settings.shortcut);
      if (!matchesShortcut(event, combo)) return;
      const target = shortcutTarget();
      if (target === void 0) return;
      event.preventDefault();
      event.stopPropagation();
      target();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, "dsh-prompt-studio: shortcut");
}

		return module.exports;
	}
});

