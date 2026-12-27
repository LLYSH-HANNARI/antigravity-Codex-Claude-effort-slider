#!/usr/bin/env node
/**
 * 动态代码索引生成器与检索 CLI（零外部依赖）
 *
 * 输出目录：`<root>/.code-index/`（已加入 `.gitignore`，不上传 Git）
 * - `.code-index/index.md`   人类与 AI Agent 按需速查的 Markdown 索引表
 * - `.code-index/index.json` 含文件 mtime/size/精确起止行范围的结构化索引
 *
 * 常用命令：
 * - `node scripts/code-index.mjs` / `--write`     强制全量重建本地索引
 * - `node scripts/code-index.mjs --sync`          检测文件改动，仅在过时时增量刷新（未变动 <10ms 退出）
 * - `node scripts/code-index.mjs --check`         检查索引是否与当前工作区同步（过时返回退出码 1）
 * - `node scripts/code-index.mjs --find <kw>`     查前自动保鲜并按符号/区块/测试/路由关键词定位精确行号
 * - `node scripts/code-index.mjs --section <kw>`  查前自动保鲜并输出指定文件或区块的大纲
 * - `node scripts/code-index.mjs --watch`         监听核心源码目录改动并自动防抖刷新行号
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_ROOT_DIR = path.resolve(__dirname, "..");
export const INDEX_SCHEMA_VERSION = 1;
export const INDEX_DIR_NAME = ".code-index";

const STATIC_ROLE_SUMMARIES = Object.freeze({
  "lib/client.js": "核心 UMD 客户端（i18n / 物理引擎 / 星穹与 Claude 渲染 / 右键面板 / 单一桥接状态中心 / Antigravity Fiber 观察器与拖动回正）",
  "lib/sidecar-panel.html": "Antigravity 原生 Plugins Sidecar 控制面板（7 语 UI / 外观热同步 / 状态轮询代际防竞态 / 更新与卸载）",
  "preview/make-preview.mjs": "单页观星台演示生成器（内联真实 lib/client.js 生成 preview/panel.html 与 dist/index.html）",
  "tools/patch-asar.cjs": "Node 版 Electron ASAR 与 IDE 补丁调试/兼容工具",
  "tools/inject-cdp.cjs": "CDP WebSocket 实时热注入调试脚本（不修改磁盘包）",
  "tools/cli-install.cjs": "命令行安装入口薄包装脚本",
  "scripts/generate-manifest.mjs": "GitHub Release 自更新 manifest.json 生成器（含 SHA-256 与 minLoaderVersion）",
  "scripts/code-index.mjs": "本地动态代码索引生成器与按需检索 CLI（产出 .code-index/index.md 与 index.json）",
  "test/client.test.mjs": "客户端全链路自动化回归测试套件（物理 / 渲染 / Fiber / 桥接同步 / 拖动回正 / 60fps 性能铁律）",
  "test/code-index.test.mjs": "动态代码索引解析器与行号自动保鲜回归测试"
});

const EXCLUDED_FILES = new Set([
  "preview/panel.html"
]);

const WATCH_DIRS = ["lib", "installer/src", "test", "preview", "tools", "scripts"];

function toPosixPath(relPath) {
  return String(relPath || "").replace(/\\/g, "/");
}

function sha1Short(text) {
  return crypto.createHash("sha1").update(text, "utf8").digest("hex").slice(0, 12);
}

/**
 * 收集核心源码文件（按确定性顺序返回相对 POSIX 路径），自动排除生成物、二进制与媒体资产。
 */
export function collectTargetFiles(rootDir = DEFAULT_ROOT_DIR) {
  const candidates = [];
  const seen = new Set();

  function addIfExists(relPosix) {
    const norm = toPosixPath(relPosix);
    if (seen.has(norm) || EXCLUDED_FILES.has(norm)) return;
    const abs = path.join(rootDir, norm);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      seen.add(norm);
      candidates.push(norm);
    }
  }

  function scanDir(relDir, extAllowList) {
    const absDir = path.join(rootDir, relDir);
    if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) return;
    const entries = fs.readdirSync(absDir, { withFileTypes: true })
      .filter((d) => d.isFile())
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));
    for (const name of entries) {
      const ext = path.extname(name).toLowerCase();
      if (extAllowList.includes(ext)) {
        addIfExists(path.posix.join(toPosixPath(relDir), name));
      }
    }
  }

  // 核心优先级排序：客户端 -> Rust 引擎 -> 演示生成器 -> 工具脚本 -> 自动化测试
  addIfExists("lib/client.js");
  addIfExists("lib/sidecar-panel.html");
  scanDir("lib", [".js", ".mjs", ".cjs", ".html"]);
  scanDir("installer/src", [".rs"]);
  addIfExists("preview/make-preview.mjs");
  scanDir("tools", [".js", ".mjs", ".cjs"]);
  scanDir("scripts", [".js", ".mjs", ".cjs"]);
  scanDir("test", [".mjs", ".js", ".cjs"]);

  return candidates;
}

