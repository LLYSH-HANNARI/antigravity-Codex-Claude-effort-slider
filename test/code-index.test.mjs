import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_ROOT_DIR,
  buildCodeIndex,
  getIndexPaths,
  inspectIndexFreshness,
  queryCodeIndex,
  syncCodeIndex
} from "../scripts/code-index.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SCRIPT_PATH = path.join(ROOT_DIR, "scripts", "code-index.mjs");

let passed = 0;

function runTest(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

console.log("Running code-index test suite...");

runTest("1. 真实仓库索引完整性、生成物排除与多语言解析准确性", () => {
  const idx = buildCodeIndex(DEFAULT_ROOT_DIR);
  const paths = idx.files.map((f) => f.path);

  assert.ok(paths.includes("lib/client.js"), "应索引 lib/client.js");
  assert.ok(paths.includes("lib/sidecar-panel.html"), "应索引 lib/sidecar-panel.html");
  assert.ok(paths.includes("installer/src/loader.rs"), "应索引 installer/src/loader.rs");
  assert.ok(paths.includes("installer/src/state.rs"), "应索引 installer/src/state.rs");
  assert.ok(paths.includes("preview/make-preview.mjs"), "应索引 preview/make-preview.mjs");
  assert.ok(paths.includes("test/client.test.mjs"), "应索引 test/client.test.mjs");
  assert.ok(!paths.includes("preview/panel.html"), "必须排除生成产物 preview/panel.html");
  assert.ok(!paths.some((p) => p.startsWith("dist/")), "必须排除 dist/ 目录");

  // client.js 区块、顶层与超大工厂嵌套函数
  const clientEntry = idx.files.find((f) => f.path === "lib/client.js");
  assert.ok(clientEntry.sections.length >= 18, "client.js 应解析出主要大区块");
  const dragHits = queryCodeIndex(idx, { keyword: "repairDecorationsWhileDragging", fileFilter: "client.js" });
  assert.ok(dragHits.length >= 1 && dragHits[0].kind === "nested-fn", "应精准索引嵌套函数 repairDecorationsWhileDragging");
  const hubHits = queryCodeIndex(idx, { keyword: "getHostStateHub", fileFilter: "client.js" });
  assert.ok(hubHits.length >= 1 && hubHits[0].kind === "fn", "应精准索引 getHostStateHub");

  // sidecar-panel.html 分区与竞态符号
  const sidecarHits = queryCodeIndex(idx, { keyword: "stateMutationSeq", fileFilter: "sidecar-panel.html" });
  assert.ok(sidecarHits.length >= 1, "应精准索引 sidecar-panel.html 的 stateMutationSeq");

  // loader.rs 原始字符串模板与路由隔离解析
  const mainBroadcastHits = queryCodeIndex(idx, { keyword: "broadcastToAllWindows", fileFilter: "loader.rs" });
  assert.ok(mainBroadcastHits.length >= 1 && mainBroadcastHits[0].kind === "template-fn", "应解析 loader.rs 模板内 broadcastToAllWindows");
  const preloadMapHits = queryCodeIndex(idx, { keyword: "__agChannelSubscribers", fileFilter: "loader.rs" });
  assert.ok(preloadMapHits.length >= 1 && preloadMapHits[0].kind === "template-const", "应解析 preload 模板内 __agChannelSubscribers");
  const ipcRouteHits = queryCodeIndex(idx, { keyword: "codex-slider:get-state", fileFilter: "loader.rs" });
  assert.ok(ipcRouteHits.length >= 1 && ipcRouteHits[0].kind === "template-route", "应解析 Desktop IPC 路由");
  const ideRouteHits = queryCodeIndex(idx, { keyword: "/__ag_codex_slider/events", fileFilter: "loader.rs" });
  assert.ok(ideRouteHits.length >= 1 && ideRouteHits[0].kind === "template-route", "应解析 IDE SSE 路由");

  // preview/make-preview.mjs 内联观星台函数
  const previewHits = queryCodeIndex(idx, { keyword: "pauseObservatoryLoop", fileFilter: "make-preview.mjs" });
  assert.ok(previewHits.length >= 1, "应解析 make-preview.mjs 内联函数 pauseObservatoryLoop");

  // test/client.test.mjs 测试编号
  const testEntry = idx.files.find((f) => f.path === "test/client.test.mjs");
  const testCases = testEntry.symbols.filter((s) => s.kind === "test");
  assert.ok(testCases.length >= 33, `client.test.mjs 至少应解析出 33 组测试 (actual=${testCases.length})`);
});

runTest("2. 隔离工作区动态行号跟随更新、--check 过期告警与 --find 查前自动保鲜", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ag-code-index-test-"));
  try {
    fs.mkdirSync(path.join(tmpDir, "lib"), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, "installer", "src"), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, "test"), { recursive: true });

    const clientPath = path.join(tmpDir, "lib", "client.js");
    const rustPath = path.join(tmpDir, "installer", "src", "loader.rs");
    const testPath = path.join(tmpDir, "test", "demo.test.mjs");

    const baseClient = [
      "(function () {",
      "  // ── 区块 A ──",
      "  function alphaEntry() {",
      "    function innerWorker() {",
      "      return 1;",
      "    }",
      "    return innerWorker();",
      "  }",
      "})();"
    ].join("\n") + "\n";

    const baseRust = [
      "//! 测试 Loader 模块",
      "pub const LOADER_VERSION: u32 = 6;",
      "pub fn build_desktop_main_patch() -> String {",
      '    r#"',
      "    function broadcastToAllWindows() {}",
      '    "#.to_string()',
      "}"
    ].join("\n") + "\n";

    const baseTest = [
      'await test("1. 示例测试", () => {',
      "  return true;",
      "});"
    ].join("\n") + "\n";

    fs.writeFileSync(clientPath, baseClient, "utf8");
    fs.writeFileSync(rustPath, baseRust, "utf8");
    fs.writeFileSync(testPath, baseTest, "utf8");

    // 首次生成索引
    const first = syncCodeIndex(tmpDir, { force: true });
    assert.equal(first.updated, true);
    const { mdPath, jsonPath } = getIndexPaths(tmpDir);
    assert.equal(fs.existsSync(mdPath), true, "应生成 .code-index/index.md");
    assert.equal(fs.existsSync(jsonPath), true, "应生成 .code-index/index.json");
    assert.equal(inspectIndexFreshness(tmpDir).stale, false);

    // 未改动时 --sync 直接跳过
    const second = syncCodeIndex(tmpDir, { force: false });
    assert.equal(second.updated, false, "文件未改动时 syncCodeIndex 应零重建跳过");

    const origHit = queryCodeIndex(second.index, { keyword: "innerWorker" })[0];
    assert.equal(origHit.line, 4, "初始 innerWorker 应位于第 4 行");

    // 在 client.js 顶部插入 10 行注释，模拟代码修改引发的行号下移
    const padding = Array.from({ length: 10 }, (_, i) => `// pad ${i + 1}`).join("\n") + "\n";
    fs.writeFileSync(clientPath, padding + baseClient, "utf8");
    const futureTime = new Date(Date.now() + 2000);
    fs.utimesSync(clientPath, futureTime, futureTime);

    const freshnessAfterEdit = inspectIndexFreshness(tmpDir);
    assert.equal(freshnessAfterEdit.stale, true, "源码修改后必须识别索引过期");
    assert.ok(freshnessAfterEdit.reasons.some((r) => r.includes("lib/client.js")));

    // CLI --check 应返回非零退出码
    let checkFailedAsExpected = false;
    try {
      execFileSync(process.execPath, [SCRIPT_PATH, "--root", tmpDir, "--check"], { stdio: "pipe" });
    } catch (err) {
      checkFailedAsExpected = err && err.status === 1;
    }
    assert.equal(checkFailedAsExpected, true, "过期索引执行 --check 应以退出码 1 告警");

    // CLI --find 应自动刷新索引并返回最新行号（4 + 10 = 14）
    const findOut = execFileSync(
      process.execPath,
      [SCRIPT_PATH, "--root", tmpDir, "--find", "innerWorker", "--json"],
      { encoding: "utf8" }
    );
    const parsedFind = JSON.parse(findOut);
    assert.equal(parsedFind.refreshed, true, "--find 查前应自动检测并刷新过期索引");
    assert.equal(parsedFind.hits[0].line, 14, "刷新后 innerWorker 行号必须同步更新至第 14 行");

    const mdAfter = fs.readFileSync(mdPath, "utf8");
    assert.ok(mdAfter.includes("L14-"), "磁盘上的 .code-index/index.md 必须已同步更新至新行号");

    // 新增源码文件也必须触发过时检测并自动纳入索引
    fs.writeFileSync(path.join(tmpDir, "installer", "src", "extra.rs"), "//! 新增模块\npub fn extra_helper() {}\n", "utf8");
    const addedCheck = inspectIndexFreshness(tmpDir);
    assert.equal(addedCheck.stale, true);
    assert.ok(addedCheck.reasons.some((r) => r.includes("added:installer/src/extra.rs")));
    const afterAdd = syncCodeIndex(tmpDir, { force: false });
    assert.equal(afterAdd.updated, true);
    assert.ok(queryCodeIndex(afterAdd.index, { keyword: "extra_helper" }).length === 1);

    // 刷新完成后 --check 恢复通过
    const okOut = execFileSync(process.execPath, [SCRIPT_PATH, "--root", tmpDir, "--check"], { encoding: "utf8" });
    assert.ok(okOut.includes("UP-TO-DATE"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

runTest("3. Git 忽略规则与 AGENTS.md 零行号硬编码契约", () => {
  const gitignore = fs.readFileSync(path.join(ROOT_DIR, ".gitignore"), "utf8");
  assert.ok(/^\.code-index\/\s*$/m.test(gitignore), ".gitignore 必须明确忽略 .code-index/ 目录");

  const agentsMd = fs.readFileSync(path.join(ROOT_DIR, "AGENTS.md"), "utf8");
  assert.ok(agentsMd.includes("scripts/code-index.mjs"), "AGENTS.md 应指向 scripts/code-index.mjs");
  assert.ok(agentsMd.includes(".code-index/index.md"), "AGENTS.md 应说明本地索引产物路径");
  assert.ok(agentsMd.includes("标准查找链路"), "AGENTS.md 应包含标准查找链路章节");
  assert.ok(agentsMd.includes("红线 1") && agentsMd.includes("红线 6"), "AGENTS.md 应包含六大安全与不变量红线");
  assert.equal(/\bL\d{2,5}\b/.test(agentsMd), false, "AGENTS.md 不得硬编码具体源码行号，防止随修改漂移产生 Git 噪音");
});

console.log(`All ${passed} code-index test suites passed!`);
