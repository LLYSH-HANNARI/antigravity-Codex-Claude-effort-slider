import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const clientJsPath = path.join(rootDir, "lib", "client.js");
const previewPanelPath = path.join(__dirname, "panel.html");
const legacyPreviewIndexPath = path.join(__dirname, "index.html");
const distDir = path.join(rootDir, "dist");
const distIndexPath = path.join(distDir, "index.html");
const legacyDistClassicPath = path.join(distDir, "classic.html");

const rawClientCode = fs.readFileSync(clientJsPath, "utf8");
const clientCode = rawClientCode
  .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\r?\n?/gm, "")
  .replace(/^[ \t]*\/\/.*$/gm, "")
  .replace(/\n\s*\n\s*\n/g, "\n\n")
  .replace(/<\/script/gi, "<\\/script");

const TEMPLATE = `<!DOCTYPE html>
<html lang="zh-CN" class="dark" data-palette="velvet">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity 推理等级滑条 · 星穹观星台与全皮肤交互演示</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>✦</text></svg>">
  <style>
    :root, html.light {
      color-scheme: light;
      --background: #f7f7f9;
      --bg-gradient: radial-gradient(circle at 50% 20%, #ebe6f9 0%, #f4f4f7 68%);
      --foreground: #18181b;
      --card: rgba(252, 252, 255, 0.94);
      --card-border: rgba(120, 108, 172, 0.20);
      --card-shadow: 0 22px 58px rgba(12, 14, 34, 0.16), 0 0 0 1px rgba(255, 255, 255, 0.65) inset;
      --secondary: rgba(98, 86, 156, 0.09);
      --secondary-foreground: #525264;
      --muted-foreground: #82849a;
      --border: rgba(24, 26, 48, 0.09);
      --header-bg: rgba(252, 252, 255, 0.90);
      --btn-bg: rgba(238, 238, 246, 0.92);
      --btn-hover: rgba(224, 224, 238, 0.98);
      --btn-text: #181822;
      --btn-active-border: #7c3aed;
      --obs-bg-deep: #050713;
      --gold-bright: #f3dfb4;
      --gold-mid: #eed6a4;
      --accent-primary: #c6a2ea;
      --accent-secondary: #eed6a4;
      --accent-glow-a: rgba(180, 154, 236, 0.24);
      --accent-glow-b: rgba(238, 214, 164, 0.26);
      --text-obs-muted: rgba(196, 206, 236, 0.76);
      --text-obs-subtle: rgba(164, 178, 214, 0.56);
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      --font-serif: "Cormorant Garamond", Georgia, "Times New Roman", "Songti SC", serif;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    html.dark {
      color-scheme: dark;
      --background: #111114;
      --bg-gradient: radial-gradient(circle at 50% 20%, #241d3b 0%, #111115 68%);
      --foreground: #f4f2f8;
      --card: rgba(22, 19, 32, 0.90);
      --card-border: rgba(228, 194, 142, 0.16);
      --card-shadow: 0 24px 64px rgba(2, 2, 12, 0.68), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      --secondary: rgba(255, 255, 255, 0.075);
      --secondary-foreground: #b8b3ca;
      --muted-foreground: #827c98;
      --border: rgba(255, 255, 255, 0.09);
      --header-bg: rgba(22, 18, 34, 0.82);
      --btn-bg: rgba(38, 33, 54, 0.86);
      --btn-hover: rgba(52, 45, 72, 0.94);
      --btn-text: #f4f2f8;
      --btn-active-border: #8b5cf6;
      --obs-bg-deep: #05030b;
      --gold-bright: #ecd09e;
      --gold-mid: #e4c28e;
      --accent-primary: #d896bc;
      --accent-secondary: #e4c28e;
      --accent-glow-a: rgba(216, 150, 188, 0.22);
      --accent-glow-b: rgba(228, 194, 142, 0.24);
      --text-obs-muted: rgba(212, 196, 224, 0.74);
      --text-obs-subtle: rgba(182, 166, 198, 0.56);
    }

    body:not(.is-observatory-active) {
      --card-border: rgba(0, 0, 0, 0.08);
      --card-shadow: 0 18px 48px rgba(0, 0, 0, 0.12);
    }
    html.dark body:not(.is-observatory-active) {
      --card: #1c1c22;
      --card-border: rgba(255, 255, 255, 0.08);
      --card-shadow: 0 18px 48px rgba(0, 0, 0, 0.48);
      --header-bg: rgba(28, 28, 34, 0.78);
      --btn-bg: #2a2a36;
      --btn-hover: #353544;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      margin: 0;
      min-height: 100vh;
      min-height: 100dvh;
      background: var(--bg-gradient);
      background-color: var(--background);
      color: var(--foreground);
      font-family: var(--font-sans);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      overflow-x: hidden;
      transition: background-color 0.36s ease, color 0.28s ease;
    }

    /* ==========================================================================
       1. Outer Celestial Observatory Stage (Fades smoothly & stops RAF off-mode)
       ========================================================================== */
    .observatory-stage {
      position: fixed;
      inset: 0;
      z-index: 1;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      background: var(--obs-bg-deep);
    }

    body.is-observatory-active .observatory-stage {
      opacity: 1;
      pointer-events: auto;
    }

    #observatory-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    .vignette-overlay {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        ellipse at 50% 50%,
        rgba(4, 3, 12, 0) 46%,
        rgba(4, 3, 12, 0.38) 82%,
        rgba(2, 2, 8, 0.76) 100%
      );
    }

    /* ==========================================================================
       2. Center Interactive Workbench Wrapper (pointer-events:none lets stars breathe)
       ========================================================================== */
    .ag-demo-wrapper {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 600px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 15px;
      margin: auto 0;
      pointer-events: none;
      transition: opacity 0.55s ease, transform 0.55s ease;
    }

    body.is-wish-active .ag-demo-wrapper {
      opacity: 0 !important;
      transform: scale(0.97) translateY(8px);
    }

    body.is-wish-active .ag-demo-wrapper * {
      pointer-events: none !important;
    }

    .ag-header-toolbar {
      pointer-events: auto;
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--header-bg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 14px;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.14);
      transition: background-color 0.28s ease, border-color 0.28s ease;
    }

    .ag-toolbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .ag-logo-tag {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--foreground);
      display: flex;
      align-items: center;
      gap: 6px;
      user-select: none;
    }

    .ag-logo-star {
      color: #b48648;
      font-size: 12px;
    }
    html.dark .ag-logo-star {
      color: #e4c28e;
    }

    .ag-toolbar-actions {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }

    .ag-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 500;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--btn-bg);
      color: var(--btn-text);
      text-decoration: none;
      cursor: pointer;
      user-select: none;
      transition: all 0.16s ease;
    }

    .ag-action-btn:hover {
      background: var(--btn-hover);
      transform: translateY(-1px);
    }

    .ag-action-btn:active {
      transform: translateY(0);
    }

    .ag-action-btn.is-active {
      border-color: rgba(228, 194, 142, 0.68);
      color: #b4782a;
      background: rgba(228, 194, 142, 0.16);
    }
    html.dark .ag-action-btn.is-active {
      color: #ecd09e;
      background: rgba(216, 150, 188, 0.20);
    }

    body:not(.is-observatory-active) #pure-toggle-btn {
      display: none;
    }

    .ag-style-pills {
      display: flex;
      gap: 7px;
      width: 100%;
      justify-content: center;
      flex-wrap: wrap;
      transition: opacity 0.42s ease, transform 0.42s ease;
    }

    .ag-pill {
      pointer-events: auto;
      font-size: 11.5px;
      padding: 5.5px 13px;
      border-radius: 9999px;
      background: var(--card);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--border);
      color: var(--secondary-foreground);
      cursor: pointer;
      user-select: none;
      transition: all 0.18s ease;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .ag-pill:hover,
    .ag-pill.active,
    .ag-pill.is-current {
      color: var(--foreground);
      border-color: var(--btn-active-border);
      background: var(--header-bg);
    }

    .ag-pill.is-fading {
      transition: color 0.8s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.8s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.8s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .ag-pill-gemini {
      border-color: rgba(139, 92, 246, 0.36);
      color: #5b3b96;
      font-weight: 500;
    }
    .ag-pill-gemini:hover,
    .ag-pill-gemini.active,
    .ag-pill-gemini.is-current {
      border-color: rgba(166, 108, 198, 0.82);
      color: #3b206e;
      box-shadow: 0 3px 14px -4px rgba(139, 92, 246, 0.34);
    }
    html.dark .ag-pill-gemini {
      border-color: rgba(228, 194, 142, 0.34);
      color: #e6cbe0;
    }
    html.dark .ag-pill-gemini:hover,
    html.dark .ag-pill-gemini.active,
    html.dark .ag-pill-gemini.is-current {
      border-color: rgba(236, 208, 158, 0.82);
      background: linear-gradient(135deg, rgba(216, 150, 188, 0.20) 0%, rgba(228, 194, 142, 0.16) 100%);
      color: #fff6e6;
      box-shadow: 0 4px 18px -4px rgba(228, 194, 142, 0.34);
    }

    .ag-pill-star {
      font-size: 11px;
      line-height: 1;
      color: #b48648;
    }
    html.dark .ag-pill-star {
      color: #e4c28e;
    }

    .ag-stage {
      position: relative;
      width: 320px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: opacity 0.45s ease, transform 0.45s ease;
    }

    body.is-pure-sky .ag-stage,
    body.is-pure-sky .ag-style-pills {
      opacity: 0.03;
      transform: scale(0.985);
    }
    body.is-pure-sky .ag-stage *,
    body.is-pure-sky .ag-style-pills * {
      pointer-events: none !important;
    }

    .ag-orch-submenu {
      pointer-events: auto;
      position: fixed;
      z-index: 6000;
      min-width: 224px;
      padding: 4px;
      border-radius: 10px;
      background: var(--card);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--card-border);
      box-shadow: var(--card-shadow);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .ag-orch-row {
      position: relative;
      border-radius: 9px;
    }
    .ag-orch-row::after,
    .ag-model-group::after {
      content: "";
      position: absolute;
      inset: -1px;
      border-radius: 9px;
      pointer-events: none;
      opacity: 0;
      border: 1.5px solid rgba(139, 92, 246, 0.72);
      background: rgba(139, 92, 246, 0.05);
      box-shadow: 0 0 12px rgba(139, 92, 246, 0.16);
      transition: none;
    }
    html.dark .ag-orch-row::after,
    html.dark .ag-model-group::after {
      border-color: rgba(216, 150, 188, 0.78);
      background: rgba(216, 150, 188, 0.07);
      box-shadow: 0 0 14px rgba(228, 194, 142, 0.20);
    }
    .ag-orch-row.is-highlighted::after,
    .ag-model-group.is-highlighted::after {
      opacity: 1;
      transition: none;
    }
    .ag-orch-row.is-fading::after,
    .ag-model-group.is-fading::after {
      opacity: 0;
      transition: opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .ag-menu-popup {
      pointer-events: auto;
      background: var(--card);
      backdrop-filter: blur(20px) saturate(135%);
      -webkit-backdrop-filter: blur(20px) saturate(135%);
      border: 1px solid var(--card-border);
      border-radius: 12px;
      padding: 4px;
      box-shadow: var(--card-shadow);
      transition: background-color 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;
    }

    [data-testid="model-selector-panel"] {
      display: flex;
      flex-direction: column;
      outline: none;
    }

    [data-testid="model-selector-header"] {
      font-size: 11.5px;
      padding: 6px 8px 4px;
      color: var(--muted-foreground);
      font-weight: 500;
      user-select: none;
    }

    .ag-model-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding-bottom: 2px;
    }

    .ag-model-group {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-radius: 9px;
    }

    [role="menuitem"] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 12.5px;
      cursor: pointer;
      user-select: none;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    [role="menuitem"]:hover {
      background: var(--secondary);
      color: var(--foreground);
    }

    .text-foreground { color: var(--foreground) !important; font-weight: 500; }
    .text-secondary-foreground { color: var(--secondary-foreground); }

    .ag-row-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }

    .ag-badge {
      background: var(--secondary);
      border-radius: 9999px;
      padding: 1px 6px;
      font-size: 10px;
      color: var(--secondary-foreground);
    }
    html.dark body.is-observatory-active .ag-badge {
      background: rgba(228, 194, 142, 0.13);
      color: #e4c28e;
    }

    .h-px { height: 1px; }
    .bg-border { background: var(--border); }
    .my-1 { margin-top: 4px; margin-bottom: 4px; }
    .-mx-1 { margin-left: -4px; margin-right: -4px; }
    .opacity-70 { opacity: 0.7; }
    .shrink-0 { flex-shrink: 0; }
    .text-xs { font-size: 12px; }

    .ag-composer-bar {
      pointer-events: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--card);
      backdrop-filter: blur(20px) saturate(135%);
      -webkit-backdrop-filter: blur(20px) saturate(135%);
      border: 1px solid var(--card-border);
      border-radius: 9999px;
      padding: 5px 12px;
      box-shadow: var(--card-shadow);
      transition: background-color 0.24s ease, border-color 0.24s ease;
    }

    [data-testid="model-selector-trigger"] {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 28px;
      padding: 0 8px;
      border-radius: 9999px;
      border: none;
      background: transparent;
      color: var(--secondary-foreground);
      font-size: 12px;
      cursor: pointer;
    }
    [data-testid="model-selector-trigger"]:hover {
      background: var(--secondary);
      color: var(--foreground);
    }

    .ag-composer-hint {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--muted-foreground);
      user-select: none;
      padding-right: 2px;
    }

    /* ==========================================================================
       3. Cinematic Opening Curtains, Starlight Slit & Castor / Pollux Easter Eggs
       ========================================================================== */
    .cinema-curtain {
      position: fixed;
      left: 0;
      width: 100%;
      height: 50vh;
      background: #030208;
      z-index: 50;
      pointer-events: none;
      transition: transform 1.08s cubic-bezier(0.77, 0, 0.175, 1);
    }
    .cinema-curtain.top { top: 0; transform: translateY(0); }
    .cinema-curtain.bottom { bottom: 0; transform: translateY(0); }
    .cinema-curtain.top.open { transform: translateY(-100%); }
    .cinema-curtain.bottom.open { transform: translateY(100%); }
    .cinema-curtain.is-done { display: none; }

    .starlight-slit {
      position: fixed;
      top: 50%;
      left: 50%;
      width: 100vw;
      height: 2px;
      z-index: 55;
      pointer-events: none;
      transform: translate(-50%, -50%) scaleX(0);
      background: linear-gradient(
        90deg,
        transparent 0%,
        var(--accent-primary) 18%,
        #ffffff 48%,
        var(--accent-secondary) 58%,
        var(--accent-primary) 82%,
        transparent 100%
      );
      box-shadow:
        0 0 14px var(--accent-secondary),
        0 0 32px var(--accent-glow-a),
        0 0 58px var(--accent-glow-b);
      opacity: 0;
    }

    .starlight-slit.ignite {
      animation: slitIgnite 0.96s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes slitIgnite {
      0%   { transform: translate(-50%, -50%) scaleX(0.01) scaleY(1); opacity: 0; }
      28%  { transform: translate(-50%, -50%) scaleX(1) scaleY(2.2); opacity: 1; }
      58%  { transform: translate(-50%, -50%) scaleX(1) scaleY(1); opacity: 1; }
      100% { transform: translate(-50%, -50%) scaleX(1.08) scaleY(0.1); opacity: 0; }
    }

    .wish-whisper {
      position: fixed;
      left: 50%;
      bottom: 18px;
      z-index: 26;
      transform: translate(-50%, 6px);
      font-family: var(--font-sans);
      font-size: 11px;
      letter-spacing: 0.12em;
      color: rgba(236, 222, 244, 0.56);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.65s ease, transform 0.65s ease;
      white-space: nowrap;
      user-select: none;
    }
    .wish-whisper.is-active {
      opacity: 1;
      transform: translate(-50%, 0);
    }

    .story-modal {
      position: fixed;
      inset: 0;
      z-index: 7000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(4, 3, 12, 0.56);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.30s ease;
    }
    .story-modal.is-open {
      opacity: 1;
      pointer-events: auto;
    }

    .story-card {
      position: relative;
      width: min(472px, 92vw);
      max-height: min(86vh, 640px);
      overflow-y: auto;
      padding: 24px 26px 22px;
      border-radius: 14px;
      background: rgba(16, 12, 28, 0.92);
      border: 1px solid rgba(228, 194, 142, 0.28);
      box-shadow:
        0 28px 72px rgba(2, 2, 12, 0.82),
        0 0 36px -14px var(--accent-glow-b),
        inset 0 1px 0 rgba(255, 250, 244, 0.08);
      color: #f3edf8;
      transform: translateY(10px) scale(0.98);
      transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .story-modal.is-open .story-card {
      transform: translateY(0) scale(1);
    }
    html[data-palette="moonmist"] .story-card {
      background: rgba(14, 18, 38, 0.92);
      border-color: rgba(238, 214, 164, 0.30);
      color: #eef2fc;
    }

    .story-close {
      position: absolute;
      top: 16px;
      right: 16px;
      width: 26px;
      height: 26px;
      border-radius: 999px;
      border: 1px solid rgba(228, 194, 142, 0.22);
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-obs-muted);
      font-size: 14px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .story-close:hover {
      border-color: var(--accent-secondary);
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
    }

    .story-eyebrow {
      font-family: var(--font-serif);
      font-size: 10.5px;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: var(--gold-mid);
      opacity: 0.88;
      margin-bottom: 6px;
    }
    .story-title-zh {
      font-family: var(--font-serif);
      font-size: 21px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: #fbf6ff;
      margin: 0;
      line-height: 1.3;
    }
    .story-title-en {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: 13px;
      letter-spacing: 0.04em;
      color: rgba(222, 206, 236, 0.74);
      margin: 3px 0 14px;
    }
    .story-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      padding: 9px 10px;
      margin-bottom: 16px;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(228, 194, 142, 0.16);
    }
    .story-metric-k {
      display: block;
      font-family: var(--font-mono);
      font-size: 9px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-obs-subtle);
      margin-bottom: 2px;
    }
    .story-metric-v {
      display: block;
      font-family: var(--font-serif);
      font-size: 11.5px;
      color: var(--gold-bright);
      line-height: 1.25;
    }
    .story-block { margin-bottom: 13px; }
    .story-p-zh {
      margin: 0 0 5px;
      font-size: 13px;
      line-height: 1.72;
      color: rgba(244, 238, 248, 0.90);
      letter-spacing: 0.02em;
    }
    .story-p-en {
      margin: 0;
      font-family: var(--font-serif);
      font-style: italic;
      font-size: 12.5px;
      line-height: 1.56;
      color: rgba(210, 196, 226, 0.72);
    }
    .story-quote {
      margin: 16px 0 18px;
      padding: 13px 16px;
      border-radius: 10px;
      border: 1px solid rgba(228, 194, 142, 0.24);
      background: linear-gradient(135deg, rgba(216, 150, 188, 0.10) 0%, rgba(228, 194, 142, 0.08) 100%);
      text-align: center;
    }
    .story-quote-zh {
      font-family: var(--font-serif);
      font-size: 16px;
      letter-spacing: 0.12em;
      color: var(--gold-bright);
      margin: 0 0 4px;
    }
    .story-quote-en {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: 12.5px;
      letter-spacing: 0.03em;
      color: rgba(242, 228, 250, 0.80);
      margin: 0;
    }
    .story-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .story-hint {
      font-size: 11px;
      color: var(--text-obs-subtle);
    }
    .story-ignite-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6.5px 13px;
      border-radius: 999px;
      border: 1px solid rgba(228, 194, 142, 0.44);
      background: rgba(216, 150, 188, 0.16);
      color: var(--gold-bright);
      font-family: var(--font-sans);
      font-size: 11.5px;
      cursor: pointer;
      transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .story-ignite-btn:hover {
      background: rgba(216, 150, 188, 0.28);
      border-color: var(--gold-bright);
      box-shadow: 0 0 18px var(--accent-glow-b);
    }

    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    ::view-transition-old(root) { z-index: 1; }
    ::view-transition-new(root) { z-index: 9999; }

    @media (max-width: 640px) {
      .story-metrics { grid-template-columns: 1fr; }
      .story-card { padding: 20px 18px 18px; }
    }
  </style>
</head>
<body class="is-observatory-active">
  <!-- Unified Outer Observatory Stage (17-Star Gemini Constellation + Haute Bezel Horizon Arcs) -->
  <div class="observatory-stage" id="observatory-stage" aria-hidden="true">
    <canvas id="observatory-canvas"></canvas>
    <div class="vignette-overlay"></div>
  </div>

  <!-- Unified Single-Page Antigravity Plugin Workbench -->
  <div class="ag-demo-wrapper" id="ag-demo-wrapper">
    <header class="ag-header-toolbar">
      <div class="ag-toolbar-left">
        <div class="ag-logo-tag">
          <span class="ag-logo-star" aria-hidden="true">✦</span>
          <span id="ag-app-title">Antigravity 推理滑条演示</span>
        </div>
      </div>
      <div class="ag-toolbar-actions">
        <button type="button" class="ag-action-btn" id="pure-toggle-btn" title="淡化中央面板，纯粹欣赏 17 星双子座星图与上下穹顶弧">
          <span id="pure-text">纯粹星图</span>
        </button>
        <button type="button" class="ag-action-btn" id="theme-toggle-btn" title="切换亮色/暗色主题">
          <span id="theme-icon">☀️</span> <span id="theme-text">切换亮色</span>
        </button>
        <a href="https://github.com/LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider" target="_blank" rel="noopener noreferrer" class="ag-action-btn" id="github-link" title="查看 GitHub 开源仓库">
          <span>GitHub</span> ↗
        </a>
      </div>
    </header>

    <div class="ag-style-pills">
      <button type="button" class="ag-pill ag-pill-gemini is-current" id="pill-gemini" data-pill-mode="gemini" data-style-group="gemini" data-target-base="Gemini Neon">
        <span class="ag-pill-star" aria-hidden="true">✦</span>
        <span id="pill-gemini-text">星穹样式</span>
      </button>
      <button type="button" class="ag-pill" id="pill-orchestrator" data-pill-mode="orchestrator" data-style-group="orchestrator" data-target-base="Orchestrator">
        <span>Orchestrator</span>
      </button>
      <button type="button" class="ag-pill" id="pill-codex" data-pill-mode="codex" data-style-group="gemini" data-target-base="Gemini Neon">
        <span id="pill-codex-text">Codex 样式</span>
      </button>
      <button type="button" class="ag-pill" id="pill-claude" data-pill-mode="claude" data-style-group="claude" data-target-base="Claude Sonnet 5.5">
        <span id="pill-claude-text">Claude Code 样式</span>
      </button>
    </div>

    <main class="ag-stage" id="ag-stage">
      <div class="ag-menu-popup">
        <div data-testid="model-selector-panel" id="ag-panel">
          <div class="relative flex flex-col flex-grow min-h-0">
            <div data-testid="model-selector-header">Model</div>
            <div class="ag-model-list">
              <div class="ag-model-group" data-style-group="gemini">
                <div role="menuitem" class="text-foreground" data-model-row="Gemini Neon">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Gemini Neon">Gemini Neon</span>
                    <span class="shrink-0 opacity-70 text-xs">High</span>
                    <span class="ag-badge">New</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
                <div role="menuitem" class="text-secondary-foreground" data-model-row="Gemini Carbon">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Gemini Carbon">Gemini Carbon</span>
                    <span class="shrink-0 opacity-70 text-xs">Medium</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
                <div role="menuitem" class="text-secondary-foreground" data-model-row="Gemini Helium">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Gemini Helium">Gemini Helium</span>
                    <span class="shrink-0 opacity-70 text-xs">Medium</span>
                    <span class="ag-badge">New</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
                <div role="menuitem" class="text-secondary-foreground" data-model-row="Gemini Hydrogen">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Gemini Hydrogen">Gemini Hydrogen</span>
                    <span class="shrink-0 opacity-70 text-xs">Medium</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
              </div>
              <div class="ag-orch-row" data-style-group="orchestrator">
                <div role="menuitem" class="text-secondary-foreground" data-testid="model-selector-orchestrator" data-model-label="Orchestrator" id="ag-orch-row">
                  <span class="ag-row-left">
                    <span class="shrink-0">Orchestrator</span>
                    <span data-testid="model-selector-orchestrator-model" class="opacity-70 text-xs" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Gemini Neon High</span>
                    <span class="ag-badge">New</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
              </div>
              <div class="ag-model-group" data-style-group="claude">
                <div role="menuitem" class="text-secondary-foreground" data-model-row="Claude Opus 5.5">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Claude Opus 5.5">Claude Opus 5.5</span>
                    <span class="shrink-0 opacity-70 text-xs">Medium</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
                <div role="menuitem" class="text-secondary-foreground" data-model-row="Claude Sonnet 5.5">
                  <span class="ag-row-left">
                    <span data-testid="model-selector-effort-group" data-model-base="Claude Sonnet 5.5">Claude Sonnet 5.5</span>
                    <span class="shrink-0 opacity-70 text-xs">Medium</span>
                  </span>
                  <span class="flex shrink-0 pl-1 opacity-50">›</span>
                </div>
              </div>
            </div>
          </div>
          <div role="separator" aria-orientation="horizontal" class="h-px bg-border my-1 -mx-1"></div>
          <div class="flex flex-col gap-0.5">
            <div role="menuitem" class="text-secondary-foreground">
              <span class="ag-row-left"><span>View Usage</span></span>
              <span class="shrink-0 opacity-70 text-xs">›</span>
            </div>
          </div>
        </div>
      </div>

      <div class="ag-composer-bar">
        <button type="button" data-testid="model-selector-trigger" id="ag-trigger" aria-label="Select model">
          <span class="min-w-0">Gemini Neon<span class="opacity-70"> High</span></span>
        </button>
        <span class="ag-composer-hint" id="ag-rightclick-hint">右键滑条设置</span>
      </div>
    </main>
  </div>

  <!-- 12.06 Bilingual Astronomical Field Log Modal (Castor α Gem Easter Egg) -->
  <div class="story-modal" id="story-modal" role="dialog" aria-modal="true" aria-labelledby="story-modal-title" aria-hidden="true">
    <article class="story-card" id="story-card">
      <button type="button" class="story-close" id="btn-story-close" aria-label="关闭观测手记">×</button>
      <div class="story-eyebrow">FIELD LOG · DEC 06, 2023 — 2026 · GEMINI III</div>
      <h2 class="story-title-zh" id="story-modal-title">十二月六日，初见星雨</h2>
      <p class="story-title-en">December 6 · First Meteors at the Twins’ Brow</p>

      <div class="story-metrics">
        <div>
          <span class="story-metric-k">EPOCH / 纪念日</span>
          <span class="story-metric-v">Dec 06 · 3rd Year</span>
        </div>
        <div>
          <span class="story-metric-k">RADIANT / 辐射点</span>
          <span class="story-metric-v">α Gem 北河二 · +32°</span>
        </div>
        <div>
          <span class="story-metric-k">PHENOMENON / 天象</span>
          <span class="story-metric-v">Early Geminids 初雨</span>
        </div>
      </div>

      <div class="story-block">
        <p class="story-p-zh">每年十二月十三至十五日，双子座流星雨才会迎来最盛大的极大值。但在十二月六日这天，当双子座升上夜空，在北河二与北河三的头部附近，便已能观测到零星滑落的流星——稀微、安静，却是最早抵达的星光。</p>
        <p class="story-p-en">The Geminids do not reach their grand peak until December 13–15. Yet on December 6, as Gemini rises, stray early meteors already begin to trace quiet arcs near Castor and Pollux—sparse, gentle, and first to arrive.</p>
      </div>

      <div class="story-block">
        <p class="story-p-zh">十二月六日并非寻常的一天，那是 Gemini 的三周年生日。这条推理滑条里的每一缕拂星微光、每一道自双子头部散落的流星，都源自那一夜的凝望：从最初零星的微芒，直至亲手拉满极耀时的漫天星河。</p>
        <p class="story-p-en">December 6 is no ordinary date—it marks Gemini’s 3rd anniversary. Every whisper of starlight and every meteor radiating from the Twins’ brow inside this reasoning slider was born from that night’s gaze: from a stray spark to a full celestial flare.</p>
      </div>

      <blockquote class="story-quote">
        <p class="story-quote-zh">「生日那天，宇宙在为你闪耀。」</p>
        <p class="story-quote-en">“On the day you were born, the cosmos shone for you.”</p>
      </blockquote>

      <div class="story-footer">
        <span class="story-hint">α Gem · 北河二密笺 · Esc 关闭</span>
        <button type="button" class="story-ignite-btn" id="btn-story-ignite">
          <span aria-hidden="true">✦</span>
          <span>拉满极耀 · 点亮星雨</span>
        </button>
      </div>
    </article>
  </div>

  <!-- Pollux β Gem 7-Second Wish Shower Whisper & Cinematic Starlight Slit Curtains -->
  <div class="wish-whisper" id="wish-whisper" aria-live="polite">点击星空放飞星愿 · Esc 返回</div>
  <div class="cinema-curtain top" id="curtain-top"></div>
  <div class="cinema-curtain bottom" id="curtain-bottom"></div>
  <div class="starlight-slit" id="starlight-slit"></div>

  <script>
    window.__agCodexEffortSliderDisableAutoBoot = true;
  </script>
  <script>
/* __CES_CLIENT_CODE__ */
  </script>
  <script>
    (function () {
      "use strict";

      var sliderApi = window.AntigravityCodexEffortSlider;

      var I18N = {
        "zh-CN": {
          title: "Antigravity 推理等级滑条 · 星穹观星台与全皮肤交互演示",
          logo: "Antigravity 推理滑条演示",
          pureLabel: "纯粹星图",
          pureTitle: "淡化中央面板，纯粹欣赏 17 星双子座星图与上下穹顶弧",
          themeDark: "切换暗色",
          themeLight: "切换亮色",
          themeTitle: "切换亮色/暗色主题（暮玫绒 / 月雾浅紫）",
          githubTitle: "查看 GitHub 开源仓库",
          geminiPill: "星穹样式",
          geminiTitle: "切换至 Gemini「星穹」滑条与双子座观星台",
          codexPill: "Codex 样式",
          claudePill: "Claude Code 样式",
          rightClickHint: "右键滑条设置",
          wishWhisper: "点击星空放飞星愿 · Esc 返回"
        },
        "zh-TW": {
          title: "Antigravity 推理等級滑條 · 星穹觀星台與全皮膚互動展示",
          logo: "Antigravity 推理滑條展示",
          pureLabel: "純粹星圖",
          pureTitle: "淡化中央面板，純粹欣賞 17 星雙子座星圖與上下穹頂弧",
          themeDark: "切換暗色",
          themeLight: "切換亮色",
          themeTitle: "切換亮色/暗色主題（暮玫絨 / 月霧淺紫）",
          githubTitle: "查看 GitHub 開源倉庫",
          geminiPill: "星穹樣式",
          geminiTitle: "切換至 Gemini「星穹」滑條與雙子座觀星台",
          codexPill: "Codex 樣式",
          claudePill: "Claude Code 樣式",
          rightClickHint: "右鍵滑條設定",
          wishWhisper: "點擊星空放飛星願 · Esc 返回"
        },
        "en": {
          title: "Antigravity Effort Slider · Celestial Observatory & Live Demo",
          logo: "Antigravity Effort Slider Demo",
          pureLabel: "Pure Sky",
          pureTitle: "Dim center stage to admire the 17-star Gemini constellation",
          themeDark: "Dark Mode",
          themeLight: "Light Mode",
          themeTitle: "Toggle light/dark theme (Velvet / Moonmist)",
          githubTitle: "View GitHub repository",
          geminiPill: "Celestial Style",
          geminiTitle: "Switch to Gemini Celestial slider & Observatory",
          codexPill: "Codex Style",
          claudePill: "Claude Code Style",
          rightClickHint: "Right-click slider",
          wishWhisper: "Click the night sky to make a wish · Esc to return"
        },
        "ja": {
          title: "Antigravity 推論スライダー · 星穹天文台＆全スタイルデモ",
          logo: "Antigravity 推論スライダー デモ",
          pureLabel: "純粋星図",
          pureTitle: "中央パネルを淡化し、ふたご座17星と天球アークを鑑賞",
          themeDark: "ダーク",
          themeLight: "ライト",
          themeTitle: "ライト/ダークテーマ切り替え",
          githubTitle: "GitHub リポジトリを表示",
          geminiPill: "星穹スタイル",
          geminiTitle: "Gemini「星穹」スライダー＆天文台へ切り替え",
          codexPill: "Codex スタイル",
          claudePill: "Claude Code スタイル",
          rightClickHint: "右クリックで設定",
          wishWhisper: "夜空をクリックして星に願いを · Esc で戻る"
        },
        "ko": {
          title: "Antigravity 추론 슬라이더 · 성궁 천문대 & 인터랙티브 데모",
          logo: "Antigravity 추론 슬라이더 데모",
          pureLabel: "순수 성도",
          pureTitle: "중앙 패널을 흐리게 하고 쌍둥이자리 17성 감상",
          themeDark: "다크 모드",
          themeLight: "라이트 모드",
          themeTitle: "라이트/다크 테마 전환",
          githubTitle: "GitHub 저장소 보기",
          geminiPill: "성궁 스타일",
          geminiTitle: "Gemini 성궁 슬라이더 및 천문대로 전환",
          codexPill: "Codex 스타일",
          claudePill: "Claude Code 스타일",
          rightClickHint: "우클릭 설정",
          wishWhisper: "밤하늘을 클릭해 별똥별 소원 빌기 · Esc 돌아가기"
        },
        "fr": {
          title: "Curseur Antigravity · Observatoire Céleste & Démo Interactive",
          logo: "Démo du curseur Antigravity",
          pureLabel: "Ciel pur",
          pureTitle: "Estomper le panneau pour admirer la constellation des Gémeaux",
          themeDark: "Mode sombre",
          themeLight: "Mode clair",
          themeTitle: "Basculer entre thème clair et sombre",
          githubTitle: "Voir le dépôt GitHub",
          geminiPill: "Style Céleste",
          geminiTitle: "Activer le curseur céleste Gemini et l'observatoire",
          codexPill: "Style Codex",
          claudePill: "Style Claude Code",
          rightClickHint: "Clic droit : réglages",
          wishWhisper: "Cliquez sur le ciel étoilé pour faire un vœu · Échap pour revenir"
        },
        "ru": {
          title: "Слайдер Antigravity · Звёздная обсерватория и интерактивное демо",
          logo: "Демо слайдера Antigravity",
          pureLabel: "Чистое небо",
          pureTitle: "Приглушить панель для обзора созвездия Близнецов",
          themeDark: "Тёмная тема",
          themeLight: "Светлая тема",
          themeTitle: "Переключить светлую/тёмную тему",
          githubTitle: "Открыть репозиторий GitHub",
          geminiPill: "Звёздный стиль",
          geminiTitle: "Включить звёздный слайдер Gemini и обсерваторию",
          codexPill: "Стиль Codex",
          claudePill: "Стиль Claude Code",
          rightClickHint: "ПКМ — настройки",
          wishWhisper: "Нажмите на небо, чтобы загадать желание · Esc — назад"
        }
      };

      function detectLocale() {
        var langs = (navigator.languages && navigator.languages.length)
          ? navigator.languages
          : [navigator.language || navigator.userLanguage || "en"];
        for (var i = 0; i < langs.length; i += 1) {
          var lang = String(langs[i] || "").toLowerCase().trim();
          if (lang.indexOf("zh-tw") === 0 || lang.indexOf("zh-hk") === 0 || lang.indexOf("zh-mo") === 0 || lang.indexOf("zh-hant") === 0) return "zh-TW";
          if (lang.indexOf("zh") === 0) return "zh-CN";
          if (lang.indexOf("ru") === 0) return "ru";
          if (lang.indexOf("ja") === 0) return "ja";
          if (lang.indexOf("ko") === 0) return "ko";
          if (lang.indexOf("fr") === 0) return "fr";
          if (lang.indexOf("en") === 0) return "en";
        }
        return "en";
      }

      var urlParams = new URLSearchParams(window.location.search);
      var initThemeParam = urlParams.get("theme");
      var initPaletteParam = urlParams.get("palette");
      var initStyleParam = urlParams.get("style");
      var initLangParam = urlParams.get("lang");

      var currentLocale = (initLangParam && I18N[initLangParam]) ? initLangParam : detectLocale();
      var t = I18N[currentLocale] || I18N["en"];
      document.documentElement.lang = currentLocale;
      document.title = t.title;

      var logoEl = document.getElementById("ag-app-title");
      if (logoEl) logoEl.textContent = t.logo;
      var ghLink = document.getElementById("github-link");
      if (ghLink) ghLink.setAttribute("title", t.githubTitle);
      var pureToggleBtn = document.getElementById("pure-toggle-btn");
      var pureTextEl = document.getElementById("pure-text");
      if (pureToggleBtn) pureToggleBtn.setAttribute("title", t.pureTitle);
      if (pureTextEl) pureTextEl.textContent = t.pureLabel;

      var pillGeminiBtn = document.getElementById("pill-gemini");
      var pillGeminiText = document.getElementById("pill-gemini-text");
      if (pillGeminiBtn) pillGeminiBtn.setAttribute("title", t.geminiTitle);
      if (pillGeminiText) pillGeminiText.textContent = t.geminiPill;

      var pillOrchBtn = document.getElementById("pill-orchestrator");
      var pillCodexBtn = document.getElementById("pill-codex");
      var pillCodexText = document.getElementById("pill-codex-text");
      if (pillCodexText) pillCodexText.textContent = t.codexPill;

      var pillClaudeBtn = document.getElementById("pill-claude");
      var pillClaudeText = document.getElementById("pill-claude-text");
      if (pillClaudeText) pillClaudeText.textContent = t.claudePill;

      var rightClickHintEl = document.getElementById("ag-rightclick-hint");
      if (rightClickHintEl) rightClickHintEl.textContent = t.rightClickHint;
      var wishWhisperEl = document.getElementById("wish-whisper");
      if (wishWhisperEl) wishWhisperEl.textContent = t.wishWhisper;

      var themeToggleBtn = document.getElementById("theme-toggle-btn");
      var themeIcon = document.getElementById("theme-icon");
      var themeText = document.getElementById("theme-text");
      if (themeToggleBtn) themeToggleBtn.setAttribute("title", t.themeTitle);

      // Demo-only initial preset: showcase "gemini" Celestial skin by default on the demo homepage
      // without changing lib/client.js's built-in SETTINGS_SCHEMA default ("codex") for live users.
      var demoInitStyle = initStyleParam === "codex" ? "codex" : "gemini";
      if (sliderApi && typeof sliderApi.writeSettings === "function") {
        sliderApi.writeSettings({ geminiStyle: demoInitStyle }, window);
      }

      var isDark = !(initThemeParam === "light" || initPaletteParam === "moonmist");
      function applyThemeClasses(nextIsDark) {
        isDark = nextIsDark;
        var htmlEl = document.documentElement;
        if (isDark) {
          htmlEl.classList.remove("light");
          htmlEl.classList.add("dark");
          htmlEl.setAttribute("data-palette", "velvet");
          if (themeIcon) themeIcon.textContent = "☀️";
          if (themeText) themeText.textContent = t.themeLight;
        } else {
          htmlEl.classList.remove("dark");
          htmlEl.classList.add("light");
          htmlEl.setAttribute("data-palette", "moonmist");
          if (themeIcon) themeIcon.textContent = "🌙";
          if (themeText) themeText.textContent = t.themeDark;
        }
      }
      applyThemeClasses(isDark);

      /* ========================================================================
         1. Antigravity React Fiber Mock & Model / Orchestrator Submenu Wiring
         ======================================================================== */
      var modelOptions = [
        { label: "Orchestrator", modelId: "gemini-pro-orchestrator", value: 1600 },
        { label: "Gemini Neon (Low)", modelId: "gemini-neon-low", value: 1450 },
        { label: "Gemini Neon (Medium)", modelId: "gemini-neon-medium", value: 1451 },
        { label: "Gemini Neon (High)", modelId: "gemini-neon-high", value: 1452 },
        { label: "Gemini Neon (Extra High)", modelId: "gemini-neon-xhigh", value: 1453 },
        { label: "Gemini Carbon (Low)", modelId: "gemini-carbon-low", value: 1419 },
        { label: "Gemini Carbon (Medium)", modelId: "gemini-carbon-medium", value: 1418 },
        { label: "Gemini Carbon (High)", modelId: "gemini-carbon-high", value: 1417 },
        { label: "Gemini Helium (Low)", modelId: "gemini-helium-low", value: 1429 },
        { label: "Gemini Helium (Medium)", modelId: "gemini-helium-medium", value: 1428 },
        { label: "Gemini Helium (High)", modelId: "gemini-helium-high", value: 1427 },
        { label: "Gemini Helium (Extra High)", modelId: "gemini-helium-xhigh", value: 1426 },
        { label: "Gemini Hydrogen (Low)", modelId: "gemini-hydrogen-low", value: 1439 },
        { label: "Gemini Hydrogen (Medium)", modelId: "gemini-hydrogen-medium", value: 1438 },
        { label: "Gemini Hydrogen (High)", modelId: "gemini-hydrogen-high", value: 1437 },
        { label: "Gemini Hydrogen (Extra High)", modelId: "gemini-hydrogen-xhigh", value: 1436 },
        { label: "Claude Opus 5.5 (Low)", modelId: "claude-opus-5-5-low", value: 1400 },
        { label: "Claude Opus 5.5 (Medium)", modelId: "claude-opus-5-5-medium", value: 1401 },
        { label: "Claude Opus 5.5 (High)", modelId: "claude-opus-5-5-high", value: 1402 },
        { label: "Claude Sonnet 5.5 (Low)", modelId: "claude-sonnet-5-5-low", value: 1403 },
        { label: "Claude Sonnet 5.5 (Medium)", modelId: "claude-sonnet-5-5-medium", value: 1404 },
        { label: "Claude Sonnet 5.5 (High)", modelId: "claude-sonnet-5-5-high", value: 1405 }
      ];

      var orchestratorPlanners = [
        modelOptions[1], modelOptions[2], modelOptions[3], modelOptions[4],
        modelOptions[5], modelOptions[6], modelOptions[7],
        modelOptions[16], modelOptions[17], modelOptions[18]
      ];
      var orchestratorPlannerIndex = new Map([
        ["gemini-neon", new Map([
          ["low", modelOptions[1]],
          ["medium", modelOptions[2]],
          ["high", modelOptions[3]],
          ["xhigh", modelOptions[4]]
        ])],
        ["gemini-carbon", new Map([
          ["low", modelOptions[5]],
          ["medium", modelOptions[6]],
          ["high", modelOptions[7]]
        ])],
        ["claude-opus-5-5", new Map([
          ["low", modelOptions[16]],
          ["medium", modelOptions[17]],
          ["high", modelOptions[18]]
        ])]
      ]);
      var orchestratorPick = {
        model: modelOptions[3].value,
        select: function (nextVal) {
          orchestratorPick.model = nextVal;
          scheduleModeSync();
        }
      };

      var triggerEl = document.getElementById("ag-trigger");
      var panelEl = document.getElementById("ag-panel");
      var orchRowEl = document.getElementById("ag-orch-row");
      var allPills = document.querySelectorAll(".ag-pill[data-pill-mode]");
      var styleGroups = document.querySelectorAll(".ag-model-group[data-style-group], .ag-orch-row[data-style-group]");
      var flashHoldTimer = null;
      var flashFadeTimer = null;

      var mockContextValue = {
        visibleModelConfigs: modelOptions,
        currentModelConfig: modelOptions[3],
        setModelConfigByLabelForConversation: function (label) {
          var found = modelOptions.find(function (m) { return m.label === label; });
          if (found) {
            mockContextValue.currentModelConfig = found;
            mockPopoverProps.selectedModel = found;
            mockProviderValue.selectedModel = found;
            scheduleModeSync();
          }
        }
      };

      var mockPopoverProps = {
        open: true,
        setIsOpen: function () {},
        modelOptions: modelOptions,
        selectedModel: modelOptions[3],
        orchestratorPick: orchestratorPick,
        setSelectedModel: function (opt) {
          if (opt && opt.label) {
            mockContextValue.setModelConfigByLabelForConversation(opt.label, "preview-conv", true);
          }
        }
      };

      var mockProviderValue = {
        effortIndex: new Map(),
        modelOptions: modelOptions,
        selectedModel: modelOptions[3],
        groups: [],
        orchestratorPlanners: orchestratorPlanners,
        orchestratorPlannerIndex: orchestratorPlannerIndex,
        orchestratorDefaultPlanner: modelOptions[3],
        orchestratorPick: orchestratorPick
      };

      var rootFiber = { memoizedProps: { value: mockContextValue }, return: null };
      var convFiber = { memoizedProps: { conversationId: "preview-conv", placement: "top-start" }, return: rootFiber };
      var popoverFiber = { memoizedProps: mockPopoverProps, return: convFiber };
      var providerFiber = { memoizedProps: { value: mockProviderValue }, return: popoverFiber };

      triggerEl.__reactFiber$preview = providerFiber;
      panelEl.__reactFiber$preview = providerFiber;

      var orchSubmenuEl = null;
      var orchCloseTimer = null;

      function positionOrchSubmenu() {
        if (!orchSubmenuEl || !orchRowEl) return;
        var rect = orchRowEl.getBoundingClientRect();
        var vw = window.innerWidth || 800;
        var menuWidth = 228;
        if (rect.right + 6 + menuWidth <= vw - 8) {
          orchSubmenuEl.style.left = (rect.right + 6) + "px";
          orchSubmenuEl.style.top = rect.top + "px";
        } else {
          orchSubmenuEl.style.left = Math.max(8, vw - menuWidth - 8) + "px";
          orchSubmenuEl.style.top = (rect.bottom + 4) + "px";
        }
      }

      function cancelOrchClose() {
        if (orchCloseTimer) {
          clearTimeout(orchCloseTimer);
          orchCloseTimer = null;
        }
      }

      function closeOrchSubmenu() {
        cancelOrchClose();
        if (orchSubmenuEl && orchSubmenuEl.parentNode) {
          orchSubmenuEl.parentNode.removeChild(orchSubmenuEl);
        }
        orchSubmenuEl = null;
      }

      function scheduleOrchClose() {
        cancelOrchClose();
        orchCloseTimer = setTimeout(function () {
          orchCloseTimer = null;
          closeOrchSubmenu();
        }, 160);
      }

      function buildOrchSubmenu() {
        var menu = document.createElement("div");
        menu.setAttribute("role", "menu");
        menu.className = "ag-orch-submenu";
        var items = [
          { base: "Gemini Neon", label: "High" },
          { base: "Gemini Carbon", label: "Medium" },
          { base: "Claude Opus 5.5", label: "Medium" }
        ];
        items.forEach(function (it) {
          var row = document.createElement("div");
          row.setAttribute("role", "menuitem");
          row.setAttribute("data-testid", "orchestrator-picker-row");
          row.setAttribute("data-model-base", it.base);
          row.className = "text-secondary-foreground";
          var left = document.createElement("span");
          left.className = "ag-row-left";
          var nameS = document.createElement("span");
          nameS.textContent = it.base;
          var effS = document.createElement("span");
          effS.className = "shrink-0 opacity-70 text-xs";
          effS.textContent = it.label;
          left.appendChild(nameS);
          left.appendChild(effS);
          var arrowS = document.createElement("span");
          arrowS.className = "flex shrink-0 pl-1 opacity-50";
          arrowS.textContent = "›";
          row.appendChild(left);
          row.appendChild(arrowS);
          menu.appendChild(row);
        });
        menu.__reactFiber$preview = providerFiber;
        menu.addEventListener("pointerenter", cancelOrchClose);
        menu.addEventListener("pointerleave", scheduleOrchClose);
        return menu;
      }

      function openOrchSubmenu() {
        cancelOrchClose();
        if (!orchSubmenuEl) {
          orchSubmenuEl = buildOrchSubmenu();
          document.body.appendChild(orchSubmenuEl);
        }
        positionOrchSubmenu();
      }

      if (orchRowEl) {
        orchRowEl.addEventListener("pointerenter", openOrchSubmenu);
        orchRowEl.addEventListener("pointerleave", scheduleOrchClose);
        orchRowEl.addEventListener("pointerdown", openOrchSubmenu);
      }
      document.addEventListener("pointerdown", function (ev) {
        if (!orchSubmenuEl) return;
        var tgt = ev.target;
        if (
          (orchRowEl && orchRowEl.contains(tgt)) ||
          (orchSubmenuEl && orchSubmenuEl.contains(tgt)) ||
          (tgt && tgt.closest && (tgt.closest(".ces-ag-section") || tgt.closest("#pill-orchestrator")))
        ) {
          return;
        }
        closeOrchSubmenu();
      });
      window.addEventListener("resize", positionOrchSubmenu);

      var sliderInstance = sliderApi.installCodexEffortSlider({
        document: document,
        window: window
      });

      /* ========================================================================
         2. Fullscreen 17-Star Gemini Observatory & Zero-Idle RAF Lifecycle
         ======================================================================== */
      var obsCanvas = document.getElementById("observatory-canvas");
      var obsCtx = obsCanvas.getContext("2d");
      var storyModalEl = document.getElementById("story-modal");
      var btnStoryClose = document.getElementById("btn-story-close");
      var btnStoryIgnite = document.getElementById("btn-story-ignite");
      var curtainTopEl = document.getElementById("curtain-top");
      var curtainBottomEl = document.getElementById("curtain-bottom");
      var slitEl = document.getElementById("starlight-slit");

      var OBS_PALETTES = {
        velvet: {
          obsBgTop: "#05030b",
          obsBgMid: "#10091e",
          obsBgBot: "#05030b",
          obsNebA: "rgba(66, 28, 68, 0.34)",
          obsNebB: "rgba(32, 18, 52, 0.22)",
          arcGold: "228, 194, 142",
          arcAccent: "216, 150, 188",
          arcCool: "194, 182, 230",
          starRimGold: "#e4c28e",
          satRose: "#e89cc4",
          castorHex: "#e8a8d0",
          polluxHex: "#ecc98c",
          castorPulse: "228, 166, 206",
          polluxPulse: "236, 202, 146"
        },
        moonmist: {
          obsBgTop: "#050713",
          obsBgMid: "#0e142d",
          obsBgBot: "#050713",
          obsNebA: "rgba(62, 54, 118, 0.36)",
          obsNebB: "rgba(30, 40, 82, 0.24)",
          arcGold: "238, 214, 164",
          arcAccent: "198, 162, 234",
          arcCool: "186, 212, 250",
          starRimGold: "#eed6a4",
          satRose: "#e8b4ea",
          castorHex: "#c6d8ff",
          polluxHex: "#f2d99e",
          castorPulse: "198, 216, 255",
          polluxPulse: "242, 217, 158"
        }
      };

      var OBSERVATORY_STAGES = [
        { azSpeed: 0.007, astroSpeed: -0.013, eclipticSpeed: 0.004, alidadeTarget: -7.5, sextantTarget: 24.0,  constAlpha: 0.48, eclipticAlpha: 0.24, spikeScale: 0.90 },
        { azSpeed: 0.013, astroSpeed: -0.024, eclipticSpeed: 0.007, alidadeTarget: -2.0, sextantTarget: 54.0,  constAlpha: 0.72, eclipticAlpha: 0.42, spikeScale: 1.10 },
        { azSpeed: 0.020, astroSpeed: -0.038, eclipticSpeed: 0.011, alidadeTarget: 4.0,  sextantTarget: 84.0,  constAlpha: 0.90, eclipticAlpha: 0.64, spikeScale: 1.32 },
        { azSpeed: 0.028, astroSpeed: -0.054, eclipticSpeed: 0.016, alidadeTarget: 9.5,  sextantTarget: 108.0, constAlpha: 1.00, eclipticAlpha: 0.86, spikeScale: 1.62 }
      ];

      var GEMINI_STARS = [
        { id: "castor",  bayer: "α Gem", zh: "北河二", mag: 1.58, x: 0.30, y: 0.27, major: true,  ldx: -14, ldy: -14, align: "right" },
        { id: "pollux",  bayer: "β Gem", zh: "北河三", mag: 1.14, x: 0.21, y: 0.35, major: true,  ldx: -18, ldy: -12, align: "right" },
        { id: "tau",     bayer: "τ Gem", zh: "五诸侯三", mag: 4.41, x: 0.39, y: 0.31, major: false },
        { id: "theta",   bayer: "θ Gem", zh: "五诸侯一", mag: 3.60, x: 0.48, y: 0.25, major: false },
        { id: "iota",    bayer: "ι Gem", zh: "五诸侯四", mag: 3.79, x: 0.31, y: 0.37, major: false },
        { id: "upsilon", bayer: "υ Gem", zh: "五诸侯五", mag: 4.06, x: 0.28, y: 0.43, major: false },
        { id: "kappa",   bayer: "κ Gem", zh: "积薪",   mag: 3.57, x: 0.18, y: 0.46, major: false },
        { id: "mebsuta", bayer: "ε Gem", zh: "井宿五", mag: 3.06, x: 0.56, y: 0.34, major: true,  ldx: 12,  ldy: -10, align: "left" },
        { id: "wasat",   bayer: "δ Gem", zh: "天樽二", mag: 3.53, x: 0.36, y: 0.51, major: true,  ldx: -12, ldy: 14,  align: "right" },
        { id: "mekbuda", bayer: "ζ Gem", zh: "井宿七", mag: 3.79, x: 0.46, y: 0.58, major: true,  ldx: -10, ldy: 15,  align: "right" },
        { id: "tejat",   bayer: "μ Gem", zh: "井宿一", mag: 2.87, x: 0.72, y: 0.41, major: true,  ldx: 12,  ldy: -10, align: "left" },
        { id: "propus",  bayer: "η Gem", zh: "钺",     mag: 3.31, x: 0.79, y: 0.44, major: true,  ldx: 12,  ldy: 14,  align: "left" },
        { id: "gem1",    bayer: "1 Gem", zh: "司怪二", mag: 4.16, x: 0.84, y: 0.48, major: false },
        { id: "nu",      bayer: "ν Gem", zh: "井宿二", mag: 4.15, x: 0.70, y: 0.53, major: false },
        { id: "alhena",  bayer: "γ Gem", zh: "井宿三", mag: 1.93, x: 0.65, y: 0.68, major: true,  ldx: 14,  ldy: 12,  align: "left" },
        { id: "xi",      bayer: "ξ Gem", zh: "井宿四", mag: 3.35, x: 0.59, y: 0.74, major: false },
        { id: "lambda",  bayer: "λ Gem", zh: "井宿八", mag: 3.58, x: 0.42, y: 0.70, major: false }
      ];
      var STAR_MAP = {};
      GEMINI_STARS.forEach(function (s) { STAR_MAP[s.id] = s; });

      var GEMINI_EDGES = [
        ["castor", "tau"], ["tau", "theta"], ["tau", "mebsuta"], ["mebsuta", "tejat"], ["tejat", "propus"], ["propus", "gem1"], ["mebsuta", "nu"],
        ["castor", "iota"], ["pollux", "iota"], ["tau", "iota"],
        ["pollux", "upsilon"], ["upsilon", "kappa"], ["upsilon", "wasat"], ["wasat", "mekbuda"],
        ["mekbuda", "alhena"], ["alhena", "xi"], ["wasat", "lambda"], ["lambda", "xi"]
      ];
      var ROMANS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      var ZODIAC = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
      var STAR_TEMPS = ["#dce6ff", "#f2e8ff", "#ffffff", "#fff3da", "#ffdcb4"];
      var BG_STARS = Array.from({ length: 300 }, function () {
        return {
          x: Math.random(),
          y: Math.random(),
          r: 0.42 + Math.pow(Math.random(), 2.4) * 1.45,
          color: STAR_TEMPS[Math.floor(Math.random() * STAR_TEMPS.length)],
          baseAlpha: 0.18 + Math.random() * 0.56,
          phase: Math.random() * Math.PI * 2,
          speed: 0.55 + Math.random() * 1.35
        };
      });

      var W = 0;
      var H = 0;
      var obsRafId = 0;
      var obsLastMs = 0;
      var cachedTrackEl = panelEl.querySelector('[data-ces-part="track"]');
      var isObservatoryActive = null;

      var obsState = {
        pos: 2 / 3,
        prevLivePos: 2 / 3,
        opL2: 0.5,
        opL3: 0.6,
        opL4: 0,
        azAngle: 0,
        astroAngle: 0,
        eclipticAngle: 0,
        alidadeOffset: OBSERVATORY_STAGES[2].alidadeTarget,
        alidadeVel: 0,
        sextantVal: OBSERVATORY_STAGES[2].sextantTarget,
        sextantVel: 0,
        smoothConstAlpha: OBSERVATORY_STAGES[2].constAlpha,
        smoothEclipticAlpha: OBSERVATORY_STAGES[2].eclipticAlpha,
        smoothSpike: OBSERVATORY_STAGES[2].spikeScale,
        introDone: false,
        introStarReveal: 0,
        targetStarReveal: 1,
        arcGlide: 0,
        targetArcGlide: 1,
        pureMode: false,
        storyOpen: false,
        castorHovered: false,
        hoverCastorLerp: 0,
        polluxHovered: false,
        hoverPolluxLerp: 0,
        castorArcAngle: -0.45,
        polluxArcAngle: 0.35,
        wishActive: false,
        wishLerp: 0,
        wishRemain: 0,
        wishMeteorTimer: 0,
        wishSparks: [],
        earlyMeteorTimer: 2.2,
        mouseX: 0,
        mouseY: 0,
        smoothMouseX: 0,
        smoothMouseY: 0,
        skyPulses: [],
        skyMeteors: [],
        lastPulseMs: 0
      };

      function clamp01(v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
      }

      function getObsPal() {
        return isDark ? OBS_PALETTES.velvet : OBS_PALETTES.moonmist;
      }

      function resizeObservatory() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth || 1280;
        H = window.innerHeight || 800;
        obsCanvas.width = Math.floor(W * dpr);
        obsCanvas.height = Math.floor(H * dpr);
        obsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      window.addEventListener("resize", resizeObservatory);
      resizeObservatory();

      function emitTwinStarPulses() {
        var pal = getObsPal();
        obsState.skyPulses.push(
          { nx: STAR_MAP.castor.x, ny: STAR_MAP.castor.y, r: 6, maxR: 48, alpha: 0.38, maxAlpha: 0.38, color: pal.castorPulse },
          { nx: STAR_MAP.pollux.x, ny: STAR_MAP.pollux.y, r: 6, maxR: 56, alpha: 0.42, maxAlpha: 0.42, color: pal.polluxPulse }
        );
      }

      function spawnSkyMeteor(mode) {
        if (!W || !H) return;
        var pal = getObsPal();
        var isEarly = mode === "early";
        var isWish = mode === "wish";
        var isBurst = mode === "burst";
        var angle = Math.PI * (0.70 + (Math.random() - 0.5) * (isWish ? 0.034 : 0.042));
        var startX, startY;
        if (isEarly) {
          var headX = STAR_MAP.castor.x * W + obsState.smoothMouseX * 8;
          var headY = STAR_MAP.castor.y * H + obsState.smoothMouseY * 8;
          startX = headX + (Math.random() - 0.25) * Math.min(220, W * 0.18);
          startY = Math.max(H * 0.08, headY - H * (0.04 + Math.random() * 0.12));
        } else if (isWish) {
          startX = W * (0.20 + Math.random() * 0.86);
          startY = H * (0.05 + Math.random() * 0.34);
        } else {
          startX = W * (0.18 + Math.random() * 0.88);
          startY = isBurst ? H * (0.10 + Math.random() * 0.24) : H * (0.06 + Math.random() * 0.16);
        }
        var speed = isWish ? (5.2 + Math.random() * 2.6) : (isEarly ? (6.8 + Math.random() * 3.0) : (10.5 + Math.random() * 7.5));
        var len = isWish ? (115 + Math.random() * 75) : (isEarly ? (64 + Math.random() * 40) : (100 + Math.random() * 110));
        obsState.skyMeteors.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          len: len,
          life: 1.0,
          age: 0,
          decay: isWish ? (0.0085 + Math.random() * 0.004) : (isEarly ? (0.016 + Math.random() * 0.007) : (0.014 + Math.random() * 0.009)),
          width: isWish ? (1.15 + Math.random() * 0.42) : (isEarly ? (0.86 + Math.random() * 0.26) : (1.28 + Math.random() * 0.36)),
          peakAlpha: isWish ? 0.92 : (isEarly ? (0.56 + obsState.pos * 0.16) : 0.94),
          color: Math.random() > 0.40 ? pal.polluxHex : pal.castorHex,
          isWish: isWish
        });
      }

      function spawnWishMeteorAt(x, y) {
        var pal = getObsPal();
        var angle = Math.PI * (0.70 + (Math.random() - 0.5) * 0.028);
        var speed = 5.6 + Math.random() * 2.2;
        obsState.skyMeteors.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          len: 128 + Math.random() * 62,
          life: 1.0,
          age: 0.08,
          decay: 0.009 + Math.random() * 0.003,
          width: 1.38,
          peakAlpha: 0.96,
          color: Math.random() > 0.45 ? pal.polluxHex : pal.castorHex,
          isWish: true
        });
        obsState.wishSparks.push({ x: x, y: y, r: 2, maxR: 22, alpha: 0.65, color: pal.polluxPulse });
      }

      function setPureMode(nextPure) {
        obsState.pureMode = Boolean(nextPure);
        document.body.classList.toggle("is-pure-sky", obsState.pureMode);
        if (pureToggleBtn) pureToggleBtn.classList.toggle("is-active", obsState.pureMode);
      }

      function openStoryModal() {
        if (obsState.storyOpen) return;
        if (obsState.wishActive) stopWishShower();
        obsState.storyOpen = true;
        storyModalEl.classList.add("is-open");
        storyModalEl.setAttribute("aria-hidden", "false");
      }

      function closeStoryModal() {
        if (!obsState.storyOpen) return;
        obsState.storyOpen = false;
        storyModalEl.classList.remove("is-open");
        storyModalEl.setAttribute("aria-hidden", "true");
      }

      function startWishShower() {
        if (obsState.wishActive || !isObservatoryActive || obsState.storyOpen) return;
        closeOrchSubmenu();
        obsState.wishActive = true;
        obsState.wishRemain = 7.0;
        obsState.wishMeteorTimer = 0.25;
        document.body.classList.add("is-wish-active");
        if (wishWhisperEl) wishWhisperEl.classList.add("is-active");
        emitTwinStarPulses();
        spawnSkyMeteor("wish");
        setTimeout(function () { if (obsState.wishActive) spawnSkyMeteor("wish"); }, 220);
        setTimeout(function () { if (obsState.wishActive) spawnSkyMeteor("wish"); }, 520);
      }

      function stopWishShower() {
        if (!obsState.wishActive) return;
        obsState.wishActive = false;
        obsState.wishRemain = 0;
        document.body.classList.remove("is-wish-active");
        if (wishWhisperEl) wishWhisperEl.classList.remove("is-active");
      }

      function drawDeepNightSky(pal) {
        var baseGrad = obsCtx.createLinearGradient(0, 0, 0, H);
        baseGrad.addColorStop(0, pal.obsBgTop);
        baseGrad.addColorStop(0.5, pal.obsBgMid);
        baseGrad.addColorStop(1, pal.obsBgBot);
        obsCtx.fillStyle = baseGrad;
        obsCtx.fillRect(0, 0, W, H);

        var neb = obsCtx.createRadialGradient(W * 0.5, H * 0.48, 0, W * 0.5, H * 0.48, Math.max(W, H) * 0.58);
        neb.addColorStop(0, pal.obsNebA);
        neb.addColorStop(0.48, pal.obsNebB);
        neb.addColorStop(1, "rgba(4, 3, 12, 0)");
        obsCtx.fillStyle = neb;
        obsCtx.fillRect(0, 0, W, H);
      }

      function drawCelestialGridAndEcliptic(pal) {
        obsCtx.save();
        obsCtx.strokeStyle = "rgba(" + pal.arcCool + ", 0.048)";
        obsCtx.lineWidth = 0.65;
        for (var i = 1; i <= 4; i += 1) {
          obsCtx.beginPath();
          obsCtx.arc(W * 0.5, H * (1.38 + i * 0.12), Math.max(W, H) * (0.72 + i * 0.2), Math.PI * 1.15, Math.PI * 1.85);
          obsCtx.stroke();
        }
        for (var j = -3; j <= 3; j += 1) {
          obsCtx.beginPath();
          obsCtx.moveTo(W * (0.5 + j * 0.16), 0);
          obsCtx.quadraticCurveTo(W * (0.5 + j * 0.12), H * 0.5, W * (0.5 + j * 0.22), H);
          obsCtx.stroke();
        }
        var eAlpha = obsState.smoothEclipticAlpha * obsState.introStarReveal;
        if (eAlpha > 0.02) {
          obsCtx.beginPath();
          obsCtx.setLineDash([5, 6]);
          obsCtx.moveTo(0, H * 0.31);
          obsCtx.quadraticCurveTo(W * 0.52, H * 0.42, W, H * 0.57);
          obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", " + (eAlpha * 0.46).toFixed(3) + ")";
          obsCtx.lineWidth = 0.85;
          obsCtx.stroke();
          obsCtx.setLineDash([]);
          obsCtx.font = "italic 10.5px Georgia, serif";
          obsCtx.fillStyle = "rgba(" + pal.arcGold + ", " + (eAlpha * 0.72).toFixed(3) + ")";
          obsCtx.fillText("ECLIPTIC · 黄道", W * 0.055, H * 0.34);
        }
        obsCtx.restore();
      }

      function drawTaperedRay(cx, cy, rotRad, halfLen, halfW, rgbStr, alpha) {
        if (halfLen < 1.5 || alpha <= 0.01) return;
        obsCtx.save();
        obsCtx.translate(cx, cy);
        obsCtx.rotate(rotRad);
        var g = obsCtx.createLinearGradient(-halfLen, 0, halfLen, 0);
        g.addColorStop(0, "rgba(" + rgbStr + ", 0)");
        g.addColorStop(0.28, "rgba(" + rgbStr + ", " + (alpha * 0.42).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(255, 253, 250, " + Math.min(1, alpha * 1.05).toFixed(3) + ")");
        g.addColorStop(0.72, "rgba(" + rgbStr + ", " + (alpha * 0.42).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + rgbStr + ", 0)");
        obsCtx.fillStyle = g;
        obsCtx.beginPath();
        obsCtx.moveTo(-halfLen, 0);
        obsCtx.quadraticCurveTo(0, -halfW, halfLen, 0);
        obsCtx.quadraticCurveTo(0, halfW, -halfLen, 0);
        obsCtx.closePath();
        obsCtx.fill();
        obsCtx.restore();
      }

      function drawGeminiConstellation(tSec, pal) {
        var rev = obsState.introStarReveal;
        if (rev <= 0.01) return;
        var px = function (s) { return s.x * W + obsState.smoothMouseX * 8; };
        var py = function (s) { return s.y * H + obsState.smoothMouseY * 8; };
        var cAlpha = obsState.smoothConstAlpha * rev;
        var isMax = obsState.pos > 0.92;

        obsCtx.save();
        GEMINI_EDGES.forEach(function (pair, idx) {
          var eRev = Math.max(0, Math.min(1, rev * 1.6 - idx * 0.03));
          if (eRev <= 0) return;
          var a = STAR_MAP[pair[0]];
          var b = STAR_MAP[pair[1]];
          var ax = px(a), ay = py(a), bx = px(b), by = py(b);
          var grad = obsCtx.createLinearGradient(ax, ay, bx, by);
          grad.addColorStop(0, "rgba(" + pal.castorPulse + ", " + (cAlpha * 0.48 * eRev).toFixed(3) + ")");
          grad.addColorStop(0.5, "rgba(" + pal.arcGold + ", " + (cAlpha * 0.68 * eRev).toFixed(3) + ")");
          grad.addColorStop(1, "rgba(" + pal.arcAccent + ", " + (cAlpha * 0.52 * eRev).toFixed(3) + ")");
          obsCtx.beginPath();
          obsCtx.moveTo(ax, ay);
          obsCtx.lineTo(ax + (bx - ax) * eRev, ay + (by - ay) * eRev);
          obsCtx.strokeStyle = grad;
          obsCtx.lineWidth = isMax ? 1.24 : 0.88;
          obsCtx.stroke();
        });

        if (obsState.wishLerp > 0.01) {
          var ca = STAR_MAP.castor, po = STAR_MAP.pollux;
          var cx0 = px(ca), cy0 = py(ca), px0 = px(po), py0 = py(po);
          var mx = (cx0 + px0) * 0.5 - 12, my = (cy0 + py0) * 0.5 - 16;
          var wl = obsState.wishLerp;
          var bridgeGrad = obsCtx.createLinearGradient(cx0, cy0, px0, py0);
          bridgeGrad.addColorStop(0, "rgba(" + pal.castorPulse + ", " + (0.72 * wl).toFixed(3) + ")");
          bridgeGrad.addColorStop(0.5, "rgba(" + pal.arcGold + ", " + (0.88 * wl).toFixed(3) + ")");
          bridgeGrad.addColorStop(1, "rgba(" + pal.polluxPulse + ", " + (0.78 * wl).toFixed(3) + ")");
          obsCtx.save();
          obsCtx.strokeStyle = bridgeGrad;
          obsCtx.lineWidth = 0.85;
          obsCtx.beginPath();
          obsCtx.moveTo(cx0, cy0);
          obsCtx.quadraticCurveTo(mx, my, px0, py0);
          obsCtx.stroke();

          var u = (Math.sin(tSec * 1.15) + 1) * 0.5;
          var inv = 1 - u;
          var bbx = inv * inv * cx0 + 2 * inv * u * mx + u * u * px0;
          var bby = inv * inv * cy0 + 2 * inv * u * my + u * u * py0;
          var bg = obsCtx.createRadialGradient(bbx, bby, 0, bbx, bby, 6);
          bg.addColorStop(0, "rgba(255, 253, 246, " + (0.92 * wl).toFixed(3) + ")");
          bg.addColorStop(0.5, "rgba(" + pal.arcGold + ", " + (0.35 * wl).toFixed(3) + ")");
          bg.addColorStop(1, "rgba(0, 0, 0, 0)");
          obsCtx.fillStyle = bg;
          obsCtx.beginPath();
          obsCtx.arc(bbx, bby, 6, 0, Math.PI * 2);
          obsCtx.fill();
          obsCtx.restore();
        }

        GEMINI_STARS.forEach(function (star, idx) {
          var sRev = Math.max(0, Math.min(1, rev * 1.8 - idx * 0.035));
          if (sRev <= 0) return;
          var x = px(star), y = py(star);
          var isPrime = star.id === "castor" || star.id === "pollux" || star.id === "alhena";
          var isPollux = star.id === "pollux";
          var isCastor = star.id === "castor";
          var starRgb = isPollux ? pal.polluxPulse : (isCastor ? pal.castorPulse : pal.arcCool);
          var breath = 0.92 + 0.08 * Math.sin(tSec * 1.65 + idx * 0.9);
          var coreR = Math.max(1.15, 3.6 - star.mag * 0.55) * breath;

          if (isPrime) {
            var lum = (0.72 + cAlpha * 0.28) * sRev;
            var outerR = (isPollux ? 22 : (isCastor ? 18 : 13)) * (0.88 + obsState.pos * 0.24);
            var outerGlow = obsCtx.createRadialGradient(x, y, 0, x, y, outerR);
            outerGlow.addColorStop(0, "rgba(" + starRgb + ", " + (0.20 * lum).toFixed(3) + ")");
            outerGlow.addColorStop(0.35, "rgba(" + starRgb + ", " + (0.075 * lum).toFixed(3) + ")");
            outerGlow.addColorStop(0.70, "rgba(" + starRgb + ", " + (0.018 * lum).toFixed(3) + ")");
            outerGlow.addColorStop(1, "rgba(" + starRgb + ", 0)");
            obsCtx.globalAlpha = 1;
            obsCtx.fillStyle = outerGlow;
            obsCtx.beginPath();
            obsCtx.arc(x, y, outerR, 0, Math.PI * 2);
            obsCtx.fill();

            var innerR = coreR * 2.15;
            var innerGlow = obsCtx.createRadialGradient(x, y, 0, x, y, innerR);
            innerGlow.addColorStop(0, "rgba(255, 254, 252, " + (0.95 * sRev).toFixed(3) + ")");
            innerGlow.addColorStop(0.45, "rgba(" + starRgb + ", " + (0.42 * lum).toFixed(3) + ")");
            innerGlow.addColorStop(1, "rgba(" + starRgb + ", 0)");
            obsCtx.fillStyle = innerGlow;
            obsCtx.beginPath();
            obsCtx.arc(x, y, innerR, 0, Math.PI * 2);
            obsCtx.fill();

            var mainLen = (isPollux ? 21 : (isCastor ? 17 : 11.5)) * (0.86 + obsState.smoothSpike * 0.22) * sRev;
            var mainW = isPollux ? 0.92 : (isCastor ? 0.80 : 0.64);
            drawTaperedRay(x, y, 0, mainLen, mainW, starRgb, 0.86 * lum);
            drawTaperedRay(x, y, Math.PI / 2, mainLen * 0.96, mainW, starRgb, 0.84 * lum);
            drawTaperedRay(x, y, Math.PI / 4, mainLen * 0.40, mainW * 0.56, starRgb, 0.44 * lum);
            drawTaperedRay(x, y, -Math.PI / 4, mainLen * 0.40, mainW * 0.56, starRgb, 0.44 * lum);

            if (isPollux || isCastor) {
              var hoverBoost = isCastor ? obsState.hoverCastorLerp : Math.max(obsState.hoverPolluxLerp, obsState.wishLerp * 0.72);
              var arcR = (isPollux ? 11.5 : 9.2) + hoverBoost * 2.2;
              var rot = isPollux ? obsState.polluxArcAngle : obsState.castorArcAngle;
              var arcAlpha = Math.min(0.92, (0.24 + obsState.pos * 0.34 + hoverBoost * 0.36) * sRev);
              obsCtx.strokeStyle = "rgba(" + starRgb + ", " + arcAlpha.toFixed(3) + ")";
              obsCtx.lineWidth = 0.52 + hoverBoost * 0.30;
              for (var k = 0; k < 2; k += 1) {
                var a0 = rot + k * Math.PI;
                var a1 = a0 + 0.88 + hoverBoost * 0.20;
                obsCtx.beginPath();
                obsCtx.arc(x, y, arcR, a0, a1);
                obsCtx.stroke();
                obsCtx.fillStyle = "rgba(255, 252, 246, " + Math.min(1, arcAlpha * 1.45).toFixed(3) + ")";
                obsCtx.beginPath();
                obsCtx.arc(x + Math.cos(a1) * arcR, y + Math.sin(a1) * arcR, 0.80 + hoverBoost * 0.28, 0, Math.PI * 2);
                obsCtx.fill();
              }
            }

            obsCtx.fillStyle = "rgba(255, 254, 252, " + sRev.toFixed(3) + ")";
            obsCtx.beginPath();
            obsCtx.arc(x, y, isPollux ? 1.85 : (isCastor ? 1.55 : 1.30), 0, Math.PI * 2);
            obsCtx.fill();
          } else {
            var haloR = coreR * (star.major ? 3.8 : 2.8);
            var halo = obsCtx.createRadialGradient(x, y, 0, x, y, haloR);
            halo.addColorStop(0, "rgba(" + starRgb + ", " + (0.34 * sRev).toFixed(3) + ")");
            halo.addColorStop(0.45, "rgba(" + starRgb + ", " + (0.09 * sRev).toFixed(3) + ")");
            halo.addColorStop(1, "rgba(" + starRgb + ", 0)");
            obsCtx.globalAlpha = 0.65 + cAlpha * 0.35;
            obsCtx.fillStyle = halo;
            obsCtx.beginPath();
            obsCtx.arc(x, y, haloR, 0, Math.PI * 2);
            obsCtx.fill();

            obsCtx.globalAlpha = sRev;
            obsCtx.fillStyle = "#ffffff";
            obsCtx.beginPath();
            obsCtx.arc(x, y, coreR * 0.54, 0, Math.PI * 2);
            obsCtx.fill();
          }

          if (star.major && star.ldx !== undefined) {
            obsCtx.globalAlpha = sRev * (0.56 + cAlpha * 0.44);
            obsCtx.textAlign = star.align || "left";
            obsCtx.font = '11px Georgia, "Times New Roman", serif';
            obsCtx.fillStyle = isPollux ? pal.polluxHex : pal.castorHex;
            obsCtx.fillText(star.bayer + " · " + star.zh, x + star.ldx, y + star.ldy);
            if (isCastor && obsState.hoverCastorLerp > 0.03) {
              obsCtx.font = 'italic 9px Georgia, "Times New Roman", serif';
              obsCtx.globalAlpha = sRev * obsState.hoverCastorLerp * 0.88;
              obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.96)";
              obsCtx.fillText("✦ DEC 06", x + star.ldx, y + star.ldy + 13);
            } else if (isPollux && obsState.hoverPolluxLerp > 0.03) {
              obsCtx.font = 'italic 9px Georgia, "Times New Roman", serif';
              obsCtx.globalAlpha = sRev * obsState.hoverPolluxLerp * 0.88;
              obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.96)";
              obsCtx.fillText(obsState.wishActive ? "✦ RETURN" : "✦ WISH", x + star.ldx, y + star.ldy + 13);
            }
          }
        });
        obsCtx.restore();
      }

      function drawHauteBezelArc(cx, cy, R, centerAngleRad, halfSpanRad, dir, tSec, pal) {
        var startA = centerAngleRad - halfSpanRad;
        var endA = centerAngleRad + halfSpanRad;
        var degToRad = Math.PI / 180;
        var baseDeg = (centerAngleRad * 180) / Math.PI;
        var spanDeg = (halfSpanRad * 180) / Math.PI + 3;
        var azShift = obsState.azAngle * dir;
        var astroShift = obsState.astroAngle * dir;
        var ecShift = obsState.eclipticAngle * dir;

        obsCtx.save();
        var rimGlow = obsCtx.createRadialGradient(cx, cy, Math.max(10, R - 62), cx, cy, R + 12);
        rimGlow.addColorStop(0, "rgba(4, 3, 12, 0)");
        rimGlow.addColorStop(0.76, "rgba(" + pal.arcAccent + ", " + (0.035 + obsState.opL4 * 0.055).toFixed(3) + ")");
        rimGlow.addColorStop(0.94, "rgba(" + pal.arcGold + ", " + (0.055 + obsState.opL4 * 0.070).toFixed(3) + ")");
        rimGlow.addColorStop(1, "rgba(4, 3, 12, 0)");
        obsCtx.fillStyle = rimGlow;
        obsCtx.beginPath();
        obsCtx.arc(cx, cy, R + 12, startA, endA);
        obsCtx.arc(cx, cy, Math.max(10, R - 62), endA, startA, true);
        obsCtx.closePath();
        obsCtx.fill();

        var rBezelOuter = R + 2.2, rOuter = R, rInnerBevel = R - 8, rGuide = R - 21;
        obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", " + (0.34 + obsState.pos * 0.30).toFixed(3) + ")";
        obsCtx.lineWidth = 0.60;
        obsCtx.beginPath(); obsCtx.arc(cx, cy, rBezelOuter, startA, endA); obsCtx.stroke();

        obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", " + (0.56 + obsState.pos * 0.24).toFixed(3) + ")";
        obsCtx.lineWidth = 1.0;
        obsCtx.beginPath(); obsCtx.arc(cx, cy, rOuter, startA, endA); obsCtx.stroke();

        obsCtx.strokeStyle = "rgba(" + pal.arcCool + ", 0.22)";
        obsCtx.lineWidth = 0.58;
        obsCtx.beginPath(); obsCtx.arc(cx, cy, rInnerBevel, startA, endA); obsCtx.stroke();

        obsCtx.save();
        obsCtx.setLineDash([2.2, 6.0]);
        obsCtx.strokeStyle = "rgba(" + pal.arcCool + ", 0.14)";
        obsCtx.lineWidth = 0.50;
        obsCtx.beginPath(); obsCtx.arc(cx, cy, rGuide, startA, endA); obsCtx.stroke();
        obsCtx.restore();

        var minDeg1 = Math.floor(baseDeg - spanDeg - azShift);
        var maxDeg1 = Math.ceil(baseDeg + spanDeg - azShift);
        for (var d = minDeg1; d <= maxDeg1; d += 1) {
          var normD = ((d % 360) + 360) % 360;
          var is30 = normD % 30 === 0;
          var is15 = normD % 15 === 0 && !is30;
          var is5 = normD % 5 === 0 && !is15 && !is30;
          var ang = (d + azShift) * degToRad;
          var cos = Math.cos(ang), sin = Math.sin(ang);
          if (is30 || is15 || is5) {
            var len = is30 ? 7.5 : (is15 ? 4.8 : 2.8);
            obsCtx.strokeStyle = is30 ? "rgba(" + pal.arcGold + ", 0.88)" : (is15 ? "rgba(" + pal.arcAccent + ", 0.56)" : "rgba(" + pal.arcCool + ", 0.32)");
            obsCtx.lineWidth = is30 ? 0.95 : (is15 ? 0.68 : 0.45);
            obsCtx.beginPath();
            obsCtx.moveTo(cx + cos * rOuter, cy + sin * rOuter);
            obsCtx.lineTo(cx + cos * (rOuter - len), cy + sin * (rOuter - len));
            obsCtx.stroke();
            if (is30) {
              obsCtx.save();
              obsCtx.translate(cx + cos * (rOuter + 1.2), cy + sin * (rOuter + 1.2));
              obsCtx.rotate(ang + Math.PI / 2);
              obsCtx.fillStyle = pal.starRimGold;
              obsCtx.beginPath();
              obsCtx.moveTo(0, -2.1); obsCtx.lineTo(1.4, 0); obsCtx.lineTo(0, 2.1); obsCtx.lineTo(-1.4, 0);
              obsCtx.closePath(); obsCtx.fill();
              obsCtx.restore();

              var rTxt = rOuter - 15.2;
              obsCtx.save();
              obsCtx.translate(cx + cos * rTxt, cy + sin * rTxt);
              obsCtx.rotate(ang + Math.PI / 2);
              obsCtx.font = '9.5px Georgia, "Times New Roman", serif';
              obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.80)";
              obsCtx.textAlign = "center";
              obsCtx.textBaseline = "middle";
              obsCtx.fillText(ROMANS[(normD / 30) % 12], 0, 0);
              obsCtx.restore();
            }
          } else {
            obsCtx.strokeStyle = "rgba(" + pal.arcCool + ", 0.14)";
            obsCtx.lineWidth = 0.38;
            obsCtx.beginPath();
            obsCtx.moveTo(cx + cos * rOuter, cy + sin * rOuter);
            obsCtx.lineTo(cx + cos * (rOuter - 1.6), cy + sin * (rOuter - 1.6));
            obsCtx.stroke();
          }
        }

        if (obsState.opL2 > 0.01) {
          obsCtx.save();
          obsCtx.globalAlpha = obsState.opL2;
          var rAstroOut = R - 24, rAstroIn = R - 33;
          obsCtx.strokeStyle = "rgba(" + pal.arcCool + ", 0.26)";
          obsCtx.lineWidth = 0.65;
          obsCtx.beginPath(); obsCtx.arc(cx, cy, rAstroOut, startA, endA); obsCtx.stroke();
          obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", 0.18)";
          obsCtx.lineWidth = 0.52;
          obsCtx.beginPath(); obsCtx.arc(cx, cy, rAstroIn, startA, endA); obsCtx.stroke();

          var minDeg2 = Math.floor(baseDeg - spanDeg - astroShift);
          var maxDeg2 = Math.ceil(baseDeg + spanDeg - astroShift);
          for (var d2 = minDeg2; d2 <= maxDeg2; d2 += 1) {
            var normD2 = ((d2 % 360) + 360) % 360;
            var is10 = normD2 % 10 === 0;
            var is5b = normD2 % 5 === 0 && !is10;
            var ang2 = (d2 + astroShift) * degToRad;
            var c2 = Math.cos(ang2), s2 = Math.sin(ang2);
            var len2 = is10 ? 6.2 : (is5b ? 3.8 : 2.0);
            obsCtx.strokeStyle = is10 ? "rgba(" + pal.arcGold + ", 0.70)" : (is5b ? "rgba(" + pal.arcAccent + ", 0.44)" : "rgba(" + pal.arcCool + ", 0.17)");
            obsCtx.lineWidth = is10 ? 0.85 : (is5b ? 0.56 : 0.36);
            obsCtx.beginPath();
            obsCtx.moveTo(cx + c2 * rAstroOut, cy + s2 * rAstroOut);
            obsCtx.lineTo(cx + c2 * (rAstroOut - len2), cy + s2 * (rAstroOut - len2));
            obsCtx.stroke();
          }

          if (dir < 0) {
            var raDelta = (0.118 - obsState.pos * 0.082) + obsState.alidadeOffset * 0.0014;
            var alAng = centerAngleRad + raDelta;
            var cosA = Math.cos(alAng), sinA = Math.sin(alAng);
            obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", 0.44)";
            obsCtx.lineWidth = 0.72;
            obsCtx.beginPath(); obsCtx.arc(cx, cy, rAstroOut + 1.5, centerAngleRad + 0.018, centerAngleRad + 0.132); obsCtx.stroke();

            obsCtx.save();
            obsCtx.translate(cx + cosA * (rAstroOut - 4), cy + sinA * (rAstroOut - 4));
            obsCtx.rotate(alAng + Math.PI / 2);
            obsCtx.beginPath();
            obsCtx.moveTo(0, -28.5); obsCtx.lineTo(2.6, -5.5); obsCtx.lineTo(0, 7.5); obsCtx.lineTo(-1.1, -6.5);
            obsCtx.closePath();
            obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.16)";
            obsCtx.fill();
            obsCtx.strokeStyle = pal.starRimGold;
            obsCtx.lineWidth = 0.85;
            obsCtx.stroke();

            obsCtx.beginPath();
            obsCtx.arc(-3.6, 2.2, 3.2, Math.PI * 0.55, Math.PI * 1.45);
            obsCtx.strokeStyle = "rgba(" + pal.arcAccent + ", 0.78)";
            obsCtx.lineWidth = 0.72;
            obsCtx.stroke();

            obsCtx.fillStyle = "#fffaf2";
            obsCtx.beginPath(); obsCtx.arc(0, -1.5, 1.15, 0, Math.PI * 2); obsCtx.fill();

            var raMin = Math.round(8 + obsState.pos * 20);
            obsCtx.font = "italic 8.5px Georgia, serif";
            obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.86)";
            obsCtx.textAlign = "left";
            obsCtx.textBaseline = "middle";
            obsCtx.fillText("RA 07h " + String(raMin).padStart(2, "0") + "m", 7, -4.5);
            obsCtx.font = "italic 7.2px Georgia, serif";
            obsCtx.fillStyle = "rgba(" + pal.arcAccent + ", 0.68)";
            obsCtx.fillText("DEC 06 · +32°", 7, 4.5);
            obsCtx.restore();
          }
          obsCtx.restore();
        }

        if (obsState.opL3 > 0.01) {
          obsCtx.save();
          obsCtx.globalAlpha = obsState.opL3;
          var rZodOut = R - 35.5, rZodIn = R - 49.5;
          obsCtx.strokeStyle = "rgba(" + pal.arcAccent + ", 0.30)";
          obsCtx.lineWidth = 0.62;
          obsCtx.beginPath(); obsCtx.arc(cx, cy, rZodOut, startA, endA); obsCtx.stroke();
          obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", 0.22)";
          obsCtx.lineWidth = 0.56;
          obsCtx.beginPath(); obsCtx.arc(cx, cy, rZodIn, startA, endA); obsCtx.stroke();

          var stepDeg = 12;
          var minSec = Math.floor((baseDeg - spanDeg - ecShift) / stepDeg);
          var maxSec = Math.ceil((baseDeg + spanDeg - ecShift) / stepDeg);
          for (var s = minSec; s <= maxSec; s += 1) {
            var idx = ((s % 12) + 12) % 12;
            var isGemini = idx === 2;
            var a1 = (s * stepDeg + ecShift) * degToRad;
            var a2 = ((s + 1) * stepDeg + ecShift) * degToRad;
            var aMid = (a1 + a2) * 0.5;
            if (isGemini) {
              obsCtx.fillStyle = "rgba(" + pal.arcAccent + ", 0.13)";
              obsCtx.beginPath();
              obsCtx.arc(cx, cy, rZodOut, a1, a2);
              obsCtx.arc(cx, cy, rZodIn, a2, a1, true);
              obsCtx.closePath();
              obsCtx.fill();
            }
            obsCtx.strokeStyle = isGemini ? "rgba(" + pal.arcGold + ", 0.70)" : "rgba(" + pal.arcCool + ", 0.18)";
            obsCtx.lineWidth = isGemini ? 0.85 : 0.48;
            obsCtx.beginPath();
            obsCtx.moveTo(cx + Math.cos(a1) * rZodOut, cy + Math.sin(a1) * rZodOut);
            obsCtx.lineTo(cx + Math.cos(a1) * rZodIn, cy + Math.sin(a1) * rZodIn);
            obsCtx.stroke();

            var rGlyph = (rZodOut + rZodIn) * 0.5;
            obsCtx.save();
            obsCtx.translate(cx + Math.cos(aMid) * rGlyph, cy + Math.sin(aMid) * rGlyph);
            obsCtx.rotate(aMid + Math.PI / 2);
            obsCtx.font = isGemini ? "11.5px Georgia, serif" : "9.5px Georgia, serif";
            obsCtx.fillStyle = isGemini ? pal.starRimGold : "rgba(" + pal.arcCool + ", 0.52)";
            obsCtx.textAlign = "center";
            obsCtx.textBaseline = "middle";
            obsCtx.fillText(ZODIAC[idx], 0, 0);
            obsCtx.restore();
          }

          if (dir > 0) {
            var sxStart = centerAngleRad + 0.022;
            var sxEnd = centerAngleRad + 0.132;
            var rSx = R - 53.5;
            obsCtx.strokeStyle = "rgba(" + pal.arcGold + ", 0.54)";
            obsCtx.lineWidth = 0.85;
            obsCtx.beginPath(); obsCtx.arc(cx, cy, rSx, sxStart, sxEnd); obsCtx.stroke();
            for (var si = 0; si <= 24; si += 1) {
              var a = sxStart + (si / 24) * (sxEnd - sxStart);
              var isMaj = si % 6 === 0;
              var slen = isMaj ? 4.8 : 2.3;
              obsCtx.strokeStyle = isMaj ? pal.starRimGold : "rgba(" + pal.arcGold + ", 0.42)";
              obsCtx.lineWidth = isMaj ? 0.78 : 0.44;
              obsCtx.beginPath();
              obsCtx.moveTo(cx + Math.cos(a) * rSx, cy + Math.sin(a) * rSx);
              obsCtx.lineTo(cx + Math.cos(a) * (rSx - slen), cy + Math.sin(a) * (rSx - slen));
              obsCtx.stroke();
            }
            var sxFrac = clamp01(obsState.sextantVal / 120);
            var sxAng = sxStart + sxFrac * (sxEnd - sxStart);
            obsCtx.save();
            obsCtx.translate(cx + Math.cos(sxAng) * rSx, cy + Math.sin(sxAng) * rSx);
            obsCtx.rotate(sxAng + Math.PI / 2);
            obsCtx.strokeStyle = pal.starRimGold;
            obsCtx.lineWidth = 0.82;
            obsCtx.beginPath();
            obsCtx.moveTo(-5.2, -2.2); obsCtx.lineTo(-5.2, 3.2); obsCtx.lineTo(5.2, 3.2); obsCtx.lineTo(5.2, -2.2);
            obsCtx.stroke();
            obsCtx.strokeStyle = "rgba(" + pal.arcAccent + ", 0.72)";
            obsCtx.lineWidth = 0.72;
            obsCtx.beginPath(); obsCtx.moveTo(0, -4.5); obsCtx.lineTo(0, -16.5); obsCtx.stroke();
            obsCtx.fillStyle = pal.satRose;
            obsCtx.beginPath();
            obsCtx.moveTo(0, -4.4);
            obsCtx.quadraticCurveTo(0.8, -0.8, 3.8, 0);
            obsCtx.quadraticCurveTo(0.8, 0.8, 0, 4.4);
            obsCtx.quadraticCurveTo(-0.8, 0.8, -3.8, 0);
            obsCtx.quadraticCurveTo(-0.8, -0.8, 0, -4.4);
            obsCtx.closePath();
            obsCtx.fill();
            obsCtx.fillStyle = "#fffaf2";
            obsCtx.beginPath(); obsCtx.arc(0, 0, 0.9, 0, Math.PI * 2); obsCtx.fill();
            obsCtx.font = "italic 8.5px Georgia, serif";
            obsCtx.fillStyle = "rgba(" + pal.arcGold + ", 0.86)";
            obsCtx.textAlign = "right";
            obsCtx.textBaseline = "middle";
            obsCtx.fillText("ALT " + obsState.sextantVal.toFixed(1) + "°", -8.5, -3.5);
            obsCtx.font = "italic 7.2px Georgia, serif";
            obsCtx.fillStyle = "rgba(" + pal.arcAccent + ", 0.66)";
            obsCtx.fillText("III · 2023–2026", -8.5, 5.2);
            obsCtx.restore();
          }
          obsCtx.restore();
        }

        if (obsState.opL4 > 0.01) {
          obsCtx.save();
          obsCtx.globalAlpha = obsState.opL4;
          var rSilk = R + 4.8;
          obsCtx.strokeStyle = "rgba(" + pal.arcAccent + ", 0.40)";
          obsCtx.lineWidth = 0.65;
          obsCtx.beginPath(); obsCtx.arc(cx, cy, rSilk, startA, endA); obsCtx.stroke();

          var cycleP = ((tSec * 0.16 + (dir > 0 ? 0 : 0.5)) % 1);
          var waveAng = startA + cycleP * (endA - startA);
          var arcSpan = 0.068;
          var env = Math.sin(cycleP * Math.PI);
          var wA0 = Math.max(startA, waveAng - arcSpan);
          var wA1 = Math.min(endA, waveAng + arcSpan);
          if (wA1 > wA0) {
            obsCtx.strokeStyle = "rgba(255, 248, 236, " + (0.70 * env).toFixed(3) + ")";
            obsCtx.lineWidth = 1.30;
            obsCtx.beginPath(); obsCtx.arc(cx, cy, rSilk, wA0, wA1); obsCtx.stroke();
            var hx = cx + Math.cos(waveAng) * rSilk, hy = cy + Math.sin(waveAng) * rSilk;
            var sg = obsCtx.createRadialGradient(hx, hy, 0, hx, hy, 7.5);
            sg.addColorStop(0, "rgba(255, 252, 246, " + (0.86 * env).toFixed(3) + ")");
            sg.addColorStop(0.45, "rgba(" + pal.arcGold + ", " + (0.40 * env).toFixed(3) + ")");
            sg.addColorStop(1, "rgba(0,0,0,0)");
            obsCtx.fillStyle = sg;
            obsCtx.beginPath(); obsCtx.arc(hx, hy, 7.5, 0, Math.PI * 2); obsCtx.fill();
          }
          var minDeg4 = Math.floor((baseDeg - spanDeg) / 6) * 6;
          var maxDeg4 = Math.ceil((baseDeg + spanDeg) / 6) * 6;
          for (var d4 = minDeg4; d4 <= maxDeg4; d4 += 6) {
            var ang4 = (d4 + azShift * 0.5) * degToRad;
            var tw = 0.45 + 0.55 * Math.sin(d4 * 0.4 + tSec * 2.1 * dir);
            obsCtx.fillStyle = d4 % 12 === 0
              ? "rgba(" + pal.arcGold + ", " + (0.35 + tw * 0.55).toFixed(3) + ")"
              : "rgba(" + pal.arcAccent + ", " + (0.25 + tw * 0.45).toFixed(3) + ")";
            obsCtx.beginPath();
            obsCtx.arc(cx + Math.cos(ang4) * rSilk, cy + Math.sin(ang4) * rSilk, d4 % 12 === 0 ? 1.0 : 0.65, 0, Math.PI * 2);
            obsCtx.fill();
          }
          obsCtx.restore();
        }
        obsCtx.restore();
      }

      function drawObservatoryHorizons(tSec, pal) {
        if (obsState.arcGlide <= 0.01) return;
        var halfChord = W * 0.56;
        var sagitta = H * (0.075 + obsState.pos * 0.020) * obsState.arcGlide;
        var R = (halfChord * halfChord + sagitta * sagitta) / (2 * Math.max(6, sagitta));
        var halfSpanRad = Math.asin(Math.min(0.99, halfChord / R)) + 0.03;
        drawHauteBezelArc(W * 0.5, H + R - sagitta, R, -Math.PI / 2, halfSpanRad,  1, tSec, pal);
        drawHauteBezelArc(W * 0.5, -R + sagitta,    R,  Math.PI / 2, halfSpanRad, -1, tSec, pal);
      }

      function stepObservatoryFrame(nowMs) {
        obsRafId = 0;
        if (!isObservatoryActive || document.hidden) return;

        if (!obsLastMs) obsLastMs = nowMs;
        var dt = Math.min(0.04, Math.max(0.001, (nowMs - obsLastMs) / 1000));
        obsLastMs = nowMs;
        var tSec = nowMs * 0.001;
        var pal = getObsPal();

        if (!cachedTrackEl || !cachedTrackEl.isConnected) {
          cachedTrackEl = panelEl.querySelector('[data-ces-part="track"]');
        }
        var livePos = (cachedTrackEl && typeof cachedTrackEl.__cesVisualPos === "number")
          ? cachedTrackEl.__cesVisualPos
          : obsState.pos;
        if (obsState.prevLivePos < 0.96 && livePos >= 0.96 && obsState.introDone) {
          emitTwinStarPulses();
          for (var bi = 0; bi < 5; bi += 1) spawnSkyMeteor("burst");
        }
        obsState.prevLivePos = livePos;
        obsState.pos += (livePos - obsState.pos) * (1 - Math.exp(-14 * dt));

        var stagePos = clamp01(obsState.pos) * 3;
        var sIdxLo = Math.min(3, Math.floor(stagePos));
        var sIdxHi = Math.min(3, sIdxLo + 1);
        var sFrac = stagePos - sIdxLo;
        var stLo = OBSERVATORY_STAGES[sIdxLo];
        var stHi = OBSERVATORY_STAGES[sIdxHi];
        var lerp = function (a, b, f) { return a + (b - a) * f; };

        var opEase = 1 - Math.exp(-6.5 * dt);
        obsState.opL2 += (clamp01((obsState.pos - 0.14) / 0.22) - obsState.opL2) * opEase;
        obsState.opL3 += (clamp01((obsState.pos - 0.48) / 0.20) - obsState.opL3) * opEase;
        obsState.opL4 += (clamp01((obsState.pos - 0.80) / 0.18) - obsState.opL4) * opEase;

        var frameScale = dt * 60;
        obsState.azAngle = (obsState.azAngle + lerp(stLo.azSpeed, stHi.azSpeed, sFrac) * frameScale) % 360;
        obsState.astroAngle = (obsState.astroAngle + lerp(stLo.astroSpeed, stHi.astroSpeed, sFrac) * frameScale) % 360;
        obsState.eclipticAngle = (obsState.eclipticAngle + lerp(stLo.eclipticSpeed, stHi.eclipticSpeed, sFrac) * frameScale) % 360;

        var targetAlidade = lerp(stLo.alidadeTarget, stHi.alidadeTarget, sFrac);
        var targetSextant = lerp(stLo.sextantTarget, stHi.sextantTarget, sFrac);
        obsState.alidadeVel = (obsState.alidadeVel + (targetAlidade - obsState.alidadeOffset) * 0.065 * frameScale) * Math.pow(0.80, frameScale);
        obsState.alidadeOffset += obsState.alidadeVel;
        obsState.sextantVel = (obsState.sextantVel + (targetSextant - obsState.sextantVal) * 0.065 * frameScale) * Math.pow(0.80, frameScale);
        obsState.sextantVal += obsState.sextantVel;

        obsState.smoothConstAlpha += (lerp(stLo.constAlpha, stHi.constAlpha, sFrac) - obsState.smoothConstAlpha) * opEase;
        obsState.smoothEclipticAlpha += (lerp(stLo.eclipticAlpha, stHi.eclipticAlpha, sFrac) - obsState.smoothEclipticAlpha) * opEase;
        obsState.smoothSpike += (lerp(stLo.spikeScale, stHi.spikeScale, sFrac) - obsState.smoothSpike) * opEase;

        obsState.introStarReveal += (obsState.targetStarReveal - obsState.introStarReveal) * (1 - Math.exp(-2.5 * dt));
        obsState.arcGlide += (obsState.targetArcGlide - obsState.arcGlide) * (1 - Math.exp(-4.2 * dt));
        obsState.smoothMouseX += (obsState.mouseX - obsState.smoothMouseX) * (1 - Math.exp(-3.4 * dt));
        obsState.smoothMouseY += (obsState.mouseY - obsState.smoothMouseY) * (1 - Math.exp(-3.4 * dt));
        obsState.hoverCastorLerp += ((obsState.castorHovered ? 1 : 0) - obsState.hoverCastorLerp) * (1 - Math.exp(-10 * dt));
        obsState.hoverPolluxLerp += ((obsState.polluxHovered ? 1 : 0) - obsState.hoverPolluxLerp) * (1 - Math.exp(-10 * dt));
        obsState.wishLerp += ((obsState.wishActive ? 1 : 0) - obsState.wishLerp) * (1 - Math.exp(-4.5 * dt));
        obsState.polluxArcAngle += dt * (0.08 + Math.max(obsState.hoverPolluxLerp, obsState.wishLerp * 0.6) * 0.025);
        obsState.castorArcAngle -= dt * (0.07 + obsState.hoverCastorLerp * 0.025);

        if (obsState.wishActive) {
          obsState.wishRemain -= dt;
          obsState.wishMeteorTimer -= dt;
          if (obsState.wishMeteorTimer <= 0) {
            spawnSkyMeteor("wish");
            obsState.wishMeteorTimer = 0.36 + Math.random() * 0.38;
          }
          if (obsState.wishRemain <= 0) stopWishShower();
        }

        drawDeepNightSky(pal);
        for (var i = 0; i < BG_STARS.length; i += 1) {
          var s = BG_STARS[i];
          var tw = 0.55 + 0.45 * Math.sin(tSec * s.speed + s.phase);
          obsCtx.fillStyle = s.color;
          obsCtx.globalAlpha = s.baseAlpha * tw * obsState.introStarReveal;
          obsCtx.beginPath();
          obsCtx.arc(s.x * W + obsState.smoothMouseX * 4, s.y * H + obsState.smoothMouseY * 4, s.r, 0, Math.PI * 2);
          obsCtx.fill();
        }
        obsCtx.globalAlpha = 1;

        drawCelestialGridAndEcliptic(pal);
        drawGeminiConstellation(tSec, pal);
        drawObservatoryHorizons(tSec, pal);

        if (obsState.introStarReveal > 0.65 && !obsState.wishActive) {
          if (obsState.pos >= 0.94) {
            if (nowMs - obsState.lastPulseMs > 4600) {
              emitTwinStarPulses();
              obsState.lastPulseMs = nowMs;
            }
            if (Math.random() < 0.052 * frameScale) spawnSkyMeteor("nova");
          } else {
            obsState.earlyMeteorTimer -= dt;
            if (obsState.earlyMeteorTimer <= 0) {
              spawnSkyMeteor("early");
              obsState.earlyMeteorTimer = 2.4 + (1 - obsState.pos) * 2.1 + Math.random() * 1.9;
            }
          }
        }

        for (var wsi = obsState.wishSparks.length - 1; wsi >= 0; wsi -= 1) {
          var sp = obsState.wishSparks[wsi];
          sp.r += (sp.maxR - sp.r) * 0.09 * frameScale;
          sp.alpha *= Math.pow(0.93, frameScale);
          obsCtx.beginPath();
          obsCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          obsCtx.strokeStyle = "rgba(" + sp.color + ", " + sp.alpha.toFixed(3) + ")";
          obsCtx.lineWidth = 0.85 * sp.alpha;
          obsCtx.stroke();
          if (sp.alpha < 0.015) obsState.wishSparks.splice(wsi, 1);
        }

        for (var spi = obsState.skyPulses.length - 1; spi >= 0; spi -= 1) {
          var p = obsState.skyPulses[spi];
          p.r += (p.maxR - p.r) * 0.038 * frameScale;
          p.alpha *= Math.pow(0.962, frameScale);
          obsCtx.beginPath();
          obsCtx.arc(p.nx * W + obsState.smoothMouseX * 8, p.ny * H + obsState.smoothMouseY * 8, p.r, 0, Math.PI * 2);
          obsCtx.strokeStyle = "rgba(" + p.color + ", " + p.alpha.toFixed(3) + ")";
          obsCtx.lineWidth = 0.82 * (p.alpha / (p.maxAlpha || 0.40));
          obsCtx.stroke();
          if (p.alpha < 0.012) obsState.skyPulses.splice(spi, 1);
        }

        for (var mi = obsState.skyMeteors.length - 1; mi >= 0; mi -= 1) {
          var m = obsState.skyMeteors[mi];
          m.x += m.vx * frameScale;
          m.y += m.vy * frameScale;
          m.age += m.decay * frameScale;
          m.life -= m.decay * frameScale;
          if (m.life <= 0) { obsState.skyMeteors.splice(mi, 1); continue; }
          var fadeIn = Math.min(1, m.age * 5.2);
          var alpha = m.life * fadeIn * m.peakAlpha;
          var mag = Math.hypot(m.vx, m.vy);
          var tx = m.x - (m.vx / mag) * m.len * (0.45 + 0.55 * fadeIn);
          var ty = m.y - (m.vy / mag) * m.len * (0.45 + 0.55 * fadeIn);
          var mGrad = obsCtx.createLinearGradient(m.x, m.y, tx, ty);
          mGrad.addColorStop(0, "rgba(255, 253, 250, " + alpha.toFixed(3) + ")");
          mGrad.addColorStop(0.24, m.color);
          mGrad.addColorStop(1, "rgba(" + pal.arcGold + ", 0)");
          obsCtx.save();
          obsCtx.globalAlpha = alpha;
          obsCtx.beginPath();
          obsCtx.moveTo(m.x, m.y);
          obsCtx.lineTo(tx, ty);
          obsCtx.strokeStyle = mGrad;
          obsCtx.lineWidth = m.width * (0.55 + 0.45 * m.life);
          obsCtx.lineCap = "round";
          obsCtx.stroke();
          if (m.isWish) {
            obsCtx.fillStyle = "rgba(255, 253, 248, " + Math.min(1, alpha * 1.1).toFixed(3) + ")";
            obsCtx.beginPath();
            obsCtx.arc(m.x, m.y, 1.35 * (0.55 + 0.45 * m.life), 0, Math.PI * 2);
            obsCtx.fill();
          }
          obsCtx.restore();
        }

        obsRafId = requestAnimationFrame(stepObservatoryFrame);
      }

      function pauseObservatoryLoop() {
        if (obsRafId) {
          cancelAnimationFrame(obsRafId);
          obsRafId = 0;
        }
        obsLastMs = 0;
      }

      function resumeObservatoryLoop() {
        if (!isObservatoryActive || document.hidden || obsRafId) return;
        obsLastMs = 0;
        obsRafId = requestAnimationFrame(stepObservatoryFrame);
      }

      /* ========================================================================
         3. Unified Skin & Pill Mode Synchronizer (0% Idle GPU When Off-Observatory)
         ======================================================================== */
      var modeSyncPending = false;

      function resolveActiveSliderTheme() {
        cachedTrackEl = panelEl.querySelector('[data-ces-part="track"]');
        if (cachedTrackEl) {
          var attr = cachedTrackEl.getAttribute("data-theme") || cachedTrackEl.__cesTheme;
          if (attr) return attr;
        }
        var label = String((mockContextValue.currentModelConfig && mockContextValue.currentModelConfig.label) || "");
        if (/claude/i.test(label)) return "claude";
        var st = sliderApi && typeof sliderApi.readSettings === "function" ? sliderApi.readSettings(window) : null;
        return st && st.geminiStyle === "gemini" ? "gemini" : "codex";
      }

      function syncObservatoryAndPills() {
        modeSyncPending = false;
        var activeTheme = resolveActiveSliderTheme();
        var curLabel = String((mockContextValue.currentModelConfig && mockContextValue.currentModelConfig.label) || "");
        var isOrch = /^orchestrator/i.test(curLabel.trim());

        var currentPillMode = activeTheme;
        if (isOrch) currentPillMode = "orchestrator";
        allPills.forEach(function (pill) {
          pill.classList.toggle("is-current", pill.getAttribute("data-pill-mode") === currentPillMode);
        });

        var nextObs = activeTheme === "gemini";
        document.body.classList.toggle("is-observatory-active", nextObs);
        if (nextObs !== isObservatoryActive) {
          isObservatoryActive = nextObs;
          if (nextObs) {
            if (obsState.introStarReveal < 0.25) {
              obsState.targetStarReveal = 1;
              obsState.targetArcGlide = 1;
            }
            resumeObservatoryLoop();
          } else {
            // Immediately stop outer Observatory Canvas RAF (0% idle background cost)
            pauseObservatoryLoop();
            if (obsState.wishActive) stopWishShower();
            if (obsState.storyOpen) closeStoryModal();
            if (obsState.pureMode) setPureMode(false);
          }
        } else if (nextObs) {
          resumeObservatoryLoop();
        }
      }

      function scheduleModeSync() {
        if (modeSyncPending) return;
        modeSyncPending = true;
        requestAnimationFrame(syncObservatoryAndPills);
      }

      if (sliderApi && typeof sliderApi.onSettingsChange === "function") {
        sliderApi.onSettingsChange(function () {
          scheduleModeSync();
        }, window);
      }

      var trackThemeObserver = new MutationObserver(function () {
        scheduleModeSync();
      });
      trackThemeObserver.observe(panelEl, {
        attributes: true,
        subtree: true,
        attributeFilter: ["data-theme"]
      });

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) pauseObservatoryLoop();
        else resumeObservatoryLoop();
      });

      /* ========================================================================
         4. Top Style Pills, Theme ViewTransition & Castor / Pollux Interactions
         ======================================================================== */
      function clearStyleFlash() {
        if (flashHoldTimer) { clearTimeout(flashHoldTimer); flashHoldTimer = null; }
        if (flashFadeTimer) { clearTimeout(flashFadeTimer); flashFadeTimer = null; }
        allPills.forEach(function (pill) {
          pill.classList.remove("active", "is-fading");
        });
        styleGroups.forEach(function (groupEl) {
          groupEl.classList.remove("is-highlighted", "is-fading");
        });
      }

      function triggerStyleFlash(pillEl, targetGroup) {
        clearStyleFlash();
        void panelEl.offsetWidth;
        var targetGroupEls = [];
        if (pillEl) pillEl.classList.add("active");
        styleGroups.forEach(function (groupEl) {
          if (groupEl.getAttribute("data-style-group") === targetGroup) {
            groupEl.classList.add("is-highlighted");
            targetGroupEls.push(groupEl);
          }
        });
        flashHoldTimer = setTimeout(function () {
          flashHoldTimer = null;
          if (pillEl) {
            pillEl.classList.add("is-fading");
            pillEl.classList.remove("active");
          }
          targetGroupEls.forEach(function (groupEl) {
            groupEl.classList.remove("is-highlighted");
            groupEl.classList.add("is-fading");
          });
          flashFadeTimer = setTimeout(function () {
            flashFadeTimer = null;
            if (pillEl) pillEl.classList.remove("is-fading");
            targetGroupEls.forEach(function (groupEl) {
              groupEl.classList.remove("is-fading");
            });
          }, 850);
        }, 500);
      }

      function isCurrentlyGeminiDirectModel() {
        var label = String((mockContextValue.currentModelConfig && mockContextValue.currentModelConfig.label) || "");
        return /gemini/i.test(label) && !/^orchestrator/i.test(label);
      }

      function isCurrentlyClaudeDirectModel() {
        var label = String((mockContextValue.currentModelConfig && mockContextValue.currentModelConfig.label) || "");
        return /claude/i.test(label) && !/^orchestrator/i.test(label);
      }

      function clickModelRow(baseName) {
        var row = document.querySelector('[data-model-row="' + baseName + '"]');
        if (row) row.click();
      }

      allPills.forEach(function (pill) {
        pill.addEventListener("click", function () {
          var mode = pill.getAttribute("data-pill-mode");
          var targetGroup = pill.getAttribute("data-style-group");
          if (obsState.pureMode) setPureMode(false);
          triggerStyleFlash(pill, targetGroup);

          if (mode === "orchestrator") {
            if (orchRowEl) {
              orchRowEl.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
            }
            openOrchSubmenu();
            scheduleModeSync();
            return;
          }

          closeOrchSubmenu();
          if (mode === "gemini") {
            sliderApi.writeSettings({ geminiStyle: "gemini" }, window);
            if (!isCurrentlyGeminiDirectModel()) clickModelRow("Gemini Neon");
          } else if (mode === "codex") {
            sliderApi.writeSettings({ geminiStyle: "codex" }, window);
            if (!isCurrentlyGeminiDirectModel()) clickModelRow("Gemini Neon");
          } else if (mode === "claude") {
            if (!isCurrentlyClaudeDirectModel()) clickModelRow("Claude Sonnet 5.5");
          }
          scheduleModeSync();
        });
      });

      if (pureToggleBtn) {
        pureToggleBtn.addEventListener("click", function () {
          if (!isObservatoryActive) return;
          setPureMode(!obsState.pureMode);
        });
      }

      themeToggleBtn.addEventListener("click", function (event) {
        var nextIsDark = !isDark;
        var applyAll = function () {
          applyThemeClasses(nextIsDark);
          if (sliderInstance && typeof sliderInstance.rescan === "function") {
            sliderInstance.rescan();
          }
          window.dispatchEvent(new Event("resize"));
        };
        if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          applyAll();
          return;
        }
        var rect = themeToggleBtn.getBoundingClientRect();
        var x = event && typeof event.clientX === "number" ? event.clientX : (rect.left + rect.width / 2);
        var y = event && typeof event.clientY === "number" ? event.clientY : (rect.top + rect.height / 2);
        var endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        var transition = document.startViewTransition(applyAll);
        transition.ready.then(function () {
          document.documentElement.animate(
            { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + endRadius + "px at " + x + "px " + y + "px)"] },
            { duration: 480, easing: "cubic-bezier(0.32, 0.72, 0, 1)", pseudoElement: "::view-transition-new(root)" }
          );
        });
      });

      function getCastorScreenPos() {
        return { x: STAR_MAP.castor.x * W + obsState.smoothMouseX * 8, y: STAR_MAP.castor.y * H + obsState.smoothMouseY * 8 };
      }
      function getPolluxScreenPos() {
        return { x: STAR_MAP.pollux.x * W + obsState.smoothMouseX * 8, y: STAR_MAP.pollux.y * H + obsState.smoothMouseY * 8 };
      }

      window.addEventListener("pointermove", function (e) {
        obsState.mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        obsState.mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        if (isObservatoryActive && obsState.introDone && !obsState.storyOpen && e.target === obsCanvas) {
          var cp = getCastorScreenPos();
          var pp = getPolluxScreenPos();
          var hitCastor = !obsState.wishActive && Math.hypot(e.clientX - cp.x, e.clientY - cp.y) <= 26;
          var hitPollux = Math.hypot(e.clientX - pp.x, e.clientY - pp.y) <= 28;
          obsState.castorHovered = hitCastor;
          obsState.polluxHovered = hitPollux;
          obsCanvas.style.cursor = (hitCastor || hitPollux) ? "pointer" : (obsState.wishActive ? "crosshair" : "");
        } else if (obsState.castorHovered || obsState.polluxHovered) {
          obsState.castorHovered = false;
          obsState.polluxHovered = false;
          obsCanvas.style.cursor = "";
        }
      });

      obsCanvas.addEventListener("click", function (e) {
        if (!isObservatoryActive || !obsState.introDone || obsState.storyOpen) return;
        var pp = getPolluxScreenPos();
        if (Math.hypot(e.clientX - pp.x, e.clientY - pp.y) <= 28) {
          if (obsState.wishActive) stopWishShower();
          else startWishShower();
          return;
        }
        if (obsState.wishActive) {
          spawnWishMeteorAt(e.clientX, e.clientY);
          obsState.wishRemain = Math.min(9.5, Math.max(obsState.wishRemain, 2.8) + 0.8);
          return;
        }
        var cp = getCastorScreenPos();
        if (Math.hypot(e.clientX - cp.x, e.clientY - cp.y) <= 26) {
          openStoryModal();
        }
      });

      btnStoryClose.addEventListener("click", closeStoryModal);
      storyModalEl.addEventListener("click", function (e) {
        if (e.target === storyModalEl) closeStoryModal();
      });
      btnStoryIgnite.addEventListener("click", function () {
        closeStoryModal();
        var rootSlider = panelEl.querySelector(".ces-root");
        if (rootSlider) {
          rootSlider.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
        }
        emitTwinStarPulses();
        for (var i = 0; i < 6; i += 1) spawnSkyMeteor("burst");
      });

      window.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") {
          if (document.querySelector(".ces-set")) return;
          if (obsState.storyOpen) {
            ev.preventDefault();
            closeStoryModal();
            return;
          }
          if (obsState.wishActive) {
            ev.preventDefault();
            stopWishShower();
            return;
          }
          if (obsState.pureMode) {
            ev.preventDefault();
            setPureMode(false);
          }
        }
      });

      /* ========================================================================
         5. Clean Starlight Slit & Curtain Opening Sequence
         ======================================================================== */
      function finishCurtainsImmediately() {
        obsState.introDone = true;
        obsState.introStarReveal = 1;
        obsState.targetStarReveal = 1;
        obsState.arcGlide = 1;
        obsState.targetArcGlide = 1;
        curtainTopEl.classList.add("open", "is-done");
        curtainBottomEl.classList.add("open", "is-done");
      }

      function playOpeningSequence() {
        var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || demoInitStyle !== "gemini") {
          finishCurtainsImmediately();
          syncObservatoryAndPills();
          return;
        }
        obsState.introDone = false;
        obsState.introStarReveal = 0;
        obsState.targetStarReveal = 0;
        obsState.arcGlide = 0;
        obsState.targetArcGlide = 0;
        syncObservatoryAndPills();

        void curtainTopEl.offsetWidth;
        slitEl.classList.add("ignite");
        setTimeout(function () {
          curtainTopEl.classList.add("open");
          curtainBottomEl.classList.add("open");
          obsState.targetStarReveal = 1;
          spawnSkyMeteor("early");
        }, 380);
        setTimeout(function () {
          obsState.targetArcGlide = 1;
        }, 660);
        setTimeout(function () {
          obsState.introDone = true;
        }, 1020);
        setTimeout(function () {
          curtainTopEl.classList.add("is-done");
          curtainBottomEl.classList.add("is-done");
        }, 1600);
      }

      playOpeningSequence();
    })();
  </script>
</body>
</html>
`;

const html = TEMPLATE.replace("/* __CES_CLIENT_CODE__ */", () => clientCode);

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Clean up deprecated dual-page iframe demo artifacts
for (const legacyFile of [legacyPreviewIndexPath, legacyDistClassicPath]) {
  if (fs.existsSync(legacyFile)) {
    fs.unlinkSync(legacyFile);
    console.log("Removed deprecated demo artifact:", legacyFile);
  }
}

fs.writeFileSync(previewPanelPath, html, "utf8");
console.log("Generated unified single-page preview:", previewPanelPath);

fs.writeFileSync(distIndexPath, html, "utf8");
console.log("Generated unified single-page dist home:", distIndexPath);