/**
 * 粗略估算大括号块结束行（用于给出精确可读的符号起止范围，避免把注释/字符串误算太远）
 */
function findBraceBlockEnd(lines, startIdx, maxLookahead = 4000) {
  let depth = 0;
  let opened = false;
  const limit = Math.min(lines.length, startIdx + maxLookahead);
  for (let i = startIdx; i < limit; i += 1) {
    const line = lines[i];
    let inSingle = false;
    let inDouble = false;
    let inBacktick = false;
    let escaped = false;
    for (let c = 0; c < line.length; c += 1) {
      const ch = line[c];
      const next = line[c + 1];
      if (!inSingle && !inDouble && !inBacktick && ch === "/" && next === "/") {
        break;
      }
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        if (inSingle || inDouble || inBacktick) escaped = true;
        continue;
      }
      if (!inDouble && !inBacktick && ch === "'") {
        inSingle = !inSingle;
        continue;
      }
      if (!inSingle && !inBacktick && ch === '"') {
        inDouble = !inDouble;
        continue;
      }
      if (!inSingle && !inDouble && ch === "`") {
        inBacktick = !inBacktick;
        continue;
      }
      if (inSingle || inDouble || inBacktick) continue;
      if (ch === "{") {
        depth += 1;
        opened = true;
      } else if (ch === "}") {
        depth -= 1;
        if (opened && depth <= 0) {
          return i + 1;
        }
      }
    }
  }
  return startIdx + 1;
}

function finalizeSectionRanges(sections, totalLines) {
  for (let i = 0; i < sections.length; i += 1) {
    const nextStart = i + 1 < sections.length ? sections[i + 1].line - 1 : totalLines;
    sections[i].endLine = Math.max(sections[i].line, nextStart);
  }
  return sections;
}

function extractJsLikeIndex(relPath, lines) {
  const sections = [];
  const symbols = [];
  const isClientUmd = relPath === "lib/client.js";
  const isTestFile = relPath.startsWith("test/");
  const isPreviewGen = relPath === "preview/make-preview.mjs";

  let currentTopFn = null;
  let currentTopFnEnd = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const raw = lines[i];

    // 1. 区块分隔标题：// ── ... 或 /* ── ...
    const secMatch = raw.match(/^\s*(?:\/\/|\/\*)\s*[─═]{2,}\s*(.+?)\s*[─═]*\s*(?:\*\/)?$/);
    if (secMatch) {
      const title = secMatch[1].replace(/[─═]+\s*$/, "").trim();
      if (title) {
        sections.push({ title, line: lineNo, endLine: lineNo });
      }
      continue;
    }

    // 2. preview/make-preview.mjs 内嵌 HTML 模板段定位
    if (isPreviewGen) {
      if (/^<style>\s*$/.test(raw.trim())) {
        sections.push({ title: "内嵌样式表 (<style>)", line: lineNo, endLine: lineNo });
        continue;
      }
      if (/^<header\b/.test(raw.trim())) {
        sections.push({ title: "演示页顶栏与风格胶囊 (<header>)", line: lineNo, endLine: lineNo });
        continue;
      }
      if (/^<main\b/.test(raw.trim())) {
        sections.push({ title: "演示主舞台与模拟模型菜单 (<main>)", line: lineNo, endLine: lineNo });
        continue;
      }
      if (/^<script>\s*$/.test(raw.trim()) && lineNo > 1000) {
        sections.push({ title: "演示页交互与观星台脚本 (<script>)", line: lineNo, endLine: lineNo });
        continue;
      }
    }

    // 3. 测试文件用例编号索引
    if (isTestFile) {
      const testMatch = raw.match(/^(?:await\s+)?test\(\s*["'`](.+?)["'`]/);
      if (testMatch) {
        const endLine = findBraceBlockEnd(lines, i, 800);
        symbols.push({
          kind: "test",
          name: testMatch[1],
          line: lineNo,
          endLine
        });
        continue;
      }
    }

    // 4. 顶层具名函数（UMD 内部顶层为 2 空格，ESM/CJS 为 0 空格）
    const topIndent = isClientUmd ? "  " : "";
    const topFnRe = isClientUmd
      ? /^  (?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/
      : /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/;
    const topFnMatch = raw.match(topFnRe);
    if (topFnMatch) {
      const endLine = findBraceBlockEnd(lines, i, 3500);
      currentTopFn = topFnMatch[1];
      currentTopFnEnd = endLine;
      symbols.push({
        kind: "fn",
        name: topFnMatch[1],
        line: lineNo,
        endLine
      });
      continue;
    }

    // 5. client.js 超大工厂函数内的核心 4 空格具名子函数（如 mountCodexEffortSlider / installAntigravityObserver / openSettingsPanel）
    if (isClientUmd && currentTopFn && lineNo <= currentTopFnEnd) {
      const nestedFnMatch = raw.match(/^    (?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
      if (nestedFnMatch) {
        const endLine = findBraceBlockEnd(lines, i, 1200);
        symbols.push({
          kind: "nested-fn",
          name: nestedFnMatch[1],
          parent: currentTopFn,
          line: lineNo,
          endLine
        });
        continue;
      }
    }

    // 6. 顶层关键全大写常量（跳过局部短变量与循环计数器）
    const constRe = isClientUmd
      ? /^  (?:var|const|let)\s+([A-Z][A-Z0-9_]{3,})\s*=/
      : /^(?:export\s+)?(?:var|const|let)\s+([A-Z][A-Z0-9_]{3,})\s*=/;
    const constMatch = raw.match(constRe);
    if (constMatch) {
      symbols.push({
        kind: "const",
        name: constMatch[1],
        line: lineNo,
        endLine: lineNo
      });
      continue;
    }

    // 7. preview/make-preview.mjs 内联脚本里的 2~6 空格具名函数
    if (isPreviewGen && topIndent === "") {
      const inlineFn = raw.match(/^\s{2,6}(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
      if (inlineFn) {
        symbols.push({
          kind: "nested-fn",
          name: inlineFn[1],
          parent: "inline-script",
          line: lineNo,
          endLine: findBraceBlockEnd(lines, i, 400)
        });
      }
    }
  }

  finalizeSectionRanges(sections, lines.length);
  return {
    summary: STATIC_ROLE_SUMMARIES[relPath] || extractTopJsDocSummary(lines),
    sections,
    symbols
  };
}

function extractTopJsDocSummary(lines) {
  for (let i = 0; i < Math.min(lines.length, 12); i += 1) {
    const t = lines[i].trim();
    if (!t || t.startsWith("#!") || t === "/**" || t === "/*") continue;
    const cleaned = t.replace(/^(\/\/|\*)\s*/, "").trim();
    if (cleaned && cleaned.length >= 4) return cleaned.slice(0, 100);
  }
  return "";
}

function extractHtmlIndex(relPath, lines) {
  const sections = [];
  const symbols = [];
  let inScript = false;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();

    if (/^<style\b/i.test(trimmed)) {
      sections.push({ title: "内联样式表 (<style>)", line: lineNo, endLine: lineNo });
    } else if (/^<header\b/i.test(trimmed)) {
      sections.push({ title: "顶部标题栏 (<header>)", line: lineNo, endLine: lineNo });
    } else if (/^<main\b/i.test(trimmed)) {
      sections.push({ title: "主体内容区 (<main>)", line: lineNo, endLine: lineNo });
    } else if (/^<section\b/i.test(trimmed)) {
      // 向后窥视几行找 data-i18n 或 class 语义标签
      let label = "HTML 分区 (<section>)";
      for (let k = i; k < Math.min(lines.length, i + 6); k += 1) {
        const i18nM = lines[k].match(/data-i18n="([^"]+)"/);
        if (i18nM) {
          label = `分区: ${i18nM[1]}`;
          break;
        }
        const clsM = lines[k].match(/class="([^"]*danger-zone[^"]*)"/);
        if (clsM) {
          label = "分区: danger-zone";
          break;
        }
      }
      sections.push({ title: label, line: lineNo, endLine: lineNo });
    } else if (/^<script>\s*$/i.test(trimmed)) {
      inScript = true;
      sections.push({ title: "前端状态同步与交互逻辑 (<script>)", line: lineNo, endLine: lineNo });
      continue;
    } else if (/^<\/script>/i.test(trimmed)) {
      inScript = false;
      continue;
    }

    if (inScript) {
      const fnM = raw.match(/^\s*(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
      if (fnM) {
        symbols.push({
          kind: "fn",
          name: fnM[1],
          line: lineNo,
          endLine: findBraceBlockEnd(lines, i, 400)
        });
        continue;
      }
      const constM = raw.match(/^\s*(?:const|let)\s+([A-Z][A-Z0-9_]{2,}|stateMutationSeq|activeMutations|pullInFlight|lastPulledSig)\s*=/);
      if (constM) {
        symbols.push({
          kind: "const",
          name: constM[1],
          line: lineNo,
          endLine: lineNo
        });
      }
    }
  }

  finalizeSectionRanges(sections, lines.length);
  return {
    summary: STATIC_ROLE_SUMMARIES[relPath] || "HTML 视图模板",
    sections,
    symbols
  };
}

/**
 * 解析 Rust 模块：状态机严格区分 Rust 原生字符串（如 loader.rs 中嵌入的 Desktop/IDE JS 模板），
 * 防止将模板内 JS 函数误识为 Rust 符号，同时单独索引模板段、IPC 频道与代理路由。
 */
function extractRustIndex(relPath, lines) {
  const sections = [];
  const symbols = [];
  let summary = "";

  for (let i = 0; i < Math.min(lines.length, 6); i += 1) {
    const m = lines[i].match(/^\/\/!\s*(.+)$/);
    if (m) {
      summary = m[1].trim();
      break;
    }
  }

  let rawStrHashes = null; // null 表示不在 r#*"..."#* 原始字符串内
  let currentRustFn = null;
  let pendingTestAttr = false;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const raw = lines[i];

    if (rawStrHashes !== null) {
      // 处于 Rust 原始字符串内部（例如 loader.rs 里的 JS 注入模板）：提取模板内的核心 JS 函数与通信路由
      const jsFnM = raw.match(/^\s*(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
      if (jsFnM) {
        symbols.push({
          kind: "template-fn",
          name: jsFnM[1],
          parent: currentRustFn || "template",
          line: lineNo,
          endLine: lineNo
        });
      } else {
        const jsConstFnM = raw.match(/^\s*const\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>\s*\{\{/);
        if (jsConstFnM) {
          symbols.push({
            kind: "template-fn",
            name: jsConstFnM[1],
            parent: currentRustFn || "template",
            line: lineNo,
            endLine: lineNo
          });
        } else {
          const jsAgConstM = raw.match(/^\s*const\s+(__ag[A-Za-z0-9_]+)\s*=/);
          if (jsAgConstM) {
            symbols.push({
              kind: "template-const",
              name: jsAgConstM[1],
              parent: currentRustFn || "template",
              line: lineNo,
              endLine: lineNo
            });
          }
        }
      }

      const ipcM = raw.match(/ipcMain\.handle\(\s*'([^']+)'/);
      if (ipcM) {
        symbols.push({
          kind: "template-route",
          name: `ipc:${ipcM[1]}`,
          parent: currentRustFn || "desktop-main",
          line: lineNo,
          endLine: lineNo
        });
      }
      const routeM = raw.match(/reqUrl\s*===\s*'([^']+)'/);
      if (routeM) {
        symbols.push({
          kind: "template-route",
          name: `http:${routeM[1]}`,
          parent: currentRustFn || "ide-proxy",
          line: lineNo,
          endLine: lineNo
        });
      }

      const closeToken = '"' + "#".repeat(rawStrHashes);
      if (raw.includes(closeToken)) {
        rawStrHashes = null;
      }
      continue;
    }

    if (/^\s*#\[test\]/.test(raw)) {
      pendingTestAttr = true;
      continue;
    }

    const rustSymM = raw.match(/^\s*(pub(?:\([^)]*\))?\s+)?(?:async\s+)?(const|struct|enum|fn)\s+([A-Za-z0-9_]+)/);
    if (rustSymM) {
      const isPub = Boolean(rustSymM[1]);
      const rawKind = rustSymM[2];
      const name = rustSymM[3];
      let kind = rawKind;
      if (rawKind === "fn") {
        kind = pendingTestAttr ? "test" : isPub ? "pub-fn" : "fn";
        currentRustFn = name;
      } else if (isPub) {
        kind = `pub-${rawKind}`;
      }
      pendingTestAttr = false;

      const endLine = rawKind === "const" ? lineNo : findBraceBlockEnd(lines, i, 900);
      symbols.push({ kind, name, line: lineNo, endLine });

      // 为 loader.rs 的三大注入模板建立区块索引
      if (
        relPath === "installer/src/loader.rs" &&
        (name === "build_desktop_main_patch" ||
          name === "build_desktop_preload_patch" ||
          name === "build_ide_extension_patch")
      ) {
        sections.push({
          title: `模板生成器: ${name}`,
          line: lineNo,
          endLine
        });
      }
    } else if (raw.trim() && !raw.trim().startsWith("#[") && !raw.trim().startsWith("///")) {
      pendingTestAttr = false;
    }

    // 检测是否开启多行原始字符串 r#*"
    const openRawM = raw.match(/\br(#+)"/);
    if (openRawM) {
      const hashes = openRawM[1].length;
      const afterOpen = raw.slice(openRawM.index + openRawM[0].length);
      const closeToken = '"' + "#".repeat(hashes);
      if (!afterOpen.includes(closeToken)) {
        rawStrHashes = hashes;
      }
    }
  }

  return {
    summary: summary || STATIC_ROLE_SUMMARIES[relPath] || "Rust 源码模块",
    sections,
    symbols
  };
}

export function indexSingleFile(rootDir, relPath) {
  const absPath = path.join(rootDir, relPath);
  const stat = fs.statSync(absPath);
  const content = fs.readFileSync(absPath, "utf8");
  const lines = content.split(/\r?\n/);
  const ext = path.extname(relPath).toLowerCase();

  let parsed;
  if (ext === ".rs") {
    parsed = extractRustIndex(relPath, lines);
  } else if (ext === ".html") {
    parsed = extractHtmlIndex(relPath, lines);
  } else {
    parsed = extractJsLikeIndex(relPath, lines);
  }

  return {
    path: relPath,
    lines: lines.length,
    size: stat.size,
    mtimeMs: Math.round(stat.mtimeMs),
    sha1: sha1Short(content),
    summary: parsed.summary,
    sections: parsed.sections,
    symbols: parsed.symbols
  };
}

export function buildCodeIndex(rootDir = DEFAULT_ROOT_DIR) {
  const relFiles = collectTargetFiles(rootDir);
  const files = relFiles.map((relPath) => indexSingleFile(rootDir, relPath));
  const totalLines = files.reduce((acc, f) => acc + f.lines, 0);
  const totalSymbols = files.reduce((acc, f) => acc + f.symbols.length, 0);
  const totalSections = files.reduce((acc, f) => acc + f.sections.length, 0);

  return {
    schemaVersion: INDEX_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    fileCount: files.length,
    totalLines,
    totalSections,
    totalSymbols,
    files
  };
}

export function getIndexPaths(rootDir = DEFAULT_ROOT_DIR) {
  const dir = path.join(rootDir, INDEX_DIR_NAME);
  return {
    dir,
    jsonPath: path.join(dir, "index.json"),
    mdPath: path.join(dir, "index.md")
  };
}

export function readExistingIndex(rootDir = DEFAULT_ROOT_DIR) {
  const { jsonPath } = getIndexPaths(rootDir);
  if (!fs.existsSync(jsonPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    if (!parsed || parsed.schemaVersion !== INDEX_SCHEMA_VERSION || !Array.isArray(parsed.files)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * 极速检查索引是否过时（仅 stat 对比文件列表 + size + mtimeMs，典型耗时 < 5ms）。
 * 返回 `{ stale: boolean, reasons: string[] }`。
 */
export function inspectIndexFreshness(rootDir = DEFAULT_ROOT_DIR, existing = readExistingIndex(rootDir)) {
  const { mdPath } = getIndexPaths(rootDir);
  if (!existing || !fs.existsSync(mdPath)) {
    return { stale: true, reasons: ["index-missing"] };
  }
  const currentFiles = collectTargetFiles(rootDir);
  const byPath = new Map(existing.files.map((f) => [f.path, f]));
  const reasons = [];

  if (currentFiles.length !== existing.files.length) {
    reasons.push(`file-count-changed:${existing.files.length}->${currentFiles.length}`);
  }
  for (const relPath of currentFiles) {
    const prev = byPath.get(relPath);
    if (!prev) {
      reasons.push(`added:${relPath}`);
      continue;
    }
    const stat = fs.statSync(path.join(rootDir, relPath));
    const curMtime = Math.round(stat.mtimeMs);
    if (stat.size !== prev.size || curMtime !== prev.mtimeMs) {
      reasons.push(`modified:${relPath}`);
    }
  }
  for (const prev of existing.files) {
    if (!currentFiles.includes(prev.path)) {
      reasons.push(`removed:${prev.path}`);
    }
  }
  return { stale: reasons.length > 0, reasons };
}

function escapeMdCell(str) {
  return String(str || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function renderIndexMarkdown(indexData) {
  const out = [];
  out.push("# 代码库动态行号索引（本地自动生成 · 不上传 Git）");
  out.push("");
  out.push(`> 生成时间：\`${indexData.generatedAt}\` | 覆盖文件：\`${indexData.fileCount}\` | 总行数：\`${indexData.totalLines}\` | 区块：\`${indexData.totalSections}\` | 符号：\`${indexData.totalSymbols}\``);
  out.push("> 常用命令：`npm run index`（强制刷新） · `node scripts/code-index.mjs --find <关键词>`（查前自动保鲜并精准定位行号） · `node scripts/code-index.mjs --section <文件名>`");
  out.push("");

  // 1. 全核心文件总览表
  out.push("## 1. 核心源码文件总览");
  out.push("");
  out.push("| 文件 | 行数 | 区块 | 符号 | 职责摘要 |");
  out.push("| --- | ---: | ---: | ---: | --- |");
  for (const f of indexData.files) {
    out.push(`| \`${f.path}\` | ${f.lines} | ${f.sections.length} | ${f.symbols.length} | ${escapeMdCell(f.summary)} |`);
  }
  out.push("");

  // 2. lib/client.js 大区块速查表
  const clientFile = indexData.files.find((f) => f.path === "lib/client.js");
  if (clientFile && clientFile.sections.length > 0) {
    out.push("## 2. `lib/client.js` 核心大区块地图（按需切片读取入口）");
    out.push("");
    out.push("| 行号范围 | 区块名称 | 关键函数示例 |");
    out.push("| --- | --- | --- |");
    for (const sec of clientFile.sections) {
      let innerFns = clientFile.symbols
        .filter((s) => (s.kind === "fn" || s.kind === "const") && s.line >= sec.line && s.line <= sec.endLine)
        .slice(0, 5);
      if (innerFns.length === 0) {
        innerFns = clientFile.symbols
          .filter((s) => s.kind === "nested-fn" && s.line >= sec.line && s.line <= sec.endLine)
          .slice(0, 5);
      }
      const previewText = innerFns.map((s) => `\`${s.name}\`(L${s.line})`).join(", ");
      out.push(`| \`L${sec.line}-L${sec.endLine}\` | ${escapeMdCell(sec.title)} | ${previewText || "—"} |`);
    }
    out.push("");
  }

  // 3. installer/src/loader.rs 内嵌模板与通信路由表
  const loaderFile = indexData.files.find((f) => f.path === "installer/src/loader.rs");
  if (loaderFile) {
    out.push("## 3. `installer/src/loader.rs` 内嵌注入模板与通信路由");
    out.push("");
    out.push("| 行号范围 | 模板 / 路由 / 函数 | 归属 |");
    out.push("| --- | --- | --- |");
    for (const sec of loaderFile.sections) {
      out.push(`| \`L${sec.line}-L${sec.endLine}\` | **${escapeMdCell(sec.title)}** | Rust 模板段 |`);
    }
    for (const sym of loaderFile.symbols) {
      if (sym.kind === "template-route" || sym.kind === "template-fn" || sym.kind === "template-const") {
        out.push(`| \`L${sym.line}\` | \`${sym.name}\` | \`${sym.parent}\` (${sym.kind}) |`);
      }
    }
    out.push("");
  }

  // 4. 分文件细粒度符号与测试清单
  out.push("## 4. 全文件细粒度符号与测试用例索引");
  out.push("");
  for (const f of indexData.files) {
    out.push(`### \`${f.path}\` (${f.lines} 行)`);
    if (f.sections.length > 0 && f.path !== "lib/client.js") {
      out.push("- **区块**：" + f.sections.map((s) => `${escapeMdCell(s.title)} (\`L${s.line}-L${s.endLine}\`)`).join(" · "));
    }
    if (f.symbols.length === 0) {
      out.push("- *(无顶层符号)*");
      out.push("");
      continue;
    }
    if (f.path.startsWith("test/")) {
      for (const s of f.symbols) {
        if (s.kind === "test") {
          out.push(`- \`L${s.line}-L${s.endLine}\` [test] ${escapeMdCell(s.name)}`);
        } else {
          out.push(`- \`L${s.line}\` [${s.kind}] \`${s.name}\``);
        }
      }
    } else {
      const grouped = f.symbols
        .filter(
          (s) =>
            !(
              f.path === "installer/src/loader.rs" &&
              (s.kind === "template-route" || s.kind === "template-fn" || s.kind === "template-const")
            )
        )
        .map((s) => {
          const range = s.endLine > s.line ? `L${s.line}-${s.endLine}` : `L${s.line}`;
          const qual = s.parent ? `${s.parent}.${s.name}` : s.name;
          return `\`${qual}\`(\`${range}\`)`;
        });
      out.push("- **符号**：" + grouped.join(" · "));
    }
    out.push("");
  }

  return out.join("\n") + "\n";
}

export function writeCodeIndex(rootDir = DEFAULT_ROOT_DIR, indexData = buildCodeIndex(rootDir)) {
  const { dir, jsonPath, mdPath } = getIndexPaths(rootDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const mdText = renderIndexMarkdown(indexData);
  const jsonText = JSON.stringify(indexData, null, 2) + "\n";
  fs.writeFileSync(jsonPath, jsonText, "utf8");
  fs.writeFileSync(mdPath, mdText, "utf8");
  return indexData;
}

/**
 * 同步本地索引：force=false 时仅在源码文件有增删改时重建，未变动直接复用现有索引。
 */
export function syncCodeIndex(rootDir = DEFAULT_ROOT_DIR, options = {}) {
  const force = Boolean(options.force);
  const existing = force ? null : readExistingIndex(rootDir);
  const freshness = force ? { stale: true, reasons: ["forced"] } : inspectIndexFreshness(rootDir, existing);
  if (!freshness.stale && existing) {
    return { updated: false, reasons: [], index: existing };
  }
  const next = buildCodeIndex(rootDir);
  writeCodeIndex(rootDir, next);
  return { updated: true, reasons: freshness.reasons, index: next };
}

/**
 * 在索引中检索关键词（自动匹配文件路径、区块标题、符号全名与测试名），按匹配度排序返回精确行号。
 */
export function queryCodeIndex(indexData, options = {}) {
  const kwRaw = String(options.keyword || "").trim();
  const fileFilter = String(options.fileFilter || "").trim().toLowerCase();
  const limit = Number(options.limit) > 0 ? Number(options.limit) : 40;
  const kw = kwRaw.toLowerCase();
  const matches = [];

  for (const f of indexData.files) {
    if (fileFilter && !f.path.toLowerCase().includes(fileFilter)) continue;

    for (const sec of f.sections) {
      const text = sec.title.toLowerCase();
      if (!kw || text.includes(kw)) {
        const score = text === kw ? 100 : text.startsWith(kw) ? 80 : 60;
        matches.push({
          score,
          path: f.path,
          kind: "section",
          name: sec.title,
          line: sec.line,
          endLine: sec.endLine
        });
      }
    }

    for (const sym of f.symbols) {
      const qualName = sym.parent ? `${sym.parent}.${sym.name}` : sym.name;
      const nameLow = sym.name.toLowerCase();
      const qualLow = qualName.toLowerCase();
      if (!kw || nameLow.includes(kw) || qualLow.includes(kw)) {
        const score = nameLow === kw ? 120 : nameLow.startsWith(kw) ? 95 : qualLow.includes(kw) ? 75 : 50;
        matches.push({
          score,
          path: f.path,
          kind: sym.kind,
          name: qualName,
          line: sym.line,
          endLine: sym.endLine
        });
      }
    }
  }

  matches.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path) || a.line - b.line);
  return matches.slice(0, limit);
}

function parseCliArgs(argv) {
  const args = {
    mode: "write",
    keyword: "",
    fileFilter: "",
    limit: 40,
    json: false,
    root: DEFAULT_ROOT_DIR
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--write") args.mode = "write";
    else if (a === "--sync") args.mode = "sync";
    else if (a === "--check") args.mode = "check";
    else if (a === "--watch") args.mode = "watch";
    else if (a === "--find") {
      args.mode = "find";
      args.keyword = argv[i + 1] || "";
      i += 1;
    } else if (a === "--section") {
      args.mode = "section";
      args.keyword = argv[i + 1] || "";
      i += 1;
    } else if (a === "--file") {
      args.fileFilter = argv[i + 1] || "";
      i += 1;
    } else if (a === "--limit") {
      args.limit = Number(argv[i + 1] || 40);
      i += 1;
    } else if (a === "--root") {
      args.root = path.resolve(argv[i + 1] || DEFAULT_ROOT_DIR);
      i += 1;
    } else if (a === "--json") {
      args.json = true;
    }
  }
  return args;
}

function runWatchMode(rootDir) {
  const initRes = syncCodeIndex(rootDir, { force: true });
  console.log(`[code-index] watching (${initRes.index.fileCount} files, ${initRes.index.totalLines} lines)...`);
  let timer = null;
  const watchers = [];

  const scheduleSync = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      try {
        const res = syncCodeIndex(rootDir, { force: false });
        if (res.updated) {
          console.log(`[code-index] updated (${res.reasons.slice(0, 4).join(", ")}) -> ${res.index.totalLines} lines`);
        }
      } catch (err) {
        console.error("[code-index] watch refresh error:", err && err.message ? err.message : err);
      }
    }, 200);
  };

  for (const relDir of WATCH_DIRS) {
    const absDir = path.join(rootDir, relDir);
    if (!fs.existsSync(absDir)) continue;
    try {
      const w = fs.watch(absDir, { persistent: true }, (_ev, filename) => {
        if (filename && String(filename).endsWith("panel.html")) return;
        scheduleSync();
      });
      watchers.push(w);
    } catch {
      // 忽略个别平台目录监听失败
    }
  }

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    for (const w of watchers) {
      try { w.close(); } catch {}
    }
    process.exit(0);
  };
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
}

function runCli(argv = process.argv.slice(2)) {
  const args = parseCliArgs(argv);
  const rootDir = args.root;

  if (args.mode === "watch") {
    runWatchMode(rootDir);
    return;
  }

  if (args.mode === "check") {
    const freshness = inspectIndexFreshness(rootDir);
    if (args.json) {
      console.log(JSON.stringify(freshness, null, 2));
    } else if (freshness.stale) {
      console.error(`[code-index] STALE: ${freshness.reasons.join(", ")}`);
    } else {
      console.log("[code-index] UP-TO-DATE");
    }
    process.exitCode = freshness.stale ? 1 : 0;
    return;
  }

  if (args.mode === "sync") {
    const res = syncCodeIndex(rootDir, { force: false });
    if (args.json) {
      console.log(JSON.stringify({ updated: res.updated, reasons: res.reasons, fileCount: res.index.fileCount, totalLines: res.index.totalLines }));
    } else if (res.updated) {
      console.log(`[code-index] synced ${res.index.fileCount} files (${res.index.totalLines} lines) -> .code-index/index.md`);
    }
    return;
  }

  if (args.mode === "find") {
    const res = syncCodeIndex(rootDir, { force: false });
    const hits = queryCodeIndex(res.index, {
      keyword: args.keyword,
      fileFilter: args.fileFilter,
      limit: args.limit
    });
    if (args.json) {
      console.log(JSON.stringify({ refreshed: res.updated, count: hits.length, hits }, null, 2));
      return;
    }
    if (hits.length === 0) {
      console.log(`[code-index] no matches for "${args.keyword}"`);
      return;
    }
    for (const h of hits) {
      const range = h.endLine > h.line ? `L${h.line}-L${h.endLine}` : `L${h.line}`;
      console.log(`${h.path}:${range}  [${h.kind}] ${h.name}`);
    }
    return;
  }

  if (args.mode === "section") {
    const res = syncCodeIndex(rootDir, { force: false });
    const kw = args.keyword.toLowerCase();
    const matchedFiles = res.index.files.filter((f) => !kw || f.path.toLowerCase().includes(kw));
    if (args.json) {
      console.log(JSON.stringify({ refreshed: res.updated, files: matchedFiles }, null, 2));
      return;
    }
    for (const f of matchedFiles) {
      console.log(`=== ${f.path} (${f.lines}L) — ${f.summary} ===`);
      if (f.sections.length > 0) {
        for (const s of f.sections) {
          console.log(`  L${s.line}-L${s.endLine}  ${s.title}`);
        }
      } else {
        for (const sym of f.symbols.slice(0, 20)) {
          const range = sym.endLine > sym.line ? `L${sym.line}-L${sym.endLine}` : `L${sym.line}`;
          console.log(`  ${range}  [${sym.kind}] ${sym.name}`);
        }
      }
    }
    return;
  }

  // 默认 --write 强制全量写入
  const res = syncCodeIndex(rootDir, { force: true });
  if (args.json) {
    console.log(JSON.stringify({ updated: true, fileCount: res.index.fileCount, totalLines: res.index.totalLines }));
  } else {
    console.log(`[code-index] wrote .code-index/index.md & index.json (${res.index.fileCount} files, ${res.index.totalLines} lines, ${res.index.totalSymbols} symbols)`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runCli();
}
