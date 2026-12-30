"use strict";

/**
 * Antigravity Codex 风格推理等级滑条 (antigravity-codex-effort-slider)
 *
 * 设计目标与核心约束：
 * 1. 深度适配 Google Antigravity 原生架构（基于 React Fiber 状态树与模型选择器 DOM）：
 *    支持主模型列表与 Antigravity 2.34.0 Orchestrator 规划器二级子菜单联动。
 * 2. 在原生模型菜单 ([data-testid="model-selector-panel"]) 底部（模型列表与 View Usage 之间）
 *    挂载专属「推理等级」滑条行；屏蔽模型行与 Orchestrator 规划器右侧冗余档位子菜单，
 *    保留档位文字并按所属主题（Codex 星尘 / Claude 像素点阵）随档位着色。
 * 3. 在菜单内点击上方模型行或 Orchestrator 规划器切换时保持主菜单常开，下方滑条即时联动
 *    可用档位（单档位模型自动置灰锁定，Orchestrator 与普通模型各自独立记忆上次档位）。
 * 4. 拖动滑条或点击轨道切档时，滑过档位边界立即通过 React Fiber 提交真实档位（无需等待松手），
 *    同时保持主菜单常开与零焦点框选。
 * 5. 自动适配多档位能量映射（无 Off 档三档 0 -> 0.5 -> 1.0；含 Off 首档四档 1/3 -> 2/3 -> 1.0；
 *    四档含 Extra 时按实际档位等比映射），默认启用「完整动画」模式。
 */
(function (root, factory) {
  try {
    var exportsObj = factory(root);
    if (typeof module === "object" && module && typeof module.exports === "object") {
      module.exports = exportsObj;
    }
    if (root && typeof root === "object") {
      root.AntigravityCodexEffortSlider = exportsObj;
    }
  } catch (err) {
    // Factory error handled silently
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function (globalRoot) {

  // ── 多语言 i18n 引擎（支持 7 语，未命中系统语言统一回退英语） ──────────────
  function resolveUiLocale(rawLocale) {
    var raw = String(rawLocale || "").trim().toLowerCase().replace(/_/g, "-");
    if (!raw) return "en";
    if (raw === "zh-tw" || raw === "zh-hk" || raw === "zh-mo" || raw.indexOf("zh-hant") === 0) {
      return "zh-TW";
    }
    if (raw === "zh" || raw.indexOf("zh-") === 0) {
      return "zh-CN";
    }
    if (raw === "ja" || raw.indexOf("ja-") === 0) return "ja";
    if (raw === "ko" || raw.indexOf("ko-") === 0) return "ko";
    if (raw === "fr" || raw.indexOf("fr-") === 0) return "fr";
    if (raw === "ru" || raw.indexOf("ru-") === 0) return "ru";
    return "en";
  }

  function detectUiLocale(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    try {
      var nav = w && w.navigator;
      if (nav) {
        if (Array.isArray(nav.languages) && nav.languages.length > 0 && nav.languages[0]) {
          return resolveUiLocale(nav.languages[0]);
        }
        if (typeof nav.language === "string" && nav.language.trim()) {
          return resolveUiLocale(nav.language);
        }
      }
    } catch (err) {}
    try {
      if (typeof Intl !== "undefined" && Intl.DateTimeFormat) {
        var sysLoc = Intl.DateTimeFormat().resolvedOptions().locale;
        if (sysLoc) return resolveUiLocale(sysLoc);
      }
    } catch (err) {}
    return "en";
  }

  var I18N_MESSAGES = Object.freeze({
    "zh-CN": Object.freeze({
      sliderLabel: "推理等级",
      geminiSliderLabel: "推理星度",
      panelTitle: "推理等级滑条",
      panelAriaLabel: "推理等级滑条设置",
      geminiStyleLabel: "Gemini 滑条风格",
      geminiStyleCodex: "经典 Codex",
      geminiStyleCodexHint: "蓝紫星云与 22 颗星尘横穿",
      geminiStyleGemini: "星穹",
      geminiStyleGeminiHint: "默认 · 双子座星卷 · 景深星尘与流星游标",
      geminiThumbLabel: "星穹按钮样式",
      geminiThumbBridge: "双子拱桥",
      geminiThumbBridgeHint: "默认 · 描线双拱与四芒星窗",
      geminiThumbArmillary: "浑天仪",
      geminiThumbArmillaryHint: "三环逐启天文仪",
      geminiThumbAstrolabe: "星盘",
      geminiThumbAstrolabeHint: "黄道刻度与星宿照准仪",
      motionLabel: "动画效果",
      motionFull: "完整动画",
      motionFullHint: "默认 · 匀变速追赶 + 星尘渐亮",
      motionFast: "快速动画",
      motionFastHint: "拨过 1/3 即切档 · ~70ms 快速吸附",
      motionQuick: "简洁动画",
      motionQuickHint: "无过渡 · 直接跳档",
      ticksLabel: "已到达档位的刻度点",
      ticksHighlight: "亮白显示",
      ticksHighlightHint: "默认 · 已滑过档位高亮",
      ticksDim: "与未到达同色",
      ticksDimHint: "所有刻度点保持柔和半透明",
      ticksHidden: "隐藏",
      ticksHiddenHint: "不显示任何刻度点",
      updateSectionTag: "版本与自动更新",
      pendingTitle: "新版本 v{version} 已准备就绪",
      pendingTitleFallback: "新版本已就绪",
      pendingDescIde: "重载窗口即可生效",
      pendingDescDesktop: "重启 Antigravity 立即生效",
      relaunchNowIde: "立即重载生效",
      relaunchNowDesktop: "立即重启生效",
      currentVersion: "当前版本：v{version}",
      lastCheckPrefix: "上次检查：{time}",
      lastCheckNever: "尚未检查",
      timeJustNow: "刚刚",
      timeMinutesAgo: "{n} 分钟前",
      timeHoursAgo: "{n} 小时前",
      timeDaysAgo: "{n} 天前",
      checkUpdate: "检查更新",
      checkingUpdate: "检查中...",
      checkingRelease: "正在检查 GitHub Release...",
      upToDate: "已是最新版本 (v{version})",
      downloadedReady: "已下载 v{version}，重启生效",
      checkFailed: "检查失败：{err}",
      stateReadFailed: "上次检查：状态读取失败",
      networkError: "网络错误",
      autoUpdateTitle: "每 12 小时自动检查更新",
      autoUpdateDesc: "后台静默拉取轻量更新包并弹窗提醒重启生效",
      enabled: "已启用",
      disabled: "已禁用",
      mirrorTitle: "GitHub 镜像前缀",
      mirrorDesc: "留空使用系统代理直连；国内可填入加速前缀（如 https://gh-proxy.com/）",
      mirrorPlaceholder: "留空直连，如 https://gh-proxy.com/",
      save: "保存",
      saved: "已保存",
      copyDiag: "复制诊断",
      copied: "已复制",
      resetDefault: "恢复默认",
      close: "关闭",
      uninstallBtn: "卸载本插件",
      uninstallConfirmTitle: "确认卸载「推理等级滑条」？",
      uninstallConfirmDesc: "仅移除本插件的补丁与插件目录，不会影响其他已安装的插件及原有设置。",
      cancel: "取消",
      confirmUninstall: "确认卸载",
      uninstalling: "卸载中...",
      uninstallFailed: "卸载失败",
      uninstallError: "卸载异常：{err}",
      unknownError: "未知错误",
      updateToastTitle: "推理等级滑条 v{version} 已就绪",
      updateToastDescIde: "新版已校验完成，重新加载窗口即可生效。",
      updateToastDescDesktop: "新版已校验完成，重启 Antigravity 即可生效。",
      later: "稍后",
      restartNow: "立即重启",
      reloadNow: "立即重载",
      reloading: "重载中...",
      restarting: "重启中...",
      uninstallToastTitle: "推理等级滑条已卸载",
      uninstallToastDescIde: "已移除本插件补丁与插件目录，其他已安装插件不受影响；重新加载窗口后彻底生效。",
      uninstallToastDescDesktop: "已移除本插件补丁与插件目录，其他已安装插件不受影响；重启 Antigravity 后彻底生效。",
      legacyStyleToastTitle: "Gemini 推理条新增「星穹」样式",
      legacyStyleToastDesc: "可在插件设置或右键推理滑条中随时切换体验。",
      legacyStyleToastGotIt: "知道了",
      legacyStyleToastSwitchNow: "立即切换",
      legacyStyleToastCloseAria: "关闭提醒"
    }),
    "zh-TW": Object.freeze({
      sliderLabel: "推理等級",
      geminiSliderLabel: "推理星度",
      panelTitle: "推理等級滑桿",
      panelAriaLabel: "推理等級滑桿設定",
      geminiStyleLabel: "Gemini 滑桿風格",
      geminiStyleCodex: "經典 Codex",
      geminiStyleCodexHint: "藍紫星雲與 22 顆星塵橫穿",
      geminiStyleGemini: "星穹",
      geminiStyleGeminiHint: "預設 · 雙子座星卷 · 景深星塵與流星游標",
      geminiThumbLabel: "星穹按鈕樣式",
      geminiThumbBridge: "雙子拱橋",
      geminiThumbBridgeHint: "預設 · 描線雙拱與四芒星窗",
      geminiThumbArmillary: "渾天儀",
      geminiThumbArmillaryHint: "三環逐啟天文儀",
      geminiThumbAstrolabe: "星盤",
      geminiThumbAstrolabeHint: "黃道刻度與星宿照準儀",
      motionLabel: "動畫效果",
      motionFull: "完整動畫",
      motionFullHint: "預設 · 勻變速追趕 + 星塵漸亮",
      motionFast: "快速動畫",
      motionFastHint: "撥過 1/3 即切檔 · ~70ms 快速吸附",
      motionQuick: "簡潔動畫",
      motionQuickHint: "無過渡 · 直接跳檔",
      ticksLabel: "已到達檔位的刻度點",
      ticksHighlight: "亮白顯示",
      ticksHighlightHint: "預設 · 已滑過檔位高亮",
      ticksDim: "與未到達同色",
      ticksDimHint: "所有刻度點保持柔和半透明",
      ticksHidden: "隱藏",
      ticksHiddenHint: "不顯示任何刻度點",
      updateSectionTag: "版本與自動更新",
      pendingTitle: "新版本 v{version} 已準備就緒",
      pendingTitleFallback: "新版本已就緒",
      pendingDescIde: "重新載入視窗即可生效",
      pendingDescDesktop: "重啟 Antigravity 立即生效",
      relaunchNowIde: "立即重載生效",
      relaunchNowDesktop: "立即重啟生效",
      currentVersion: "目前版本：v{version}",
      lastCheckPrefix: "上次檢查：{time}",
      lastCheckNever: "尚未檢查",
      timeJustNow: "剛剛",
      timeMinutesAgo: "{n} 分鐘前",
      timeHoursAgo: "{n} 小時前",
      timeDaysAgo: "{n} 天前",
      checkUpdate: "檢查更新",
      checkingUpdate: "檢查中...",
      checkingRelease: "正在檢查 GitHub Release...",
      upToDate: "目前已是最新版本 (v{version})",
      downloadedReady: "已下載 v{version}，重啟生效",
      checkFailed: "檢查失敗：{err}",
      stateReadFailed: "上次檢查：狀態讀取失敗",
      networkError: "網路錯誤",
      autoUpdateTitle: "每 12 小時自動檢查更新",
      autoUpdateDesc: "背景靜默拉取輕量更新包並彈窗提醒重啟生效",
      enabled: "已啟用",
      disabled: "已停用",
      mirrorTitle: "GitHub 鏡像前綴",
      mirrorDesc: "留空使用系統代理直連；需要時可填入加速前綴（如 https://gh-proxy.com/）",
      mirrorPlaceholder: "留空直連，如 https://gh-proxy.com/",
      save: "儲存",
      saved: "已儲存",
      copyDiag: "複製診斷",
      copied: "已複製",
      resetDefault: "恢復預設",
      close: "關閉",
      uninstallBtn: "解除安裝本外掛",
      uninstallConfirmTitle: "確認解除安裝「推理等級滑桿」？",
      uninstallConfirmDesc: "僅移除本外掛的修補與外掛目錄，不會影響其他已安裝的外掛與原有設定。",
      cancel: "取消",
      confirmUninstall: "確認解除安裝",
      uninstalling: "解除安裝中...",
      uninstallFailed: "解除安裝失敗",
      uninstallError: "解除安裝異常：{err}",
      unknownError: "未知錯誤",
      updateToastTitle: "推理等級滑桿 v{version} 已就緒",
      updateToastDescIde: "新版本已校驗完成，重新載入視窗即可生效。",
      updateToastDescDesktop: "新版本已校驗完成，重啟 Antigravity 即可生效。",
      later: "稍後",
      restartNow: "立即重啟",
      reloadNow: "立即重載",
      reloading: "重載中...",
      restarting: "重啟中...",
      uninstallToastTitle: "推理等級滑桿已解除安裝",
      uninstallToastDescIde: "已移除本外掛修補與外掛目錄，其他已安裝外掛不受影響；重新載入視窗後徹底生效。",
      uninstallToastDescDesktop: "已移除本外掛修補與外掛目錄，其他已安裝外掛不受影響；重啟 Antigravity 後徹底生效。",
      legacyStyleToastTitle: "Gemini 推理條新增「星穹」樣式",
      legacyStyleToastDesc: "可在外掛設定或右鍵推理滑桿中隨時切換體驗。",
      legacyStyleToastGotIt: "知道了",
      legacyStyleToastSwitchNow: "立即切換",
      legacyStyleToastCloseAria: "關閉提醒"
    }),
    "en": Object.freeze({
      sliderLabel: "Reasoning effort",
      geminiSliderLabel: "Celestial effort",
      panelTitle: "Effort Slider",
      panelAriaLabel: "Reasoning effort slider settings",
      geminiStyleLabel: "Gemini Slider Style",
      geminiStyleCodex: "Classic Codex",
      geminiStyleCodexHint: "Indigo nebula & 22 stardust particles",
      geminiStyleGemini: "Celestial",
      geminiStyleGeminiHint: "Default · Gemini star scroll · Parallax stardust & meteors",
      geminiThumbLabel: "Celestial Thumb",
      geminiThumbBridge: "Twin Bridge",
      geminiThumbBridgeHint: "Default · Filigree twin arches & star facet",
      geminiThumbArmillary: "Armillary",
      geminiThumbArmillaryHint: "Triple-ring celestial sphere",
      geminiThumbAstrolabe: "Astrolabe",
      geminiThumbAstrolabeHint: "Ecliptic dial & alidade",
      motionLabel: "Animation",
      motionFull: "Full",
      motionFullHint: "Default · Smooth ease & stardust glow",
      motionFast: "Fast",
      motionFastHint: "Snaps at 1/3 threshold · ~70ms",
      motionQuick: "Minimal",
      motionQuickHint: "Instant snap without transition",
      ticksLabel: "Reached Tick Dots",
      ticksHighlight: "Bright",
      ticksHighlightHint: "Default · Highlight reached ticks",
      ticksDim: "Uniform",
      ticksDimHint: "Keep all ticks subtle and translucent",
      ticksHidden: "Hidden",
      ticksHiddenHint: "Hide all tick dots",
      updateSectionTag: "Version & Auto-Update",
      pendingTitle: "Update v{version} is ready",
      pendingTitleFallback: "New version is ready",
      pendingDescIde: "Reload window to apply",
      pendingDescDesktop: "Restart Antigravity to apply",
      relaunchNowIde: "Reload Now",
      relaunchNowDesktop: "Restart Now",
      currentVersion: "Current version: v{version}",
      lastCheckPrefix: "Last checked: {time}",
      lastCheckNever: "Never",
      timeJustNow: "Just now",
      timeMinutesAgo: "{n}m ago",
      timeHoursAgo: "{n}h ago",
      timeDaysAgo: "{n}d ago",
      checkUpdate: "Check Updates",
      checkingUpdate: "Checking...",
      checkingRelease: "Checking GitHub Release...",
      upToDate: "Up to date (v{version})",
      downloadedReady: "Downloaded v{version}, restart to apply",
      checkFailed: "Check failed: {err}",
      stateReadFailed: "Last checked: Failed to read state",
      networkError: "Network error",
      autoUpdateTitle: "Auto-check every 12h",
      autoUpdateDesc: "Silently fetch updates in background and prompt to restart",
      enabled: "Enabled",
      disabled: "Disabled",
      mirrorTitle: "GitHub Mirror Prefix",
      mirrorDesc: "Leave blank to use system proxy directly; optional mirror prefix (e.g. https://gh-proxy.com/)",
      mirrorPlaceholder: "Direct by default, e.g. https://gh-proxy.com/",
      save: "Save",
      saved: "Saved",
      copyDiag: "Copy Trace",
      copied: "Copied",
      resetDefault: "Reset",
      close: "Close",
      uninstallBtn: "Uninstall Plugin",
      uninstallConfirmTitle: "Uninstall Effort Slider?",
      uninstallConfirmDesc: "Only removes this plugin's patches and directory; other installed plugins and settings remain untouched.",
      cancel: "Cancel",
      confirmUninstall: "Uninstall",
      uninstalling: "Removing...",
      uninstallFailed: "Uninstall failed",
      uninstallError: "Uninstall error: {err}",
      unknownError: "Unknown error",
      updateToastTitle: "Effort Slider v{version} Ready",
      updateToastDescIde: "Verified update is ready. Reload window to apply.",
      updateToastDescDesktop: "Verified update is ready. Restart Antigravity to apply.",
      later: "Later",
      restartNow: "Restart",
      reloadNow: "Reload",
      reloading: "Reloading...",
      restarting: "Restarting...",
      uninstallToastTitle: "Effort Slider Uninstalled",
      uninstallToastDescIde: "Plugin patches and files removed cleanly; other plugins remain intact. Reload window to finish.",
      uninstallToastDescDesktop: "Plugin patches and files removed cleanly; other plugins remain intact. Restart Antigravity to finish.",
      legacyStyleToastTitle: "New Celestial style for Gemini slider",
      legacyStyleToastDesc: "Switch anytime in plugin settings or by right-clicking the effort slider.",
      legacyStyleToastGotIt: "Got it",
      legacyStyleToastSwitchNow: "Switch now",
      legacyStyleToastCloseAria: "Dismiss notice"
    }),
    "ja": Object.freeze({
      sliderLabel: "推論レベル",
      geminiSliderLabel: "推論星度",
      panelTitle: "推論スライダー",
      panelAriaLabel: "推論レベルスライダー設定",
      geminiStyleLabel: "Gemini スライダースタイル",
      geminiStyleCodex: "クラシック Codex",
      geminiStyleCodexHint: "星雲グラデーション + 22 個の星屑",
      geminiStyleGemini: "星穹",
      geminiStyleGeminiHint: "既定 · ふたご座星図 · 視差星屑と流星バーニア",
      geminiThumbLabel: "星穹ノブスタイル",
      geminiThumbBridge: "双子アーチ",
      geminiThumbBridgeHint: "既定 · 双子アーチと四芒星ファセット",
      geminiThumbArmillary: "渾天儀",
      geminiThumbArmillaryHint: "三環天球儀",
      geminiThumbAstrolabe: "アストロラーベ",
      geminiThumbAstrolabeHint: "黄道目盛りとアリダード",
      motionLabel: "アニメーション",
      motionFull: "フル",
      motionFullHint: "既定 · なめらかな追従 + 星屑発光",
      motionFast: "高速",
      motionFastHint: "1/3 到達で即切替 · ~70ms",
      motionQuick: "シンプル",
      motionQuickHint: "トランジションなし · 即時移動",
      ticksLabel: "到達済み目盛り点",
      ticksHighlight: "明るく表示",
      ticksHighlightHint: "既定 · 到達済み目盛りをハイライト",
      ticksDim: "未到達と同色",
      ticksDimHint: "すべての目盛りを半透明で表示",
      ticksHidden: "非表示",
      ticksHiddenHint: "目盛り点をすべて隠す",
      updateSectionTag: "バージョンと自動更新",
      pendingTitle: "新バージョン v{version} の準備完了",
      pendingTitleFallback: "新バージョンの準備完了",
      pendingDescIde: "ウィンドウを再読み込みして適用",
      pendingDescDesktop: "Antigravity を再起動して適用",
      relaunchNowIde: "今すぐ再読込",
      relaunchNowDesktop: "今すぐ再起動",
      currentVersion: "現在バージョン: v{version}",
      lastCheckPrefix: "最終確認: {time}",
      lastCheckNever: "未確認",
      timeJustNow: "たった今",
      timeMinutesAgo: "{n} 分前",
      timeHoursAgo: "{n} 時間前",
      timeDaysAgo: "{n} 日前",
      checkUpdate: "更新を確認",
      checkingUpdate: "確認中...",
      checkingRelease: "GitHub Release を確認中...",
      upToDate: "最新バージョンです (v{version})",
      downloadedReady: "v{version} を取得しました（再起動で適用）",
      checkFailed: "確認失敗: {err}",
      stateReadFailed: "最終確認: 状態取得に失敗",
      networkError: "ネットワークエラー",
      autoUpdateTitle: "12時間ごとに自動確認",
      autoUpdateDesc: "バックグラウンドで更新を取得し再起動を通知します",
      enabled: "有効",
      disabled: "無効",
      mirrorTitle: "GitHub ミラー接頭辞",
      mirrorDesc: "空欄でシステムプロキシ直結、必要に応じてミラー接頭辞を入力",
      mirrorPlaceholder: "空欄で直結（例: https://gh-proxy.com/）",
      save: "保存",
      saved: "保存済み",
      copyDiag: "診断コピー",
      copied: "コピー完了",
      resetDefault: "初期化",
      close: "閉じる",
      uninstallBtn: "プラグインを削除",
      uninstallConfirmTitle: "「推論スライダー」を削除しますか？",
      uninstallConfirmDesc: "本プラグインのパッチとフォルダのみを削除します。他のプラグインや設定には影響しません。",
      cancel: "キャンセル",
      confirmUninstall: "削除する",
      uninstalling: "削除中...",
      uninstallFailed: "削除に失敗しました",
      uninstallError: "削除エラー: {err}",
      unknownError: "不明なエラー",
      updateToastTitle: "推論スライダー v{version} 準備完了",
      updateToastDescIde: "検証済みアップデートがあります。ウィンドウを再読み込みしてください。",
      updateToastDescDesktop: "検証済みアップデートがあります。Antigravity を再起動してください。",
      later: "後で",
      restartNow: "再起動",
      reloadNow: "再読み込み",
      reloading: "再読込中...",
      restarting: "再起動中...",
      uninstallToastTitle: "推論スライダーを削除しました",
      uninstallToastDescIde: "本プラグインのパッチとフォルダを削除しました。他のプラグインは維持されます。再読み込みで完了します。",
      uninstallToastDescDesktop: "本プラグインのパッチとフォルダを削除しました。他のプラグインは維持されます。再起動で完了します。",
      legacyStyleToastTitle: "Gemini スライダーに「星穹」様式を追加",
      legacyStyleToastDesc: "プラグイン設定またはスライダーの右クリックからいつでも切替できます。",
      legacyStyleToastGotIt: "了解",
      legacyStyleToastSwitchNow: "今すぐ切替",
      legacyStyleToastCloseAria: "通知を閉じる"
    }),
    "ko": Object.freeze({
      sliderLabel: "추론 수준",
      geminiSliderLabel: "추론 성도",
      panelTitle: "추론 슬라이더",
      panelAriaLabel: "추론 수준 슬라이더 설정",
      geminiStyleLabel: "Gemini 슬라이더 스타일",
      geminiStyleCodex: "클래식 Codex",
      geminiStyleCodexHint: "성운 그라데이션 + 별가루 22개",
      geminiStyleGemini: "성궁",
      geminiStyleGeminiHint: "기본 · 쌍둥이자리 성도 · 시차 별먼지와 유성 버니어",
      geminiThumbLabel: "성궁 버튼 스타일",
      geminiThumbBridge: "쌍둥이 아치",
      geminiThumbBridgeHint: "기본 · 트윈 아치와 사각별 컷",
      geminiThumbArmillary: "혼천의",
      geminiThumbArmillaryHint: "삼환 천구의",
      geminiThumbAstrolabe: "아스트롤라베",
      geminiThumbAstrolabeHint: "황도 눈금과 조준의",
      motionLabel: "애니메이션",
      motionFull: "전체",
      motionFullHint: "기본 · 부드러운 가속 + 별빛 효과",
      motionFast: "빠름",
      motionFastHint: "1/3 지점에서 즉시 전환 · ~70ms",
      motionQuick: "간결",
      motionQuickHint: "전환 효과 없이 즉시 이동",
      ticksLabel: "도달한 눈금 점",
      ticksHighlight: "밝게 표시",
      ticksHighlightHint: "기본 · 도달한 눈금 강조",
      ticksDim: "동일 색상",
      ticksDimHint: "모든 눈금을 반투명하게 유지",
      ticksHidden: "숨김",
      ticksHiddenHint: "눈금 점 숨기기",
      updateSectionTag: "버전 및 자동 업데이트",
      pendingTitle: "새 버전 v{version} 준비 완료",
      pendingTitleFallback: "새 버전 준비 완료",
      pendingDescIde: "창을 다시 로드하여 적용",
      pendingDescDesktop: "Antigravity를 재시작하여 적용",
      relaunchNowIde: "지금 다시 로드",
      relaunchNowDesktop: "지금 재시작",
      currentVersion: "현재 버전: v{version}",
      lastCheckPrefix: "마지막 확인: {time}",
      lastCheckNever: "확인 안 함",
      timeJustNow: "방금 전",
      timeMinutesAgo: "{n}분 전",
      timeHoursAgo: "{n}시간 전",
      timeDaysAgo: "{n}일 전",
      checkUpdate: "업데이트 확인",
      checkingUpdate: "확인 중...",
      checkingRelease: "GitHub Release 확인 중...",
      upToDate: "최신 버전입니다 (v{version})",
      downloadedReady: "v{version} 다운로드 완료 (재시작 시 적용)",
      checkFailed: "확인 실패: {err}",
      stateReadFailed: "마지막 확인: 상태 읽기 실패",
      networkError: "네트워크 오류",
      autoUpdateTitle: "12시간마다 자동 확인",
      autoUpdateDesc: "백그라운드에서 업데이트를 받고 재시작 알림을 표시합니다",
      enabled: "사용 중",
      disabled: "비활성",
      mirrorTitle: "GitHub 미러 접두사",
      mirrorDesc: "비워두면 시스템 프록시로 직접 연결됩니다 (예: https://gh-proxy.com/)",
      mirrorPlaceholder: "비워두면 직접 연결",
      save: "저장",
      saved: "저장됨",
      copyDiag: "진단 복사",
      copied: "복사됨",
      resetDefault: "초기화",
      close: "닫기",
      uninstallBtn: "플러그인 제거",
      uninstallConfirmTitle: "추론 슬라이더를 제거할까요?",
      uninstallConfirmDesc: "이 플러그인의 패치와 폴더만 제거하며 다른 설치된 플러그인과 설정에는 영향을 주지 않습니다.",
      cancel: "취소",
      confirmUninstall: "제거 확인",
      uninstalling: "제거 중...",
      uninstallFailed: "제거 실패",
      uninstallError: "제거 오류: {err}",
      unknownError: "알 수 없는 오류",
      updateToastTitle: "추론 슬라이더 v{version} 준비됨",
      updateToastDescIde: "검증된 업데이트가 준비되었습니다. 창을 다시 로드하세요.",
      updateToastDescDesktop: "검증된 업데이트가 준비되었습니다. Antigravity를 재시작하세요.",
      later: "나중에",
      restartNow: "재시작",
      reloadNow: "다시 로드",
      reloading: "다시 로드 중...",
      restarting: "재시작 중...",
      uninstallToastTitle: "추론 슬라이더가 제거되었습니다",
      uninstallToastDescIde: "플러그인 패치와 폴더를 제거했습니다. 다른 플러그인은 유지됩니다. 창을 다시 로드하면 완료됩니다.",
      uninstallToastDescDesktop: "플러그인 패치와 폴더를 제거했습니다. 다른 플러그인은 유지됩니다. 재시작하면 완료됩니다.",
      legacyStyleToastTitle: "Gemini 슬라이더에 「성궁」 스타일 추가",
      legacyStyleToastDesc: "플러그인 설정이나 슬라이더 우클릭 메뉴에서 언제든 전환할 수 있습니다.",
      legacyStyleToastGotIt: "확인",
      legacyStyleToastSwitchNow: "지금 전환",
      legacyStyleToastCloseAria: "알림 닫기"
    }),
    "fr": Object.freeze({
      sliderLabel: "Effort de raisonnement",
      geminiSliderLabel: "Éclat de raisonnement",
      panelTitle: "Curseur d'effort",
      panelAriaLabel: "Paramètres du curseur d'effort",
      geminiStyleLabel: "Style du curseur Gemini",
      geminiStyleCodex: "Codex classique",
      geminiStyleCodexHint: "Nébuleuse indigo & 22 poussières d'étoiles",
      geminiStyleGemini: "Voûte étoilée",
      geminiStyleGeminiHint: "Défaut · Constellation des Gémeaux · Parallaxe & météores",
      geminiThumbLabel: "Bouton céleste",
      geminiThumbBridge: "Arche jumelle",
      geminiThumbBridgeHint: "Défaut · Double arche filigranée & étoile",
      geminiThumbArmillary: "Sphère armillaire",
      geminiThumbArmillaryHint: "Sphère céleste à trois anneaux",
      geminiThumbAstrolabe: "Astrolabe",
      geminiThumbAstrolabeHint: "Cadran écliptique & alidade",
      motionLabel: "Animation",
      motionFull: "Complète",
      motionFullHint: "Défaut · Fluide + éclat stellaire",
      motionFast: "Rapide",
      motionFastHint: "Seuil 1/3 · ~70 ms",
      motionQuick: "Minimale",
      motionQuickHint: "Instantané sans transition",
      ticksLabel: "Repères atteints",
      ticksHighlight: "Lumineux",
      ticksHighlightHint: "Défaut · Mettre en valeur",
      ticksDim: "Uniforme",
      ticksDimHint: "Tous les repères translucides",
      ticksHidden: "Masqué",
      ticksHiddenHint: "Masquer les repères",
      updateSectionTag: "Version & Mise à jour",
      pendingTitle: "Version v{version} prête",
      pendingTitleFallback: "Nouvelle version prête",
      pendingDescIde: "Recharger la fenêtre pour appliquer",
      pendingDescDesktop: "Redémarrer Antigravity pour appliquer",
      relaunchNowIde: "Recharger",
      relaunchNowDesktop: "Redémarrer",
      currentVersion: "Version : v{version}",
      lastCheckPrefix: "Vérifié : {time}",
      lastCheckNever: "Jamais",
      timeJustNow: "À l'instant",
      timeMinutesAgo: "Il y a {n} min",
      timeHoursAgo: "Il y a {n} h",
      timeDaysAgo: "Il y a {n} j",
      checkUpdate: "Vérifier",
      checkingUpdate: "En cours...",
      checkingRelease: "Vérification GitHub Release...",
      upToDate: "À jour (v{version})",
      downloadedReady: "v{version} prêt au redémarrage",
      checkFailed: "Échec : {err}",
      stateReadFailed: "Vérifié : erreur de lecture",
      networkError: "Erreur réseau",
      autoUpdateTitle: "Vérif. auto toutes les 12h",
      autoUpdateDesc: "Téléchargement silencieux en arrière-plan avec rappel",
      enabled: "Activé",
      disabled: "Désactivé",
      mirrorTitle: "Préfixe miroir GitHub",
      mirrorDesc: "Laisser vide pour connexion directe ; préfixe optionnel (ex. https://gh-proxy.com/)",
      mirrorPlaceholder: "Direct par défaut",
      save: "Enreg.",
      saved: "Enregistré",
      copyDiag: "Diagnostic",
      copied: "Copié",
      resetDefault: "Réinit.",
      close: "Fermer",
      uninstallBtn: "Désinstaller le plugin",
      uninstallConfirmTitle: "Désinstaller le curseur ?",
      uninstallConfirmDesc: "Supprime uniquement les patchs et fichiers de ce plugin sans affecter les autres extensions.",
      cancel: "Annuler",
      confirmUninstall: "Confirmer",
      uninstalling: "Suppression...",
      uninstallFailed: "Échec de désinstallation",
      uninstallError: "Erreur : {err}",
      unknownError: "Erreur inconnue",
      updateToastTitle: "Curseur d'effort v{version} prêt",
      updateToastDescIde: "Mise à jour vérifiée prête. Rechargez la fenêtre.",
      updateToastDescDesktop: "Mise à jour vérifiée prête. Redémarrez Antigravity.",
      later: "Plus tard",
      restartNow: "Redémarrer",
      reloadNow: "Recharger",
      reloading: "Rechargement...",
      restarting: "Redémarrage...",
      uninstallToastTitle: "Plugin désinstallé",
      uninstallToastDescIde: "Patchs et fichiers supprimés sans toucher aux autres plugins. Rechargez la fenêtre.",
      uninstallToastDescDesktop: "Patchs et fichiers supprimés sans toucher aux autres plugins. Redémarrez Antigravity.",
      legacyStyleToastTitle: "Nouveau style « Voûte étoilée » pour Gemini",
      legacyStyleToastDesc: "Changez-le à tout moment dans les paramètres du plugin ou via un clic droit sur le curseur.",
      legacyStyleToastGotIt: "Compris",
      legacyStyleToastSwitchNow: "Activer",
      legacyStyleToastCloseAria: "Fermer la notification"
    }),
    "ru": Object.freeze({
      sliderLabel: "Уровень рассуждения",
      geminiSliderLabel: "Звёздность рассуждения",
      panelTitle: "Слайдер усилий",
      panelAriaLabel: "Настройки слайдера усилий",
      geminiStyleLabel: "Стиль слайдера Gemini",
      geminiStyleCodex: "Классический Codex",
      geminiStyleCodexHint: "Туманность и 22 звёздные частицы",
      geminiStyleGemini: "Звёздный свод",
      geminiStyleGeminiHint: "По умолчанию · Созвездие Близнецов · Параллакс и метеоры",
      geminiThumbLabel: "Кнопка «Звёздный свод»",
      geminiThumbBridge: "Двойная арка",
      geminiThumbBridgeHint: "По умолчанию · Филигранные арки и звезда",
      geminiThumbArmillary: "Армиллярная сфера",
      geminiThumbArmillaryHint: "Трёхкольцевая небесная сфера",
      geminiThumbAstrolabe: "Астролябия",
      geminiThumbAstrolabeHint: "Эклиптический лимб и алидада",
      motionLabel: "Анимация",
      motionFull: "Полная",
      motionFullHint: "По умолчанию · Плавный ход + звёзды",
      motionFast: "Быстрая",
      motionFastHint: "Порог 1/3 · ~70 мс",
      motionQuick: "Простая",
      motionQuickHint: "Мгновенно без перехода",
      ticksLabel: "Пройденные деления",
      ticksHighlight: "Яркие",
      ticksHighlightHint: "По умолчанию · Подсветка пройденных",
      ticksDim: "Обычные",
      ticksDimHint: "Все деления полупрозрачные",
      ticksHidden: "Скрыты",
      ticksHiddenHint: "Скрыть все деления",
      updateSectionTag: "Версия и обновления",
      pendingTitle: "Версия v{version} готова",
      pendingTitleFallback: "Новая версия готова",
      pendingDescIde: "Перезагрузите окно для применения",
      pendingDescDesktop: "Перезапустите Antigravity",
      relaunchNowIde: "Перезагрузить",
      relaunchNowDesktop: "Перезапустить",
      currentVersion: "Версия: v{version}",
      lastCheckPrefix: "Проверка: {time}",
      lastCheckNever: "Никогда",
      timeJustNow: "Только что",
      timeMinutesAgo: "{n} мин назад",
      timeHoursAgo: "{n} ч назад",
      timeDaysAgo: "{n} дн назад",
      checkUpdate: "Проверить",
      checkingUpdate: "Проверка...",
      checkingRelease: "Проверка GitHub Release...",
      upToDate: "Актуально (v{version})",
      downloadedReady: "v{version} скачана, нужен перезапуск",
      checkFailed: "Ошибка: {err}",
      stateReadFailed: "Проверка: ошибка чтения",
      networkError: "Ошибка сети",
      autoUpdateTitle: "Автопроверка каждые 12 ч",
      autoUpdateDesc: "Тихая загрузка обновлений в фоне с уведомлением",
      enabled: "Вкл",
      disabled: "Выкл",
      mirrorTitle: "Зеркало GitHub",
      mirrorDesc: "Оставьте пустым для прямого подключения (или напр. https://gh-proxy.com/)",
      mirrorPlaceholder: "По умолчанию напрямую",
      save: "Сохр.",
      saved: "Сохранено",
      copyDiag: "Диагностика",
      copied: "Скопировано",
      resetDefault: "Сброс",
      close: "Закрыть",
      uninstallBtn: "Удалить плагин",
      uninstallConfirmTitle: "Удалить слайдер усилий?",
      uninstallConfirmDesc: "Удалит только файлы и патчи этого плагина, не затрагивая другие установленные плагины.",
      cancel: "Отмена",
      confirmUninstall: "Удалить",
      uninstalling: "Удаление...",
      uninstallFailed: "Ошибка удаления",
      uninstallError: "Сбой: {err}",
      unknownError: "Неизвестная ошибка",
      updateToastTitle: "Слайдер v{version} готов",
      updateToastDescIde: "Обновление проверено. Перезагрузите окно.",
      updateToastDescDesktop: "Обновление проверено. Перезапустите Antigravity.",
      later: "Позже",
      restartNow: "Перезапуск",
      reloadNow: "Перезагрузить",
      reloading: "Загрузка...",
      restarting: "Перезапуск...",
      uninstallToastTitle: "Плагин удалён",
      uninstallToastDescIde: "Файлы и патчи удалены, другие плагины сохранены. Перезагрузите окно.",
      uninstallToastDescDesktop: "Файлы и патчи удалены, другие плагины сохранены. Перезапустите Antigravity.",
      legacyStyleToastTitle: "Новый стиль «Звёздный свод» для Gemini",
      legacyStyleToastDesc: "Переключитесь в любое время в настройках плагина или через правый клик по слайдеру.",
      legacyStyleToastGotIt: "Понятно",
      legacyStyleToastSwitchNow: "Переключить",
      legacyStyleToastCloseAria: "Закрыть уведомление"
    })
  });

  function t(locale, key, vars) {
    var dict = I18N_MESSAGES[locale] || I18N_MESSAGES.en;
    var text = (dict && dict[key]) || (I18N_MESSAGES.en && I18N_MESSAGES.en[key]) || String(key);
    if (vars && typeof vars === "object") {
      var keys = Object.keys(vars);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        text = text.split("{" + k + "}").join(String(vars[k]));
      }
    }
    return text;
  }

  // ── 常量与默认几何参数 ──────────────────────────────────────────────────────
  var PLUGIN_VERSION = "1.6.1";

  /**
   * 语义化版本严格比较（支持可选 `v`/`V` 前缀与 `-prerelease` 后缀）。
   * 仅当 remote 严格大于 local 时返回 true，避免重启加载新版后因 state.json 残留同版本号而无限弹出更新提示。
   */
  function isNewerVersion(remote, local) {
    function parse(raw) {
      var clean = String(raw || "").trim().replace(/^[vV]+/, "");
      var core = clean.split("-")[0] || clean;
      var parts = core.split(".");
      return [
        parseInt(parts[0], 10) || 0,
        parseInt(parts[1], 10) || 0,
        parseInt(parts[2], 10) || 0
      ];
    }
    var r = parse(remote);
    var l = parse(local);
    for (var i = 0; i < 3; i += 1) {
      if (r[i] !== l[i]) return r[i] > l[i];
    }
    return false;
  }

  /**
   * 判定宿主 state.json 中的待生效更新是否仍需提示重启：
   * - 仅当 pendingUpdateVersion 严格高于当前运行态版本，或存在待替换底层引导器升级 (pendingLoaderUpgrade) 时返回 true。
   * - 若已重启到目标版本，返回 false 以阻断重复弹窗，并触发上层顺手清理残留状态。
   */
  function hasActionablePendingUpdate(st, currentVersion) {
    if (!st || typeof st !== "object" || !st.pendingUpdateVersion) return false;
    if (st.pendingLoaderUpgrade) return true;
    var curVer = currentVersion || PLUGIN_VERSION;
    return isNewerVersion(st.pendingUpdateVersion, curVer);
  }
  var STYLE_ELEMENT_ID = "ag-codex-effort-slider-styles";
  var TRACK_HEIGHT = 28;
  var KNOB_SIZE = 28;
  var KNOB_RADIUS = KNOB_SIZE / 2;

  // Antigravity 默认三档模型 (Low / Medium / High) 无 Off 档，因此能量起点为 0、中点为 0.5；
  // 若遇到首档为 Off 的四档模型 (Off / Low / High / Max)，energyStopsFor 会自动返回 { start: 1/3, end: 2/3 }。
  var ENERGY_START = 0;
  var ENERGY_END = 0.5;
  var MIN_HEIGHT_SLOTS = 3;

  // Antigravity 官方推理档位枚举与展示名映射
  var AG_EFFORT_ORDER = ["off", "low", "medium", "high", "xhigh", "max"];
  var AG_EFFORT_LABELS = {
    off: "Off",
    low: "Low",
    medium: "Medium",
    high: "High",
    xhigh: "Extra",
    max: "Max"
  };
  var AG_MODEL_LABEL_RE = /^(.*?)\s*\((off|low|medium|high|xhigh|extra\s+high|extra|max)(?:\s+thinking)?\)\s*$/i;
  var AG_DISPLAY_EFFORT_RE = /^(.*?)\s+(off|low|medium|high|xhigh|extra\s+high|extra|max)$/i;

  // Claude 专属主题常量（6×60 点阵、1.6s 从右至左扫掠、Capsule 胶囊滑块）
  var CLAUDE_CELL = 28 / 6; // ≈ 4.67px
  var CLAUDE_ROWS = 6;
  var CLAUDE_SWEEP_MS = 1600;
  var CLAUDE_KNOB_W = 24;
  var CLAUDE_KNOB_H = 30;
  var CLAUDE_KNOB_R = 7;

  function isClaudeModel(name) {
    if (!name || typeof name !== "string") return false;
    return /claude/i.test(name);
  }

  function isGeminiModel(name) {
    if (!name || typeof name !== "string") return false;
    return /gemini/i.test(name);
  }

  // ── 连续物理运动参数 ────────────────────────────────────────────────────────
  // full: 完整星云阻尼变速动画（默认）；fast: 快速 ~70ms 跟手吸附；quick: 0 动画直接跳格
  var MOTION = Object.freeze({
    maxSpeed: 3.2,
    accel: 28,
    decel: 18,
    snapEps: 0.0015,
    velEps: 0.01
  });

  var MOTION_REDUCED = Object.freeze({
    maxSpeed: 1e6,
    accel: 1e9,
    decel: 1e9,
    snapEps: 1e-4,
    velEps: 1e6
  });

  var MOTION_FAST = Object.freeze({
    maxSpeed: 18,
    accel: 260,
    decel: 180,
    snapEps: 0.002,
    velEps: 0.04
  });

  var RELEASE_PROJECT_S = 0.09;
  var POINTER_SPEED_EMA = 0.45;
  var POINTER_STALE_S = 0.05;
  var POINTER_SPEED_TAU = 0.035;
  var DRAG_THRESHOLD_PX = 3;

  // ── 用户设置 Schema 与持久化 ────────────────────────────────────────────────
  var SETTINGS_KEY = "ag.codexEffortSlider.settings.v1";
  var NOTICE_KEY = "ag.codexEffortSlider.notices.v1";
  var SETTINGS_EVENT = "ag:codex-effort-slider:settings";
  var SETTINGS_VERSION = 1;

  var SETTINGS_SCHEMA = Object.freeze([
    Object.freeze({
      key: "geminiStyle",
      label: "Gemini 滑条风格",
      defaultValue: "gemini",
      options: Object.freeze([
        Object.freeze({ value: "codex", label: "经典 Codex", hint: "蓝紫星云与 22 颗星尘横穿" }),
        Object.freeze({ value: "gemini", label: "星穹", hint: "默认 · 双子座星卷 · 景深星尘与流星游标" })
      ])
    }),
    Object.freeze({
      key: "geminiThumb",
      label: "星穹按钮样式",
      defaultValue: "bridge-evo",
      options: Object.freeze([
        Object.freeze({ value: "bridge-evo", label: "双子拱桥", hint: "默认 · 描线双拱与四芒星窗" }),
        Object.freeze({ value: "armillary-evo", label: "浑天仪", hint: "三环逐启天文仪" }),
        Object.freeze({ value: "astrolabe-evo", label: "星盘", hint: "黄道刻度与星宿照准仪" })
      ])
    }),
    Object.freeze({
      key: "motion",
      label: "动画效果",
      defaultValue: "full",
      options: Object.freeze([
        Object.freeze({ value: "full", label: "完整动画", hint: "默认 · 匀变速追赶 + 星尘渐亮" }),
        Object.freeze({ value: "fast", label: "快速动画", hint: "拨过 1/3 即切档 · ~70ms 快速吸附" }),
        Object.freeze({ value: "quick", label: "简洁动画", hint: "无过渡 · 直接跳档" })
      ])
    }),
    Object.freeze({
      key: "ticks",
      label: "已到达档位的刻度点",
      defaultValue: "highlight",
      options: Object.freeze([
        Object.freeze({ value: "highlight", label: "亮白显示", hint: "默认 · 已滑过档位高亮" }),
        Object.freeze({ value: "dim", label: "与未到达同色", hint: "所有刻度点保持柔和半透明" }),
        Object.freeze({ value: "hidden", label: "隐藏", hint: "不显示任何刻度点" })
      ])
    })
  ]);

  function schemaDefaults() {
    var out = { v: SETTINGS_VERSION };
    for (var i = 0; i < SETTINGS_SCHEMA.length; i += 1) {
      var item = SETTINGS_SCHEMA[i];
      out[item.key] = item.defaultValue;
    }
    return out;
  }

  function normalizeSettings(raw) {
    var base = schemaDefaults();
    if (!raw || typeof raw !== "object") return base;
    for (var i = 0; i < SETTINGS_SCHEMA.length; i += 1) {
      var item = SETTINGS_SCHEMA[i];
      var candidate = raw[item.key];
      var matched = false;
      for (var j = 0; j < item.options.length; j += 1) {
        if (item.options[j].value === candidate) {
          matched = true;
          break;
        }
      }
      if (matched) base[item.key] = candidate;
    }
    return base;
  }

  var memorySettingsByWindow = typeof WeakMap === "function" ? new WeakMap() : null;
  var storageFailedByWindow = typeof WeakMap === "function" ? new WeakMap() : null;
  var memoryNoticesByWindow = typeof WeakMap === "function" ? new WeakMap() : null;
  var fallbackMemorySettings = null;
  var fallbackStorageFailed = false;
  var fallbackMemoryNotices = null;

  function isWeakMapKey(obj) {
    return Boolean(obj && (typeof obj === "object" || typeof obj === "function"));
  }

  function readMemorySettings(w) {
    var saved = null;
    if (memorySettingsByWindow && isWeakMapKey(w)) {
      saved = memorySettingsByWindow.get(w) || null;
    } else {
      saved = fallbackMemorySettings;
    }
    return saved ? normalizeSettings(saved) : null;
  }

  function writeMemorySettings(w, next) {
    var copy = normalizeSettings(next);
    if (memorySettingsByWindow && isWeakMapKey(w)) {
      memorySettingsByWindow.set(w, copy);
    } else {
      fallbackMemorySettings = copy;
    }
  }

  function isStorageFallbackActive(w) {
    if (storageFailedByWindow && isWeakMapKey(w)) {
      return Boolean(storageFailedByWindow.get(w));
    }
    return fallbackStorageFailed;
  }

  function setStorageFallbackActive(w, failed) {
    if (storageFailedByWindow && isWeakMapKey(w)) {
      if (failed) storageFailedByWindow.set(w, true);
      else storageFailedByWindow.delete(w);
    } else {
      fallbackStorageFailed = Boolean(failed);
    }
  }

  function resolveStorage(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    try {
      if (w && w.localStorage) return w.localStorage;
    } catch (err) {
      // 沙箱或隐私上下文禁用 localStorage 时降级为按 window 隔离的内存模式
    }
    return null;
  }

  function readSettings(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    var store = resolveStorage(w);
    if (!store || isStorageFallbackActive(w)) {
      return readMemorySettings(w) || schemaDefaults();
    }
    try {
      var text = store.getItem(SETTINGS_KEY);
      if (!text) return schemaDefaults();
      return normalizeSettings(JSON.parse(text));
    } catch (err) {
      setStorageFallbackActive(w, true);
      return readMemorySettings(w) || schemaDefaults();
    }
  }

  function writeSettings(patch, win, options) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    var opts = options || {};
    var current = readSettings(w);
    var merged = Object.assign({}, current, patch || {});
    var next = normalizeSettings(merged);
    // 始终同步写入按 window 隔离的内存备份，避免沙箱/配额异常时丢失用户设置
    writeMemorySettings(w, next);
    var store = resolveStorage(w);
    if (store) {
      try {
        store.setItem(SETTINGS_KEY, JSON.stringify(next));
        setStorageFallbackActive(w, false);
      } catch (err) {
        // 写入受限时启用该 window 的内存兜底读取，确保后续 readSettings 返回最新配置
        setStorageFallbackActive(w, true);
      }
    } else {
      setStorageFallbackActive(w, true);
    }
    try {
      if (w && typeof w.dispatchEvent === "function" && typeof w.CustomEvent === "function") {
        var patchKeys = patch && typeof patch === "object" ? Object.keys(patch) : [];
        var detail = Object.assign({}, next, {
          __fromRemote: Boolean(opts.fromRemote),
          __isReset: Boolean(opts.isReset),
          __patchKeys: patchKeys
        });
        w.dispatchEvent(new w.CustomEvent(SETTINGS_EVENT, { detail: detail }));
      }
    } catch (err) {
      // 忽略无 CustomEvent 构造器的测试环境
    }
    return next;
  }

  function resetSettings(win, options) {
    return writeSettings(schemaDefaults(), win, Object.assign({}, options || {}, { isReset: true }));
  }

  function isLegacyStyleNoticeLocallyDismissed(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    if (memoryNoticesByWindow && isWeakMapKey(w)) {
      var mem = memoryNoticesByWindow.get(w);
      if (mem && mem.legacyGeminiStyleDismissed) return true;
    } else if (fallbackMemoryNotices && fallbackMemoryNotices.legacyGeminiStyleDismissed) {
      return true;
    }
    var store = resolveStorage(w);
    if (!store) return false;
    try {
      var raw = store.getItem(NOTICE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.legacyGeminiStyleDismissed);
    } catch (err) {
      return false;
    }
  }

  function markLegacyStyleNoticeLocallyDismissed(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    var next = { legacyGeminiStyleDismissed: true };
    if (memoryNoticesByWindow && isWeakMapKey(w)) {
      memoryNoticesByWindow.set(w, next);
    } else {
      fallbackMemoryNotices = next;
    }
    var store = resolveStorage(w);
    if (!store) return;
    try {
      var cur = {};
      var raw = store.getItem(NOTICE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") cur = parsed;
      }
      cur.legacyGeminiStyleDismissed = true;
      store.setItem(NOTICE_KEY, JSON.stringify(cur));
    } catch (err) {
      // 沙箱/配额受限时已写入按 window 隔离的内存兜底标记
    }
  }

  function shouldShowLegacyStyleNotice(remoteState, win) {
    if (!remoteState || typeof remoteState !== "object") return false;
    if (remoteState.__isFallbackDefault === true) return false;
    // 严格要求 Loader v7 明确下发 false：旧版 Loader v6 未携带该字段(undefined)时不弹，彻底杜绝跨端/随机端口反复弹窗
    if (remoteState.legacyStyleNoticeDismissed !== false) return false;
    if (remoteState.geminiStyle !== "codex") return false;
    if (isLegacyStyleNoticeLocallyDismissed(win)) return false;
    if (readSettings(win).geminiStyle !== "codex") return false;
    return true;
  }

  function onSettingsChange(listener, win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    if (!w || typeof w.addEventListener !== "function") return function () {};
    function handleCustom(ev) {
      listener(ev && ev.detail ? normalizeSettings(ev.detail) : readSettings(w));
    }
    function handleStorage(ev) {
      if (!ev || ev.key !== SETTINGS_KEY) return;
      listener(readSettings(w));
    }
    w.addEventListener(SETTINGS_EVENT, handleCustom);
    w.addEventListener("storage", handleStorage);
    return function () {
      w.removeEventListener(SETTINGS_EVENT, handleCustom);
      w.removeEventListener("storage", handleStorage);
    };
  }

  function prefersReducedMotion(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    try {
      if (w && typeof w.matchMedia === "function") {
        var mq = w.matchMedia("(prefers-reduced-motion: reduce)");
        if (mq && mq.matches) return true;
      }
    } catch (err) {
      // 忽略不支持 matchMedia 的环境
    }
    return false;
  }

  function motionMode(win, explicitSettings) {
    if (prefersReducedMotion(win)) return "quick";
    var s = explicitSettings ? normalizeSettings(explicitSettings) : readSettings(win);
    return s.motion || "full";
  }

  function motionParamsForMode(mode) {
    if (mode === "quick") return MOTION_REDUCED;
    if (mode === "fast") return MOTION_FAST;
    return MOTION;
  }

  // ── 诊断环形缓冲区 ──────────────────────────────────────────────────────────
  var TRACE_CAPACITY = 200;
  var traceRingBuffer = [];

  function tracePush(type, detail) {
    var entry = { t: Date.now(), type: String(type || "event") };
    if (detail && typeof detail === "object") {
      var keys = Object.keys(detail);
      for (var i = 0; i < keys.length; i += 1) {
        entry[keys[i]] = detail[keys[i]];
      }
    }
    traceRingBuffer.push(entry);
    if (traceRingBuffer.length > TRACE_CAPACITY) {
      traceRingBuffer.splice(0, traceRingBuffer.length - TRACE_CAPACITY);
    }
  }

  function dumpTrace(win) {
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    return {
      plugin: "antigravity-codex-effort-slider@" + PLUGIN_VERSION,
      time: new Date().toISOString(),
      ua: w && w.navigator ? w.navigator.userAgent : "node",
      settings: readSettings(w),
      events: traceRingBuffer.slice()
    };
  }

  function traceClear() {
    traceRingBuffer.length = 0;
  }

  // ── 数学、物理与刻度换算 ────────────────────────────────────────────────────
  function clamp01(value) {
    var num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    if (num >= 1) return 1;
    return num;
  }

  function clampAbs(value, limit) {
    var lim = Math.max(0, Number(limit) || 0);
    var num = Number(value) || 0;
    if (num > lim) return lim;
    if (num < -lim) return -lim;
    return num;
  }

  function pctFromIndex(index, count) {
    var n = Number(count) || 0;
    if (n <= 1) return 0;
    var idx = Math.max(0, Math.min(n - 1, Math.round(Number(index) || 0)));
    return idx / (n - 1);
  }

  function indexFromPct(pct, count) {
    var n = Number(count) || 0;
    if (n <= 1) return 0;
    var p = clamp01(pct);
    return Math.max(0, Math.min(n - 1, Math.round(p * (n - 1))));
  }

  /**
   * 迟滞棘轮分档器（Hysteresis Detent）：
   * - 向新档位方向推进过 1/3 格宽即刻触发跳档，保证「拖过边界立即切档」的轻快手感；
   * - 往回退则需要退过 2/3 格宽（留出 [1/3, 2/3] 迟滞带），防止手指停在边界附近时左右抖动。
   */
  function detentTargetIndex(currentIndex, ptrPct, count) {
    var n = Number(count) || 0;
    if (n <= 1) return 0;
    var p = clamp01(ptrPct);
    if (typeof currentIndex !== "number" || currentIndex < 0 || currentIndex >= n) {
      return indexFromPct(p, n);
    }
    var step = 1 / (n - 1);
    var forwardThreshold = 1 / 3;
    var idx = currentIndex;
    var curCenter = idx * step;
    if (p >= curCenter) {
      while (idx < n - 1 && p >= (idx + forwardThreshold) * step - 1e-9) {
        idx += 1;
      }
    } else {
      while (idx > 0 && p <= (idx - forwardThreshold) * step + 1e-9) {
        idx -= 1;
      }
    }
    return idx;
  }

  function knobOffsetOf(pct, radiusPx) {
    var p = clamp01(pct);
    var r = typeof radiusPx === "number" && Number.isFinite(radiusPx) ? radiusPx : KNOB_RADIUS;
    return "calc(" + r + "px + (100% - " + (r * 2) + "px) * " + p + ")";
  }

  function motionSettled(state, params) {
    if (!state) return true;
    var cfg = params || MOTION;
    var dist = Math.abs((Number(state.target) || 0) - (Number(state.x) || 0));
    var vel = Math.abs(Number(state.v) || 0);
    return dist <= cfg.snapEps && vel <= cfg.velEps;
  }

  /**
   * 连续物理步进器：基于刹车距离 v^2 / (2 * decel) 平滑追赶 target，无过冲回弹
   */
  function motionStep(state, dtSeconds, params) {
    if (!state) return;
    var cfg = params || MOTION;
    var dt = Number(dtSeconds);
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (dt > 0.05) dt = 0.05;

    var target = clamp01(state.target);
    var x = clamp01(state.x);
    var v = Number(state.v) || 0;
    var diff = target - x;
    var dist = Math.abs(diff);

    if (dist <= cfg.snapEps && Math.abs(v) <= cfg.velEps) {
      state.x = target;
      state.v = 0;
      state.a = 0;
      return;
    }

    var dir = diff >= 0 ? 1 : -1;
    var movingTowards = v * dir >= 0;
    var stopDist = (v * v) / (2 * cfg.decel);
    var a = 0;

    if (!movingTowards) {
      a = dir * cfg.accel;
    } else if (stopDist >= dist) {
      a = -dir * cfg.decel;
    } else {
      a = dir * cfg.accel;
    }

    var nextV = clampAbs(v + a * dt, cfg.maxSpeed);
    var nextX = x + nextV * dt;

    // 防止单步跨越目标造成振荡
    if ((target - x) * (target - nextX) <= 0 && Math.abs(nextV) <= cfg.maxSpeed) {
      state.x = target;
      state.v = 0;
      state.a = 0;
      return;
    }

    if (nextX <= 0) {
      state.x = 0;
      state.v = Math.max(0, nextV);
      state.a = a;
      return;
    }
    if (nextX >= 1) {
      state.x = 1;
      state.v = Math.min(0, nextV);
      state.a = a;
      return;
    }

    state.x = nextX;
    state.v = nextV;
    state.a = a;
  }

  function decayPointerSpeed(rawSpeed, idleSeconds) {
    var v = Number(rawSpeed) || 0;
    var idle = Number(idleSeconds) || 0;
    if (idle <= POINTER_STALE_S) return v;
    var decay = Math.exp(-(idle - POINTER_STALE_S) / POINTER_SPEED_TAU);
    var out = v * decay;
    return Math.abs(out) < 1e-4 ? 0 : out;
  }

  function releaseIndexFor(ptrPct, rawSpeed, idleSeconds, count) {
    var v = decayPointerSpeed(rawSpeed, idleSeconds);
    var projected = clamp01((Number(ptrPct) || 0) + v * RELEASE_PROJECT_S);
    return indexFromPct(projected, count);
  }

  // ── 22 颗黄金分割确定性星尘与色彩引擎（右向左横穿星空） ──────────────────────
  var PARTICLE_COUNT = 22;
  var STARFIELD_DURATION_MEAN = 1.5;
  var STARFIELD_DURATION_SPREAD = 0.08;
  var STARFIELD_MIN = 0.5;
  var GOLDEN_RATIO = 0.6180339887498949;
  var MAX_SPEED_FACTOR = 2;
  var REDUCED_MOTION_SLOWDOWN = 2.6;

  /** 确定性伪随机 [0,1)：不用 Math.random，每次渲染完全一致且可离线断言 */
  function starHash01(index, salt) {
    var value = ((index + 1) * (salt || 1) * 2654435761) % 4294967296;
    return ((value >>> 8) % 1000) / 1000;
  }

  /**
   * 22 颗星尘粒子（形态 = 3px 圆点；运动 = 从右向左连续横穿已填充轨道，不消失、不上下飘动）：
   * - 相位：黄金比低差异序列（任意前缀均匀铺开）
   * - 高度：与相位排名解耦的确定性哈希排列，且相位相邻两星高度至少差 MIN_HEIGHT_SLOTS 槽
   */
  var PARTICLES = (function buildParticles() {
    var count = PARTICLE_COUNT;
    var minSlots = MIN_HEIGHT_SLOTS;
    var out = [];
    var i;
    for (i = 0; i < count; i += 1) {
      var b = STARFIELD_MIN + (1 - STARFIELD_MIN) * starHash01(i, 61);
      out.push({
        id: i,
        y: 0,
        phase: ((i + 1) * GOLDEN_RATIO) % 1,
        threshold: i / count,
        brightness: Math.round(b * 1000) / 1000
      });
    }
    var byPhase = [];
    for (i = 0; i < count; i += 1) byPhase.push(i);
    byPhase.sort(function (a, b) {
      return out[a].phase - out[b].phase;
    });
    var slots = null;
    for (var salt = 71; salt < 4000 && slots === null; salt += 1) {
      var candidate = [];
      for (i = 0; i < count; i += 1) candidate.push(i);
      candidate.sort(function (a, b) {
        var ha = starHash01(a, salt);
        var hb = starHash01(b, salt);
        return ha === hb ? a - b : ha - hb;
      });
      var ok = true;
      for (var k = 1; k < count && ok; k += 1) {
        if (Math.abs(candidate[k] - candidate[k - 1]) < minSlots) ok = false;
      }
      if (ok) slots = candidate;
    }
    if (slots === null) {
      slots = [];
      for (i = 0; i < count; i += 1) slots.push((i * 5) % count);
    }
    for (var rank = 0; rank < count; rank += 1) {
      var yVal = 8 + (slots[rank] / (count - 1)) * 84;
      out[byPhase[rank]].y = Math.round(yVal * 100) / 100;
    }
    for (i = 0; i < count; i += 1) {
      Object.freeze(out[i]);
    }
    return Object.freeze(out);
  })();

  function isOffLevel(text) {
    if (text === null || text === undefined) return false;
    if (typeof text === "object") {
      return isOffLevel(text.id || text.name || text.effort || text.label || "");
    }
    var s = String(text).trim().toLowerCase();
    if (!s) return false;
    return (
      s === "off" ||
      s === "none" ||
      s === "disabled" ||
      s === "0" ||
      s === "关闭" ||
      s === "关" ||
      s === "不推理" ||
      s === "无"
    );
  }

  /* ── Claude Ultracode 像素点阵抖动引擎 ──────────────────────────────── */
  function hash01(a, b, c) {
    var h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 1274126177;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return ((h >>> 0) % 100000) / 100000;
  }

  function ditherAlphaAt(x, w, col, row) {
    var t = clamp01(x / Math.max(1, w));
    var ramp = 0.92 + 0.08 * t;
    var jitter = 0.25 + 0.75 * hash01(col, row, 7);
    return clamp01(ramp * jitter);
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  function valueNoise(col, row, timeSec, speed, seed) {
    var tt = timeSec * speed + hash01(col, row, seed) * 17;
    var step = Math.floor(tt);
    var f = tt - step;
    var e = f * f * (3 - 2 * f);
    var a = hash01(col, row, (step % 997) + seed * 11);
    var b = hash01(col, row, ((step + 1) % 997) + seed * 11);
    return a + (b - a) * e;
  }

  var mergeCache = null;
  var mergeCacheKey = "";
  function getMergeMap(cols, rows) {
    var key = cols + "x" + rows;
    if (mergeCache && mergeCacheKey === key) return mergeCache;
    var map = new Uint8Array(cols * rows);
    for (var r = 0; r < rows; r += 1) {
      for (var c = 0; c < cols; c += 1) {
        var i = r * cols + c;
        if (map[i]) continue;
        var h = hash01(c, r, 91);
        if (h < 0.02 && c + 1 < cols && r + 1 < rows && !map[i + 1] && !map[i + cols] && !map[i + cols + 1]) {
          map[i] = 1; map[i + 1] = 2; map[i + cols] = 2; map[i + cols + 1] = 2;
        } else if (h < 0.06 && c + 1 < cols && !map[i + 1]) {
          map[i] = 3; map[i + 1] = 2;
        } else if (h < 0.08 && r + 1 < rows && !map[i + cols]) {
          map[i] = 4; map[i + cols] = 2;
        }
      }
    }
    mergeCache = map;
    mergeCacheKey = key;
    return map;
  }

  function parseCssColorLuminance(colorStr) {
    if (!colorStr || typeof colorStr !== "string") return null;
    var parts = colorStr.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return null;
    if (parts.length > 3 && Number(parts[3]) < 0.5) return null;
    return (0.2126 * Number(parts[0]) + 0.7152 * Number(parts[1]) + 0.0722 * Number(parts[2])) / 255;
  }

  function surfaceIsDark(win, doc) {
    try {
      var d = doc || (typeof document !== "undefined" ? document : null);
      var w = win || (typeof window !== "undefined" ? window : globalRoot);
      if (!d || !w) return true;
      var fastDark = fastThemeAttrIsDark(d);
      if (fastDark !== null) return fastDark;

      if (typeof w.getComputedStyle === "function") {
        var bodyStyle = d.body ? w.getComputedStyle(d.body) : null;
        var bodyLum = parseCssColorLuminance(bodyStyle && bodyStyle.backgroundColor);
        if (bodyLum !== null) return bodyLum < 0.5;

        var rootStyle = d.documentElement ? w.getComputedStyle(d.documentElement) : null;
        var rootLum = parseCssColorLuminance(rootStyle && rootStyle.backgroundColor);
        if (rootLum !== null) return rootLum < 0.5;

        var scheme = String((rootStyle && rootStyle.colorScheme) || (bodyStyle && bodyStyle.colorScheme) || "").toLowerCase();
        if (scheme.indexOf("light") >= 0 && scheme.indexOf("dark") < 0) return false;
        if (scheme.indexOf("dark") >= 0 && scheme.indexOf("light") < 0) return true;

        var textLum = parseCssColorLuminance((bodyStyle && bodyStyle.color) || (rootStyle && rootStyle.color));
        if (textLum !== null) return textLum >= 0.5;
      }

      if (typeof w.matchMedia === "function") {
        var mqLight = w.matchMedia("(prefers-color-scheme: light)");
        if (mqLight && mqLight.matches) return false;
      }
      return true;
    } catch (err) {
      return true;
    }
  }

  /**
   * Claude 点阵绘制。intensity ∈ [0,1] 连续控制特效强度（中档约 0.35，最高档 1）：
   * - 底晕 wash 透明度按 intensity 缩放；
   * - 像素密度：按每格固定哈希做确定性稀疏剔除，intensity 越低保留越少（不会随帧闪烁）；
   * - 像素亮度：整体 alpha 乘以 (0.45 + 0.55 * intensity)。
   * intensity = 1 时三项系数均为 1，输出与旧版完全一致。
   */
  var CLAUDE_DARK_BASE_COLOR = "rgb(208,192,246)";
  var CLAUDE_DARK_HILITE_COLOR = "rgb(220, 204, 255)";
  var CLAUDE_LIGHT_HILITE_COLOR = "rgb(247, 243, 255)";
  var DITHER_LUT_MAX_COLS = 512;
  var DITHER_TWO_PI = Math.PI * 2;
  var ditherRowWaves = null;
  var ditherRowSpeed = null;
  var ditherRowPhase = null;
  var ditherRowWaves2 = null;
  var ditherRowSpeed2 = null;
  var ditherRowPhase2 = null;
  var ditherRowLutRows = 0;

  var ditherLutCols = 0;
  var ditherLutRows = 0;
  var ditherH101 = null;
  var ditherJitter = null;
  var ditherEdgeJit = null;
  var ditherP1Exp = null;
  var ditherP2Mul = null;
  var ditherH29 = null;
  var ditherW71Mul = null;
  var ditherW73Mul = null;
  var ditherH95 = null;
  var ditherH93 = null;
  var ditherPhase5 = null;
  var ditherPhase83 = null;
  var ditherNoiseStep5 = null;
  var ditherNoiseA5 = null;
  var ditherNoiseB5 = null;
  var ditherNoiseStep83 = null;
  var ditherNoiseA83 = null;
  var ditherNoiseB83 = null;

  var ditherWashCache = typeof WeakMap === "function" ? new WeakMap() : null;
  var ditherHiliteBuf = typeof Float64Array === "function" ? new Float64Array(512 * 5) : [];

  function ensureDitherRowLut(rows) {
    if (ditherRowLutRows === rows && ditherRowWaves) return;
    ditherRowWaves = new Float64Array(rows);
    ditherRowSpeed = new Float64Array(rows);
    ditherRowPhase = new Float64Array(rows);
    ditherRowWaves2 = new Float64Array(rows);
    ditherRowSpeed2 = new Float64Array(rows);
    ditherRowPhase2 = new Float64Array(rows);
    for (var r = 0; r < rows; r += 1) {
      var rw = 3 + Math.floor(hash01(0, r, 47) * 5);
      var rs = 5.0 + 10.0 * hash01(0, r, 43);
      var rw2 = 2 + Math.floor(hash01(0, r, 61) * 4);
      ditherRowWaves[r] = rw;
      ditherRowSpeed[r] = rs;
      ditherRowPhase[r] = hash01(0, r, 53) * DITHER_TWO_PI;
      ditherRowWaves2[r] = rw2;
      ditherRowSpeed2[r] = rs * (rw2 / rw);
      ditherRowPhase2[r] = hash01(0, r, 71) * DITHER_TWO_PI;
    }
    ditherRowLutRows = rows;
  }

  function ensureDitherCellLut(cols, rows) {
    var targetCols = cols > DITHER_LUT_MAX_COLS ? DITHER_LUT_MAX_COLS : cols;
    if (ditherH101 && ditherLutRows === rows && ditherLutCols >= targetCols) return;
    var allocCols = Math.min(DITHER_LUT_MAX_COLS, Math.max(targetCols, 128));
    var total = allocCols * rows;
    ditherH101 = new Float64Array(total);
    ditherJitter = new Float64Array(total);
    ditherEdgeJit = new Float64Array(total);
    ditherP1Exp = new Float64Array(total);
    ditherP2Mul = new Float64Array(total);
    ditherH29 = new Float64Array(total);
    ditherW71Mul = new Float64Array(total);
    ditherW73Mul = new Float64Array(total);
    ditherH95 = new Float64Array(total);
    ditherH93 = new Float64Array(total);
    ditherPhase5 = new Float64Array(total);
    ditherPhase83 = new Float64Array(total);
    ditherNoiseStep5 = new Float64Array(total);
    ditherNoiseA5 = new Float64Array(total);
    ditherNoiseB5 = new Float64Array(total);
    ditherNoiseStep83 = new Float64Array(total);
    ditherNoiseA83 = new Float64Array(total);
    ditherNoiseB83 = new Float64Array(total);
    for (var r = 0; r < rows; r += 1) {
      var rowOff = r * allocCols;
      for (var c = 0; c < allocCols; c += 1) {
        var idx = rowOff + c;
        ditherH101[idx] = hash01(c, r, 101);
        ditherJitter[idx] = 0.25 + 0.75 * hash01(c, r, 7);
        ditherEdgeJit[idx] = (hash01(c, r, 31) - 0.5) * 0.05;
        ditherP1Exp[idx] = 2.6 + 3.4 * hash01(c, r, 17);
        ditherP2Mul[idx] = 0.55 + 0.45 * hash01(c, r, 19);
        ditherH29[idx] = hash01(c, r, 29);
        ditherW71Mul[idx] = 0.55 + 0.45 * hash01(c, r, 71);
        ditherW73Mul[idx] = 0.55 + 0.45 * hash01(c, r, 73);
        ditherH95[idx] = hash01(c, r, 95);
        ditherH93[idx] = hash01(c, r, 93);
        ditherPhase5[idx] = hash01(c, r, 5) * 17;
        ditherPhase83[idx] = hash01(c, r, 83) * 17;
        ditherNoiseStep5[idx] = NaN;
        ditherNoiseStep83[idx] = NaN;
      }
    }
    ditherLutCols = allocCols;
    ditherLutRows = rows;
  }

  function ensureDitherHiliteCapacity(neededLen) {
    if (ditherHiliteBuf.length >= neededLen) return;
    if (typeof Float64Array === "function" && ditherHiliteBuf instanceof Float64Array) {
      var nextLen = ditherHiliteBuf.length;
      while (nextLen < neededLen) nextLen *= 2;
      var nextBuf = new Float64Array(nextLen);
      nextBuf.set(ditherHiliteBuf);
      ditherHiliteBuf = nextBuf;
    }
  }

  function getCachedDitherWash(ctx, w, dark, s1, s2) {
    var cached = ditherWashCache ? ditherWashCache.get(ctx) : null;
    if (cached && cached.w === w && cached.dark === dark && cached.s1 === s1 && cached.s2 === s2) {
      return cached.grad;
    }
    var wash = ctx.createLinearGradient(0, 0, w, 0);
    if (dark) {
      wash.addColorStop(0, "rgba(112, 78, 162, 0)");
      wash.addColorStop(s1, "rgba(112, 78, 162, 0)");
      wash.addColorStop(s2, "rgba(118, 84, 169, 0.3)");
      wash.addColorStop(1, "rgba(116, 84, 170, 0.75)");
    } else {
      wash.addColorStop(0, "rgba(142, 118, 192, 0)");
      wash.addColorStop(s1, "rgba(142, 118, 192, 0)");
      wash.addColorStop(s2, "rgba(142, 118, 192, 0.45)");
      wash.addColorStop(1, "rgba(142, 118, 192, 1)");
    }
    if (ditherWashCache) {
      ditherWashCache.set(ctx, { w: w, dark: dark, s1: s1, s2: s2, grad: wash });
    }
    return wash;
  }

  function paintDither(ctx, w, h, dark, progress, timeSec, intensity, skipClear) {
    if (!ctx) return;
    var strength = typeof intensity === "number" ? clamp01(intensity) : 1;
    if (!skipClear) {
      ctx.clearRect(0, 0, w, h);
    }
    if (strength <= 0 || w <= 0) return;
    // 密度阈值：strength=1 → 1.0（全保留）；strength=0.35 → ~0.51（约一半格子）
    var keepRatio = strength >= 1 ? 1 : 0.25 + 0.75 * strength;
    var alphaMul = 0.45 + 0.55 * strength;
    var k = 1 - progress;
    var s1 = Math.max(0, Math.min(1, k - 0.08));
    var s2 = Math.max(s1, Math.min(1, k + 0.18));
    var wash = getCachedDitherWash(ctx, w, Boolean(dark), s1, s2);
    ctx.globalAlpha = strength;
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    var rows = CLAUDE_ROWS;
    var cell = h / rows > 0 ? h / rows : CLAUDE_CELL;
    var cols = Math.ceil(w / cell);
    var safeW = Math.max(1, w);
    var front = 1 - progress;
    var hasFlash = progress < 0.999;

    ensureDitherRowLut(rows);
    ensureDitherCellLut(cols, rows);
    var lutCols = ditherLutCols;
    var lmap = dark ? null : getMergeMap(cols, rows);

    var hiliteCount = 0;
    var sizeDark = cell * 0.72;
    if (dark) {
      ctx.fillStyle = CLAUDE_DARK_BASE_COLOR;
    }

    for (var col = 0; col < cols; col += 1) {
      var x = col * cell;
      var t = clamp01(x / safeW);
      // edgeJit 下界为 -0.025，若 t < front - 0.025 则整列必被 front + edgeJit 裁剪
      if (t < front - 0.025) continue;
      if (!dark) {
        var lt = clamp01((t - 0.05) / 0.2);
        if (lt <= 0) continue;
      }
      var fade = clamp01((t - 0.02) / 0.48);
      var ramp = 0.92 + 0.08 * t;
      var inLut = col < lutCols;

      var visDark = 0;
      var spLight = 0;
      var brLight = 0;
      var bgLight = 0;
      var bbLight = 0;
      var densityLight = 0;
      var thresholdLight = 0;
      if (dark) {
        visDark = clamp01((t - 0.2) / 0.18);
      } else {
        spLight = 22 + 66 * t;
        brLight = 187 - 32 * t;
        bgLight = 184 - 46 * t;
        bbLight = 206 + 4 * t;
        densityLight = clamp01((t - 0.12) / 0.35);
        thresholdLight = 0.2 + 0.8 * densityLight;
      }

      for (var row = 0; row < rows; row += 1) {
        var lutIdx = inLut ? row * lutCols + col : -1;
        // 确定性稀疏：同一格在同一强度下始终同样保留/剔除，避免拖动时整片闪烁
        if (keepRatio < 1) {
          var h101Val = inLut ? ditherH101[lutIdx] : hash01(col, row, 101);
          if (h101Val > keepRatio) continue;
        }

        if (!dark) {
          var mv = lmap[row * cols + col];
          if (mv === 2) continue;
          var h95Val = inLut ? ditherH95[lutIdx] : hash01(col, row, 95);
          if (h95Val < 0.03) continue;
        }

        var jitterVal = inLut ? ditherJitter[lutIdx] : (0.25 + 0.75 * hash01(col, row, 7));
        var base = clamp01(ramp * jitterVal) * alphaMul;
        if (base < 0.05) continue;

        var edgeJit = inLut ? ditherEdgeJit[lutIdx] : (hash01(col, row, 31) - 0.5) * 0.05;
        if (t < front + edgeJit) continue;
        var appear = (0.35 + 0.65 * clamp01((t - front - edgeJit) / 0.04)) * (dark ? 1 : alphaMul);

        var rowWaves = ditherRowWaves[row];
        var rowSpeed = ditherRowSpeed[row];
        var rowPhase = ditherRowPhase[row];
        var rowWaves2 = ditherRowWaves2[row];
        var rowSpeed2 = ditherRowSpeed2[row];
        var rowPhase2 = ditherRowPhase2[row];

        if (!dark) {
          var flicker;
          if (inLut) {
            var tt83 = timeSec * 0.9 + ditherPhase83[lutIdx];
            var step83 = Math.floor(tt83);
            var f83 = tt83 - step83;
            var e83 = f83 * f83 * (3 - 2 * f83);
            var a83;
            var b83;
            if (ditherNoiseStep83[lutIdx] === step83) {
              a83 = ditherNoiseA83[lutIdx];
              b83 = ditherNoiseB83[lutIdx];
            } else {
              a83 = hash01(col, row, (step83 % 997) + 913);
              b83 = hash01(col, row, ((step83 + 1) % 997) + 913);
              ditherNoiseStep83[lutIdx] = step83;
              ditherNoiseA83[lutIdx] = a83;
              ditherNoiseB83[lutIdx] = b83;
            }
            flicker = a83 + (b83 - a83) * e83;
          } else {
            flicker = valueNoise(col, row, timeSec, 0.9, 83);
          }
          var presence = densityLight > 0.9 ? 1 : clamp01((thresholdLight - flicker) / 0.2);
          if (presence <= 0.01) continue;

          // 严格保留原始浮点运算顺序以防 % 1 边界舍入漂移
          var u1L = ((t * rowWaves * DITHER_TWO_PI + timeSec * rowSpeed + rowPhase) / DITHER_TWO_PI) % 1;
          if (u1L < 0) u1L += 1;
          var u2L = ((t * rowWaves2 * DITHER_TWO_PI + timeSec * rowSpeed2 + rowPhase2) / DITHER_TWO_PI) % 1;
          if (u2L < 0) u2L += 1;
          var p1ExpL = inLut ? ditherP1Exp[lutIdx] : (2.6 + 3.4 * hash01(col, row, 17));
          var p2MulL = inLut ? ditherP2Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 19));
          var pulseL = Math.max(Math.pow(1 - u1L, p1ExpL), Math.pow(1 - u2L, 3.4) * p2MulL) * 0.85;

          var wide = mv === 3 || mv === 1;
          var tall = mv === 4 || mv === 1;
          var y2 = row * cell;
          var u = inLut ? ditherH93[lutIdx] : hash01(col, row, 93);
          var off = (u - 0.42) * spLight;
          if (off > 0) off *= 1.1;
          var lr = brLight + off;
          var lg = bgLight + (off < 0 ? off : off * 1.05);
          var lb = bbLight + (off < 0 ? off : off * 0.65);
          lr = Math.max(124, Math.min(240, Math.round(lr + 12 * pulseL)));
          lg = Math.max(100, Math.min(232, Math.round(lg + 12 * pulseL)));
          lb = Math.max(180, Math.min(252, Math.round(lb + 8 * pulseL)));
          var lw = cell * (wide ? 2 : 1) * 0.88;
          var lh = cell * (tall ? 2 : 1) * 0.88;
          var h29L = inLut ? ditherH29[lutIdx] : hash01(col, row, 29);
          var lAlpha = clamp01(lt * appear * presence * (0.7 + 0.3 * (1 - flicker)) * (0.85 + 0.15 * h29L));
          ctx.globalAlpha = lAlpha;
          ctx.fillStyle = "rgb(" + lr + "," + lg + "," + lb + ")";
          fillRoundRect(ctx, x + 0.5, y2 + 0.5, lw, lh, 1);

          // 流光脉冲是点阵“流动”的唯一来源：亮度不随强度衰减（中档只靠点更少、底色更淡、速度更慢来区分）
          var w71L = inLut ? ditherW71Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 71));
          var whiteAmt = clamp01(pulseL * (0.35 + 0.65 * t)) * w71L;
          if (hasFlash) {
            var w73L = inLut ? ditherW73Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 73));
            var flash = clamp01(1 - (t - front) / 0.16) * w73L;
            whiteAmt = Math.max(whiteAmt, flash);
          }
          if (whiteAmt > 0.03) {
            var ins = lw * 0.14;
            var hOffL = hiliteCount * 5;
            ensureDitherHiliteCapacity(hOffL + 5);
            ditherHiliteBuf[hOffL] = x + 0.5 + ins;
            ditherHiliteBuf[hOffL + 1] = y2 + 0.5 + ins;
            ditherHiliteBuf[hOffL + 2] = lw - ins * 2;
            ditherHiliteBuf[hOffL + 3] = lh - ins * 2;
            // 除回 alphaMul，让高光核心亮度与 High 一致
            ditherHiliteBuf[hOffL + 4] = Math.min(1, (lAlpha / alphaMul) * (0.12 + 0.88 * whiteAmt));
            hiliteCount += 1;
          }
          continue;
        }

        var flick;
        if (inLut) {
          var tt5 = timeSec * 1.5 + ditherPhase5[lutIdx];
          var step5 = Math.floor(tt5);
          var f5 = tt5 - step5;
          var e5 = f5 * f5 * (3 - 2 * f5);
          var a5;
          var b5;
          if (ditherNoiseStep5[lutIdx] === step5) {
            a5 = ditherNoiseA5[lutIdx];
            b5 = ditherNoiseB5[lutIdx];
          } else {
            a5 = hash01(col, row, (step5 % 997) + 55);
            b5 = hash01(col, row, ((step5 + 1) % 997) + 55);
            ditherNoiseStep5[lutIdx] = step5;
            ditherNoiseA5[lutIdx] = a5;
            ditherNoiseB5[lutIdx] = b5;
          }
          flick = a5 + (b5 - a5) * e5;
        } else {
          flick = valueNoise(col, row, timeSec, 1.5, 5);
        }
        var gap = 0.6 + 0.4 * clamp01((flick - (1 - fade) * 0.5) / 0.3);
        var ghost = 0.06 * clamp01((flick - 0.5) / 0.5) * (1 - visDark);
        var baseAlpha = 0.04 + 0.96 * visDark + ghost;
        var h29D = inLut ? ditherH29[lutIdx] : hash01(col, row, 29);
        var gridAlpha = clamp01(base * baseAlpha * gap * appear * 1.15 * (0.9 + 0.1 * h29D));
        if (gridAlpha < 0.008) continue;

        var y = row * cell;
        ctx.globalAlpha = Math.min(1, gridAlpha * 0.55);
        fillRoundRect(ctx, x + 0.5, y + 0.5, sizeDark, sizeDark, 1.1);

        // 仅对实际可见的格子计算流光脉冲，避免被早退格白算 Math.pow
        var u1D = ((t * rowWaves * DITHER_TWO_PI + timeSec * rowSpeed + rowPhase) / DITHER_TWO_PI) % 1;
        if (u1D < 0) u1D += 1;
        var u2D = ((t * rowWaves2 * DITHER_TWO_PI + timeSec * rowSpeed2 + rowPhase2) / DITHER_TWO_PI) % 1;
        if (u2D < 0) u2D += 1;
        var p1ExpD = inLut ? ditherP1Exp[lutIdx] : (2.6 + 3.4 * hash01(col, row, 17));
        var p2MulD = inLut ? ditherP2Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 19));
        var pulseD = Math.max(Math.pow(1 - u1D, p1ExpD), Math.pow(1 - u2D, 3.4) * p2MulD) * 0.85;

        // 同浅色模式：流光亮度不随强度衰减
        var w71D = inLut ? ditherW71Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 71));
        var whiteAmtDark = clamp01(pulseD * (0.35 + 0.65 * t)) * w71D;
        if (hasFlash) {
          var w73D = inLut ? ditherW73Mul[lutIdx] : (0.55 + 0.45 * hash01(col, row, 73));
          var flashDark = clamp01(1 - (t - front) / 0.16) * w73D;
          whiteAmtDark = Math.max(whiteAmtDark, flashDark);
        }
        if (whiteAmtDark > 0.03) {
          var hOffD = hiliteCount * 5;
          ensureDitherHiliteCapacity(hOffD + 5);
          ditherHiliteBuf[hOffD] = x + 0.5;
          ditherHiliteBuf[hOffD + 1] = y + 0.5;
          ditherHiliteBuf[hOffD + 2] = sizeDark;
          ditherHiliteBuf[hOffD + 3] = sizeDark;
          ditherHiliteBuf[hOffD + 4] = Math.min(1, (gridAlpha / alphaMul) * (0.1 + 0.72 * whiteAmtDark));
          hiliteCount += 1;
        }
      }
    }

    // 单元互不重叠（暗色 0.72*cell，浅色 0.88/1.76*cell 且跳 mv===2），第二遍单次设置 fillStyle 批绘高光完全像素等价
    if (hiliteCount > 0) {
      ctx.fillStyle = dark ? CLAUDE_DARK_HILITE_COLOR : CLAUDE_LIGHT_HILITE_COLOR;
      for (var hi = 0; hi < hiliteCount; hi += 1) {
        var hBase = hi * 5;
        ctx.globalAlpha = ditherHiliteBuf[hBase + 4];
        fillRoundRect(
          ctx,
          ditherHiliteBuf[hBase],
          ditherHiliteBuf[hBase + 1],
          ditherHiliteBuf[hBase + 2],
          ditherHiliteBuf[hBase + 3],
          0.7
        );
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 根据档位列表自动推导能量起点与中点：
   * - 若首档为 Off（如 4 档 Off / Low / High / Max），则第 1 档 (Low) 为纯蓝无星尘起点：
   *   start = 1 / (count - 1), end = (start + 1) / 2
   * - 若首档不是 Off（如 Antigravity 的 3 档 Low / Medium / High），则第 0 档 (Low) 为纯蓝起点：
   *   start = 0, end = 0.5
   */
  function energyStopsFor(levels) {
    var list = Array.isArray(levels) ? levels : [];
    var n = list.length;
    if (n <= 1) return { start: 0, end: 0.5, hasOffFirst: false };
    var first = list[0];
    var firstLabel = first && typeof first === "object" ? (first.effort || first.label || first.id || "") : String(first || "");
    var hasOffFirst = isOffLevel(firstLabel);
    var start = hasOffFirst ? 1 / (n - 1) : 0;
    var end = (start + 1) / 2;
    return { start: start, end: end, hasOffFirst: hasOffFirst };
  }

  function energyForPct(pct, startOverride) {
    var p = clamp01(pct);
    var start = typeof startOverride === "number" && Number.isFinite(startOverride) ? clamp01(startOverride) : ENERGY_START;
    if (p <= start || start >= 1) return 0;
    return clamp01((p - start) / (1 - start));
  }

  /**
   * 位置 → 粒子横穿速率倍数：
   * Medium (energy=0.5) 对应 1×（约 3.0s 横穿），High/Max (energy=1.0) 对应 2×（约 1.5s 横穿），左端下限 0.35×
   */
  function speedFor(pct, startOverride) {
    var e = energyForPct(pct, startOverride);
    return Math.min(MAX_SPEED_FACTOR, Math.max(0.35, 2 * e));
  }

  /**
   * Claude 点阵特效强度（随位置连续变化，与 Codex 能量曲线同源）：
   * energy=0 (Low) → 0 无特效；energy=0.5 (Medium) → ≈0.35 少量点阵；energy=1 (High) → 1 全量。
   * 采用 e^1.5 曲线：低端起势柔和，靠近 High 时加速饱和。
   */
  function claudeIntensityFor(pct, startOverride) {
    var e = energyForPct(pct, startOverride);
    if (e <= 0) return 0;
    return Math.round(Math.pow(e, 1.5) * 1000) / 1000;
  }

  /**
   * Claude 点阵流动速度倍率（以 High = 1 为基准）：Medium = 0.5（慢一倍），下限 0.175。
   * 直接复用 Codex 的 speedFor（Medium 1× / High 2×）再除以 2 归一化。
   */
  function claudeSpeedFor(pct, startOverride) {
    return speedFor(pct, startOverride) / MAX_SPEED_FACTOR;
  }

  /** 位置 → 可见粒子数量（随能量从 0 渐增至 22 颗） */
  function particleCountFor(pct, startOverride) {
    return Math.round(energyForPct(pct, startOverride) * PARTICLES.length);
  }

  function starCountFor(pct, startOverride) {
    return particleCountFor(pct, startOverride);
  }

  /**
   * 第 index 颗粒子的亮度/大小系数（落在 [STARFIELD_MIN, 1]，越亮越大）：
   * - 单参数调用 starBrightnessFor(indexOrStar)：返回该星固有亮度 [0.5, 1]
   * - 双参数调用 starBrightnessFor(starOrIndex, energy)：当 energy 尚未达到该星出现序号时返回 0，已出现则返回固有亮度
   */
  function starBrightnessFor(starOrIndex, energy) {
    var idx = typeof starOrIndex === "number"
      ? starOrIndex
      : (starOrIndex && typeof starOrIndex.id === "number" ? starOrIndex.id : 0);
    var baseB = STARFIELD_MIN + (1 - STARFIELD_MIN) * starHash01(idx, 61);
    if (energy === undefined) {
      return Math.round(baseB * 1000) / 1000;
    }
    var e = clamp01(energy);
    var visibleCount = Math.round(e * PARTICLES.length);
    if (e <= 0 || idx >= visibleCount) return 0;
    return Math.round(baseB * 1000) / 1000;
  }

  /**
   * 第 index 颗粒子从右向左横穿轨道的时长（秒）：
   * 最高档约 1.5s、中档约 3.0s、低端约 8.6s，各星之间仅差 ±8% 防止追尾成团
   */
  function starDurationFor(starOrIndex, speedFactor) {
    var idx = typeof starOrIndex === "number"
      ? starOrIndex
      : (starOrIndex && typeof starOrIndex.id === "number" ? starOrIndex.id : 0);
    var speed = Math.min(
      MAX_SPEED_FACTOR,
      Math.max(0.35, typeof speedFactor === "number" && Number.isFinite(speedFactor) ? speedFactor : MAX_SPEED_FACTOR)
    );
    var spread = 1 - STARFIELD_DURATION_SPREAD + 2 * STARFIELD_DURATION_SPREAD * starHash01(idx, 29);
    return (STARFIELD_DURATION_MEAN * MAX_SPEED_FACTOR) / speed * spread;
  }

  /**
   * 第 index 颗粒子的负相位延迟（秒）：
   * 按黄金比低差异序列铺开，只与粒子序号与当前周期有关，与当前可见颗数无关
   */
  function starDelayFor(starOrIndex, duration) {
    var idx = typeof starOrIndex === "number"
      ? starOrIndex
      : (starOrIndex && typeof starOrIndex.id === "number" ? starOrIndex.id : 0);
    var particle = PARTICLES[idx];
    var phase = particle && typeof particle.phase === "number" ? particle.phase : 0;
    var dur = typeof duration === "number" && duration > 0 ? duration : starDurationFor(idx, MAX_SPEED_FACTOR);
    var jitter = starHash01(idx, 53) * 0.03;
    return -((phase + jitter) % 1) * dur;
  }

  /**
   * 星星层总不透明度：独立于星云层，保证中档 (energy=0.5) 也有 0.8 的清晰度，最高档为 1.0
   */
  function starLayerOpacityFor(energyOrPct, startOverride) {
    var e = typeof startOverride === "number" ? energyForPct(energyOrPct, startOverride) : clamp01(energyOrPct);
    if (e <= 0) return 0;
    return Math.round((0.6 + 0.4 * e) * 1000) / 1000;
  }

  function parseHexRgb(hex) {
    var clean = String(hex || "").replace(/^#/, "");
    var num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function mixHex(hexA, hexB, t) {
    var ratio = clamp01(t);
    var a = parseHexRgb(hexA);
    var b = parseHexRgb(hexB);
    var r = Math.round(a[0] + (b[0] - a[0]) * ratio);
    var g = Math.round(a[1] + (b[1] - a[1]) * ratio);
    var bl = Math.round(a[2] + (b[2] - a[2]) * ratio);
    return (
      "#" +
      ((1 << 24) | (r << 16) | (g << 8) | bl)
        .toString(16)
        .slice(1)
    );
  }

  /**
   * 填充区末端主色：
   * - pct <= start          : #4d93f8 (Codex 纯蓝)
   * - start < pct <= end    : #4d93f8 -> #9333ea (蓝紫过渡)
   * - end < pct <= 1        : #9333ea -> #4c1d95 (深紫星云)
   */
  function fillColorFor(pct, startOverride, endOverride, isClaude) {
    var p = clamp01(pct);
    var start = typeof startOverride === "number" && Number.isFinite(startOverride) ? startOverride : ENERGY_START;
    var end = typeof endOverride === "number" && Number.isFinite(endOverride) ? endOverride : ENERGY_END;
    if (isClaude) {
      if (p <= start + 1e-6) return "#71717a";
      if (p <= end + 1e-6) {
        var cspan1 = Math.max(1e-6, end - start);
        return mixHex("#71717a", "#a78bfa", (p - start) / cspan1);
      }
      var cspan2 = Math.max(1e-6, 1 - end);
      return mixHex("#a78bfa", "#704ea2", (p - end) / cspan2);
    }
    if (p <= start + 1e-6) return "#4d93f8";
    if (p <= end + 1e-6) {
      var span1 = Math.max(1e-6, end - start);
      return mixHex("#4d93f8", "#9333ea", (p - start) / span1);
    }
    var span2 = Math.max(1e-6, 1 - end);
    return mixHex("#9333ea", "#4c1d95", (p - end) / span2);
  }

  /**
   * 填充区线性渐变背景：
   * 让轨道左侧始终保留蓝色起点，随滑块向右推进依次展开蓝紫过渡与深紫星云
   */
  function fillBackgroundFor(pct, startOverride, endOverride, isClaude) {
    var p = clamp01(pct);
    var start = typeof startOverride === "number" && Number.isFinite(startOverride) ? startOverride : ENERGY_START;
    var end = typeof endOverride === "number" && Number.isFinite(endOverride) ? endOverride : ENERGY_END;
    if (isClaude) {
      if (p <= 0.05) return "rgba(142, 118, 192, 0.15)";
      // 末端颜色随位置连续插值（#71717a → #a78bfa → #704ea2），避免过中点时整条填充色突变
      return "linear-gradient(90deg, rgba(142, 118, 192, 0.25) 0%, " + fillColorFor(p, start, end, true) + " 100%)";
    }
    if (p <= start + 1e-6) return "#4d93f8";
    var endColor = fillColorFor(p, start, end, false);
    if (p <= end + 1e-6) {
      var stopBlue = start > 0 ? Math.round((start / p) * 100) : 0;
      if (stopBlue <= 0) {
        return "linear-gradient(90deg, #4d93f8 0%, " + endColor + " 100%)";
      }
      return "linear-gradient(90deg, #4d93f8 0%, #4d93f8 " + stopBlue + "%, " + endColor + " 100%)";
    }
    var stopStart = start > 0 ? Math.round((start / p) * 100) : 0;
    var stopMid = Math.round((end / p) * 100);
    if (stopStart <= 0) {
      return "linear-gradient(90deg, #4d93f8 0%, #9333ea " + stopMid + "%, " + endColor + " 100%)";
    }
    return (
      "linear-gradient(90deg, #4d93f8 0%, #4d93f8 " +
      stopStart +
      "%, #9333ea " +
      stopMid +
      "%, " +
      endColor +
      " 100%)"
    );
  }

  // ── Gemini V21「星穹」双色观星台渲染引擎（零无谓分配 · 脏检查 · 严格 [0, thumbX] 裁剪） ──
  var GEMINI_PALETTES = Object.freeze({
    velvet: Object.freeze({
      id: "velvet",
      unlitBg: "#22192e",
      unlitBgTop: "#261c34",
      unlitBgBot: "#1d1529",
      seatShadowRgb: "12, 8, 22",
      seatShadowAlpha: 0.34,
      skyStops: Object.freeze(["#120c22", "#261538", "#47254d", "#66415c"]),
      veilA: "196, 122, 176",
      veilB: "116, 98, 180",
      horizonRgb: "232, 192, 148",
      breathRgb: "240, 208, 226",
      upperRgb: "224, 148, 188",
      lowerRgb: "232, 198, 142",
      meteorCool: "206, 192, 232",
      castorRgb: "228, 166, 206",
      polluxRgb: "236, 202, 146",
      starFacetA: "#e4a4cc",
      starFacetB: "#c2b6e6",
      starRimGold: "#e4c28e",
      gateBgA: "#302246",
      gateBgB: "#181326",
      satRose: "#e89cc4",
      satGold: "#ecc98c",
      accentPrimary: "#d896bc",
      maxGlowColor: "rgba(242, 207, 148, 0.88)",
      tierColors3: Object.freeze(["#9290ba", "#ce93cf", "#f2cf94"]),
      tierColors4: Object.freeze(["#9290ba", "#ba8bd6", "#e096c6", "#f2cf94"])
    }),
    moonmist: Object.freeze({
      id: "moonmist",
      unlitBg: "#cec9e2",
      unlitBgTop: "#c8c3dd",
      unlitBgBot: "#d6d2e8",
      seatShadowRgb: "44, 38, 86",
      seatShadowAlpha: 0.20,
      skyStops: Object.freeze(["#181e3a", "#303462", "#534a82", "#78688c"]),
      veilA: "188, 164, 244",
      veilB: "144, 170, 238",
      horizonRgb: "242, 222, 178",
      breathRgb: "242, 236, 255",
      upperRgb: "220, 186, 246",
      lowerRgb: "240, 218, 166",
      meteorCool: "214, 224, 252",
      castorRgb: "224, 198, 252",
      polluxRgb: "244, 222, 172",
      starFacetA: "#dab8f4",
      starFacetB: "#bad4fa",
      starRimGold: "#eed6a4",
      gateBgA: "#46417c",
      gateBgB: "#2a2a54",
      satRose: "#e8b4ea",
      satGold: "#f2d99e",
      accentPrimary: "#c6a2ea",
      maxGlowColor: "rgba(166, 59, 184, 0.76)",
      tierColors3: Object.freeze(["#6b7da8", "#7a52ca", "#a33db8"]),
      tierColors4: Object.freeze(["#6b7da8", "#6f5fc4", "#8240cf", "#a63bb8"])
    })
  });

  var GEMINI_THUMB_SPECS = Object.freeze([
    Object.freeze({ id: "bridge-evo", padRatio: 15.5 / 32 }),
    Object.freeze({ id: "armillary-evo", padRatio: 16 / 32 }),
    Object.freeze({ id: "astrolabe-evo", padRatio: 16 / 32 })
  ]);

  var GEMINI_THUMB_MAP = Object.freeze({
    "bridge-evo": GEMINI_THUMB_SPECS[0],
    "armillary-evo": GEMINI_THUMB_SPECS[1],
    "astrolabe-evo": GEMINI_THUMB_SPECS[2]
  });

  var GEMINI_SCROLL_STARS = Object.freeze([
    Object.freeze({ id: 0, u: 0.11, fy: 0.30, r: 0.56, mag: 3, role: "cool" }),
    Object.freeze({ id: 1, u: 0.29, fy: 0.24, r: 0.68, mag: 2, role: "cool" }),
    Object.freeze({ id: 2, u: 0.51, fy: 0.31, r: 0.66, mag: 2, role: "cool" }),
    Object.freeze({ id: 3, u: 0.72, fy: 0.25, r: 1.02, mag: 1, role: "castor" }),
    Object.freeze({ id: 4, u: 0.14, fy: 0.72, r: 0.66, mag: 2, role: "cool" }),
    Object.freeze({ id: 5, u: 0.34, fy: 0.68, r: 0.58, mag: 3, role: "cool" }),
    Object.freeze({ id: 6, u: 0.54, fy: 0.63, r: 0.68, mag: 2, role: "cool" }),
    Object.freeze({ id: 7, u: 0.70, fy: 0.75, r: 0.56, mag: 3, role: "cool" }),
    Object.freeze({ id: 8, u: 0.83, fy: 0.62, r: 1.08, mag: 1, role: "pollux" }),
    Object.freeze({ id: 9, u: 0.42, fy: 0.47, r: 0.54, mag: 3, role: "cool" })
  ]);

  var GEMINI_SCROLL_EDGES = Object.freeze([
    Object.freeze([0, 1, "cool"]),
    Object.freeze([1, 2, "cool"]),
    Object.freeze([2, 3, "castor"]),
    Object.freeze([4, 5, "cool"]),
    Object.freeze([5, 6, "cool"]),
    Object.freeze([6, 8, "pollux"]),
    Object.freeze([6, 7, "cool"]),
    Object.freeze([7, 8, "pollux"]),
    Object.freeze([1, 9, "bridge"]),
    Object.freeze([9, 6, "bridge"]),
    Object.freeze([3, 8, "twin"])
  ]);

  var GEMINI_DEEP_FIELD_STARS = (function buildDeepFieldStars() {
    var arr = [];
    for (var i = 0; i < 54; i += 1) {
      var layer = i % 3;
      var u = ((i * 37 + 11) % 96) / 100 + 0.02;
      var v = ((i * 53 + 17) % 86) / 100 + 0.07;
      arr.push(Object.freeze({
        u: u,
        v: v,
        layer: layer,
        r: layer === 0 ? 0.34 : (layer === 1 ? 0.48 : 0.64),
        baseA: layer === 0 ? 0.14 : (layer === 1 ? 0.21 : 0.28),
        phase: i * 1.47,
        tint: i % 7 === 0 ? "lower" : (i % 4 === 0 ? "upper" : "cool"),
        isPin: layer === 2 && i % 5 === 0
      }));
    }
    return Object.freeze(arr);
  })();

  var GEMINI_HARMONIC_CACHE = {};
  function getGeminiHarmonicTicks(tierCount) {
    var n = Math.max(2, Number(tierCount) || 4);
    if (GEMINI_HARMONIC_CACHE[n]) return GEMINI_HARMONIC_CACHE[n];
    var segDivs;
    if (n === 3) {
      segDivs = [6, 14];
    } else if (n === 4) {
      segDivs = [4, 8, 14];
    } else {
      segDivs = [];
      for (var s = 0; s < n - 1; s += 1) {
        segDivs.push(Math.round(4 + (10 * s) / Math.max(1, n - 2)));
      }
    }
    var segCount = segDivs.length;
    var list = [];
    for (var seg = 0; seg < segCount; seg += 1) {
      var divs = segDivs[seg];
      var u0 = seg / segCount;
      var span = 1 / segCount;
      for (var j = 0; j < divs; j += 1) {
        var u = u0 + (j / divs) * span;
        var isMajor = j === 0;
        var isHalf = !isMajor && (j * 2 === divs);
        var isQuarter = !isMajor && !isHalf && (divs >= 8 && j % Math.max(2, Math.round(divs / 4)) === 0);
        var segNorm = segCount > 1 ? seg / (segCount - 1) : 1;
        list.push(Object.freeze({
          u: u,
          seg: seg,
          segNorm: segNorm,
          isMajor: isMajor,
          isHalf: isHalf,
          isQuarter: isQuarter,
          stationIdx: isMajor ? seg : -1
        }));
      }
    }
    list.push(Object.freeze({
      u: 1.0,
      seg: segCount - 1,
      segNorm: 1,
      isMajor: true,
      isHalf: false,
      isQuarter: false,
      stationIdx: segCount
    }));
    GEMINI_HARMONIC_CACHE[n] = Object.freeze(list);
    return GEMINI_HARMONIC_CACHE[n];
  }

  function buildRadialTickSpecs(cx, cy, rOuter, rInnerShort, rInnerLong, startDeg, endDeg, count, majorStep) {
    var out = [];
    for (var i = 0; i <= count; i += 1) {
      var deg = startDeg + ((endDeg - startDeg) * i) / count;
      var rad = (deg * Math.PI) / 180;
      var isMajor = i % majorStep === 0;
      var rIn = isMajor ? rInnerLong : rInnerShort;
      out.push(Object.freeze({
        x1: (cx + Math.cos(rad) * rOuter).toFixed(2),
        y1: (cy + Math.sin(rad) * rOuter).toFixed(2),
        x2: (cx + Math.cos(rad) * rIn).toFixed(2),
        y2: (cy + Math.sin(rad) * rIn).toFixed(2),
        sw: isMajor ? "0.68" : "0.45",
        op: isMajor ? "0.92" : "0.52"
      }));
    }
    return Object.freeze(out);
  }

  var GEMINI_ARMILLARY_TICKS = buildRadialTickSpecs(16, 16, 13.3, 12.1, 11.2, 0, 330, 11, 3);
  var GEMINI_ASTROLABE_TICKS = buildRadialTickSpecs(16, 16, 13.4, 12.1, 11.2, 0, 345, 23, 6);
  var GEMINI_SVG_NS = "http://www.w3.org/2000/svg";
  var geminiInstanceUidSeq = 0;

  function createSvgEl(doc, tag, attrs, children) {
    var hasNS = typeof doc.createElementNS === "function";
    var el = hasNS ? doc.createElementNS(GEMINI_SVG_NS, tag) : doc.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null) continue;
        if (k === "class" && !hasNS) {
          el.className = String(v);
        }
        el.setAttribute(k, String(v));
      }
    }
    if (children) {
      for (var c = 0; c < children.length; c += 1) {
        if (children[c]) el.appendChild(children[c]);
      }
    }
    return el;
  }

  function setAttrDirty(cache, key, el, attr, val) {
    if (!el || cache[key] === val) return;
    cache[key] = val;
    el.setAttribute(attr, val);
  }

  function setListAttrDirty(cache, key, list, attr, val) {
    if (!list || cache[key] === val) return;
    cache[key] = val;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i]) list[i].setAttribute(attr, val);
    }
  }

  /**
   * 以零 innerHTML 的纯 DOM API 构建单款 V21 高定珠宝按钮 SVG（100% 兼容 VS Code / Electron Trusted Types CSP），
   * 并返回带脏检查缓存的控制器，避免静止帧重复触发 SVG 样式重算。
   */
  function createGeminiThumbController(doc, kind, uid) {
    var normalizedKind = GEMINI_THUMB_MAP[kind] ? kind : "bridge-evo";
    var wrap = doc.createElement("div");
    wrap.className = "thumb-variant tv-" + normalizedKind + " is-active";
    wrap.setAttribute("data-ces-thumb-variant", normalizedKind);

    var attrCache = {};
    var appliedPaletteId = "";

    var stopFacetAs = [];
    var stopFacetBs = [];
    var stopRimGolds = [];
    var stopGateAs = [];
    var stopGateBs = [];
    var stopHaloBs = [];
    var satRoses = [];
    var satGolds = [];
    var spGoldRims = [];
    var spActives = [];
    var spCores = [];
    var spRing = null;

    var brRimL = null;
    var brRimR = null;
    var brWell = null;
    var brArchMains = null;
    var brRails = null;
    var brArchSubs = null;
    var brAura = null;
    var brAnchorLits = null;
    var brPupils = null;
    var brStarFacets = null;
    var brStarWrap = null;

    var bezelRim = null;
    var aeRing1 = null;
    var aeRing2 = null;
    var aeRing3 = null;

    var aseZodiac = null;
    var aseAlidade = null;
    var aseEcliptic = null;
    var aseConstellation = null;

    var svg = null;

    if (normalizedKind === "bridge-evo") {
      var brGateA1 = createSvgEl(doc, "stop", { "class": "stop-gate-a", offset: "0%", "stop-color": "#2a1e3e" });
      var brGateB1 = createSvgEl(doc, "stop", { "class": "stop-gate-b", offset: "50%", "stop-color": "#110f1e" });
      var brGateA2 = createSvgEl(doc, "stop", { "class": "stop-gate-a", offset: "100%", "stop-color": "#271c3a" });
      stopGateAs.push(brGateA1, brGateA2);
      stopGateBs.push(brGateB1);

      var brArcFA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "0%", "stop-color": "#e89cc4" });
      var brArcRG = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "50%", "stop-color": "#e4c28e" });
      var brArcFB = createSvgEl(doc, "stop", { "class": "stop-facet-b", offset: "100%", "stop-color": "#ecc98c" });
      stopFacetAs.push(brArcFA);
      stopRimGolds.push(brArcRG);
      stopFacetBs.push(brArcFB);

      var brHaloB = createSvgEl(doc, "stop", { "class": "stop-halo-b", offset: "52%", "stop-color": "#d896bc", "stop-opacity": "0.22" });
      stopHaloBs.push(brHaloB);

      var brFLA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "0%", "stop-color": "#e4a4cc" });
      var brFRB = createSvgEl(doc, "stop", { "class": "stop-facet-b", offset: "0%", "stop-color": "#c2b6e6" });
      stopFacetAs.push(brFLA);
      stopFacetBs.push(brFRB);

      var defsBr = createSvgEl(doc, "defs", null, [
        createSvgEl(doc, "linearGradient", { id: "brBody_" + uid, x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, [brGateA1, brGateB1, brGateA2]),
        createSvgEl(doc, "linearGradient", { id: "brArc_" + uid, x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, [brArcFA, brArcRG, brArcFB]),
        createSvgEl(doc, "radialGradient", { id: "brWell_" + uid, cx: "50%", cy: "50%", r: "50%" }, [
          createSvgEl(doc, "stop", { offset: "0%", "stop-color": "#fff4de", "stop-opacity": "0.46" }),
          brHaloB,
          createSvgEl(doc, "stop", { offset: "100%", "stop-color": "#110f1e", "stop-opacity": "0" })
        ]),
        createSvgEl(doc, "linearGradient", { id: "brFL_" + uid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
          brFLA,
          createSvgEl(doc, "stop", { offset: "100%", "stop-color": "#faf2fd" })
        ]),
        createSvgEl(doc, "linearGradient", { id: "brFR_" + uid, x1: "100%", y1: "0%", x2: "0%", y2: "100%" }, [
          brFRB,
          createSvgEl(doc, "stop", { offset: "100%", "stop-color": "#f8f2fa" })
        ])
      ]);

      brRimL = createSvgEl(doc, "path", { "class": "br-rim-l", d: "M2.4 -0.5 Q0.2 16 2.4 32.5", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.95", opacity: "0.45" });
      brRimR = createSvgEl(doc, "path", { "class": "br-rim-r", d: "M31.6 -0.5 Q33.8 16 31.6 32.5", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.85", opacity: "0.25" });
      brWell = createSvgEl(doc, "circle", { "class": "br-well", cx: "17", cy: "16", r: "10.8", fill: "url(#brWell_" + uid + ")", opacity: "0.1" });
      spRing = createSvgEl(doc, "circle", { "class": "sp-bloom-ring", cx: "17", cy: "16", r: "9.4", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.9" });

      var archMain1 = createSvgEl(doc, "path", { "class": "br-arch-main", d: "M8.8 3.6 Q13.2 16 8.8 28.4", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "1.0", "stroke-linecap": "round", "stroke-dasharray": "26", "stroke-dashoffset": "26" });
      var archMain2 = createSvgEl(doc, "path", { "class": "br-arch-main", d: "M25.2 3.6 Q20.8 16 25.2 28.4", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "1.0", "stroke-linecap": "round", "stroke-dasharray": "26", "stroke-dashoffset": "26" });
      brArchMains = [archMain1, archMain2];

      brRails = createSvgEl(doc, "g", { "class": "br-rails", opacity: "0" }, [
        createSvgEl(doc, "line", { x1: "7.2", y1: "3.4", x2: "26.8", y2: "3.4", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.52", opacity: "0.58" }),
        createSvgEl(doc, "line", { x1: "7.2", y1: "28.6", x2: "26.8", y2: "28.6", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.52", opacity: "0.58" })
      ]);

      var archSub1 = createSvgEl(doc, "path", { "class": "br-arch-sub", d: "M6.0 4.2 Q10.0 16 6.0 27.8", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.62", "stroke-linecap": "round", "stroke-dasharray": "26", "stroke-dashoffset": "26", opacity: "0" });
      var archSub2 = createSvgEl(doc, "path", { "class": "br-arch-sub", d: "M28.0 4.2 Q24.0 16 28.0 27.8", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.62", "stroke-linecap": "round", "stroke-dasharray": "26", "stroke-dashoffset": "26", opacity: "0" });
      brArchSubs = [archSub1, archSub2];

      var auraRose = createSvgEl(doc, "circle", { "class": "sat-rose", cx: "11.2", cy: "16", r: "0.68", fill: "#e89cc4" });
      var auraGold = createSvgEl(doc, "circle", { "class": "sat-gold", cx: "22.8", cy: "16", r: "0.68", fill: "#ecc98c" });
      satRoses.push(auraRose);
      satGolds.push(auraGold);
      brAura = createSvgEl(doc, "g", { "class": "br-aura", opacity: "0" }, [
        createSvgEl(doc, "circle", { cx: "17", cy: "16", r: "8.6", fill: "none", stroke: "url(#brArc_" + uid + ")", "stroke-width": "0.48", "stroke-dasharray": "1.3 2.1" }),
        auraRose,
        auraGold
      ]);

      var ancLitTop = createSvgEl(doc, "path", { "class": "br-anchor-lit sat-rose", d: "M17 0.9 L20.0 3.5 L17 6.1 L14.0 3.5 Z", fill: "#e89cc4", stroke: "#e4c28e", "stroke-width": "0.55", opacity: "0.18" });
      var ancLitBot = createSvgEl(doc, "path", { "class": "br-anchor-lit sat-gold", d: "M17 25.9 L20.0 28.5 L17 31.1 L14.0 28.5 Z", fill: "#ecc98c", stroke: "#e4c28e", "stroke-width": "0.55", opacity: "0.18" });
      satRoses.push(ancLitTop);
      satGolds.push(ancLitBot);
      brAnchorLits = [ancLitTop, ancLitBot];

      var pupTop = createSvgEl(doc, "circle", { "class": "br-pupils", cx: "17", cy: "3.5", r: "0.82", fill: "#fff7fc", opacity: "0" });
      var pupBot = createSvgEl(doc, "circle", { "class": "br-pupils", cx: "17", cy: "28.5", r: "0.82", fill: "#fffaf0", opacity: "0" });
      brPupils = [pupTop, pupBot];

      var brAnchors = createSvgEl(doc, "g", { "class": "br-anchors" }, [
        createSvgEl(doc, "path", { d: "M17 0.9 L20.0 3.5 L17 6.1 L14.0 3.5 Z", fill: "#231c36", stroke: "rgba(228,194,142,0.52)", "stroke-width": "0.52" }),
        ancLitTop,
        pupTop,
        createSvgEl(doc, "path", { d: "M17 25.9 L20.0 28.5 L17 31.1 L14.0 28.5 Z", fill: "#231c36", stroke: "rgba(228,194,142,0.52)", "stroke-width": "0.52" }),
        ancLitBot,
        pupBot
      ]);

      brStarFacets = createSvgEl(doc, "g", { "class": "br-star-facets", opacity: "0.15" }, [
        createSvgEl(doc, "path", { d: "M17 8.4 C17 12.8 13.8 16 9.4 16 C13.8 16 17 19.2 17 23.6 Z", fill: "url(#brFL_" + uid + ")" }),
        createSvgEl(doc, "path", { d: "M17 8.4 C17 12.8 20.2 16 24.6 16 C20.2 16 17 19.2 17 23.6 Z", fill: "url(#brFR_" + uid + ")" }),
        createSvgEl(doc, "line", { x1: "17", y1: "9.4", x2: "17", y2: "22.6", stroke: "rgba(255,255,255,0.52)", "stroke-width": "0.48" })
      ]);
      var brRimGoldPath = createSvgEl(doc, "path", { "class": "sp-gold-rim", d: "M17 8.4 C17 12.8 20.2 16 24.6 16 C20.2 16 17 19.2 17 23.6 C17 19.2 13.8 16 9.4 16 C13.8 16 17 12.8 17 8.4 Z", fill: "none", stroke: "#e4c28e", "stroke-width": "0.72", "stroke-linejoin": "round" });
      var brCore = createSvgEl(doc, "circle", { "class": "sp-core", cx: "17", cy: "16", r: "1.45", fill: "#fffaf2" });
      spGoldRims.push(brRimGoldPath);
      spCores.push(brCore);

      brStarWrap = createSvgEl(doc, "g", { "class": "br-star-wrap" }, [
        createSvgEl(doc, "path", { d: "M17 8.4 C17 12.8 20.2 16 24.6 16 C20.2 16 17 19.2 17 23.6 C17 19.2 13.8 16 9.4 16 C13.8 16 17 12.8 17 8.4 Z", fill: "#6b6784" }),
        brStarFacets,
        brRimGoldPath,
        brCore
      ]);

      svg = createSvgEl(doc, "svg", { viewBox: "0 0 34 32", "aria-hidden": "true" }, [
        defsBr,
        createSvgEl(doc, "path", { "class": "thumb-base-shell", d: "M2.2 -1 L31.8 -1 Q34.2 16 31.8 33 L2.2 33 Q-0.2 16 2.2 -1 Z", fill: "url(#brBody_" + uid + ")" }),
        brRimL,
        brRimR,
        brWell,
        spRing,
        archMain1,
        archMain2,
        brRails,
        archSub1,
        archSub2,
        brAura,
        brAnchors,
        brStarWrap
      ]);
    } else if (normalizedKind === "armillary-evo") {
      var aeGateA = createSvgEl(doc, "stop", { "class": "stop-gate-a", offset: "0%", "stop-color": "#2c2042" });
      var aeGateB = createSvgEl(doc, "stop", { "class": "stop-gate-b", offset: "100%", "stop-color": "#0e0c1a" });
      stopGateAs.push(aeGateA);
      stopGateBs.push(aeGateB);

      var aeBezFA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "0%", "stop-color": "#e4a4cc", "stop-opacity": "0.92" });
      var aeBezRG1 = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "46%", "stop-color": "#e4c28e", "stop-opacity": "0.82" });
      var aeBezRG2 = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "100%", "stop-color": "#e4c28e", "stop-opacity": "0.34" });
      stopFacetAs.push(aeBezFA);
      stopRimGolds.push(aeBezRG1, aeBezRG2);

      var aeGoldFA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "0%", "stop-color": "#e4a4cc" });
      var aeGoldRG = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "48%", "stop-color": "#e4c28e" });
      var aeGoldFB = createSvgEl(doc, "stop", { "class": "stop-facet-b", offset: "100%", "stop-color": "#c2b6e6" });
      stopFacetAs.push(aeGoldFA);
      stopRimGolds.push(aeGoldRG);
      stopFacetBs.push(aeGoldFB);

      var aeFLA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "0%", "stop-color": "#e4a4cc" });
      var aeFRG = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "0%", "stop-color": "#e4c28e" });
      stopFacetAs.push(aeFLA);
      stopRimGolds.push(aeFRG);

      var defsAe = createSvgEl(doc, "defs", null, [
        createSvgEl(doc, "radialGradient", { id: "aeCase_" + uid, cx: "34%", cy: "28%", r: "74%" }, [aeGateA, aeGateB]),
        createSvgEl(doc, "linearGradient", { id: "aeBezel_" + uid, x1: "0%", y1: "35%", x2: "100%", y2: "65%" }, [aeBezFA, aeBezRG1, aeBezRG2]),
        createSvgEl(doc, "linearGradient", { id: "aeGold_" + uid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [aeGoldFA, aeGoldRG, aeGoldFB]),
        createSvgEl(doc, "linearGradient", { id: "aeFL_" + uid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
          aeFLA,
          createSvgEl(doc, "stop", { offset: "100%", "stop-color": "#fff8f2" })
        ]),
        createSvgEl(doc, "linearGradient", { id: "aeFR_" + uid, x1: "100%", y1: "0%", x2: "0%", y2: "100%" }, [
          aeFRG,
          createSvgEl(doc, "stop", { offset: "100%", "stop-color": "#f8f2fa" })
        ])
      ]);

      bezelRim = createSvgEl(doc, "circle", { "class": "bezel-rim", cx: "16", cy: "16", r: "15.05", fill: "none", stroke: "url(#aeBezel_" + uid + ")", "stroke-width": "0.95" });
      var aeTicksChildren = [];
      for (var tIdx = 0; tIdx < GEMINI_ARMILLARY_TICKS.length; tIdx += 1) {
        var tk = GEMINI_ARMILLARY_TICKS[tIdx];
        aeTicksChildren.push(createSvgEl(doc, "line", { x1: tk.x1, y1: tk.y1, x2: tk.x2, y2: tk.y2, "stroke-width": tk.sw, opacity: tk.op }));
      }
      var aeTicksGroup = createSvgEl(doc, "g", { "class": "sp-gold-rim", stroke: "#e4c28e" }, aeTicksChildren);
      spGoldRims.push(aeTicksGroup);

      var aePoleRose = createSvgEl(doc, "circle", { "class": "sat-rose", cx: "16", cy: "3.4", r: "1.05", fill: "#e89cc4" });
      var aePoleGold = createSvgEl(doc, "circle", { "class": "sat-gold", cx: "16", cy: "28.6", r: "1.05", fill: "#ecc98c" });
      var aeR2Rose = createSvgEl(doc, "circle", { "class": "sat-rose", cx: "4.5", cy: "16", r: "1.0", fill: "#e89cc4" });
      var aeR3Gold = createSvgEl(doc, "circle", { "class": "sat-gold", cx: "16", cy: "4.5", r: "1.05", fill: "#ecc98c" });
      satRoses.push(aePoleRose, aeR2Rose);
      satGolds.push(aePoleGold, aeR3Gold);

      aeRing1 = createSvgEl(doc, "g", { "class": "ae-ring-1", opacity: "0.28" }, [
        createSvgEl(doc, "ellipse", { cx: "16", cy: "16", rx: "11.5", ry: "5.1", fill: "none", stroke: "url(#aeGold_" + uid + ")", "stroke-width": "0.92" }),
        createSvgEl(doc, "circle", { cx: "27.5", cy: "16", r: "0.92", fill: "#fff5e2" })
      ]);
      aeRing2 = createSvgEl(doc, "g", { "class": "ae-ring-2", opacity: "0" }, [
        createSvgEl(doc, "ellipse", { cx: "16", cy: "16", rx: "11.5", ry: "4.5", fill: "none", stroke: "url(#aeGold_" + uid + ")", "stroke-width": "0.76", "stroke-dasharray": "2.1 1.3" }),
        aeR2Rose
      ]);
      aeRing3 = createSvgEl(doc, "g", { "class": "ae-ring-3", opacity: "0" }, [
        createSvgEl(doc, "ellipse", { cx: "16", cy: "16", rx: "5.4", ry: "11.5", fill: "none", stroke: "#e4c28e", "stroke-width": "0.72" }),
        aeR3Gold
      ]);
      spRing = createSvgEl(doc, "circle", { "class": "sp-bloom-ring", cx: "16", cy: "16", r: "10.2", fill: "none", stroke: "url(#aeGold_" + uid + ")", "stroke-width": "0.95" });

      var aeActive = createSvgEl(doc, "g", { "class": "sp-active" }, [
        createSvgEl(doc, "path", { d: "M16 9.0 C16 12.9 12.9 16 9.0 16 C12.9 16 16 19.1 16 23.0 Z", fill: "url(#aeFL_" + uid + ")" }),
        createSvgEl(doc, "path", { d: "M16 9.0 C16 12.9 19.1 16 23.0 16 C19.1 16 16 19.1 16 23.0 Z", fill: "url(#aeFR_" + uid + ")" }),
        createSvgEl(doc, "line", { x1: "16", y1: "10.0", x2: "16", y2: "22.0", stroke: "rgba(255,255,255,0.46)", "stroke-width": "0.44" })
      ]);
      var aeStarRim = createSvgEl(doc, "path", { "class": "sp-gold-rim", d: "M16 9.0 C16 12.9 19.1 16 23.0 16 C19.1 16 16 19.1 16 23.0 C16 19.1 12.9 16 9.0 16 C12.9 16 16 12.9 16 9.0 Z", fill: "none", stroke: "#e4c28e", "stroke-width": "0.68", "stroke-linejoin": "round" });
      var aeCore = createSvgEl(doc, "circle", { "class": "sp-core", cx: "16", cy: "16", r: "1.35", fill: "#fffaf2" });
      spActives.push(aeActive);
      spGoldRims.push(aeStarRim);
      spCores.push(aeCore);

      svg = createSvgEl(doc, "svg", { viewBox: "0 0 32 32", "aria-hidden": "true" }, [
        defsAe,
        createSvgEl(doc, "circle", { "class": "thumb-base-shell", cx: "16", cy: "16", r: "15.35", fill: "url(#aeCase_" + uid + ")" }),
        bezelRim,
        createSvgEl(doc, "circle", { cx: "16", cy: "16", r: "13.5", fill: "rgba(7,8,16,0.58)", stroke: "rgba(228,194,142,0.50)", "stroke-width": "0.62" }),
        createSvgEl(doc, "path", { d: "M6.4 7.6 A13.0 13.0 0 0 1 25.6 7.6", fill: "none", stroke: "rgba(255,250,244,0.16)", "stroke-width": "0.52", "stroke-linecap": "round" }),
        aeTicksGroup,
        createSvgEl(doc, "line", { x1: "16", y1: "2.5", x2: "16", y2: "29.5", stroke: "rgba(228,194,142,0.34)", "stroke-width": "0.50" }),
        aePoleRose,
        aePoleGold,
        aeRing1,
        aeRing2,
        aeRing3,
        spRing,
        createSvgEl(doc, "g", null, [
          createSvgEl(doc, "path", { d: "M16 9.0 C16 12.9 19.1 16 23.0 16 C19.1 16 16 19.1 16 23.0 C16 19.1 12.9 16 9.0 16 C12.9 16 16 12.9 16 9.0 Z", fill: "#6b6784" }),
          aeActive,
          aeStarRim,
          aeCore
        ])
      ]);
    } else {
      var aseGateA = createSvgEl(doc, "stop", { "class": "stop-gate-a", offset: "0%", "stop-color": "#2c2042" });
      var aseGateB = createSvgEl(doc, "stop", { "class": "stop-gate-b", offset: "100%", "stop-color": "#0e0c1a" });
      stopGateAs.push(aseGateA);
      stopGateBs.push(aseGateB);

      var aseBezRG1 = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "0%", "stop-color": "#e4c28e", "stop-opacity": "0.94" });
      var aseBezFA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "50%", "stop-color": "#e4a4cc", "stop-opacity": "0.78" });
      var aseBezRG2 = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "100%", "stop-color": "#e4c28e", "stop-opacity": "0.34" });
      stopRimGolds.push(aseBezRG1, aseBezRG2);
      stopFacetAs.push(aseBezFA);

      var aseBrRG = createSvgEl(doc, "stop", { "class": "stop-rim-gold", offset: "0%", "stop-color": "#e4c28e" });
      var aseBrFA = createSvgEl(doc, "stop", { "class": "stop-facet-a", offset: "100%", "stop-color": "#e4a4cc" });
      stopRimGolds.push(aseBrRG);
      stopFacetAs.push(aseBrFA);

      var defsAse = createSvgEl(doc, "defs", null, [
        createSvgEl(doc, "radialGradient", { id: "aseCase_" + uid, cx: "34%", cy: "28%", r: "74%" }, [aseGateA, aseGateB]),
        createSvgEl(doc, "linearGradient", { id: "aseBezel_" + uid, x1: "0%", y1: "35%", x2: "100%", y2: "65%" }, [aseBezRG1, aseBezFA, aseBezRG2]),
        createSvgEl(doc, "linearGradient", { id: "aseBrass_" + uid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
          aseBrRG,
          createSvgEl(doc, "stop", { offset: "50%", "stop-color": "#fff6e6" }),
          aseBrFA
        ])
      ]);

      bezelRim = createSvgEl(doc, "circle", { "class": "bezel-rim", cx: "16", cy: "16", r: "15.05", fill: "none", stroke: "url(#aseBezel_" + uid + ")", "stroke-width": "0.95" });
      var aseTicksChildren = [];
      for (var dIdx = 0; dIdx < GEMINI_ASTROLABE_TICKS.length; dIdx += 1) {
        var dtk = GEMINI_ASTROLABE_TICKS[dIdx];
        aseTicksChildren.push(createSvgEl(doc, "line", { x1: dtk.x1, y1: dtk.y1, x2: dtk.x2, y2: dtk.y2, "stroke-width": dtk.sw, opacity: dtk.op }));
      }
      aseZodiac = createSvgEl(doc, "g", { "class": "ase-zodiac", stroke: "#e4c28e", opacity: "0.35" }, aseTicksChildren);
      aseAlidade = createSvgEl(doc, "g", { "class": "ase-alidade", opacity: "0.32" }, [
        createSvgEl(doc, "line", { x1: "4.0", y1: "16", x2: "28.0", y2: "16", stroke: "url(#aseBrass_" + uid + ")", "stroke-width": "0.78" }),
        createSvgEl(doc, "polygon", { points: "3.6,16 6.4,14.8 6.4,17.2", fill: "#e4c28e" }),
        createSvgEl(doc, "polygon", { points: "28.4,16 25.6,14.8 25.6,17.2", fill: "#e4c28e" })
      ]);
      aseEcliptic = createSvgEl(doc, "g", { "class": "ase-ecliptic", opacity: "0" }, [
        createSvgEl(doc, "circle", { cx: "18.0", cy: "14.7", r: "6.9", fill: "none", stroke: "url(#aseBrass_" + uid + ")", "stroke-width": "0.86" }),
        createSvgEl(doc, "circle", { cx: "16", cy: "16", r: "10.3", fill: "none", stroke: "rgba(228,164,204,0.40)", "stroke-width": "0.46", "stroke-dasharray": "1.5 1.8" })
      ]);

      var aseConRose = createSvgEl(doc, "circle", { "class": "sat-rose", cx: "21.1", cy: "10.5", r: "1.28", fill: "#e89cc4" });
      var aseConGold = createSvgEl(doc, "circle", { "class": "sat-gold", cx: "22.6", cy: "19.1", r: "1.28", fill: "#ecc98c" });
      satRoses.push(aseConRose);
      satGolds.push(aseConGold);
      aseConstellation = createSvgEl(doc, "g", { "class": "ase-constellation", opacity: "0" }, [
        createSvgEl(doc, "polyline", { points: "9.8,20.9 13.8,14.4 21.1,10.5 22.6,19.1 13.8,14.4", fill: "none", stroke: "#fff2dc", "stroke-width": "0.58", opacity: "0.80" }),
        aseConRose,
        aseConGold,
        createSvgEl(doc, "circle", { cx: "9.8", cy: "20.9", r: "0.90", fill: "#d6e2ff" })
      ]);
      spRing = createSvgEl(doc, "circle", { "class": "sp-bloom-ring", cx: "16", cy: "16", r: "10.2", fill: "none", stroke: "url(#aseBrass_" + uid + ")", "stroke-width": "0.95" });

      var aseActive = createSvgEl(doc, "path", { "class": "sp-active", d: "M16 9.5 C16 13.1 18.9 16 22.5 16 C18.9 16 16 18.9 16 22.5 C16 18.9 13.1 16 9.5 16 C13.1 16 16 13.1 16 9.5 Z", fill: "url(#aseBrass_" + uid + ")" });
      var aseStarRim = createSvgEl(doc, "path", { "class": "sp-gold-rim", d: "M16 9.5 C16 13.1 18.9 16 22.5 16 C18.9 16 16 18.9 16 22.5 C16 18.9 13.1 16 9.5 16 C13.1 16 16 13.1 16 9.5 Z", fill: "none", stroke: "#e4c28e", "stroke-width": "0.64" });
      var aseCore = createSvgEl(doc, "circle", { "class": "sp-core", cx: "16", cy: "16", r: "1.4", fill: "#121324", stroke: "#fff7e8", "stroke-width": "0.7" });
      spActives.push(aseActive);
      spGoldRims.push(aseStarRim);
      spCores.push(aseCore);

      svg = createSvgEl(doc, "svg", { viewBox: "0 0 32 32", "aria-hidden": "true" }, [
        defsAse,
        createSvgEl(doc, "circle", { "class": "thumb-base-shell", cx: "16", cy: "16", r: "15.35", fill: "url(#aseCase_" + uid + ")" }),
        bezelRim,
        createSvgEl(doc, "circle", { cx: "16", cy: "16", r: "13.55", fill: "rgba(7,8,16,0.62)", stroke: "rgba(228,194,142,0.56)", "stroke-width": "0.65" }),
        createSvgEl(doc, "path", { d: "M6.4 7.6 A13.0 13.0 0 0 1 25.6 7.6", fill: "none", stroke: "rgba(255,250,244,0.16)", "stroke-width": "0.52", "stroke-linecap": "round" }),
        createSvgEl(doc, "path", { d: "M7.4 10.8 Q16 7.0 24.6 10.8", fill: "none", stroke: "rgba(228,164,204,0.22)", "stroke-width": "0.44" }),
        createSvgEl(doc, "path", { d: "M7.4 21.2 Q16 25.0 24.6 21.2", fill: "none", stroke: "rgba(228,194,142,0.22)", "stroke-width": "0.44" }),
        aseZodiac,
        aseAlidade,
        aseEcliptic,
        aseConstellation,
        spRing,
        createSvgEl(doc, "g", null, [aseActive, aseStarRim, aseCore])
      ]);
    }

    wrap.appendChild(svg);

    function applyPalette(pal) {
      if (!pal || appliedPaletteId === pal.id) return;
      appliedPaletteId = pal.id;
      setListAttrDirty(attrCache, "pFA", stopFacetAs, "stop-color", pal.starFacetA);
      setListAttrDirty(attrCache, "pFB", stopFacetBs, "stop-color", pal.starFacetB);
      setListAttrDirty(attrCache, "pRG", stopRimGolds, "stop-color", pal.starRimGold);
      setListAttrDirty(attrCache, "pGA", stopGateAs, "stop-color", pal.gateBgA);
      setListAttrDirty(attrCache, "pGB", stopGateBs, "stop-color", pal.gateBgB);
      setListAttrDirty(attrCache, "pHB", stopHaloBs, "stop-color", pal.accentPrimary);
      setListAttrDirty(attrCache, "pSR", spGoldRims, "stroke", pal.starRimGold);
      setListAttrDirty(attrCache, "pRo", satRoses, "fill", pal.satRose);
      setListAttrDirty(attrCache, "pGo", satGolds, "fill", pal.satGold);
    }

    function applyMechanics(u, energy, tSec) {
      var centered = u - 0.5;
      if (normalizedKind === "bridge-evo") {
        var mainDraw = clamp01((u - 0.05) / 0.28);
        var subDraw = clamp01((u - 0.44) / 0.24);
        var auraA = clamp01((u - 0.78) / 0.20);
        var anchorA = 0.16 + clamp01((u - 0.20) / 0.45) * 0.84;
        var pupilA = clamp01((u - 0.48) / 0.20);
        var facetA = 0.14 + clamp01(u / 0.78) * 0.86;
        var starScale = (0.70 + u * 0.36).toFixed(3);
        var wellA = 0.06 + Math.pow(u, 1.15) * 0.94;

        setAttrDirty(attrCache, "brRL", brRimL, "opacity", (0.42 + u * 0.52).toFixed(3));
        setAttrDirty(attrCache, "brRR", brRimR, "opacity", (0.22 + u * 0.46).toFixed(3));
        setAttrDirty(attrCache, "brWl", brWell, "opacity", wellA.toFixed(3));
        setListAttrDirty(attrCache, "brMD", brArchMains, "stroke-dashoffset", ((1 - mainDraw) * 26).toFixed(2));
        setListAttrDirty(attrCache, "brMO", brArchMains, "opacity", (mainDraw > 0.02 ? 0.32 + mainDraw * 0.68 : 0).toFixed(3));
        setAttrDirty(attrCache, "brRa", brRails, "opacity", mainDraw.toFixed(3));
        setListAttrDirty(attrCache, "brSD", brArchSubs, "stroke-dashoffset", ((1 - subDraw) * 26).toFixed(2));
        setListAttrDirty(attrCache, "brSO", brArchSubs, "opacity", (subDraw * 0.76).toFixed(3));
        setAttrDirty(attrCache, "brAO", brAura, "opacity", auraA.toFixed(3));
        if (auraA > 0.001) {
          setAttrDirty(attrCache, "brAT", brAura, "transform", "rotate(" + (tSec * 10 * auraA).toFixed(2) + " 17 16)");
        }
        setListAttrDirty(attrCache, "brAL", brAnchorLits, "opacity", anchorA.toFixed(3));
        setListAttrDirty(attrCache, "brPu", brPupils, "opacity", pupilA.toFixed(3));
        setAttrDirty(attrCache, "brSF", brStarFacets, "opacity", facetA.toFixed(3));
        setAttrDirty(attrCache, "brSW", brStarWrap, "transform", "translate(17 16) scale(" + starScale + ") translate(-17 -16)");
      } else if (normalizedKind === "armillary-evo") {
        var r1A = 0.24 + clamp01(u / 0.34) * 0.76;
        var r2A = clamp01((u - 0.30) / 0.24);
        var r3A = clamp01((u - 0.62) / 0.24);
        setAttrDirty(attrCache, "bzRm", bezelRim, "opacity", (0.62 + u * 0.38).toFixed(3));
        setAttrDirty(attrCache, "ae1O", aeRing1, "opacity", r1A.toFixed(3));
        setAttrDirty(attrCache, "ae1T", aeRing1, "transform", "rotate(" + (-24 + centered * 64 + tSec * 10 * energy).toFixed(2) + " 16 16)");
        setAttrDirty(attrCache, "ae2O", aeRing2, "opacity", r2A.toFixed(3));
        if (r2A > 0.001) {
          setAttrDirty(attrCache, "ae2T", aeRing2, "transform", "rotate(" + (36 - centered * 76 - tSec * 14 * r2A).toFixed(2) + " 16 16)");
        }
        setAttrDirty(attrCache, "ae3O", aeRing3, "opacity", r3A.toFixed(3));
        if (r3A > 0.001) {
          setAttrDirty(attrCache, "ae3T", aeRing3, "transform", "rotate(" + (centered * 52 + tSec * 16 * r3A).toFixed(2) + " 16 16)");
        }
      } else {
        var aliA = 0.26 + clamp01(u / 0.30) * 0.74;
        var eclA = clamp01((u - 0.28) / 0.26);
        var conA = clamp01((u - 0.58) / 0.24);
        setAttrDirty(attrCache, "bzRm", bezelRim, "opacity", (0.62 + u * 0.38).toFixed(3));
        setAttrDirty(attrCache, "asZo", aseZodiac, "opacity", (0.30 + u * 0.70).toFixed(3));
        setAttrDirty(attrCache, "asAO", aseAlidade, "opacity", aliA.toFixed(3));
        setAttrDirty(attrCache, "asAT", aseAlidade, "transform", "rotate(" + (centered * 82).toFixed(2) + " 16 16)");
        setAttrDirty(attrCache, "asEO", aseEcliptic, "opacity", eclA.toFixed(3));
        if (eclA > 0.001) {
          setAttrDirty(attrCache, "asET", aseEcliptic, "transform", "rotate(" + (centered * -64).toFixed(2) + " 16 16)");
        }
        setAttrDirty(attrCache, "asCO", aseConstellation, "opacity", conA.toFixed(3));
      }

      if (spActives.length > 0) {
        setListAttrDirty(attrCache, "spAc", spActives, "opacity", (0.32 + u * 0.68).toFixed(3));
      }
      setListAttrDirty(attrCache, "spGR", spGoldRims, "stroke-opacity", (0.48 + u * 0.50).toFixed(3));
      setListAttrDirty(attrCache, "spCo", spCores, "opacity", (0.42 + u * 0.58).toFixed(3));
    }

    function triggerBloom(reduced) {
      if (reduced || !spRing || !spRing.classList) return;
      replayAnimationClasses(spRing, ["is-blooming"], {
        includeSubtree: false,
        animationNames: ["ces-g-star-halo"]
      });
    }

    return {
      kind: normalizedKind,
      el: wrap,
      svg: svg,
      bloomRing: spRing,
      applyPalette: applyPalette,
      applyMechanics: applyMechanics,
      triggerBloom: triggerBloom
    };
  }

  function getGeminiVisualEnergy(pos) {
    return 0.22 + clamp01(pos) * 0.78;
  }

  function getGeminiDesiredMeteorCount(energy) {
    return Math.round(1.0 + Math.pow(Math.max(0, energy), 1.65) * 18.0);
  }

  function getGeminiMeteorSpeedPx(energy) {
    return 14 + Math.pow(Math.max(0, energy), 1.32) * 78;
  }

  function resetGeminiRadiantMeteor(target, prewarm) {
    var m = target || {};
    var depth = Math.random();
    var radiantU = 0.72 + (Math.random() - 0.5) * 0.24;
    var spawnU = Math.min(0.98, Math.max(0.14, radiantU - Math.random() * 0.62 + 0.16));
    var angleDeg = 18.5 + (1 - spawnU) * 7.5 + (Math.random() - 0.5) * 3.6;
    var rad = (angleDeg * Math.PI) / 180;
    var travelPx = 52 + depth * 54 + Math.random() * 24;
    m.x0 = spawnU * 456;
    m.y0 = -5 + Math.random() * 19;
    m.ux = -Math.cos(rad);
    m.uy = Math.sin(rad);
    m.travelPx = travelPx;
    m.depth = depth;
    m.channel = depth > 0.58 ? "lower" : (depth > 0.30 ? "upper" : "cool");
    m.speedScale = 0.70 + depth * 0.52;
    m.tailBase = 17 + depth * 19;
    m.traveled = prewarm ? Math.random() * travelPx : -(Math.random() * 48);
    return m;
  }

  function resetGeminiLongMeteor(target) {
    var m = target || {};
    var angleDeg = 20.5 + Math.random() * 2.5;
    var rad = (angleDeg * Math.PI) / 180;
    m.x0 = 270 + Math.random() * 160;
    m.y0 = -4 + Math.random() * 12;
    m.ux = -Math.cos(rad);
    m.uy = Math.sin(rad);
    m.travelPx = 190 + Math.random() * 52;
    m.channel = Math.random() < 0.62 ? "lower" : "upper";
    m.traveled = 0;
    m.active = true;
    return m;
  }

  /**
   * 创建零每帧对象分配的 V21 轨道 Canvas 渲染器：
   * 预分配波包结构、10 星工作缓冲与静态/准静态渐变缓存，严格将星空与微游标裁剪在 [0, thumbX]。
   */
  function createGeminiRailRenderer() {
    var waveState = { active: false, waveX: -200, env: 0, progress: 1 };
    var scrollPts = new Array(GEMINI_SCROLL_STARS.length);
    for (var s = 0; s < GEMINI_SCROLL_STARS.length; s += 1) {
      var src = GEMINI_SCROLL_STARS[s];
      scrollPts[s] = {
        id: src.id,
        u: src.u,
        fy: src.fy,
        r: src.r,
        mag: src.mag,
        role: src.role,
        x: 0,
        y: 0,
        reveal: 0,
        wake: 0
      };
    }

    var cachedCtx = null;
    var unlitGrad = null;
    var unlitGradKey = "";
    var seatGrad = null;
    var seatGradKey = "";
    var skyBaseGrad = null;
    var skyBaseGradKey = "";
    var skyNebGrad = null;
    var skyNebGradKey = "";

    function computeBreathState(breathClock, thumbX) {
      var cycleDur = 6.2;
      var sweepDur = 4.8;
      var localT = breathClock % cycleDur;
      if (localT >= sweepDur) {
        waveState.active = false;
        waveState.waveX = -200;
        waveState.env = 0;
        waveState.progress = 1;
        return waveState;
      }
      var rawP = localT / sweepDur;
      var p = rawP < 0.5
        ? 2 * rawP * rawP * 0.35 + rawP * 0.65
        : 1 - Math.pow(-2 * rawP + 2, 2) * 0.18 + (rawP - 1) * 0.64;
      var clampedP = clamp01(p);
      waveState.active = true;
      waveState.waveX = thumbX - clampedP * (thumbX + 34);
      waveState.env = Math.sin(rawP * Math.PI);
      waveState.progress = rawP;
      return waveState;
    }

    function sampleWake(x, sigma) {
      if (!waveState.active || waveState.env <= 0.01) return 0;
      var dx = x - waveState.waveX;
      return Math.exp(-(dx * dx) / (2 * sigma * sigma)) * waveState.env;
    }

    var rgbStyleCache = {};
    var unitHaloGradCache = {};

    function getRgbStyle(rgbStr) {
      var cached = rgbStyleCache[rgbStr];
      if (!cached) {
        cached = "rgb(" + rgbStr + ")";
        rgbStyleCache[rgbStr] = cached;
      }
      return cached;
    }

    function getUnitHaloGrad(ctx, rgbStr) {
      var grad = unitHaloGradCache[rgbStr];
      if (!grad) {
        grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        grad.addColorStop(0, "rgba(" + rgbStr + ", 0.42)");
        grad.addColorStop(0.5, "rgba(" + rgbStr + ", 0.11)");
        grad.addColorStop(1, "rgba(" + rgbStr + ", 0)");
        unitHaloGradCache[rgbStr] = grad;
      }
      return grad;
    }

    function drawPinStar(ctx, x, y, r, rgbStr, alpha, glintScale) {
      if (alpha <= 0.012 || typeof ctx.createRadialGradient !== "function") return;
      var haloR = r * (3.1 + glintScale * 1.8);
      if (
        typeof ctx.save === "function" &&
        typeof ctx.restore === "function" &&
        typeof ctx.translate === "function" &&
        typeof ctx.scale === "function"
      ) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(haloR, haloR);
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = getUnitHaloGrad(ctx, rgbStr);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        var halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
        halo.addColorStop(0, "rgba(" + rgbStr + ", " + (alpha * 0.42).toFixed(3) + ")");
        halo.addColorStop(0.5, "rgba(" + rgbStr + ", " + (alpha * 0.11).toFixed(3) + ")");
        halo.addColorStop(1, "rgba(" + rgbStr + ", 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (glintScale > 0.14 && typeof ctx.stroke === "function") {
        var arm = r * (2.5 + glintScale * 2.5);
        var gH = ctx.createLinearGradient(x - arm, y, x + arm, y);
        gH.addColorStop(0, "rgba(" + rgbStr + ", 0)");
        gH.addColorStop(0.5, "rgba(255, 252, 255, " + (alpha * 0.72).toFixed(3) + ")");
        gH.addColorStop(1, "rgba(" + rgbStr + ", 0)");
        ctx.strokeStyle = gH;
        ctx.lineWidth = 0.42;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.stroke();

        var gV = ctx.createLinearGradient(x, y - arm, x, y + arm);
        gV.addColorStop(0, "rgba(" + rgbStr + ", 0)");
        gV.addColorStop(0.5, "rgba(255, 252, 255, " + (alpha * 0.72).toFixed(3) + ")");
        gV.addColorStop(1, "rgba(" + rgbStr + ", 0)");
        ctx.strokeStyle = gV;
        ctx.beginPath();
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }

      ctx.globalAlpha = Math.min(1, alpha * 1.08);
      ctx.fillStyle = "#fffdfa";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function renderFrame(params) {
      var ctx = params.ctx;
      if (!ctx || typeof ctx.fillRect !== "function") return;
      if (cachedCtx !== ctx) {
        cachedCtx = ctx;
        unlitGradKey = "";
        seatGradKey = "";
        skyBaseGradKey = "";
        skyNebGradKey = "";
        unitHaloGradCache = {};
      }

      var cssW = params.cssW;
      var cssH = params.cssH;
      var dpr = params.dpr;
      var pos = params.pos;
      var energy = params.energy;
      var tSec = params.tSec;
      var pal = params.pal;
      var pad = params.pad;
      var thumbX = params.thumbX;
      var tierCount = params.tierCount;
      var stationPulses = params.stationPulses;
      var railMeteors = params.railMeteors;
      var longMeteor = params.longMeteor;
      var tickMode = params.tickMode;

      computeBreathState(params.breathClock, thumbX);

      var hasSave = typeof ctx.save === "function" && typeof ctx.restore === "function";
      if (hasSave) ctx.save();
      if (typeof ctx.scale === "function" && dpr !== 1) ctx.scale(dpr, dpr);
      if (typeof ctx.clearRect === "function") ctx.clearRect(0, 0, cssW, cssH);

      // 1. 宿主融合磨砂玻璃底槽（[thumbX, cssW] 保持绝对纯净）
      var uKey = pal.id + "|" + cssH;
      if (unlitGradKey !== uKey && typeof ctx.createLinearGradient === "function") {
        unlitGradKey = uKey;
        unlitGrad = ctx.createLinearGradient(0, 0, 0, cssH);
        unlitGrad.addColorStop(0, pal.unlitBgTop || pal.unlitBg);
        unlitGrad.addColorStop(1, pal.unlitBgBot || pal.unlitBg);
      }
      ctx.fillStyle = unlitGrad || pal.unlitBg;
      ctx.fillRect(0, 0, cssW, cssH);

      // 2. 按钮右缘嵌入式微接触阴影
      var seatStart = Math.max(0, thumbX + pad * 0.45);
      var seatSpan = Math.max(12, cssH * 0.65);
      if (seatStart < cssW && typeof ctx.createLinearGradient === "function") {
        var qSeatStart = Math.round(seatStart * 2) / 2;
        var qSeatSpan = Math.round(seatSpan * 2) / 2;
        var sKey = pal.id + "|" + qSeatStart + "|" + qSeatSpan;
        if (seatGradKey !== sKey) {
          seatGradKey = sKey;
          seatGrad = ctx.createLinearGradient(qSeatStart, 0, qSeatStart + qSeatSpan, 0);
          seatGrad.addColorStop(0, "rgba(" + pal.seatShadowRgb + ", " + pal.seatShadowAlpha.toFixed(3) + ")");
          seatGrad.addColorStop(0.45, "rgba(" + pal.seatShadowRgb + ", " + (pal.seatShadowAlpha * 0.34).toFixed(3) + ")");
          seatGrad.addColorStop(1, "rgba(" + pal.seatShadowRgb + ", 0)");
        }
        ctx.fillStyle = seatGrad;
        ctx.fillRect(qSeatStart, 0, qSeatSpan, cssH);
      }

      // 若左侧无有效星空露出或缺少路径 API，直接完成静态底槽绘制返回
      var clipW = Math.max(0, Math.min(cssW, thumbX));
      if (pos <= 0.001 || clipW <= 0.5 || typeof ctx.beginPath !== "function" || typeof ctx.arc !== "function") {
        if (hasSave) ctx.restore();
        return;
      }

      if (hasSave) ctx.save();
      if (typeof ctx.rect === "function" && typeof ctx.clip === "function") {
        ctx.beginPath();
        ctx.rect(0, 0, clipW, cssH);
        ctx.clip();
      }

      // 3. 三层景深视差深空与 54 颗星尘
      var gradRight = Math.max(64, Math.round(thumbX));
      var bKey = pal.id + "|" + gradRight;
      if (skyBaseGradKey !== bKey) {
        skyBaseGradKey = bKey;
        skyBaseGrad = ctx.createLinearGradient(0, 0, gradRight, 0);
        skyBaseGrad.addColorStop(0, pal.skyStops[0]);
        skyBaseGrad.addColorStop(0.38, pal.skyStops[1]);
        skyBaseGrad.addColorStop(0.74, pal.skyStops[2]);
        skyBaseGrad.addColorStop(1, pal.skyStops[3]);
      }
      ctx.globalAlpha = 0.58 + energy * 0.42;
      ctx.fillStyle = skyBaseGrad;
      ctx.fillRect(0, 0, clipW, cssH);
      ctx.globalAlpha = 1;

      if (typeof ctx.createRadialGradient === "function") {
        var qPos = Math.round(pos * 100);
        var qEng = Math.round(energy * 100);
        var nKey = pal.id + "|" + cssW + "|" + cssH + "|" + qPos + "|" + qEng;
        if (skyNebGradKey !== nKey) {
          skyNebGradKey = nKey;
          var nebShift = (pos - 0.5) * -14;
          skyNebGrad = ctx.createRadialGradient(
            cssW * 0.48 + nebShift,
            cssH * 0.45,
            0,
            cssW * 0.48 + nebShift,
            cssH * 0.45,
            cssW * 0.46
          );
          skyNebGrad.addColorStop(0, "rgba(" + pal.veilA + ", " + (0.11 + energy * 0.08).toFixed(3) + ")");
          skyNebGrad.addColorStop(0.6, "rgba(" + pal.veilB + ", " + (0.05 + energy * 0.04).toFixed(3) + ")");
          skyNebGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        }
        ctx.fillStyle = skyNebGrad;
        ctx.fillRect(0, 0, clipW, cssH);
      }

      var shift0 = (pos - 0.5) * -5;
      var shift1 = (pos - 0.5) * -13;
      var shift2 = (pos - 0.5) * -24;
      var energyMul = 0.45 + energy * 0.55;
      for (var d = 0; d < GEMINI_DEEP_FIELD_STARS.length; d += 1) {
        var st = GEMINI_DEEP_FIELD_STARS[d];
        var shift = st.layer === 0 ? shift0 : (st.layer === 1 ? shift1 : shift2);
        var sx = (st.u * cssW + shift) % cssW;
        if (sx < 0) sx += cssW;
        if (sx > clipW + 4) continue;
        var sy = st.v * cssH;
        var wake = sampleWake(sx, 38);
        var twinkle = 0.82 + 0.18 * Math.sin(tSec * (0.7 + st.layer * 0.35) + st.phase);
        var sa = (st.baseA * twinkle + wake * (0.15 + st.layer * 0.09)) * energyMul;
        var sRgb = st.tint === "lower" ? pal.lowerRgb : (st.tint === "upper" ? pal.upperRgb : pal.meteorCool);
        if (st.isPin) {
          drawPinStar(ctx, sx, sy, st.r, sRgb, sa, wake * 0.55);
        } else {
          ctx.globalAlpha = Math.min(0.95, sa);
          ctx.fillStyle = getRgbStyle(sRgb);
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 4. 6.2s 向左拂星微呼吸波
      if (waveState.active && waveState.env > 0.01 && thumbX >= 18) {
        var baseInt = (0.024 + energy * 0.088) * waveState.env;
        var bandHalf = 36 + energy * 15;
        var wx = waveState.waveX;
        var bg = ctx.createLinearGradient(wx - bandHalf, 0, wx + bandHalf, cssH * 0.35);
        bg.addColorStop(0, "rgba(" + pal.breathRgb + ", 0)");
        bg.addColorStop(0.36, "rgba(" + pal.upperRgb + ", " + (baseInt * 0.58).toFixed(3) + ")");
        bg.addColorStop(0.54, "rgba(" + pal.breathRgb + ", " + baseInt.toFixed(3) + ")");
        bg.addColorStop(0.76, "rgba(" + pal.horizonRgb + ", " + (baseInt * 0.52).toFixed(3) + ")");
        bg.addColorStop(1, "rgba(" + pal.horizonRgb + ", 0)");
        ctx.fillStyle = bg;
        ctx.fillRect(Math.max(0, wx - bandHalf), 0, bandHalf * 2, cssH);

        if (typeof ctx.stroke === "function") {
          var rx0 = Math.max(6, wx - bandHalf * 0.9);
          var rx1 = Math.min(thumbX, wx + bandHalf * 0.9);
          if (rx1 - rx0 >= 4) {
            ctx.lineWidth = 0.68;
            ctx.lineCap = "round";
            var rgTop = ctx.createLinearGradient(rx0, 1.15, rx1, 1.15);
            rgTop.addColorStop(0, "rgba(" + pal.upperRgb + ", 0)");
            rgTop.addColorStop(0.5, "rgba(" + pal.upperRgb + ", " + (baseInt * 1.8).toFixed(3) + ")");
            rgTop.addColorStop(1, "rgba(" + pal.upperRgb + ", 0)");
            ctx.strokeStyle = rgTop;
            ctx.beginPath();
            ctx.moveTo(rx0, 1.15);
            ctx.lineTo(rx1, 1.15);
            ctx.stroke();

            var botY = cssH - 1.15;
            var rgBot = ctx.createLinearGradient(rx0, botY, rx1, botY);
            rgBot.addColorStop(0, "rgba(" + pal.lowerRgb + ", 0)");
            rgBot.addColorStop(0.5, "rgba(" + pal.lowerRgb + ", " + (baseInt * 1.8).toFixed(3) + ")");
            rgBot.addColorStop(1, "rgba(" + pal.lowerRgb + ", 0)");
            ctx.strokeStyle = rgBot;
            ctx.beginPath();
            ctx.moveTo(rx0, botY);
            ctx.lineTo(rx1, botY);
            ctx.stroke();
          }
        }
      }

      // 5. 北河二扇面细流星与高能长流星
      if (railMeteors && typeof ctx.stroke === "function") {
        var scaleX = cssW / 456;
        var scaleY = cssH / 32;
        var speedNorm = Math.min(1, (getGeminiMeteorSpeedPx(energy) - 14) / 78);
        ctx.lineCap = "round";
        for (var mIdx = 0; mIdx < railMeteors.length; mIdx += 1) {
          var m = railMeteors[mIdx];
          if (m.traveled <= 0 || m.traveled >= m.travelPx) continue;
          var mp = m.traveled / m.travelPx;
          var mEnv = Math.sin(mp * Math.PI);
          var hx = m.x0 * scaleX + m.ux * m.traveled;
          var tailLen = m.tailBase * (0.65 + speedNorm * 0.55) * (0.45 + 0.55 * mEnv);
          var tx = hx - m.ux * tailLen;
          if (Math.min(hx, tx) > clipW + 2) continue;
          var hy = m.y0 * scaleY + m.uy * m.traveled;
          var ty = hy - m.uy * tailLen;
          var ma = (0.22 + m.depth * 0.42 + energy * 0.14) * mEnv;
          var mRgb = m.channel === "lower" ? pal.lowerRgb : (m.channel === "upper" ? pal.upperRgb : pal.meteorCool);
          var mg = ctx.createLinearGradient(hx, hy, tx, ty);
          mg.addColorStop(0, "rgba(255, 251, 246, " + Math.min(1, ma * 1.05).toFixed(3) + ")");
          mg.addColorStop(0.25, "rgba(" + mRgb + ", " + (ma * 0.72).toFixed(3) + ")");
          mg.addColorStop(1, "rgba(" + mRgb + ", 0)");
          ctx.strokeStyle = mg;
          ctx.lineWidth = 0.50 + m.depth * 0.38;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          ctx.fillStyle = "rgba(255, 253, 249, " + Math.min(1, ma * 1.12).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(hx, hy, 0.54 + m.depth * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }

        if (longMeteor && longMeteor.active) {
          var lmp = longMeteor.traveled / longMeteor.travelPx;
          if (lmp > 0 && lmp < 1) {
            var lmEnv = Math.sin(lmp * Math.PI);
            var lhx = longMeteor.x0 * scaleX + longMeteor.ux * longMeteor.traveled;
            var lTail = 60 * (0.45 + 0.55 * lmEnv);
            var ltx = lhx - longMeteor.ux * lTail;
            if (Math.min(lhx, ltx) <= clipW + 2) {
              var lhy = longMeteor.y0 * scaleY + longMeteor.uy * longMeteor.traveled;
              var lty = lhy - longMeteor.uy * lTail;
              var lRgb = longMeteor.channel === "lower" ? pal.lowerRgb : pal.upperRgb;
              var lGrad = ctx.createLinearGradient(lhx, lhy, ltx, lty);
              lGrad.addColorStop(0, "rgba(255, 252, 246, " + (0.88 * lmEnv).toFixed(3) + ")");
              lGrad.addColorStop(0.26, "rgba(" + lRgb + ", " + (0.62 * lmEnv).toFixed(3) + ")");
              lGrad.addColorStop(1, "rgba(" + lRgb + ", 0)");
              ctx.strokeStyle = lGrad;
              ctx.lineWidth = 0.94;
              ctx.beginPath();
              ctx.moveTo(lhx, lhy);
              ctx.lineTo(ltx, lty);
              ctx.stroke();

              ctx.fillStyle = "rgba(255, 253, 248, " + (0.92 * lmEnv).toFixed(3) + ")";
              ctx.beginPath();
              ctx.arc(lhx, lhy, 1.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 6. 10 星固定双子星卷（预分配缓冲，零每帧数组/对象创建）
      var trackW = Math.max(10, cssW - pad * 2);
      var gentleY = Math.sin(tSec * 0.62) * 0.55;
      for (var pIdx = 0; pIdx < scrollPts.length; pIdx += 1) {
        var pt = scrollPts[pIdx];
        pt.x = pad + pt.u * trackW;
        pt.y = cssH * pt.fy + gentleY * (pt.mag === 1 ? 1.0 : 0.55);
        pt.reveal = clamp01((thumbX - pt.x - 3) / 22);
        pt.wake = pt.reveal > 0.01 ? sampleWake(pt.x, 38) : 0;
      }

      if (typeof ctx.stroke === "function") {
        var hasLineDash = typeof ctx.setLineDash === "function";
        var isDashed = false;
        var maxLineX = thumbX - 4;
        for (var eIdx = 0; eIdx < GEMINI_SCROLL_EDGES.length; eIdx += 1) {
          var edge = GEMINI_SCROLL_EDGES[eIdx];
          var pa = scrollPts[edge[0]];
          var pb = scrollPts[edge[1]];
          var kind = edge[2];
          if (pa.reveal <= 0.02 && pb.reveal <= 0.02) continue;
          var leftP = pa.x <= pb.x ? pa : pb;
          var rightP = pa.x <= pb.x ? pb : pa;
          if (leftP.reveal <= 0.02) continue;
          var edx = rightP.x - leftP.x;
          var edy = rightP.y - leftP.y;
          var dist = Math.hypot(edx, edy);
          if (dist < 6) continue;
          var eux = edx / dist;
          var euy = edy / dist;
          var gapL = leftP.mag === 1 ? 3.1 : 1.9;
          var gapR = rightP.mag === 1 ? 3.1 : 1.9;
          var esx = leftP.x + eux * gapL;
          if (esx >= maxLineX) continue;
          var esy = leftP.y + euy * gapL;
          var fullEx = rightP.x - eux * gapR;
          var fullEy = rightP.y - euy * gapR;
          var segFrac = fullEx > esx ? clamp01((maxLineX - esx) / (fullEx - esx)) : 1;
          var eex = esx + (fullEx - esx) * segFrac;
          var eey = esy + (fullEy - esy) * segFrac;

          var edgeWake = Math.max(leftP.wake, rightP.wake);
          var vis = leftP.reveal * (0.55 + 0.45 * rightP.reveal);
          var tierBoost = 0.72 + energy * 0.38;
          var baseEA = (kind === "twin" ? 0.17 : (kind === "bridge" ? 0.10 : 0.12)) * vis * tierBoost;
          var eAlpha = baseEA + edgeWake * 0.24 * vis;
          var eRgb = kind === "castor"
            ? pal.castorRgb
            : (kind === "pollux" ? pal.polluxRgb : (kind === "twin" ? pal.horizonRgb : pal.meteorCool));

          var elg = ctx.createLinearGradient(esx, esy, eex, eey);
          elg.addColorStop(0, "rgba(" + eRgb + ", " + (eAlpha * 0.5).toFixed(3) + ")");
          elg.addColorStop(0.55, "rgba(" + eRgb + ", " + eAlpha.toFixed(3) + ")");
          elg.addColorStop(1, "rgba(" + eRgb + ", " + (eAlpha * (segFrac < 0.99 ? 0.05 : 0.5)).toFixed(3) + ")");
          ctx.strokeStyle = elg;
          ctx.lineWidth = 0.36 + edgeWake * 0.20;
          if (hasLineDash) {
            if (kind === "twin" && !isDashed) {
              ctx.setLineDash([1.5, 2.2]);
              isDashed = true;
            } else if (kind !== "twin" && isDashed) {
              ctx.setLineDash([]);
              isDashed = false;
            }
          }
          ctx.beginPath();
          ctx.moveTo(esx, esy);
          ctx.lineTo(eex, eey);
          ctx.stroke();
        }
        if (hasLineDash && isDashed) ctx.setLineDash([]);
      }

      for (var spIdx = 0; spIdx < scrollPts.length; spIdx += 1) {
        var sp = scrollPts[spIdx];
        if (sp.reveal <= 0.02) continue;
        var spRgb = sp.role === "castor" ? pal.castorRgb : (sp.role === "pollux" ? pal.polluxRgb : pal.meteorCool);
        var restA = (sp.mag === 1 ? 0.38 : (sp.mag === 2 ? 0.25 : 0.19)) * (0.76 + energy * 0.32);
        var spAlpha = (restA + sp.wake * 0.48) * sp.reveal;
        if (sp.mag === 1 && typeof ctx.stroke === "function") {
          ctx.strokeStyle = "rgba(" + spRgb + ", " + ((0.10 + sp.wake * 0.24) * sp.reveal).toFixed(3) + ")";
          ctx.lineWidth = 0.36;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.7 + sp.wake * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawPinStar(ctx, sp.x, sp.y, sp.r, spRgb, spAlpha, sp.mag === 1 ? (0.28 + sp.wake * 0.70) : sp.wake * 0.32);
      }

      // 7. 压低微游标尺与菱形节点针（仅在 [0, thumbX] 内，同时尊重 ticks 隐藏/柔和设置）
      if (tickMode !== "hidden" && tierCount > 1 && typeof ctx.stroke === "function") {
        var hScale = cssH / 32;
        var ticks = getGeminiHarmonicTicks(tierCount);
        var sigma = (28 + energy * 12) * Math.min(1, cssW / 300 + 0.25);
        var isDimMode = tickMode === "dim";
        ctx.lineCap = "round";

        for (var k = 0; k < ticks.length; k += 1) {
          var htk = ticks[k];
          var txPos = pad + htk.u * trackW;
          if (txPos > thumbX - 1) continue;
          var emerge = clamp01((thumbX - txPos + 8) / 20);
          var invEm = 1 - emerge;
          var easeGrow = 1 - invEm * invEm * invEm;
          var tdx = txPos - thumbX;
          var tWave = isDimMode ? 0 : Math.exp(-(tdx * tdx) / (2 * sigma * sigma));
          var tWake = isDimMode ? 0 : sampleWake(txPos, 32) * 0.14;
          var pulse = (!isDimMode && htk.isMajor && stationPulses) ? (stationPulses[htk.stationIdx] || 0) : 0;

          var segBase = 1.05 + htk.segNorm * 1.15;
          var hierarchy = htk.isMajor ? 1.32 : (htk.isHalf ? 1.12 : (htk.isQuarter ? 0.94 : 0.74));
          var botLen = (segBase * hierarchy + tWave * (0.42 + energy * 0.45) + pulse * 0.7) * easeGrow * hScale;
          var topLen = (0.95 + htk.segNorm * 0.48 + (htk.isMajor ? 0.42 : 0) + tWave * 0.35) * easeGrow * hScale;
          var ta = (0.16 + htk.segNorm * 0.26 + (htk.isMajor ? 0.20 : (htk.isHalf ? 0.10 : 0)) + tWave * 0.38 + tWake + pulse * 0.28) * easeGrow;
          if (isDimMode) ta *= 0.72;

          var tierBotRgb = htk.u < 0.28 ? pal.meteorCool : (htk.u < 0.62 ? pal.upperRgb : pal.lowerRgb);
          var tierTopRgb = htk.u < 0.28 ? pal.meteorCool : (htk.u < 0.62 ? pal.upperRgb : (htk.u > 0.80 ? pal.lowerRgb : pal.upperRgb));
          var botRgb = tWave > 0.62 ? "255, 246, 234" : tierBotRgb;
          var topRgb = tWave > 0.62 ? "255, 246, 234" : tierTopRgb;

          ctx.lineWidth = (htk.isMajor ? 0.72 : (htk.isHalf ? 0.56 : 0.44)) + tWave * 0.16;
          ctx.globalAlpha = Math.min(0.92, ta);
          ctx.strokeStyle = getRgbStyle(botRgb);
          ctx.beginPath();
          ctx.moveTo(txPos, cssH - 0.5);
          ctx.lineTo(txPos, cssH - 0.5 - botLen);
          ctx.stroke();

          if (htk.isMajor || htk.isHalf) {
            ctx.lineWidth = htk.isMajor ? 0.62 : 0.44;
            ctx.globalAlpha = Math.min(0.72, ta * 0.68);
            ctx.strokeStyle = getRgbStyle(topRgb);
            ctx.beginPath();
            ctx.moveTo(txPos, 0.5);
            ctx.lineTo(txPos, 0.5 + topLen);
            ctx.stroke();
          }

          if (htk.isMajor && htk.stationIdx > 0 && htk.stationIdx < tierCount - 1) {
            var normSt = tierCount > 1 ? htk.stationIdx / (tierCount - 1) : 1;
            var pinBaseA = (0.42 + normSt * 0.34) * (isDimMode ? 0.65 : 1);
            if (pulse > 0.02) {
              ctx.globalAlpha = 1;
              var pGrad = ctx.createLinearGradient(txPos, 0, txPos, cssH);
              pGrad.addColorStop(0, "rgba(" + pal.lowerRgb + ", " + (pulse * 0.52).toFixed(3) + ")");
              pGrad.addColorStop(0.5, "rgba(255, 248, 234, " + (pulse * 0.30).toFixed(3) + ")");
              pGrad.addColorStop(1, "rgba(" + pal.lowerRgb + ", " + (pulse * 0.58).toFixed(3) + ")");
              ctx.strokeStyle = pGrad;
              ctx.lineWidth = 0.65 + pulse * 0.45;
              ctx.beginPath();
              ctx.moveTo(txPos, 0);
              ctx.lineTo(txPos, cssH);
              ctx.stroke();
            }
            var dSize = (0.82 + normSt * 0.26) * hScale;
            var pinCy = cssH - 2.35 * hScale;
            ctx.globalAlpha = Math.min(0.95, pinBaseA + pulse * 0.42);
            ctx.fillStyle = getRgbStyle(pal.lowerRgb);
            ctx.beginPath();
            ctx.moveTo(txPos, pinCy - dSize);
            ctx.lineTo(txPos + dSize * 0.85, pinCy);
            ctx.lineTo(txPos, pinCy + dSize);
            ctx.lineTo(txPos - dSize * 0.85, pinCy);
            if (typeof ctx.closePath === "function") ctx.closePath();
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      if (hasSave) {
        ctx.restore();
        ctx.restore();
      }
    }

    return {
      renderFrame: renderFrame,
      destroy: function () {
        cachedCtx = null;
        unlitGrad = null;
        seatGrad = null;
        skyBaseGrad = null;
        skyNebGrad = null;
        unitHaloGradCache = {};
      }
    };
  }

  /**
   * 档位文字着色：
   * - 单档位锁定模型或 Off 档位保持官方默认灰（返回 ""）
   * - Gemini 星穹风格 (themeOrOptions === "gemini")：
   *   暗色暮玫绒 (#9290ba → #ba8bd6 → #e096c6 → #f2cf94；3 档 #9290ba → #ce93cf → #f2cf94)
   *   亮色月雾 (#6b7da8 → #6f5fc4 → #8240cf → #a63bb8；3 档 #6b7da8 → #7a52ca → #a33db8)
   * - Codex 风格：首档蓝 #4d93f8、中档蓝紫 #6c78f7、高档亮紫 #8b5cf6
   * - Claude 风格：首档暖灰/柔紫 #94a3b8、中档紫罗兰 #a78bfa、高档亮淡紫 #c4b5fd
   */
  function valueColorFor(label, index, count, isMax, hasOffFirst, isClaude, themeOrOptions, isDark) {
    if (isOffLevel(label)) return "";
    var n = Number(count) || 0;
    if (n <= 1) return "";
    var explicitTheme = typeof themeOrOptions === "string"
      ? themeOrOptions
      : (themeOrOptions && typeof themeOrOptions === "object" ? themeOrOptions.theme : "");
    if (!isClaude && explicitTheme === "gemini") {
      var darkHost = typeof isDark === "boolean"
        ? isDark
        : (themeOrOptions && typeof themeOrOptions === "object" && typeof themeOrOptions.isDark === "boolean"
          ? themeOrOptions.isDark
          : true);
      var pal = darkHost ? GEMINI_PALETTES.velvet : GEMINI_PALETTES.moonmist;
      var gIdx = typeof index === "number" && index >= 0 ? index : 0;
      var gFirst = hasOffFirst ? 1 : 0;
      var activeCount = Math.max(1, n - gFirst);
      var activeIdx = (isMax || gIdx >= n - 1)
        ? activeCount - 1
        : Math.max(0, Math.min(activeCount - 1, gIdx - gFirst));
      if (activeCount === 3) {
        return pal.tierColors3[activeIdx];
      }
      if (activeCount === 4) {
        return pal.tierColors4[activeIdx];
      }
      if (activeCount <= 2) {
        return activeIdx === 0 ? pal.tierColors3[0] : pal.tierColors3[2];
      }
      var gRatio = clamp01(activeIdx / Math.max(1, activeCount - 1)) * 3;
      var segLo = Math.min(2, Math.floor(gRatio));
      return mixHex(pal.tierColors4[segLo], pal.tierColors4[segLo + 1], gRatio - segLo);
    }
    if (isClaude) {
      if (isMax || index === n - 1) return "#c4b5fd";
      var cIdx = typeof index === "number" && index >= 0 ? index : 0;
      var cFirstActive = hasOffFirst ? 1 : 0;
      if (cIdx <= cFirstActive) return "#94a3b8";
      if (n === 3 && cIdx === 1) return "#a78bfa";
      var cDenom = Math.max(1, n - 1 - cFirstActive);
      var cT = clamp01((cIdx - cFirstActive) / cDenom);
      return mixHex("#94a3b8", "#c4b5fd", cT);
    }
    if (isMax || index === n - 1) return "#8b5cf6";
    var idx = typeof index === "number" && index >= 0 ? index : 0;
    var firstActive = hasOffFirst ? 1 : 0;
    if (idx <= firstActive) return "#4d93f8";
    var denom = Math.max(1, n - 1 - firstActive);
    var t = clamp01((idx - firstActive) / denom);
    return mixHex("#4d93f8", "#8b5cf6", t);
  }

  var FILL_RADIUS_CSS = KNOB_RADIUS + "px 0 0 " + KNOB_RADIUS + "px";

  // ── 样式表注入（右向左星尘横穿 + 星云扫光 + Antigravity 面板适配） ───────────
  var SLIDER_CSS = [
    "@keyframes ces-sweep {",
    "  0% { transform: translateX(100%); }",
    "  100% { transform: translateX(-100%); }",
    "}",
    "@keyframes ces-star-sweep {",
    "  0% { transform: translate3d(0, 0, 0); opacity: 0; }",
    "  6% { opacity: 1; }",
    "  94% { opacity: 1; }",
    "  100% { transform: translate3d(-100%, 0, 0); opacity: 0; }",
    "}",
    ".ces-inline {",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  padding-top: 6px;",
    "  user-select: none !important;",
    "  -webkit-user-select: none !important;",
    "}",
    ".ces-root,",
    ".ces-root:focus,",
    ".ces-root:focus-visible,",
    ".ces-root:focus-within {",
    "  position: relative;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  outline: none !important;",
    "  outline-width: 0 !important;",
    "  box-shadow: none !important;",
    "  user-select: none !important;",
    "  -webkit-user-select: none !important;",
    "  -webkit-tap-highlight-color: transparent !important;",
    "}",
    ".ces-track {",
    "  position: relative;",
    "  width: 100%;",
    "  height: " + TRACK_HEIGHT + "px;",
    "  border-radius: 999px;",
    "  background: rgba(128, 128, 145, 0.18);",
    "  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.24), inset 0 0 0 1px rgba(255, 255, 255, 0.06);",
    "  cursor: pointer;",
    "  touch-action: none;",
    "  box-sizing: border-box;",
    "  contain: layout style;",
    "  transition: opacity 0.15s ease;",
    "}",
    "/* 固定模糊半径的外发光伪元素，仅以 opacity 淡入避免 calc() 阴影每帧重栅格化 */",
    ".ces-track::after {",
    "  content: '';",
    "  position: absolute;",
    "  inset: 0;",
    "  border-radius: inherit;",
    "  pointer-events: none;",
    "  box-shadow: 0 0 16px rgba(168, 85, 247, 0.5);",
    "  opacity: 0;",
    "  transition: opacity 0.2s ease;",
    "}",
    ".ces-inline[data-energy='1'] .ces-track::after,",
    ".ces-root[data-energy='1'] .ces-track::after {",
    "  opacity: var(--ces-energy, 0);",
    "}",
    ".ces-inline[data-energy='0'] .ces-star,",
    ".ces-inline[data-energy='0'] .ces-energy__sweep,",
    ".ces-root[data-energy='0'] .ces-star,",
    ".ces-root[data-energy='0'] .ces-energy__sweep {",
    "  animation-play-state: paused;",
    "}",
    ".ces-inline[data-paused='1'] .ces-star,",
    ".ces-inline[data-paused='1'] .ces-energy__sweep,",
    ".ces-root[data-paused='1'] .ces-star,",
    ".ces-root[data-paused='1'] .ces-energy__sweep {",
    "  animation-play-state: paused !important;",
    "}",
    ".ces-track.is-locked {",
    "  opacity: 0.45;",
    "  cursor: not-allowed;",
    "  filter: saturate(0.25);",
    "}",
    ".ces-fill {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  border-radius: " + FILL_RADIUS_CSS + ";",
    "  background: #4d93f8;",
    "  clip-path: inset(0 calc(100% - var(--ces-fill, 14px)) 0 0);",
    "  pointer-events: none;",
    "  contain: layout style paint;",
    "}",
    ".ces-energy {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  border-radius: " + FILL_RADIUS_CSS + ";",
    "  clip-path: inset(0 calc(100% - var(--ces-fill, 14px)) 0 0);",
    "  overflow: hidden;",
    "  pointer-events: none;",
    "  opacity: var(--ces-energy, 0);",
    "  transition: opacity 0.2s ease;",
    "  contain: layout style paint;",
    "  background: linear-gradient(90deg, #3b1178 0%, #6d28d9 30%, #9333ea 62%, #c084fc 100%);",
    "}",
    ".ces-energy__sweep {",
    "  position: absolute;",
    "  inset: 0;",
    "  background: linear-gradient(100deg, transparent 18%, rgba(255, 255, 255, 0.30) 50%, transparent 82%);",
    "  transform: translateX(100%);",
    "  animation: ces-sweep 2.4s linear infinite;",
    "  pointer-events: none;",
    "}",
    ".ces-stars {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  border-radius: " + FILL_RADIUS_CSS + ";",
    "  clip-path: inset(0 calc(100% - var(--ces-fill, 14px)) 0 0);",
    "  opacity: 0;",
    "  transition: opacity 0.2s ease;",
    "  pointer-events: none;",
    "  overflow: hidden;",
    "  contain: layout style paint;",
    "}",
    "/* 星尘舞台固定 100% 宽度并通过 GPU transform 将右缘对齐圆钮中心，避免容器缩宽触发 22 颗星尘重排 */",
    ".ces-stars__stage {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  pointer-events: none;",
    "  transform: translate3d(calc(var(--ces-fill, 14px) - 100%), 0, 0);",
    "  will-change: transform;",
    "}",
    ".ces-star {",
    "  position: absolute;",
    "  left: 0;",
    "  right: 0;",
    "  height: 3px;",
    "  margin-top: -1.5px;",
    "  pointer-events: none;",
    "  animation-name: ces-star-sweep;",
    "  animation-timing-function: linear;",
    "  animation-iteration-count: infinite;",
    "}",
    ".ces-star.is-hidden {",
    "  visibility: hidden;",
    "  animation-play-state: paused !important;",
    "}",
    ".ces-star__dot {",
    "  position: absolute;",
    "  left: 100%;",
    "  top: 0;",
    "  width: 3px;",
    "  height: 3px;",
    "  margin-left: -1.5px;",
    "  border-radius: 50%;",
    "  background: #f5f3ff;",
    "  box-shadow: 0 0 5px rgba(216, 180, 254, 0.95);",
    "  opacity: var(--ces-b, 1);",
    "  transform: scale(var(--ces-b, 1));",
    "}",
    ".ces-ticks {",
    "  position: absolute;",
    "  inset: 0;",
    "  pointer-events: none;",
    "}",
    ".ces-tick {",
    "  position: absolute;",
    "  top: 50%;",
    "  width: 3px;",
    "  height: 3px;",
    "  margin: -1.5px 0 0 -1.5px;",
    "  border-radius: 50%;",
    "  background: rgba(255, 255, 255, 0.28);",
    "  pointer-events: none;",
    "  transition: background-color 0.12s ease;",
    "}",
    ".ces-tick.is-on {",
    "  background: rgba(255, 255, 255, 0.65);",
    "}",
    ".ces-tick.is-dim {",
    "  background: rgba(255, 255, 255, 0.28);",
    "}",
    ".ces-knob-rail {",
    "  position: absolute;",
    "  top: 50%;",
    "  left: " + KNOB_RADIUS + "px;",
    "  right: " + KNOB_RADIUS + "px;",
    "  height: 0;",
    "  pointer-events: none;",
    "}",
    ".ces-knob-carrier {",
    "  position: absolute;",
    "  left: 0;",
    "  top: 0;",
    "  width: 100%;",
    "  height: 0;",
    "  pointer-events: none;",
    "  transform: translate3d(calc(var(--ces-p, 0) * 100%), 0, 0);",
    "  will-change: transform;",
    "}",
    ".ces-knob {",
    "  position: absolute;",
    "  top: 0;",
    "  left: 0;",
    "  width: " + KNOB_SIZE + "px;",
    "  height: " + KNOB_SIZE + "px;",
    "  margin: " + (-KNOB_RADIUS) + "px 0 0 " + (-KNOB_RADIUS) + "px;",
    "  border-radius: 50%;",
    "  background: #ffffff;",
    "  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.34), 0 0 0 0.5px rgba(0, 0, 0, 0.06);",
    "  pointer-events: none;",
    "}",
    "/* ── Claude 专属主题适配 (data-theme='claude') ── */",
    ".ces-root[data-theme='claude'] .ces-stars,",
    ".ces-root[data-theme='claude'] .ces-energy,",
    ".ces-inline[data-theme='claude'] .ces-stars,",
    ".ces-inline[data-theme='claude'] .ces-energy {",
    "  display: none !important;",
    "}",
    ".ces-root[data-theme='claude'] .ces-track,",
    ".ces-inline[data-theme='claude'] .ces-track {",
    "  height: 28px;",
    "  border-radius: 999px;",
    "  background: rgba(128, 128, 145, 0.16);",
    "  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.22), inset 0 0 0 1px rgba(255, 255, 255, 0.08);",
    "}",
    ".ces-root[data-theme='claude'][data-energy='1'] .ces-track::after,",
    ".ces-inline[data-theme='claude'][data-energy='1'] .ces-track::after {",
    "  box-shadow: 0 0 16px rgba(167, 139, 250, 0.45);",
    "  opacity: var(--ces-energy, 0);",
    "}",
    ".ces-root[data-theme='claude'] .ces-knob,",
    ".ces-inline[data-theme='claude'] .ces-knob {",
    "  width: " + CLAUDE_KNOB_W + "px;",
    "  height: " + CLAUDE_KNOB_H + "px;",
    "  margin: " + (-CLAUDE_KNOB_H / 2) + "px 0 0 " + (-CLAUDE_KNOB_W / 2) + "px;",
    "  border-radius: " + CLAUDE_KNOB_R + "px;",
    "  background: #ffffff;",
    "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4), 0 0 0 0.5px rgba(0, 0, 0, 0.12);",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "}",
    ".ces-knob-notch {",
    "  display: none;",
    "  width: 2px;",
    "  height: 10px;",
    "  border-radius: 999px;",
    "  background: rgba(0, 0, 0, 0.28);",
    "}",
    ".ces-root[data-theme='claude'] .ces-knob-notch,",
    ".ces-inline[data-theme='claude'] .ces-knob-notch {",
    "  display: block;",
    "}",
    ".ces-claude-canvas {",
    "  position: absolute;",
    "  inset: 0;",
    "  /* 固定全宽并通过 GPU clip-path 裁切至圆钮中心，避免拖动期间改变 canvas CSS width 与重建像素缓冲 */",
    "  width: 100%;",
    "  height: 100%;",
    "  border-radius: 999px;",
    "  clip-path: inset(0 calc(100% - var(--ces-fill, 14px)) 0 0);",
    "  display: none;",
    "  pointer-events: none;",
    "  contain: layout style paint;",
    "}",
    ".ces-root[data-theme='claude'][data-energy='1'] .ces-claude-canvas,",
    ".ces-inline[data-theme='claude'][data-energy='1'] .ces-claude-canvas {",
    "  display: block;",
    "}",
    "/* ── Gemini V21「星穹」专属主题适配 (data-theme='gemini') ── */",
    "@keyframes ces-g-star-halo {",
    "  0% { transform: scale(0.74); opacity: 0.86; }",
    "  100% { transform: scale(1.50); opacity: 0; }",
    "}",
    ".ces-root[data-theme='gemini'] .ces-fill,",
    ".ces-root[data-theme='gemini'] .ces-energy,",
    ".ces-root[data-theme='gemini'] .ces-stars,",
    ".ces-root[data-theme='gemini'] .ces-ticks,",
    ".ces-root[data-theme='gemini'] .ces-claude-canvas,",
    ".ces-root[data-theme='gemini'] .ces-knob-rail,",
    ".ces-inline[data-theme='gemini'] .ces-fill,",
    ".ces-inline[data-theme='gemini'] .ces-energy,",
    ".ces-inline[data-theme='gemini'] .ces-stars,",
    ".ces-inline[data-theme='gemini'] .ces-ticks,",
    ".ces-inline[data-theme='gemini'] .ces-claude-canvas,",
    ".ces-inline[data-theme='gemini'] .ces-knob-rail {",
    "  display: none !important;",
    "}",
    ".ces-gemini-shell {",
    "  display: none;",
    "  position: relative;",
    "  width: 100%;",
    "  height: 100%;",
    "  border-radius: 9999px;",
    "  overflow: hidden;",
    "  background: #22192e;",
    "  box-shadow: inset 0 1px 3px rgba(8, 5, 18, 0.46), inset 0 -1px 0 rgba(255, 255, 255, 0.06);",
    "  transition: background-color 0.24s ease, box-shadow 0.24s ease;",
    "}",
    ".ces-root[data-theme='gemini'] .ces-gemini-shell,",
    ".ces-inline[data-theme='gemini'] .ces-gemini-shell {",
    "  display: block;",
    "}",
    ".ces-root[data-theme='gemini'] .ces-track,",
    ".ces-inline[data-theme='gemini'] .ces-track {",
    "  height: 28px;",
    "  padding: 1px;",
    "  border-radius: 9999px;",
    "  background: linear-gradient(90deg, rgba(132, 114, 168, 0.34) 0%, rgba(164, 118, 174, 0.48) 56%, rgba(228, 194, 142, 0.54) 100%);",
    "  box-shadow: 0 8px 18px -10px rgba(0, 0, 0, 0.72);",
    "}",
    ".ces-root[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-track,",
    ".ces-inline[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-track {",
    "  background: linear-gradient(90deg, rgba(124, 114, 178, 0.28) 0%, rgba(148, 134, 204, 0.42) 56%, rgba(176, 158, 212, 0.42) 100%);",
    "  box-shadow: 0 6px 14px -8px rgba(48, 42, 92, 0.18), 0 1px 2px rgba(32, 30, 68, 0.08);",
    "}",
    ".ces-root[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-shell,",
    ".ces-inline[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-shell {",
    "  background: #cec9e2;",
    "  box-shadow: inset 0 1px 2.5px rgba(44, 38, 86, 0.18), inset 0 -1px 0 rgba(255, 255, 255, 0.62);",
    "}",
    ".ces-root[data-theme='gemini'][data-energy='1'] .ces-track::after,",
    ".ces-inline[data-theme='gemini'][data-energy='1'] .ces-track::after {",
    "  box-shadow: 0 0 13px -3px rgba(228, 194, 142, 0.30), 0 0 11px -3px rgba(216, 150, 188, 0.26);",
    "  opacity: var(--ces-energy, 0);",
    "}",
    ".ces-root[data-theme='gemini'][data-gemini-palette='moonmist'][data-energy='1'] .ces-track::after,",
    ".ces-inline[data-theme='gemini'][data-gemini-palette='moonmist'][data-energy='1'] .ces-track::after {",
    "  box-shadow: 0 0 13px -3px rgba(238, 214, 164, 0.32), 0 0 11px -3px rgba(180, 154, 236, 0.28);",
    "  opacity: var(--ces-energy, 0);",
    "}",
    ".ces-gemini-canvas {",
    "  position: absolute;",
    "  inset: 0;",
    "  display: block;",
    "  width: 100%;",
    "  height: 100%;",
    "  pointer-events: none;",
    "  contain: layout style paint;",
    "}",
    ".ces-gemini-grain {",
    "  position: absolute;",
    "  inset: 0;",
    "  pointer-events: none;",
    "  opacity: 0.034;",
    "  mix-blend-mode: overlay;",
    "  z-index: 2;",
    "  background-image: url(\"data:image/svg+xml,%3Csvg viewBox='0 0 140 140' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.94' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\");",
    "  background-size: 100px 100px;",
    "}",
    ".ces-gemini-sheen {",
    "  position: absolute;",
    "  inset: 0;",
    "  border-radius: 9999px;",
    "  pointer-events: none;",
    "  z-index: 12;",
    "  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.11), inset 0 -1px 0 rgba(0, 0, 0, 0.24);",
    "}",
    ".ces-root[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-sheen,",
    ".ces-inline[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-sheen {",
    "  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.52), inset 0 -1px 0 rgba(64, 56, 112, 0.14);",
    "}",
    ".ces-gemini-thumb-track {",
    "  position: absolute;",
    "  inset: 0;",
    "  z-index: 8;",
    "  pointer-events: none;",
    "}",
    ".ces-gemini-thumb-carrier {",
    "  position: absolute;",
    "  left: 0;",
    "  top: 0;",
    "  bottom: 0;",
    "  width: 0;",
    "  will-change: transform;",
    "  transform: translate3d(0px, 0px, 0px);",
    "}",
    ".ces-gemini-thumb-motion {",
    "  position: absolute;",
    "  left: 0;",
    "  top: 0;",
    "  height: 100%;",
    "  transform: translateX(-50%);",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  transition: filter 0.16s ease;",
    "}",
    ".ces-track.is-dragging .ces-gemini-thumb-motion {",
    "  filter: brightness(1.10);",
    "}",
    ".ces-gemini-thumb-motion .thumb-variant {",
    "  display: flex;",
    "  height: 100%;",
    "  align-items: center;",
    "  justify-content: center;",
    "}",
    ".ces-gemini-thumb-motion .thumb-variant svg {",
    "  height: 100%;",
    "  width: auto;",
    "  display: block;",
    "  overflow: visible;",
    "}",
    "/* 外投影下沉至各款按钮静止底壳节点，避免 60fps 旋转内环导致整张 <svg> 每帧重模糊光栅化 */",
    ".ces-gemini-thumb-motion .thumb-variant svg .thumb-base-shell {",
    "  filter: drop-shadow(0 1px 3px rgba(6, 4, 16, 0.44));",
    "}",
    ".ces-root[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-thumb-motion .thumb-variant svg .thumb-base-shell,",
    ".ces-inline[data-theme='gemini'][data-gemini-palette='moonmist'] .ces-gemini-thumb-motion .thumb-variant svg .thumb-base-shell {",
    "  filter: drop-shadow(0 1px 2px rgba(34, 28, 72, 0.22));",
    "}",
    ".ces-gemini-thumb-motion .sp-bloom-ring {",
    "  transform-origin: center;",
    "  transform-box: fill-box;",
    "  opacity: 0;",
    "}",
    ".ces-gemini-thumb-motion .sp-bloom-ring.is-blooming {",
    "  animation: ces-g-star-halo 0.72s cubic-bezier(0.16, 1, 0.3, 1) forwards;",
    "}",
    "@keyframes ces-claude-rise {",
    "  0% { transform: translateY(85%) scale(0.96); opacity: 0; }",
    "  55% { opacity: 1; }",
    "  80% { transform: translateY(-6%) scale(1.01); }",
    "  100% { transform: translateY(0) scale(1); opacity: 1; }",
    "}",
    ".ces-ag-effort-value.is-claude-changing,",
    ".ces-ag-effort-value.ces-text-rise {",
    "  animation: ces-claude-rise 0.3s cubic-bezier(0.2, 0.85, 0.25, 1);",
    "}",
    "/* 当同时触发文字向上翻转与 High 光斑爆散时，以 CSS 复合动画并发执行，防止相互覆盖打断 */",
    ".ces-ag-effort-value.is-claude-changing.is-glowing,",
    ".ces-ag-effort-value.ces-text-rise.is-glowing {",
    "  animation: ces-claude-rise 0.3s cubic-bezier(0.2, 0.85, 0.25, 1), ces-text-bloom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;",
    "}",
    "/* Antigravity 原生模型菜单底部专属「推理等级」区域 */",
    "[data-testid='model-selector-panel'].ces-ag-panel-enhanced {",
    "  max-height: 26rem !important;",
    "}",
    ".ces-ag-section,",
    ".ces-ag-section:focus,",
    ".ces-ag-section:focus-visible,",
    ".ces-ag-section * {",
    "  outline: none !important;",
    "  outline-width: 0 !important;",
    "  user-select: none !important;",
    "  -webkit-user-select: none !important;",
    "  -webkit-tap-highlight-color: transparent !important;",
    "}",
    ".ces-ag-section {",
    "  display: flex;",
    "  flex-direction: column;",
    "  flex-shrink: 0;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    ".ces-ag-effort-row {",
    "  display: flex;",
    "  flex-direction: column;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  padding: 6px 8px 8px 8px;",
    "  border-radius: 6px;",
    "  transition: box-shadow 0.2s ease, background-color 0.2s ease;",
    "}",
    ".ces-ag-effort-row:hover {",
    "  background-color: rgba(128, 128, 145, 0.08);",
    "}",
    ".ces-ag-effort-row[data-ces-max='true'], [data-ces-effort-row='true'][data-ces-max='true'] {",
    "  box-shadow: inset 0 0 0 1px rgba(139, 92, 246, 0.42), 0 0 14px -4px rgba(139, 92, 246, 0.45) !important;",
    "  background-color: rgba(139, 92, 246, 0.06);",
    "}",
    ".ces-ag-effort-row[data-theme='gemini'][data-ces-max='true'], [data-ces-effort-row='true'][data-theme='gemini'][data-ces-max='true'] {",
    "  box-shadow: inset 0 0 0 1px rgba(228, 194, 142, 0.48), 0 0 16px -6px rgba(228, 194, 142, 0.32) !important;",
    "  background-color: rgba(216, 150, 188, 0.07);",
    "}",
    ".ces-ag-effort-row[data-theme='gemini'][data-gemini-palette='moonmist'][data-ces-max='true'], [data-ces-effort-row='true'][data-theme='gemini'][data-gemini-palette='moonmist'][data-ces-max='true'] {",
    "  box-shadow: inset 0 0 0 1px rgba(166, 59, 184, 0.34), 0 0 16px -6px rgba(180, 154, 236, 0.30) !important;",
    "  background-color: rgba(116, 92, 184, 0.07);",
    "}",
    ".ces-ag-effort-head {",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  gap: 8px;",
    "  width: 100%;",
    "  font-size: 12px;",
    "  line-height: 16px;",
    "}",
    ".ces-ag-effort-title {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 5px;",
    "  min-width: 0;",
    "  flex: 1;",
    "  overflow: hidden;",
    "  color: inherit;",
    "  font-weight: 500;",
    "  opacity: 0.9;",
    "}",
    ".ces-ag-effort-title-label {",
    "  flex-shrink: 0;",
    "}",
    ".ces-ag-effort-subtitle {",
    "  min-width: 0;",
    "  overflow: hidden;",
    "  text-overflow: ellipsis;",
    "  white-space: nowrap;",
    "  font-size: 11px;",
    "  font-weight: 400;",
    "  opacity: 0.72;",
    "}",
    "/* ── 面板到达最高档时的物理微震颤 (0.18s 快速阻尼撞墙感；独立 translate 避免覆盖弹层定位 transform) ── */",
    "@keyframes ces-panel-shake {",
    "  0% { translate: 0 0; }",
    "  20% { translate: 2.5px 0; }",
    "  40% { translate: -2px 0; }",
    "  60% { translate: 1.5px 0; }",
    "  80% { translate: -0.8px 0; }",
    "  100% { translate: 0 0; }",
    "}",
    ".ces-panel-shaking {",
    "  animation: ces-panel-shake 0.18s cubic-bezier(0.36, 0.07, 0.19, 0.97) both !important;",
    "}",
    "/* ── 'High' / 'Extra' 档位文字到达最高档时的模糊光斑爆散 (约 0.4s 淡淡消失) ── */",
    ".ces-ag-effort-value {",
    "  position: relative;",
    "  z-index: 1;",
    "  display: inline-block;",
    "  flex-shrink: 0;",
    "  font-size: 12px;",
    "  font-weight: 600;",
    "  transition: color 0.15s ease;",
    "}",
    ".ces-ag-effort-value::after {",
    "  content: '';",
    "  position: absolute;",
    "  top: 50%;",
    "  left: 50%;",
    "  width: 52px;",
    "  height: 26px;",
    "  border-radius: 999px;",
    "  transform: translate(-50%, -50%) scale(0.6);",
    "  background: radial-gradient(ellipse at center, var(--ces-glow-color, rgba(168, 85, 247, 0.85)) 0%, var(--ces-glow-color, rgba(168, 85, 247, 0.45)) 45%, rgba(168, 85, 247, 0) 75%);",
    "  filter: blur(8px);",
    "  pointer-events: none;",
    "  opacity: 0;",
    "  z-index: -1;",
    "}",
    "@keyframes ces-glow-flash {",
    "  0% {",
    "    opacity: 0.95;",
    "    transform: translate(-50%, -50%) scale(0.65);",
    "    filter: blur(6px);",
    "  }",
    "  25% {",
    "    opacity: 1;",
    "    transform: translate(-50%, -50%) scale(1.15);",
    "    filter: blur(8px);",
    "  }",
    "  100% {",
    "    opacity: 0;",
    "    transform: translate(-50%, -50%) scale(1.5);",
    "    filter: blur(14px);",
    "  }",
    "}",
    "@keyframes ces-text-bloom {",
    "  0% { text-shadow: 0 0 8px var(--ces-glow-color, #c084fc); }",
    "  30% { text-shadow: 0 0 14px var(--ces-glow-color, #c084fc), 0 0 3px #ffffff; }",
    "  100% { text-shadow: none; }",
    "}",
    ".ces-ag-effort-value.is-glowing {",
    "  animation: ces-text-bloom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;",
    "}",
    ".ces-ag-effort-value.is-glowing::after {",
    "  animation: ces-glow-flash 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  .ces-panel-shaking { animation: none !important; }",
    "  .ces-ag-effort-value.is-glowing { animation: none !important; }",
    "  .ces-ag-effort-value.is-glowing::after { animation: none !important; }",
    "  .ces-ag-effort-value.ces-text-rise { animation: none !important; }",
    "  .ces-ag-effort-value.is-claude-changing { animation: none !important; }",
    "}",
    "/* 屏蔽模型行悬停弹出的冗余右侧二级档位子菜单，及 Orchestrator 规划器悬停弹出的第 3 级档位子菜单（保留第 2 级规划器子菜单与外层主面板） */",
    "[role='menu']:has([data-testid='model-selector-effort-option']):not(:has([data-testid='model-selector-panel'])),",
    "div[role='presentation']:has(> [role='menu'] [data-testid='model-selector-effort-option']):not(:has([data-testid='model-selector-panel'])),",
    "[role='menu']:has([data-testid='orchestrator-picker-effort']):not(:has([data-testid='model-selector-panel'])):not(:has([data-testid='orchestrator-picker-row'])),",
    "div[role='presentation']:has(> [role='menu'] [data-testid='orchestrator-picker-effort']):not(:has([data-testid='model-selector-panel'])):not(:has([data-testid='orchestrator-picker-row'])) {",
    "  display: none !important;",
    "  visibility: hidden !important;",
    "  pointer-events: none !important;",
    "  opacity: 0 !important;",
    "}",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > .can-hover\\:group-hover\\:hidden,",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > .can-hover\\:group-focus\\:hidden,",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > .group-hover\\:hidden,",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > .group-focus\\:hidden,",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > .group-focus-visible\\:hidden,",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > [class*='highlighted:hidden'],",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > span:not(:first-child):not(:last-child) {",
    "  display: flex !important;",
    "  visibility: visible !important;",
    "  opacity: 1 !important;",
    "}",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > span:not(:first-child) + span.shrink-0:last-child:not(.group-hover\\:hidden):not(.group-focus\\:hidden):not(.ml-auto) {",
    "  display: none !important;",
    "}",
    ".ces-ag-panel-enhanced [role='menuitem']:has([data-testid='model-selector-effort-group']) > span:first-child + span.shrink-0:last-child:not(.group-hover\\:hidden):not(.group-focus\\:hidden):not(.ml-auto) {",
    "  display: flex !important;",
    "  visibility: hidden !important;",
    "  pointer-events: none !important;",
    "}",
    ".ces-ag-panel-enhanced [role='menuitem'][data-ces-model-selected='true'],",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'][data-ces-model-selected='true'] {",
    "  background-color: rgba(128, 128, 145, 0.14);",
    "}",
    "/* Orchestrator 二级规划器子菜单：保持选中 √ 稳态显示，屏蔽末尾 › 箭头（已屏蔽第 3 级档位子菜单）并保留等宽占位 */",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > .can-hover\\:group-hover\\:hidden,",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > .can-hover\\:group-focus\\:hidden,",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > .group-hover\\:hidden,",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > .group-focus\\:hidden,",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > .group-focus-visible\\:hidden,",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > [class*='highlighted:hidden'],",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > span:not(:first-child):not(:last-child) {",
    "  display: flex !important;",
    "  visibility: visible !important;",
    "  opacity: 1 !important;",
    "}",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > span:not(:first-child) + span.shrink-0:last-child:not(.group-hover\\:hidden):not(.group-focus\\:hidden):not(.ml-auto) {",
    "  display: none !important;",
    "}",
    ".ces-ag-orch-submenu [data-testid='orchestrator-picker-row'] > span:first-child + span.shrink-0:last-child:not(.group-hover\\:hidden):not(.group-focus\\:hidden):not(.ml-auto) {",
    "  display: flex !important;",
    "  visibility: hidden !important;",
    "  pointer-events: none !important;",
    "}",
    "/* 右键 / 长按 设置浮层 */",
    ".ces-set {",
    "  position: fixed;",
    "  z-index: 2147483646;",
    "  pointer-events: auto !important;",
    "  width: 316px;",
    "  max-width: calc(100vw - 20px);",
    "  max-height: calc(100vh - 20px);",
    "  overflow-y: auto;",
    "  padding: 12px;",
    "  border-radius: 10px;",
    "  background: rgba(24, 22, 34, 0.96);",
    "  color: #f4f4f6;",
    "  border: 1px solid rgba(168, 85, 247, 0.28);",
    "  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);",
    "  backdrop-filter: blur(12px);",
    "  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;",
    "  font-size: 12px;",
    "  box-sizing: border-box;",
    "  user-select: none;",
    "}",
    ".ces-set.is-light {",
    "  background: rgba(255, 255, 255, 0.97);",
    "  color: #18181b;",
    "  border-color: rgba(124, 58, 237, 0.22);",
    "  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16);",
    "}",
    ".ces-set-head {",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  margin-bottom: 10px;",
    "  padding-bottom: 7px;",
    "  border-bottom: 1px solid rgba(255, 255, 255, 0.08);",
    "  font-weight: 600;",
    "  font-size: 12.5px;",
    "}",
    ".ces-set-head-brand {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "}",
    ".ces-set-logo {",
    "  width: 16px;",
    "  height: 16px;",
    "  flex-shrink: 0;",
    "}",
    ".ces-set.is-light .ces-set-head {",
    "  border-bottom-color: rgba(24, 24, 27, 0.08);",
    "}",
    ".ces-set-ver {",
    "  font-size: 11px;",
    "  font-weight: 400;",
    "  opacity: 0.6;",
    "}",
    ".ces-set-sec {",
    "  margin-top: 10px;",
    "  padding-top: 9px;",
    "  border-top: 1px solid rgba(255, 255, 255, 0.08);",
    "}",
    ".ces-set.is-light .ces-set-sec {",
    "  border-top-color: rgba(24, 24, 27, 0.08);",
    "}",
    ".ces-set-sec-tag {",
    "  display: inline-block;",
    "  margin-bottom: 7px;",
    "  padding: 2px 8px;",
    "  border-radius: 4px;",
    "  border: 1px solid rgba(168, 85, 247, 0.36);",
    "  background: rgba(168, 85, 247, 0.16);",
    "  color: #e9d5ff;",
    "  font-size: 10.5px;",
    "  font-weight: 700;",
    "  letter-spacing: 0.3px;",
    "}",
    ".ces-set.is-light .ces-set-sec-tag {",
    "  border-color: rgba(124, 58, 237, 0.28);",
    "  background: rgba(124, 58, 237, 0.1);",
    "  color: #6d28d9;",
    "}",
    ".ces-set-card {",
    "  padding: 7px 9px;",
    "  border-radius: 7px;",
    "  border: 1px solid rgba(168, 85, 247, 0.22);",
    "  background: rgba(255, 255, 255, 0.03);",
    "  margin-bottom: 6px;",
    "}",
    ".ces-set.is-light .ces-set-card {",
    "  border-color: rgba(124, 58, 237, 0.16);",
    "  background: rgba(124, 58, 237, 0.03);",
    "}",
    ".ces-set-card-row {",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  gap: 8px;",
    "}",
    ".ces-set-card-info {",
    "  min-width: 0;",
    "  flex: 1;",
    "}",
    ".ces-set-card-title {",
    "  font-size: 11.5px;",
    "  font-weight: 600;",
    "  line-height: 1.35;",
    "}",
    ".ces-set-card-desc {",
    "  margin-top: 2px;",
    "  font-size: 10.5px;",
    "  color: #a1a1aa;",
    "  line-height: 1.35;",
    "  word-break: break-word;",
    "}",
    ".ces-set.is-light .ces-set-card-desc {",
    "  color: #52525b;",
    "}",
    ".ces-set-primary-btn {",
    "  padding: 4px 10px;",
    "  border-radius: 6px;",
    "  border: 1px solid #c084fc;",
    "  background: #c084fc;",
    "  color: #180f2e;",
    "  font-size: 11px;",
    "  font-weight: 700;",
    "  cursor: pointer;",
    "  white-space: nowrap;",
    "  flex-shrink: 0;",
    "}",
    ".ces-set-primary-btn:hover:not(:disabled) {",
    "  background: #d8b4fe;",
    "}",
    ".ces-set-primary-btn:disabled {",
    "  opacity: 0.55;",
    "  cursor: not-allowed;",
    "}",
    ".ces-set-primary-btn.is-off {",
    "  background: transparent;",
    "  border-color: rgba(255, 255, 255, 0.16);",
    "  color: #a1a1aa;",
    "  font-weight: 600;",
    "}",
    ".ces-set.is-light .ces-set-primary-btn {",
    "  border-color: #7c3aed;",
    "  background: #7c3aed;",
    "  color: #ffffff;",
    "}",
    ".ces-set.is-light .ces-set-primary-btn.is-off {",
    "  background: transparent;",
    "  border-color: rgba(24, 24, 27, 0.16);",
    "  color: #52525b;",
    "}",
    ".ces-set-mirror-row {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "  margin-top: 6px;",
    "}",
    ".ces-set-mirror-row .ces-set-input {",
    "  margin-top: 0;",
    "  flex: 1;",
    "  min-width: 0;",
    "}",
    ".ces-set-pending {",
    "  display: none;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  gap: 8px;",
    "  padding: 7px 9px;",
    "  margin-bottom: 6px;",
    "  border-radius: 7px;",
    "  border: 1px solid rgba(34, 197, 94, 0.38);",
    "  background: rgba(34, 197, 94, 0.12);",
    "}",
    ".ces-set-pending.is-visible {",
    "  display: flex;",
    "}",
    ".ces-set-danger-zone {",
    "  margin-top: 8px;",
    "  padding-top: 8px;",
    "  border-top: 1px dashed rgba(239, 68, 68, 0.32);",
    "}",
    ".ces-set-danger-btn {",
    "  width: 100%;",
    "  padding: 6px 10px;",
    "  border-radius: 6px;",
    "  border: 1px solid rgba(239, 68, 68, 0.45);",
    "  background: rgba(239, 68, 68, 0.12);",
    "  color: #fca5a5;",
    "  font-size: 11.5px;",
    "  font-weight: 700;",
    "  cursor: pointer;",
    "}",
    ".ces-set-danger-btn:hover:not(:disabled) {",
    "  background: rgba(239, 68, 68, 0.24);",
    "  border-color: #ef4444;",
    "}",
    ".ces-set.is-light .ces-set-danger-btn {",
    "  color: #b91c1c;",
    "  background: rgba(220, 38, 38, 0.08);",
    "}",
    ".ces-set-confirm-box {",
    "  margin-top: 6px;",
    "  padding: 8px 9px;",
    "  border-radius: 7px;",
    "  border: 1px solid rgba(239, 68, 68, 0.45);",
    "  background: rgba(239, 68, 68, 0.12);",
    "}",
    ".ces-set-confirm-box[hidden] {",
    "  display: none !important;",
    "}",
    ".ces-set-confirm-actions {",
    "  display: flex;",
    "  justify-content: flex-end;",
    "  gap: 6px;",
    "  margin-top: 7px;",
    "}",
    ".ces-set-danger-solid {",
    "  padding: 4px 10px;",
    "  border-radius: 6px;",
    "  border: 1px solid #ef4444;",
    "  background: #ef4444;",
    "  color: #ffffff;",
    "  font-size: 11px;",
    "  font-weight: 700;",
    "  cursor: pointer;",
    "}",
    ".ces-set-group {",
    "  margin-bottom: 10px;",
    "}",
    ".ces-set-group[hidden] {",
    "  display: none !important;",
    "}",
    ".ces-set-label {",
    "  margin-bottom: 5px;",
    "  font-size: 11px;",
    "  opacity: 0.72;",
    "}",
    ".ces-set-opts {",
    "  display: flex;",
    "  gap: 4px;",
    "}",
    ".ces-set-opt {",
    "  flex: 1;",
    "  padding: 5px 6px;",
    "  border-radius: 6px;",
    "  border: 1px solid rgba(255, 255, 255, 0.1);",
    "  background: rgba(255, 255, 255, 0.04);",
    "  color: #d4d4d8;",
    "  font-size: 11.5px;",
    "  white-space: normal;",
    "  line-height: 1.25;",
    "  cursor: pointer;",
    "  text-align: center;",
    "  transition: all 0.12s ease;",
    "}",
    ".ces-set-opt:hover {",
    "  background: rgba(255, 255, 255, 0.1);",
    "  color: #ffffff;",
    "}",
    ".ces-set-opt.is-on {",
    "  background: rgba(139, 92, 246, 0.28);",
    "  border-color: rgba(139, 92, 246, 0.75);",
    "  color: #ffffff;",
    "  font-weight: 600;",
    "}",
    ".ces-set.is-light .ces-set-opt {",
    "  border-color: rgba(24, 24, 27, 0.12);",
    "  background: rgba(24, 24, 27, 0.04);",
    "  color: #3f3f46;",
    "}",
    ".ces-set.is-light .ces-set-opt:hover {",
    "  background: rgba(24, 24, 27, 0.08);",
    "  color: #18181b;",
    "}",
    ".ces-set.is-light .ces-set-opt.is-on {",
    "  background: rgba(124, 58, 237, 0.14);",
    "  border-color: rgba(124, 58, 237, 0.65);",
    "  color: #6d28d9;",
    "}",
    ".ces-set-actions {",
    "  display: flex;",
    "  gap: 6px;",
    "  margin-top: 8px;",
    "  padding-top: 8px;",
    "  border-top: 1px solid rgba(255, 255, 255, 0.08);",
    "}",
    ".ces-set.is-light .ces-set-actions {",
    "  border-top-color: rgba(24, 24, 27, 0.08);",
    "}",
    ".ces-set-btn {",
    "  flex: 1;",
    "  padding: 5px 8px;",
    "  border-radius: 6px;",
    "  border: 1px solid rgba(255, 255, 255, 0.12);",
    "  background: rgba(255, 255, 255, 0.06);",
    "  color: #e4e4e7;",
    "  font-size: 11px;",
    "  white-space: normal;",
    "  line-height: 1.25;",
    "  cursor: pointer;",
    "}",
    ".ces-set-btn:hover {",
    "  background: rgba(255, 255, 255, 0.14);",
    "}",
    ".ces-set.is-light .ces-set-btn {",
    "  border-color: rgba(24, 24, 27, 0.14);",
    "  background: rgba(24, 24, 27, 0.05);",
    "  color: #27272a;",
    "}",
    ".ces-set.is-light .ces-set-btn:hover {",
    "  background: rgba(24, 24, 27, 0.1);",
    "}",
    ".ces-set-input {",
    "  width: 100%;",
    "  margin-top: 5px;",
    "  padding: 5px 7px;",
    "  border-radius: 6px;",
    "  border: 1px solid rgba(255, 255, 255, 0.14);",
    "  background: rgba(0, 0, 0, 0.25);",
    "  color: #f4f4f6;",
    "  font-size: 11px;",
    "  box-sizing: border-box;",
    "  outline: none;",
    "}",
    ".ces-set.is-light .ces-set-input {",
    "  border-color: rgba(24, 24, 27, 0.14);",
    "  background: rgba(24, 24, 27, 0.04);",
    "  color: #18181b;",
    "}",
    ".ces-set-input:focus {",
    "  border-color: rgba(139, 92, 246, 0.75);",
    "}",
    "/* 更新就绪应用内原生风格 Toast */",
    ".ces-update-toast {",
    "  position: fixed;",
    "  right: 18px;",
    "  bottom: 18px;",
    "  z-index: 2147483647;",
    "  width: 292px;",
    "  max-width: calc(100vw - 24px);",
    "  padding: 12px 14px;",
    "  border-radius: 10px;",
    "  background: rgba(24, 24, 28, 0.96);",
    "  color: #f4f4f6;",
    "  border: 1px solid rgba(139, 92, 246, 0.38);",
    "  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);",
    "  backdrop-filter: blur(12px);",
    "  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;",
    "  font-size: 12px;",
    "  box-sizing: border-box;",
    "  user-select: none;",
    "  pointer-events: auto !important;",
    "}",
    ".ces-update-toast.is-light {",
    "  background: rgba(255, 255, 255, 0.96);",
    "  color: #18181b;",
    "  border-color: rgba(124, 58, 237, 0.3);",
    "  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);",
    "}",
    ".ces-update-toast-title {",
    "  font-weight: 600;",
    "  font-size: 12.5px;",
    "  margin-bottom: 4px;",
    "}",
    ".ces-update-toast-desc {",
    "  font-size: 11.5px;",
    "  opacity: 0.78;",
    "  line-height: 1.45;",
    "  margin-bottom: 10px;",
    "}",
    ".ces-update-toast-actions {",
    "  display: flex;",
    "  gap: 8px;",
    "  justify-content: flex-end;",
    "}",
    ".ces-update-toast-btn {",
    "  padding: 5px 10px;",
    "  border-radius: 6px;",
    "  border: 1px solid rgba(255, 255, 255, 0.14);",
    "  background: rgba(255, 255, 255, 0.08);",
    "  color: inherit;",
    "  font-size: 11.5px;",
    "  cursor: pointer;",
    "  outline: none !important;",
    "}",
    ".ces-update-toast.is-light .ces-update-toast-btn {",
    "  border-color: rgba(24, 24, 27, 0.14);",
    "  background: rgba(24, 24, 27, 0.05);",
    "}",
    ".ces-update-toast-btn.is-primary {",
    "  background: #7c3aed;",
    "  border-color: #7c3aed;",
    "  color: #ffffff;",
    "  font-weight: 600;",
    "}",
    ".ces-update-toast-btn.is-primary:hover {",
    "  background: #6d28d9;",
    "}",
    "@keyframes ces-legacy-toast-in {",
    "  from { opacity: 0; transform: translateY(8px); }",
    "  to { opacity: 1; transform: translateY(0); }",
    "}",
    ".ces-legacy-style-toast {",
    "  position: fixed;",
    "  right: 16px;",
    "  bottom: 72px;",
    "  z-index: 2147483647;",
    "  width: 300px;",
    "  max-width: calc(100vw - 24px);",
    "  padding: 12px 14px;",
    "  border-radius: 10px;",
    "  background: rgba(24, 24, 28, 0.96);",
    "  color: #f4f4f6;",
    "  border: 1px solid rgba(139, 92, 246, 0.4);",
    "  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);",
    "  backdrop-filter: blur(12px);",
    "  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;",
    "  font-size: 12px;",
    "  box-sizing: border-box;",
    "  user-select: none;",
    "  pointer-events: auto !important;",
    "  animation: ces-legacy-toast-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  .ces-legacy-style-toast { animation: none; }",
    "}",
    ".ces-legacy-style-toast.is-light {",
    "  background: rgba(255, 255, 255, 0.96);",
    "  color: #18181b;",
    "  border-color: rgba(124, 58, 237, 0.3);",
    "  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);",
    "}",
    ".ces-legacy-style-toast-head {",
    "  display: flex;",
    "  align-items: flex-start;",
    "  justify-content: space-between;",
    "  gap: 8px;",
    "  margin-bottom: 5px;",
    "}",
    ".ces-legacy-style-toast-title-wrap {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "  min-width: 0;",
    "}",
    ".ces-legacy-style-toast-star {",
    "  color: #c084fc;",
    "  font-size: 13px;",
    "  line-height: 1;",
    "  flex-shrink: 0;",
    "}",
    ".ces-legacy-style-toast.is-light .ces-legacy-style-toast-star {",
    "  color: #7c3aed;",
    "}",
    ".ces-legacy-style-toast-title {",
    "  font-weight: 600;",
    "  font-size: 12.5px;",
    "  line-height: 1.35;",
    "}",
    ".ces-legacy-style-toast-close {",
    "  width: 20px;",
    "  height: 20px;",
    "  padding: 0;",
    "  margin: -2px -4px 0 0;",
    "  border: none;",
    "  border-radius: 5px;",
    "  background: transparent;",
    "  color: inherit;",
    "  opacity: 0.6;",
    "  font-size: 15px;",
    "  line-height: 1;",
    "  cursor: pointer;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  flex-shrink: 0;",
    "  outline: none !important;",
    "}",
    ".ces-legacy-style-toast-close:hover {",
    "  opacity: 1;",
    "  background: rgba(255, 255, 255, 0.1);",
    "}",
    ".ces-legacy-style-toast.is-light .ces-legacy-style-toast-close:hover {",
    "  background: rgba(24, 24, 27, 0.08);",
    "}",
    ".ces-legacy-style-toast-desc {",
    "  font-size: 11.5px;",
    "  opacity: 0.78;",
    "  line-height: 1.48;",
    "  margin-bottom: 10px;",
    "}",
    ".ces-legacy-style-toast.is-light .ces-update-toast-btn {",
    "  border-color: rgba(24, 24, 27, 0.14);",
    "  background: rgba(24, 24, 27, 0.05);",
    "}"
  ].join("\n");

  function installStyles(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || !d.head) return null;
    var existing = d.getElementById(STYLE_ELEMENT_ID);
    if (existing) {
      if (existing.textContent !== SLIDER_CSS) {
        existing.textContent = SLIDER_CSS;
      }
      return existing;
    }
    var style = d.createElement("style");
    style.id = STYLE_ELEMENT_ID;
    style.textContent = SLIDER_CSS;
    d.head.appendChild(style);
    return style;
  }

  // 按 window 多路复用单一 IDE EventSource，引用计数归 0 即彻底关闭，避免打开右键面板建立重复 SSE 连接
  var sharedIdeSseHub = typeof WeakMap === "function" ? new WeakMap() : null;

  function subscribeSharedIdeState(w, callback) {
    if (typeof callback !== "function" || !w || typeof w.EventSource !== "function") {
      return function () {};
    }
    if (!sharedIdeSseHub) {
      try {
        var soloEs = new w.EventSource("/__ag_codex_slider/events");
        var onSoloEvt = function (ev) {
          try { callback(JSON.parse(ev.data)); } catch (err) {}
        };
        soloEs.addEventListener("state-changed", onSoloEvt);
        return function () {
          try { soloEs.close(); } catch (err) {}
        };
      } catch (err) {
        return function () {};
      }
    }
    var entry = sharedIdeSseHub.get(w);
    if (!entry) {
      try {
        var es = new w.EventSource("/__ag_codex_slider/events");
        var listeners = new Set();
        var onSharedEvt = function (ev) {
          var parsed;
          try {
            parsed = JSON.parse(ev.data);
          } catch (err) {
            return;
          }
          listeners.forEach(function (fn) {
            try { fn(parsed); } catch (err) {}
          });
        };
        es.addEventListener("state-changed", onSharedEvt);
        entry = { es: es, listeners: listeners, onEvt: onSharedEvt };
        sharedIdeSseHub.set(w, entry);
      } catch (err) {
        return function () {};
      }
    }
    entry.listeners.add(callback);
    var unsubscribed = false;
    return function () {
      if (unsubscribed) return;
      unsubscribed = true;
      entry.listeners.delete(callback);
      if (entry.listeners.size === 0) {
        if (sharedIdeSseHub.get(w) === entry) {
          sharedIdeSseHub.delete(w);
        }
        try {
          if (typeof entry.es.removeEventListener === "function") {
            entry.es.removeEventListener("state-changed", entry.onEvt);
          }
        } catch (err) {}
        try { entry.es.close(); } catch (err) {}
      }
    };
  }

  var cachedIdeBridgeByWindow = typeof WeakMap === "function" ? new WeakMap() : null;
  var hostStateHubsByWindow = typeof WeakMap === "function" ? new WeakMap() : null;
  var fallbackHostStateHubs =
    typeof WeakMap === "function" ? new WeakMap() : (typeof Map === "function" ? new Map() : null);

  function applyRemoteAppearancePatch(st, win) {
    if (!st || typeof st !== "object" || st.__isFallbackDefault === true) return false;
    var cur = readSettings(win);
    var patch = {};
    var hasDiff = false;
    if (typeof st.geminiStyle === "string" && st.geminiStyle !== cur.geminiStyle) {
      patch.geminiStyle = st.geminiStyle;
      hasDiff = true;
    }
    if (typeof st.geminiThumb === "string" && st.geminiThumb !== cur.geminiThumb) {
      patch.geminiThumb = st.geminiThumb;
      hasDiff = true;
    }
    if (typeof st.motion === "string" && st.motion !== cur.motion) {
      patch.motion = st.motion;
      hasDiff = true;
    }
    if (typeof st.ticks === "string" && st.ticks !== cur.ticks) {
      patch.ticks = st.ticks;
      hasDiff = true;
    }
    if (hasDiff) {
      writeSettings(patch, win, { fromRemote: true });
    }
    return hasDiff;
  }

  // ── 宿主桥接适配层（Desktop contextBridge / IDE 本地反向代理） ──────────────
  function resolveHostBridge(win, explicitBridge) {
    if (explicitBridge && typeof explicitBridge === "object") {
      return explicitBridge;
    }
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    if (w && w.__agCodexSliderBridge && typeof w.__agCodexSliderBridge.getState === "function") {
      return w.__agCodexSliderBridge;
    }
    try {
      if (
        w &&
        w.location &&
        (w.location.protocol === "http:" || w.location.protocol === "https:") &&
        (w.location.hostname === "127.0.0.1" || w.location.hostname === "localhost") &&
        typeof w.fetch === "function"
      ) {
        var originKey = String(w.location.protocol || "") + "//" + String(w.location.host || w.location.hostname || "");
        if (cachedIdeBridgeByWindow && isWeakMapKey(w)) {
          var cachedIde = cachedIdeBridgeByWindow.get(w);
          if (cachedIde && cachedIde.fetchRef === w.fetch && cachedIde.originKey === originKey) {
            return cachedIde.bridge;
          }
        }
        var ideBridge = {
          platform: "ide",
          getState: function () {
            return w.fetch("/__ag_codex_slider/state").then(function (r) { return r.json(); });
          },
          saveConfig: function (cfg) {
            return w.fetch("/__ag_codex_slider/config", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(cfg || {})
            }).then(function (r) { return r.json(); });
          },
          checkUpdate: function () {
            return w.fetch("/__ag_codex_slider/check-update", { method: "POST" }).then(function (r) { return r.json(); });
          },
          uninstall: function () {
            return w.fetch("/__ag_codex_slider/uninstall", { method: "POST" }).then(function (r) { return r.json(); });
          },
          relaunch: function () {
            return w.fetch("/__ag_codex_slider/reload", { method: "POST" }).then(function (r) { return r.json(); });
          },
          onStateChanged: function (callback) {
            return subscribeSharedIdeState(w, callback);
          }
        };
        if (cachedIdeBridgeByWindow && isWeakMapKey(w)) {
          cachedIdeBridgeByWindow.set(w, {
            fetchRef: w.fetch,
            originKey: originKey,
            bridge: ideBridge
          });
        }
        return ideBridge;
      }
    } catch (err) {
      // 非宿主环境（例如离线预览或单元测试）静默回退
    }
    return null;
  }

  /**
   * 按 (window, bridge) 复用的单一宿主状态中心：
   * - 整个窗口仅向底层 bridge.onStateChanged 注册唯一常驻回调并持有强引用，
   *   右键面板 (.ces-set) 开关仅增删内存订阅者 Set，绝不触碰或移除底层 IPC/SSE 监听；
   * - 统一承载节流/去重的主动 getState() 对账拉取，与推送通道形成双保险并写入 trace 诊断埋点。
   */
  function getHostStateHub(win, bridge) {
    if (!bridge || typeof bridge !== "object") return null;
    var w = win || (typeof window !== "undefined" ? window : globalRoot);
    var hubMap = null;
    if (hostStateHubsByWindow && isWeakMapKey(w) && (typeof WeakMap === "function" || typeof Map === "function")) {
      hubMap = hostStateHubsByWindow.get(w);
      if (!hubMap) {
        hubMap = typeof WeakMap === "function" ? new WeakMap() : new Map();
        hostStateHubsByWindow.set(w, hubMap);
      }
    } else if (fallbackHostStateHubs) {
      hubMap = fallbackHostStateHubs;
    }

    if (hubMap && hubMap.has(bridge)) {
      return hubMap.get(bridge);
    }

    var subscribers = new Set();
    var offUnderlying = null;
    var underlyingCallback = null;
    var lastState = null;
    var inFlightPull = null;
    var lastPullMs = 0;
    var pullSeq = 0;

    function dispatchState(st, source, reason) {
      if (!st || typeof st !== "object") return;
      if (source === "push" || source === "local") {
        pullSeq += 1;
        inFlightPull = null;
      }
      lastState = st;
      var changed = applyRemoteAppearancePatch(st, w);
      tracePush(source === "push" ? "bridge-state-push" : "bridge-state-pull", {
        platform: bridge.platform || "unknown",
        reason: reason || source,
        changed: changed,
        subscribers: subscribers.size,
        geminiStyle: st.geminiStyle,
        geminiThumb: st.geminiThumb,
        motion: st.motion,
        ticks: st.ticks
      });
      var snapshotList = Array.from(subscribers);
      for (var i = 0; i < snapshotList.length; i += 1) {
        try {
          snapshotList[i](st);
        } catch (err) {
          // 隔离单个订阅者异常，防止中断后续同步链路
        }
      }
    }

    function ensureUnderlyingSubscription() {
      if (offUnderlying || typeof bridge.onStateChanged !== "function") return;
      underlyingCallback = function (st) {
        dispatchState(st, "push", "bridge-push");
      };
      try {
        var disposer = bridge.onStateChanged(underlyingCallback);
        offUnderlying = typeof disposer === "function" ? disposer : function () {};
        tracePush("bridge-hub-attach", {
          platform: bridge.platform || "unknown",
          subscribers: subscribers.size
        });
      } catch (err) {
        underlyingCallback = null;
        offUnderlying = null;
      }
    }

    function detachUnderlyingIfIdle() {
      if (subscribers.size > 0 || !offUnderlying) return;
      // 作废卸载前仍在途的 getState() 响应，避免卸载后回写设置或残留 Promise 引用
      pullSeq += 1;
      inFlightPull = null;
      var disposer = offUnderlying;
      offUnderlying = null;
      underlyingCallback = null;
      try {
        disposer();
      } catch (err) {}
      tracePush("bridge-hub-detach", {
        platform: bridge.platform || "unknown"
      });
    }

    var hub = {
      bridge: bridge,
      subscribe: function (listener) {
        if (typeof listener !== "function") return function () {};
        subscribers.add(listener);
        ensureUnderlyingSubscription();
        var active = true;
        return function () {
          if (!active) return;
          active = false;
          subscribers.delete(listener);
          detachUnderlyingIfIdle();
        };
      },
      pullState: function (reason, pullOpts) {
        if (typeof bridge.getState !== "function") {
          return Promise.resolve(lastState);
        }
        var pOpts = pullOpts || {};
        var force = Boolean(pOpts.force);
        var minInterval = typeof pOpts.minIntervalMs === "number" ? pOpts.minIntervalMs : 250;
        if (!force && inFlightPull) {
          return inFlightPull;
        }
        var now = Date.now();
        if (!force && lastPullMs > 0 && now - lastPullMs < minInterval) {
          return Promise.resolve(lastState);
        }
        lastPullMs = now;
        var reqSeq = ++pullSeq;
        var rawPull;
        try {
          rawPull = bridge.getState();
        } catch (syncErr) {
          tracePush("bridge-state-pull-error", {
            platform: bridge.platform || "unknown",
            reason: reason || "getState",
            err: syncErr && syncErr.message ? syncErr.message : String(syncErr || "error")
          });
          return Promise.reject(syncErr);
        }
        var reqPromise = Promise.resolve(rawPull)
          .then(
            function (st) {
              if (inFlightPull === reqPromise) inFlightPull = null;
              // 已有更新代际的强制拉取或实时推送到达时，丢弃过期响应防止状态回退
              if (reqSeq !== pullSeq) {
                return lastState;
              }
              if (st && typeof st === "object") {
                dispatchState(st, "pull", reason || "getState");
              }
              return st;
            },
            function (err) {
              if (inFlightPull === reqPromise) inFlightPull = null;
              tracePush("bridge-state-pull-error", {
                platform: bridge.platform || "unknown",
                reason: reason || "getState",
                err: err && err.message ? err.message : String(err || "error")
              });
              throw err;
            }
          );
        inFlightPull = reqPromise;
        return reqPromise;
      },
      bumpSeq: function () {
        pullSeq += 1;
        inFlightPull = null;
        return pullSeq;
      },
      getSeq: function () {
        return pullSeq;
      },
      notifyState: function (st, reason) {
        dispatchState(st, "local", reason || "local-ack");
      },
      getLastState: function () {
        return lastState;
      },
      getSubscriberCount: function () {
        return subscribers.size;
      }
    };

    if (hubMap) {
      hubMap.set(bridge, hub);
    }
    return hub;
  }

  // ── 应用内原生风格更新就绪 Toast ─────────────────────────────────────────────
  function showUpdateReadyToast(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) return function () {};
    installStyles(doc);

    var prev = doc.querySelector(".ces-update-toast");
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var version = String(opts.version || PLUGIN_VERSION);
    var isIde = opts.platform === "ide";
    var locale = opts.locale ? resolveUiLocale(opts.locale) : detectUiLocale(win);
    var isDark = true;
    try {
      isDark = surfaceIsDark(win, doc);
    } catch (err) {
      isDark = true;
    }

    var toast = doc.createElement("div");
    toast.className = "ces-update-toast" + (isDark ? "" : " is-light");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    var titleEl = doc.createElement("div");
    titleEl.className = "ces-update-toast-title";
    titleEl.textContent = t(locale, "updateToastTitle", { version: version });
    toast.appendChild(titleEl);

    var descEl = doc.createElement("div");
    descEl.className = "ces-update-toast-desc";
    descEl.textContent = t(locale, isIde ? "updateToastDescIde" : "updateToastDescDesktop");
    toast.appendChild(descEl);

    var actionsEl = doc.createElement("div");
    actionsEl.className = "ces-update-toast-actions";

    var laterBtn = doc.createElement("button");
    laterBtn.type = "button";
    laterBtn.className = "ces-update-toast-btn";
    laterBtn.textContent = t(locale, "later");

    var restartBtn = doc.createElement("button");
    restartBtn.type = "button";
    restartBtn.className = "ces-update-toast-btn is-primary";
    restartBtn.textContent = t(locale, isIde ? "reloadNow" : "restartNow");

    function dismiss() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      if (typeof opts.onDismiss === "function") {
        opts.onDismiss();
      }
    }

    laterBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      dismiss();
    });

    restartBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      restartBtn.disabled = true;
      restartBtn.textContent = t(locale, isIde ? "reloading" : "restarting");
      if (typeof opts.onRestart === "function") {
        Promise.resolve(opts.onRestart()).catch(function () {
          restartBtn.disabled = false;
          restartBtn.textContent = t(locale, isIde ? "reloadNow" : "restartNow");
        });
      }
    });

    actionsEl.appendChild(laterBtn);
    actionsEl.appendChild(restartBtn);
    toast.appendChild(actionsEl);
    doc.body.appendChild(toast);
    return dismiss;
  }

  function showUninstallCompleteToast(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) return function () {};
    installStyles(doc);

    var prev = doc.querySelector(".ces-update-toast");
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var isIde = opts.platform === "ide";
    var locale = opts.locale ? resolveUiLocale(opts.locale) : detectUiLocale(win);
    var isDark = true;
    try {
      isDark = surfaceIsDark(win, doc);
    } catch (err) {
      isDark = true;
    }

    var toast = doc.createElement("div");
    toast.className = "ces-update-toast" + (isDark ? "" : " is-light");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    var titleEl = doc.createElement("div");
    titleEl.className = "ces-update-toast-title";
    titleEl.textContent = t(locale, "uninstallToastTitle");
    toast.appendChild(titleEl);

    var descEl = doc.createElement("div");
    descEl.className = "ces-update-toast-desc";
    descEl.textContent = t(locale, isIde ? "uninstallToastDescIde" : "uninstallToastDescDesktop");
    toast.appendChild(descEl);

    var actionsEl = doc.createElement("div");
    actionsEl.className = "ces-update-toast-actions";

    var laterBtn = doc.createElement("button");
    laterBtn.type = "button";
    laterBtn.className = "ces-update-toast-btn";
    laterBtn.textContent = t(locale, "later");

    var restartBtn = doc.createElement("button");
    restartBtn.type = "button";
    restartBtn.className = "ces-update-toast-btn is-primary";
    restartBtn.textContent = t(locale, isIde ? "reloadNow" : "restartNow");

    function dismiss() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }

    laterBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      dismiss();
    });

    restartBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      restartBtn.disabled = true;
      restartBtn.textContent = t(locale, isIde ? "reloading" : "restarting");
      if (typeof opts.onRestart === "function") {
        Promise.resolve(opts.onRestart()).catch(function () {
          restartBtn.disabled = false;
          restartBtn.textContent = t(locale, isIde ? "reloadNow" : "restartNow");
        });
      }
    });

    actionsEl.appendChild(laterBtn);
    actionsEl.appendChild(restartBtn);
    toast.appendChild(actionsEl);
    doc.body.appendChild(toast);
    return dismiss;
  }

  function showLegacyStyleNoticeToast(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) return function () {};
    installStyles(doc);

    var prev = doc.querySelector(".ces-legacy-style-toast");
    if (prev) {
      if (typeof prev.__cesClose === "function") {
        try { prev.__cesClose(); } catch (err) {}
      } else if (prev.parentNode) {
        prev.parentNode.removeChild(prev);
      }
    }

    var locale = opts.locale ? resolveUiLocale(opts.locale) : detectUiLocale(win);
    var toast = doc.createElement("div");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("data-ces-notice", "legacy-gemini-style");

    function syncToastTheme() {
      var isDark = true;
      try {
        isDark = surfaceIsDark(win, doc);
      } catch (err) {
        isDark = true;
      }
      toast.className = "ces-legacy-style-toast" + (isDark ? "" : " is-light");
    }
    syncToastTheme();
    var offTheme = observeHostThemeChanges(doc, win, syncToastTheme);

    var headEl = doc.createElement("div");
    headEl.className = "ces-legacy-style-toast-head";

    var titleWrap = doc.createElement("div");
    titleWrap.className = "ces-legacy-style-toast-title-wrap";

    var starEl = doc.createElement("span");
    starEl.className = "ces-legacy-style-toast-star";
    starEl.setAttribute("aria-hidden", "true");
    starEl.textContent = "✦";

    var titleEl = doc.createElement("div");
    titleEl.className = "ces-legacy-style-toast-title";
    titleEl.textContent = t(locale, "legacyStyleToastTitle");

    titleWrap.appendChild(starEl);
    titleWrap.appendChild(titleEl);

    var closeIconBtn = doc.createElement("button");
    closeIconBtn.type = "button";
    closeIconBtn.className = "ces-legacy-style-toast-close";
    closeIconBtn.setAttribute("aria-label", t(locale, "legacyStyleToastCloseAria"));
    closeIconBtn.setAttribute("data-ces-action", "legacy-notice-close");
    closeIconBtn.textContent = "×";

    headEl.appendChild(titleWrap);
    headEl.appendChild(closeIconBtn);
    toast.appendChild(headEl);

    var descEl = doc.createElement("div");
    descEl.className = "ces-legacy-style-toast-desc";
    descEl.textContent = t(locale, "legacyStyleToastDesc");
    toast.appendChild(descEl);

    var actionsEl = doc.createElement("div");
    actionsEl.className = "ces-update-toast-actions";

    var gotItBtn = doc.createElement("button");
    gotItBtn.type = "button";
    gotItBtn.className = "ces-update-toast-btn";
    gotItBtn.setAttribute("data-ces-action", "legacy-notice-got-it");
    gotItBtn.textContent = t(locale, "legacyStyleToastGotIt");

    var switchBtn = doc.createElement("button");
    switchBtn.type = "button";
    switchBtn.className = "ces-update-toast-btn is-primary";
    switchBtn.setAttribute("data-ces-action", "legacy-notice-switch");
    switchBtn.textContent = t(locale, "legacyStyleToastSwitchNow");

    var closed = false;
    function stopToastBubble(ev) {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    }
    toast.addEventListener("pointerdown", stopToastBubble);
    toast.addEventListener("mousedown", stopToastBubble);
    toast.addEventListener("click", stopToastBubble);

    function teardown() {
      if (closed) return false;
      closed = true;
      try { toast.removeEventListener("pointerdown", stopToastBubble); } catch (err) {}
      try { toast.removeEventListener("mousedown", stopToastBubble); } catch (err) {}
      try { toast.removeEventListener("click", stopToastBubble); } catch (err) {}
      if (offTheme) {
        try { offTheme(); } catch (err) {}
        offTheme = null;
      }
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      return true;
    }
    toast.__cesClose = teardown;

    function dismissByUser() {
      if (!teardown()) return;
      if (typeof opts.onDismiss === "function") {
        opts.onDismiss();
      }
    }

    closeIconBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      dismissByUser();
    });

    gotItBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      dismissByUser();
    });

    switchBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (!teardown()) return;
      if (typeof opts.onSwitch === "function") {
        opts.onSwitch();
      }
    });

    actionsEl.appendChild(gotItBtn);
    actionsEl.appendChild(switchBtn);
    toast.appendChild(actionsEl);
    doc.body.appendChild(toast);
    return teardown;
  }

  function formatRelativeCheckTime(ts, locale) {
    var loc = locale || "en";
    var raw = Number(ts || 0);
    if (!raw) return t(loc, "lastCheckNever");
    var ms = raw > 1e11 ? raw : raw * 1000;
    var diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (diffMin < 1) return t(loc, "timeJustNow");
    if (diffMin < 60) return t(loc, "timeMinutesAgo", { n: diffMin });
    var diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return t(loc, "timeHoursAgo", { n: diffHour });
    return t(loc, "timeDaysAgo", { n: Math.floor(diffHour / 24) });
  }

  function createSliderBrandIcon(doc) {
    if (typeof doc.createElementNS !== "function") {
      var fallback = doc.createElement("span");
      fallback.className = "ces-set-logo";
      fallback.setAttribute("aria-hidden", "true");
      return fallback;
    }
    var NS = "http://www.w3.org/2000/svg";
    var svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("fill", "none");
    svg.setAttribute("class", "ces-set-logo");
    svg.setAttribute("aria-hidden", "true");
    var bg = doc.createElementNS(NS, "rect");
    bg.setAttribute("x", "4");
    bg.setAttribute("y", "4");
    bg.setAttribute("width", "56");
    bg.setAttribute("height", "56");
    bg.setAttribute("rx", "14");
    bg.setAttribute("fill", "#23173d");
    bg.setAttribute("stroke", "rgba(168,85,247,0.55)");
    bg.setAttribute("stroke-width", "3");
    var track = doc.createElementNS(NS, "rect");
    track.setAttribute("x", "10");
    track.setAttribute("y", "23");
    track.setAttribute("width", "44");
    track.setAttribute("height", "18");
    track.setAttribute("rx", "9");
    track.setAttribute("fill", "rgba(255,255,255,0.14)");
    var act = doc.createElementNS(NS, "rect");
    act.setAttribute("x", "10");
    act.setAttribute("y", "23");
    act.setAttribute("width", "35");
    act.setAttribute("height", "18");
    act.setAttribute("rx", "9");
    act.setAttribute("fill", "#9333ea");
    var knob = doc.createElementNS(NS, "circle");
    knob.setAttribute("cx", "43");
    knob.setAttribute("cy", "32");
    knob.setAttribute("r", "7.5");
    knob.setAttribute("fill", "#ffffff");
    svg.appendChild(bg);
    svg.appendChild(track);
    svg.appendChild(act);
    svg.appendChild(knob);
    return svg;
  }

  // ── 右键 / 长按 设置面板（单页纵向布局：外观 + 图二更新区 + 底部红色二次确认卸载） ──
  function openSettingsPanel(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) return function () {};
    installStyles(doc);

    var prev = doc.querySelector(".ces-set");
    if (prev) {
      if (typeof prev.__cesClose === "function") {
        try { prev.__cesClose(); } catch (err) {}
      } else if (prev.parentNode) {
        prev.parentNode.removeChild(prev);
      }
    }

    var bridge = resolveHostBridge(win, opts.bridge);
    var locale = opts.locale ? resolveUiLocale(opts.locale) : detectUiLocale(win);
    var isDark = true;
    try {
      isDark = surfaceIsDark(win, doc);
    } catch (err) {
      isDark = true;
    }

    var panel = doc.createElement("div");
    panel.className = "ces-set" + (isDark ? "" : " is-light");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", t(locale, "panelAriaLabel"));

    var x = typeof opts.x === "number" ? opts.x : 120;
    var y = typeof opts.y === "number" ? opts.y : 120;
    var anchorElement = opts.anchorElement || null;

    function positionPanel() {
      var MARGIN = 10;
      var FLIP_GAP = 6;
      var SIDE_GAP = 10;
      var vw = (win && win.innerWidth) || (doc.documentElement && doc.documentElement.clientWidth) || 800;
      var vh = (win && win.innerHeight) || (doc.documentElement && doc.documentElement.clientHeight) || 600;
      var rect = typeof panel.getBoundingClientRect === "function" ? panel.getBoundingClientRect() : null;
      var rectW = rect && rect.width > 0 ? rect.width : 316;
      var rectH = rect && rect.height > 0 ? rect.height : (bridge ? 560 : 300);

      var anchorRect = null;
      if (anchorElement && anchorElement.isConnected !== false && typeof anchorElement.getBoundingClientRect === "function") {
        try {
          var ar = anchorElement.getBoundingClientRect();
          if (ar && ar.width > 0 && ar.height > 0) {
            anchorRect = ar;
          }
        } catch (err) {
          anchorRect = null;
        }
      }

      var targetLeft;
      var targetTop;
      var placedBeside = false;

      // 优先贴靠模型选择菜单右外侧（空间不足时贴左外侧），与滑条左右并排零遮挡，方便边点边对比
      if (anchorRect) {
        if (anchorRect.right + SIDE_GAP + rectW + MARGIN <= vw) {
          targetLeft = anchorRect.right + SIDE_GAP;
          placedBeside = true;
        } else if (anchorRect.left - SIDE_GAP - rectW >= MARGIN) {
          targetLeft = anchorRect.left - SIDE_GAP - rectW;
          placedBeside = true;
        }
      }

      if (placedBeside) {
        // 并排模式优先与模型菜单底边齐平，切换显隐星穹按钮时底边稳态不跳动
        targetTop = anchorRect.bottom - rectH;
      } else {
        targetLeft = x + rectW + MARGIN <= vw ? x : vw - rectW - MARGIN;
        if (y + rectH + MARGIN <= vh) {
          targetTop = y;
        } else if (y - rectH - FLIP_GAP >= MARGIN) {
          targetTop = y - rectH - FLIP_GAP;
        } else {
          targetTop = vh - rectH - MARGIN;
        }
      }

      var clampedLeft = Math.max(MARGIN, Math.min(Math.max(MARGIN, vw - rectW - MARGIN), targetLeft));
      var clampedTop = Math.max(MARGIN, Math.min(Math.max(MARGIN, vh - rectH - MARGIN), targetTop));

      panel.style.left = Math.round(clampedLeft) + "px";
      panel.style.top = Math.round(clampedTop) + "px";
    }

    var head = doc.createElement("div");
    head.className = "ces-set-head";
    var brandSpan = doc.createElement("span");
    brandSpan.className = "ces-set-head-brand";
    brandSpan.appendChild(createSliderBrandIcon(doc));
    var titleSpan = doc.createElement("span");
    titleSpan.textContent = t(locale, "panelTitle");
    brandSpan.appendChild(titleSpan);
    var verSpan = doc.createElement("span");
    verSpan.className = "ces-set-ver";
    verSpan.textContent = "v" + PLUGIN_VERSION;
    head.appendChild(brandSpan);
    head.appendChild(verSpan);
    panel.appendChild(head);

    var appearancePane = doc.createElement("div");
    appearancePane.className = "ces-set-pane";
    appearancePane.setAttribute("data-ces-section", "appearance");

    var optButtons = [];
    var geminiThumbGroupEl = null;
    function refreshActiveButtons() {
      var cur = readSettings(win);
      for (var i = 0; i < optButtons.length; i += 1) {
        var item = optButtons[i];
        var isOn = cur[item.key] === item.value;
        if (isOn) item.btn.classList.add("is-on");
        else item.btn.classList.remove("is-on");
        item.btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      }
      if (geminiThumbGroupEl) {
        var shouldHideThumb = cur.geminiStyle !== "gemini";
        var visibilityChanged = Boolean(geminiThumbGroupEl.hidden) !== shouldHideThumb;
        geminiThumbGroupEl.hidden = shouldHideThumb;
        if (visibilityChanged && panel.parentNode) {
          positionPanel();
        }
      }
    }

    var SCHEMA_I18N_KEYS = {
      geminiStyle: {
        label: "geminiStyleLabel",
        options: {
          codex: { label: "geminiStyleCodex", hint: "geminiStyleCodexHint" },
          gemini: { label: "geminiStyleGemini", hint: "geminiStyleGeminiHint" }
        }
      },
      geminiThumb: {
        label: "geminiThumbLabel",
        options: {
          "bridge-evo": { label: "geminiThumbBridge", hint: "geminiThumbBridgeHint" },
          "armillary-evo": { label: "geminiThumbArmillary", hint: "geminiThumbArmillaryHint" },
          "astrolabe-evo": { label: "geminiThumbAstrolabe", hint: "geminiThumbAstrolabeHint" }
        }
      },
      motion: {
        label: "motionLabel",
        options: {
          full: { label: "motionFull", hint: "motionFullHint" },
          fast: { label: "motionFast", hint: "motionFastHint" },
          quick: { label: "motionQuick", hint: "motionQuickHint" }
        }
      },
      ticks: {
        label: "ticksLabel",
        options: {
          highlight: { label: "ticksHighlight", hint: "ticksHighlightHint" },
          dim: { label: "ticksDim", hint: "ticksDimHint" },
          hidden: { label: "ticksHidden", hint: "ticksHiddenHint" }
        }
      }
    };

    for (var sIdx = 0; sIdx < SETTINGS_SCHEMA.length; sIdx += 1) {
      (function (schemaItem) {
        var i18nGroup = SCHEMA_I18N_KEYS[schemaItem.key] || null;
        var group = doc.createElement("div");
        group.className = "ces-set-group";
        group.setAttribute("data-ces-group", schemaItem.key);
        if (schemaItem.key === "geminiThumb") {
          geminiThumbGroupEl = group;
        }
        var label = doc.createElement("div");
        label.className = "ces-set-label";
        label.textContent = i18nGroup ? t(locale, i18nGroup.label) : schemaItem.label;
        group.appendChild(label);

        var row = doc.createElement("div");
        row.className = "ces-set-opts";
        for (var oIdx = 0; oIdx < schemaItem.options.length; oIdx += 1) {
          (function (optionItem) {
            var optI18n = i18nGroup && i18nGroup.options[optionItem.value];
            var btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "ces-set-opt";
            btn.textContent = optI18n ? t(locale, optI18n.label) : optionItem.label;
            var hintText = optI18n ? t(locale, optI18n.hint) : optionItem.hint;
            if (hintText) btn.title = hintText;
            btn.addEventListener("click", function (ev) {
              ev.stopPropagation();
              var patch = {};
              patch[schemaItem.key] = optionItem.value;
              writeSettings(patch, win);
              refreshActiveButtons();
            });
            optButtons.push({ key: schemaItem.key, value: optionItem.value, btn: btn });
            row.appendChild(btn);
          })(schemaItem.options[oIdx]);
        }
        group.appendChild(row);
        appearancePane.appendChild(group);
      })(SETTINGS_SCHEMA[sIdx]);
    }
    panel.appendChild(appearancePane);

    var applyRemoteHostState = null;
    var offBridgeState = null;
    var hostHub = bridge ? getHostStateHub(win, bridge) : null;
    var panelClosed = false;
    var mirrorSavedTimer = null;

    if (bridge) {
      (function () {
        var updateSec = doc.createElement("div");
        updateSec.className = "ces-set-sec";
        updateSec.setAttribute("data-ces-section", "update");

        var secTag = doc.createElement("div");
        secTag.className = "ces-set-sec-tag";
        secTag.textContent = t(locale, "updateSectionTag");
        updateSec.appendChild(secTag);

        var pendingBanner = doc.createElement("div");
        pendingBanner.className = "ces-set-pending";
        pendingBanner.setAttribute("data-ces-part", "pending-banner");
        var pendingInfo = doc.createElement("div");
        pendingInfo.className = "ces-set-card-info";
        var pendingTitle = doc.createElement("div");
        pendingTitle.className = "ces-set-card-title";
        pendingTitle.textContent = t(locale, "pendingTitleFallback");
        var pendingDesc = doc.createElement("div");
        pendingDesc.className = "ces-set-card-desc";
        pendingDesc.textContent = t(locale, bridge.platform === "ide" ? "pendingDescIde" : "pendingDescDesktop");
        pendingInfo.appendChild(pendingTitle);
        pendingInfo.appendChild(pendingDesc);
        var relaunchBtn = doc.createElement("button");
        relaunchBtn.type = "button";
        relaunchBtn.className = "ces-set-primary-btn";
        relaunchBtn.textContent = t(locale, bridge.platform === "ide" ? "relaunchNowIde" : "relaunchNowDesktop");
        relaunchBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (typeof bridge.relaunch === "function") {
            void bridge.relaunch();
          }
        });
        pendingBanner.appendChild(pendingInfo);
        pendingBanner.appendChild(relaunchBtn);
        updateSec.appendChild(pendingBanner);

        // 卡片 1：当前版本 + 上次检查 + 检查更新
        var cardVer = doc.createElement("div");
        cardVer.className = "ces-set-card";
        var cardVerRow = doc.createElement("div");
        cardVerRow.className = "ces-set-card-row";
        var cardVerInfo = doc.createElement("div");
        cardVerInfo.className = "ces-set-card-info";
        var cardVerTitle = doc.createElement("div");
        cardVerTitle.className = "ces-set-card-title";
        cardVerTitle.textContent = t(locale, "currentVersion", { version: PLUGIN_VERSION });
        var cardVerDesc = doc.createElement("div");
        cardVerDesc.className = "ces-set-card-desc";
        cardVerDesc.textContent = t(locale, "lastCheckPrefix", { time: t(locale, "lastCheckNever") });
        cardVerInfo.appendChild(cardVerTitle);
        cardVerInfo.appendChild(cardVerDesc);
        var checkBtn = doc.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "ces-set-primary-btn";
        checkBtn.textContent = t(locale, "checkUpdate");
        cardVerRow.appendChild(cardVerInfo);
        cardVerRow.appendChild(checkBtn);
        cardVer.appendChild(cardVerRow);
        updateSec.appendChild(cardVer);

        // 卡片 2：每 12 小时自动检查更新开关
        var cardAuto = doc.createElement("div");
        cardAuto.className = "ces-set-card";
        var cardAutoRow = doc.createElement("div");
        cardAutoRow.className = "ces-set-card-row";
        var cardAutoInfo = doc.createElement("div");
        cardAutoInfo.className = "ces-set-card-info";
        var cardAutoTitle = doc.createElement("div");
        cardAutoTitle.className = "ces-set-card-title";
        cardAutoTitle.textContent = t(locale, "autoUpdateTitle");
        var cardAutoDesc = doc.createElement("div");
        cardAutoDesc.className = "ces-set-card-desc";
        cardAutoDesc.textContent = t(locale, "autoUpdateDesc");
        cardAutoInfo.appendChild(cardAutoTitle);
        cardAutoInfo.appendChild(cardAutoDesc);
        var autoToggleBtn = doc.createElement("button");
        autoToggleBtn.type = "button";
        autoToggleBtn.className = "ces-set-primary-btn";
        autoToggleBtn.setAttribute("data-ces-action", "toggle-auto-update");
        autoToggleBtn.textContent = t(locale, "enabled");
        cardAutoRow.appendChild(cardAutoInfo);
        cardAutoRow.appendChild(autoToggleBtn);
        cardAuto.appendChild(cardAutoRow);
        updateSec.appendChild(cardAuto);

        // 卡片 3：GitHub 镜像前缀 + 保存按钮
        var cardMirror = doc.createElement("div");
        cardMirror.className = "ces-set-card";
        var mirrorTitle = doc.createElement("div");
        mirrorTitle.className = "ces-set-card-title";
        mirrorTitle.textContent = t(locale, "mirrorTitle");
        var mirrorDesc = doc.createElement("div");
        mirrorDesc.className = "ces-set-card-desc";
        mirrorDesc.textContent = t(locale, "mirrorDesc");
        var mirrorRow = doc.createElement("div");
        mirrorRow.className = "ces-set-mirror-row";
        var mirrorInput = doc.createElement("input");
        mirrorInput.type = "text";
        mirrorInput.className = "ces-set-input";
        mirrorInput.placeholder = t(locale, "mirrorPlaceholder");
        var saveMirrorBtn = doc.createElement("button");
        saveMirrorBtn.type = "button";
        saveMirrorBtn.className = "ces-set-primary-btn";
        saveMirrorBtn.setAttribute("data-ces-action", "save-mirror");
        saveMirrorBtn.textContent = t(locale, "save");
        mirrorRow.appendChild(mirrorInput);
        mirrorRow.appendChild(saveMirrorBtn);
        cardMirror.appendChild(mirrorTitle);
        cardMirror.appendChild(mirrorDesc);
        cardMirror.appendChild(mirrorRow);
        updateSec.appendChild(cardMirror);

        var currentAutoUpdate = true;
        var customHint = "";
        var clearedStalePendingInPanel = false;
        var hasPositionedRemoteState = false;

        applyRemoteHostState = function (st) {
          if (panelClosed || !st || typeof st !== "object") return;
          var hadPendingVisible = pendingBanner.classList.contains("is-visible");
          currentAutoUpdate = st.autoUpdate !== false;
          if (currentAutoUpdate) {
            autoToggleBtn.classList.remove("is-off");
            autoToggleBtn.textContent = t(locale, "enabled");
          } else {
            autoToggleBtn.classList.add("is-off");
            autoToggleBtn.textContent = t(locale, "disabled");
          }
          if (typeof st.mirrorPrefix === "string" && doc.activeElement !== mirrorInput) {
            mirrorInput.value = st.mirrorPrefix;
          }
          if (st.version) {
            verSpan.textContent = "v" + st.version;
            cardVerTitle.textContent = t(locale, "currentVersion", { version: st.version });
          }
          var nextPendingVisible = hasActionablePendingUpdate(st, PLUGIN_VERSION);
          if (nextPendingVisible) {
            pendingBanner.classList.add("is-visible");
            pendingTitle.textContent = t(locale, "pendingTitle", { version: st.pendingUpdateVersion });
          } else {
            pendingBanner.classList.remove("is-visible");
            // 若重启后 state.json 仍残留已生效的旧 pendingUpdateVersion（例如旧版 Loader 未清理），仅尝试自愈清除一次
            if (st.pendingUpdateVersion && !clearedStalePendingInPanel && typeof bridge.saveConfig === "function") {
              clearedStalePendingInPanel = true;
              Promise.resolve(bridge.saveConfig({ clearPendingUpdate: true })).catch(function () {});
            }
          }
          if (!customHint) {
            cardVerDesc.textContent = t(locale, "lastCheckPrefix", { time: formatRelativeCheckTime(st.lastCheckAt, locale) });
          }
          applyRemoteAppearancePatch(st, win);
          refreshActiveButtons();
          // 仅首屏同步或待重启横幅显隐变化时重算面板位置（星穹按钮组显隐已在 refreshActiveButtons 内独立触发定位）
          if (!hasPositionedRemoteState || hadPendingVisible !== nextPendingVisible) {
            hasPositionedRemoteState = true;
            positionPanel();
          }
        };

        autoToggleBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var nextAuto = !currentAutoUpdate;
          customHint = "";
          if (typeof bridge.saveConfig === "function") {
            var saveSeq = hostHub ? hostHub.bumpSeq() : 0;
            Promise.resolve(bridge.saveConfig({ autoUpdate: nextAuto }))
              .then(function (st) {
                if (!st || typeof st !== "object") return;
                if (hostHub && hostHub.getSeq() !== saveSeq) return;
                if (hostHub) {
                  hostHub.notifyState(st, "settings-auto-update");
                } else if (!panelClosed) {
                  applyRemoteHostState(st);
                }
              })
              .catch(function () {});
          }
        });

        var mirrorSaveToken = 0;
        function commitMirror() {
          customHint = "";
          if (typeof bridge.saveConfig === "function") {
            var reqToken = ++mirrorSaveToken;
            var saveSeq = hostHub ? hostHub.bumpSeq() : 0;
            Promise.resolve(bridge.saveConfig({ mirrorPrefix: mirrorInput.value.trim() }))
              .then(function (st) {
                if (st && typeof st === "object" && (!hostHub || hostHub.getSeq() === saveSeq)) {
                  if (hostHub) {
                    hostHub.notifyState(st, "settings-mirror-prefix");
                  } else if (!panelClosed) {
                    applyRemoteHostState(st);
                  }
                }
                if (panelClosed || reqToken !== mirrorSaveToken) return;
                saveMirrorBtn.textContent = t(locale, "saved");
                if (mirrorSavedTimer) {
                  clearTimeout(mirrorSavedTimer);
                  mirrorSavedTimer = null;
                }
                mirrorSavedTimer = setTimeout(function () {
                  mirrorSavedTimer = null;
                  if (panelClosed || reqToken !== mirrorSaveToken) return;
                  saveMirrorBtn.textContent = t(locale, "save");
                }, 1200);
              })
              .catch(function () {});
          }
        }
        saveMirrorBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          commitMirror();
        });
        mirrorInput.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") {
            ev.stopPropagation();
            commitMirror();
            mirrorInput.blur();
          }
        });

        checkBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (typeof bridge.checkUpdate !== "function") return;
          checkBtn.disabled = true;
          checkBtn.textContent = t(locale, "checkingUpdate");
          customHint = t(locale, "checkingRelease");
          cardVerDesc.textContent = customHint;
          positionPanel();
          Promise.resolve(bridge.checkUpdate())
            .then(function (res) {
              if (res && res.status === "updated" && res.version) {
                // 优先复用宿主实例托管的 presentUpdateToast；即使面板已关闭也必须弹出全局更新提示
                var activeInst = win && win.__agCodexEffortSliderInstance;
                if (activeInst && typeof activeInst.presentUpdateToast === "function") {
                  activeInst.presentUpdateToast(res.version, { force: true });
                } else {
                  showUpdateReadyToast({
                    document: doc,
                    window: win,
                    locale: locale,
                    version: res.version,
                    platform: bridge.platform,
                    onRestart: function () {
                      return typeof bridge.relaunch === "function" ? bridge.relaunch() : null;
                    }
                  });
                }
              }
              if (panelClosed) {
                if (res && res.state && hostHub) {
                  hostHub.notifyState(res.state, "settings-check-update");
                }
                return;
              }
              checkBtn.disabled = false;
              checkBtn.textContent = t(locale, "checkUpdate");
              if (res && res.status === "updated" && res.version) {
                customHint = t(locale, "downloadedReady", { version: res.version });
                cardVerDesc.textContent = customHint;
              } else if (res && res.status === "up_to_date") {
                customHint = t(locale, "upToDate", { version: res.version || PLUGIN_VERSION });
                cardVerDesc.textContent = customHint;
              } else if (res && res.message) {
                customHint = res.message;
                cardVerDesc.textContent = customHint;
              } else {
                customHint = "";
              }
              if (res && res.state) applyRemoteHostState(res.state);
              positionPanel();
            })
            .catch(function (err) {
              if (panelClosed) return;
              checkBtn.disabled = false;
              checkBtn.textContent = t(locale, "checkUpdate");
              customHint = t(locale, "checkFailed", { err: err && err.message ? err.message : t(locale, "networkError") });
              cardVerDesc.textContent = customHint;
              positionPanel();
            });
        });

        if (hostHub) {
          offBridgeState = hostHub.subscribe(applyRemoteHostState);
          if (typeof bridge.getState === "function") {
            hostHub.pullState("settings-panel-open", { force: true })
              .catch(function () {
                if (panelClosed) return;
                cardVerDesc.textContent = t(locale, "stateReadFailed");
                positionPanel();
              });
          }
        }

        panel.appendChild(updateSec);
      })();
    }

    var actions = doc.createElement("div");
    actions.className = "ces-set-actions";

    var copyBtn = doc.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "ces-set-btn";
    copyBtn.textContent = t(locale, "copyDiag");
    copyBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var payload = JSON.stringify(dumpTrace(win), null, 2);
      try {
        if (win && win.navigator && win.navigator.clipboard && typeof win.navigator.clipboard.writeText === "function") {
          win.navigator.clipboard.writeText(payload);
        }
      } catch (err) {
        // 忽略剪贴板权限错误
      }
      copyBtn.textContent = t(locale, "copied");
    });

    var resetBtn = doc.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ces-set-btn";
    resetBtn.textContent = t(locale, "resetDefault");
    resetBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      resetSettings(win);
      refreshActiveButtons();
    });

    var closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ces-set-btn";
    closeBtn.textContent = t(locale, "close");

    actions.appendChild(copyBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(closeBtn);
    panel.appendChild(actions);

    if (bridge) {
      (function () {
        var dangerZone = doc.createElement("div");
        dangerZone.className = "ces-set-danger-zone";
        dangerZone.setAttribute("data-ces-section", "danger");

        var uninstallOpenBtn = doc.createElement("button");
        uninstallOpenBtn.type = "button";
        uninstallOpenBtn.className = "ces-set-danger-btn";
        uninstallOpenBtn.setAttribute("data-ces-action", "uninstall-open");
        uninstallOpenBtn.textContent = t(locale, "uninstallBtn");

        var confirmBox = doc.createElement("div");
        confirmBox.className = "ces-set-confirm-box";
        confirmBox.setAttribute("data-ces-part", "uninstall-confirm");
        confirmBox.hidden = true;

        var confirmTitle = doc.createElement("div");
        confirmTitle.className = "ces-set-card-title";
        confirmTitle.textContent = t(locale, "uninstallConfirmTitle");
        var confirmDesc = doc.createElement("div");
        confirmDesc.className = "ces-set-card-desc";
        confirmDesc.textContent = t(locale, "uninstallConfirmDesc");
        var confirmErr = doc.createElement("div");
        confirmErr.className = "ces-set-card-desc";
        confirmErr.style.color = "#f87171";
        confirmErr.hidden = true;

        var confirmActions = doc.createElement("div");
        confirmActions.className = "ces-set-confirm-actions";
        var cancelBtn = doc.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "ces-set-btn";
        cancelBtn.style.flex = "0 0 auto";
        cancelBtn.setAttribute("data-ces-action", "uninstall-cancel");
        cancelBtn.textContent = t(locale, "cancel");

        var confirmBtn = doc.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = "ces-set-danger-solid";
        confirmBtn.setAttribute("data-ces-action", "uninstall-confirm");
        confirmBtn.textContent = t(locale, "confirmUninstall");

        confirmActions.appendChild(cancelBtn);
        confirmActions.appendChild(confirmBtn);
        confirmBox.appendChild(confirmTitle);
        confirmBox.appendChild(confirmDesc);
        confirmBox.appendChild(confirmErr);
        confirmBox.appendChild(confirmActions);

        uninstallOpenBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          confirmBox.hidden = false;
          confirmErr.hidden = true;
          positionPanel();
        });

        cancelBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          confirmBox.hidden = true;
          positionPanel();
        });

        confirmBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (typeof bridge.uninstall !== "function") return;
          confirmBtn.disabled = true;
          confirmBtn.textContent = t(locale, "uninstalling");
          confirmErr.hidden = true;
          Promise.resolve(bridge.uninstall())
            .then(function (rep) {
              if (rep && rep.ok === false) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = t(locale, "confirmUninstall");
                confirmErr.textContent = Array.isArray(rep.errors) && rep.errors.length
                  ? rep.errors.join("; ")
                  : (rep.error || t(locale, "uninstallFailed"));
                confirmErr.hidden = false;
                positionPanel();
                return;
              }
              closePanel();
              if (typeof opts.onUninstalled === "function") {
                opts.onUninstalled();
              } else {
                if (win && win.__agCodexEffortSliderInstance && typeof win.__agCodexEffortSliderInstance.stop === "function") {
                  win.__agCodexEffortSliderInstance.stop();
                }
                showUninstallCompleteToast({
                  document: doc,
                  window: win,
                  locale: locale,
                  platform: bridge.platform,
                  onRestart: function () {
                    return typeof bridge.relaunch === "function" ? bridge.relaunch() : null;
                  }
                });
              }
            })
            .catch(function (err) {
              confirmBtn.disabled = false;
              confirmBtn.textContent = t(locale, "confirmUninstall");
              confirmErr.textContent = t(locale, "uninstallError", {
                err: err && err.message ? err.message : t(locale, "unknownError")
              });
              confirmErr.hidden = false;
              positionPanel();
            });
        });

        dangerZone.appendChild(uninstallOpenBtn);
        dangerZone.appendChild(confirmBox);
        panel.appendChild(dangerZone);
      })();
    }

    refreshActiveButtons();
    var offSettings = onSettingsChange(function () {
      refreshActiveButtons();
    }, win);

    function isEditableControl(target) {
      if (!target) return false;
      var tag = String(target.tagName || "").toUpperCase();
      return tag === "INPUT" || tag === "TEXTAREA" || Boolean(target.isContentEditable);
    }

    // 阻止面板内指针与焦点事件冒泡到 document/window，避免宿主 Popover/Menu 误判外部点击而关闭背后模型菜单
    function stopPanelBubble(ev) {
      if (!ev) return;
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    }
    function stopPanelPressBubble(ev) {
      if (!ev) return;
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (ev.type === "mousedown" && !isEditableControl(ev.target) && typeof ev.preventDefault === "function") {
        ev.preventDefault();
      }
    }

    panel.addEventListener("pointerdown", stopPanelPressBubble);
    panel.addEventListener("mousedown", stopPanelPressBubble);
    panel.addEventListener("pointerup", stopPanelBubble);
    panel.addEventListener("mouseup", stopPanelBubble);
    panel.addEventListener("click", stopPanelBubble);
    panel.addEventListener("focusin", stopPanelBubble);
    panel.addEventListener("focusout", stopPanelBubble);

    function syncPanelSurfaceTheme() {
      var darkNow = true;
      try {
        darkNow = surfaceIsDark(win, doc);
      } catch (err) {
        darkNow = true;
      }
      if (panel.classList) {
        if (darkNow) panel.classList.remove("is-light");
        else panel.classList.add("is-light");
      }
    }

    var offPanelTheme = observeHostThemeChanges(doc, win, syncPanelSurfaceTheme);

    function closePanel() {
      if (panelClosed) return;
      panelClosed = true;
      if (mirrorSavedTimer) {
        clearTimeout(mirrorSavedTimer);
        mirrorSavedTimer = null;
      }
      offSettings();
      if (offPanelTheme) {
        try { offPanelTheme(); } catch (err) {}
        offPanelTheme = null;
      }
      if (offBridgeState) {
        try { offBridgeState(); } catch (err) {}
        offBridgeState = null;
      }
      panel.removeEventListener("pointerdown", stopPanelPressBubble);
      panel.removeEventListener("mousedown", stopPanelPressBubble);
      panel.removeEventListener("pointerup", stopPanelBubble);
      panel.removeEventListener("mouseup", stopPanelBubble);
      panel.removeEventListener("click", stopPanelBubble);
      panel.removeEventListener("focusin", stopPanelBubble);
      panel.removeEventListener("focusout", stopPanelBubble);
      doc.removeEventListener("pointerdown", onDocPointerDown, true);
      doc.removeEventListener("keydown", onDocKeyDown, true);
      if (win && typeof win.removeEventListener === "function") {
        win.removeEventListener("resize", positionPanel);
      }
      // 及时释放对宿主 [role="menu"] 锚点（其上挂有 React Fiber）与关闭钩子的强引用
      anchorElement = null;
      if (panel.__cesClose === closePanel) {
        try { delete panel.__cesClose; } catch (err) { panel.__cesClose = null; }
      }
      if (panel.parentNode) panel.parentNode.removeChild(panel);
      if (typeof opts.onClose === "function") {
        try { opts.onClose(); } catch (err) {}
      }
    }

    panel.__cesClose = closePanel;

    closeBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      closePanel();
    });

    function isKeepAliveInteractiveTarget(target) {
      if (!target) return false;
      if (panel.contains(target)) return true;
      if (typeof target.closest === "function") {
        if (
          target.closest(
            ".ces-ag-section, .ces-inline, .ces-root, .ces-legacy-style-toast, .ces-update-toast, [data-testid='model-selector-panel'], [data-testid='orchestrator-picker-row']"
          )
        ) {
          return true;
        }
      }
      return false;
    }

    function onDocPointerDown(ev) {
      if (!isKeepAliveInteractiveTarget(ev && ev.target)) {
        closePanel();
      }
    }
    function onDocKeyDown(ev) {
      if (ev && ev.key === "Escape") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        closePanel();
      }
    }

    doc.addEventListener("pointerdown", onDocPointerDown, true);
    doc.addEventListener("keydown", onDocKeyDown, true);
    if (win && typeof win.addEventListener === "function") {
      win.addEventListener("resize", positionPanel);
    }

    panel.style.visibility = "hidden";
    doc.body.appendChild(panel);
    positionPanel();
    panel.style.visibility = "";
    return closePanel;
  }

  function installSettingsUi(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc) return { stop: function () {} };

    var activeClose = null;
    var longPressTimer = null;
    var pressStartPos = null;

    function isInsideSlider(target) {
      if (!target || typeof target.closest !== "function") return null;
      return target.closest(".ces-inline, .ces-root, .ces-ag-effort-row");
    }

    function isInsideSettingsPanel(target) {
      if (!target || typeof target.closest !== "function") return false;
      return Boolean(target.closest(".ces-set, .ces-legacy-style-toast, .ces-update-toast"));
    }

    function isEditableSettingsTarget(target) {
      if (!target) return false;
      var tag = String(target.tagName || "").toUpperCase();
      return tag === "INPUT" || tag === "TEXTAREA" || Boolean(target.isContentEditable);
    }

    function resolveSettingsAnchor(host) {
      if (!host || typeof host.closest !== "function") return host || null;
      return (
        host.closest('[role="menu"]') ||
        host.closest('[data-testid="model-selector-panel"]') ||
        host
      );
    }

    // 在启动阶段先于宿主菜单注册 window/document 捕获级护盾：仅拦截 pointerdown/mousedown 阻断宿主 outside-press，
    // 绝不在此处拦截 click（按 DOM 规范捕获阶段 stopImmediatePropagation 会截断事件下发导致按钮 click 失效）；
    // click / pointerup / mouseup 由 .ces-set 面板自身冒泡阶段 stopPropagation 防止回流到宿主
    function onDocSettingsCaptureGuard(ev) {
      if (!ev || !isInsideSettingsPanel(ev.target)) return;
      if (typeof ev.stopImmediatePropagation === "function") {
        ev.stopImmediatePropagation();
      }
      if (
        ev.type === "mousedown" &&
        !isEditableSettingsTarget(ev.target) &&
        typeof ev.preventDefault === "function"
      ) {
        ev.preventDefault();
      }
    }

    function clearLongPress() {
      if (longPressTimer !== null) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      pressStartPos = null;
    }

    function openPanelForHost(xPos, yPos, host) {
      if (activeClose) {
        var prevClose = activeClose;
        activeClose = null;
        prevClose();
      }
      var closeRef = null;
      closeRef = openSettingsPanel({
        document: doc,
        window: win,
        x: xPos,
        y: yPos,
        anchorElement: resolveSettingsAnchor(host),
        onClose: function () {
          if (activeClose === closeRef) {
            activeClose = null;
          }
        }
      });
      activeClose = closeRef;
    }

    function onContextMenu(ev) {
      var host = isInsideSlider(ev.target);
      if (!host) return;
      ev.preventDefault();
      ev.stopPropagation();
      openPanelForHost(ev.clientX || 120, ev.clientY || 120, host);
    }

    function onKeyDown(ev) {
      var host = isInsideSlider(ev.target);
      if (!host) return;
      if (ev.key === "ContextMenu" || (ev.key === "F10" && ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
        var rect = host.getBoundingClientRect ? host.getBoundingClientRect() : { left: 120, bottom: 120 };
        openPanelForHost(rect.left, rect.bottom + 4, host);
      }
    }

    function onPointerDown(ev) {
      if (isInsideSettingsPanel(ev && ev.target)) return;
      var host = isInsideSlider(ev.target);
      if (!host || ev.button === 2) return;
      clearLongPress();
      pressStartPos = { x: ev.clientX || 0, y: ev.clientY || 0 };
      longPressTimer = setTimeout(function () {
        longPressTimer = null;
        openPanelForHost(
          (pressStartPos && pressStartPos.x) || 120,
          (pressStartPos && pressStartPos.y) || 120,
          host
        );
      }, 500);
    }

    function onPointerMove(ev) {
      if (!pressStartPos || longPressTimer === null) return;
      var dx = (ev.clientX || 0) - pressStartPos.x;
      var dy = (ev.clientY || 0) - pressStartPos.y;
      if (dx * dx + dy * dy > 36) {
        clearLongPress();
      }
    }

    function onPointerUp() {
      clearLongPress();
    }

    var guardEvents = ["pointerdown", "mousedown"];
    for (var geIdx = 0; geIdx < guardEvents.length; geIdx += 1) {
      if (win && typeof win.addEventListener === "function") {
        try {
          win.addEventListener(guardEvents[geIdx], onDocSettingsCaptureGuard, true);
        } catch (err) {}
      }
      doc.addEventListener(guardEvents[geIdx], onDocSettingsCaptureGuard, true);
    }
    doc.addEventListener("contextmenu", onContextMenu, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("pointerdown", onPointerDown, true);
    doc.addEventListener("pointermove", onPointerMove, true);
    doc.addEventListener("pointerup", onPointerUp, true);
    doc.addEventListener("pointercancel", onPointerUp, true);

    return {
      stop: function () {
        clearLongPress();
        if (activeClose) {
          activeClose();
          activeClose = null;
        }
        for (var rIdx = 0; rIdx < guardEvents.length; rIdx += 1) {
          if (win && typeof win.removeEventListener === "function") {
            try {
              win.removeEventListener(guardEvents[rIdx], onDocSettingsCaptureGuard, true);
            } catch (err) {}
          }
          doc.removeEventListener(guardEvents[rIdx], onDocSettingsCaptureGuard, true);
        }
        doc.removeEventListener("contextmenu", onContextMenu, true);
        doc.removeEventListener("keydown", onKeyDown, true);
        doc.removeEventListener("pointerdown", onPointerDown, true);
        doc.removeEventListener("pointermove", onPointerMove, true);
        doc.removeEventListener("pointerup", onPointerUp, true);
        doc.removeEventListener("pointercancel", onPointerUp, true);
      }
    };
  }

  // ── DOM 与 Antigravity React Fiber 解析辅助函数 ─────────────────────────────
  var INFERENCE_LABELS = [
    "推理等级",
    "推理等級",
    "推理星度",
    "Reasoning effort",
    "Reasoning Effort",
    "Celestial effort",
    "Thinking effort",
    "推理强度",
    "推論レベル",
    "推論星度",
    "추론 수준",
    "추론 성도",
    "Effort de raisonnement",
    "Éclat de raisonnement",
    "Уровень рассуждения",
    "Звёздность рассуждения"
  ];

  function parseModelLabel(label) {
    if (!label || typeof label !== "string") return null;
    var match = AG_MODEL_LABEL_RE.exec(label.trim());
    if (!match) return null;
    var base = match[1].trim();
    var effort = normalizeEffortKey(match[2]);
    return {
      base: base,
      effort: effort,
      effortLabel: AG_EFFORT_LABELS[effort] || match[2]
    };
  }

  function parseModelDisplayText(text) {
    if (!text || typeof text !== "string") return null;
    var trimmed = text.trim();
    if (!trimmed) return null;
    var paren = parseModelLabel(trimmed);
    if (paren) return paren;
    var match = AG_DISPLAY_EFFORT_RE.exec(trimmed);
    if (!match) return null;
    var base = match[1].trim();
    if (!base) return null;
    var effort = normalizeEffortKey(match[2]);
    return {
      base: base,
      effort: effort,
      effortLabel: AG_EFFORT_LABELS[effort] || match[2]
    };
  }

  function isOrchestratorModelId(modelId) {
    if (!modelId || typeof modelId !== "string") return false;
    return (
      modelId === "gemini-pro-coordinator" ||
      modelId === "gemini-pro-orchestrator" ||
      modelId.indexOf("gemini-pro-orchestrator-") === 0
    );
  }

  function isOrchestratorOption(opt) {
    if (!opt || typeof opt !== "object" || opt.isCustom) return false;
    if (isOrchestratorModelId(opt.modelId)) return true;
    if (typeof opt.label === "string") {
      return /^orchestrator(?:\b|\s*\()/i.test(opt.label.trim());
    }
    return false;
  }

  function findAntigravityTrigger(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || typeof d.querySelector !== "function") return null;
    return (
      d.querySelector('[data-testid="model-selector-trigger"]') ||
      d.querySelector('button[aria-label^="Select model"]')
    );
  }

  function findAntigravityPanel(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || typeof d.querySelector !== "function") return null;
    return d.querySelector('[data-testid="model-selector-panel"]');
  }

  function findOrchestratorSubmenu(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || typeof d.querySelector !== "function") return null;
    var row = d.querySelector('[data-testid="orchestrator-picker-row"]');
    if (!row) return null;
    if (typeof row.closest === "function") {
      return row.closest('[role="menu"]') || row.parentElement || null;
    }
    return row.parentElement || null;
  }

  /**
   * 判断节点是否为 Antigravity 2.38.0+ 模型厂商图标或其对齐占位节点（qV / rlc / qlc）：
   * - 真实图标：<img data-icon="" data-testid="model-selector-icon" ... /> 或 <svg>
   * - 无图标占位：<span data-icon="" aria-hidden="true" class="inline-block shrink-0"></span>
   */
  function isModelIconNode(el) {
    if (!el || typeof el !== "object") return false;
    var tag = typeof el.tagName === "string" ? el.tagName.toUpperCase() : "";
    if (tag === "IMG" || tag === "SVG") return true;
    if (typeof el.hasAttribute === "function" && el.hasAttribute("data-icon")) return true;
    if (typeof el.getAttribute === "function") {
      var dataIcon = el.getAttribute("data-icon");
      if (dataIcon !== null && dataIcon !== undefined) return true;
      if (el.getAttribute("data-testid") === "model-selector-icon") return true;
      if (el.getAttribute("aria-hidden") === "true" && !(el.textContent || "").trim()) return true;
    }
    return false;
  }

  function hasClassToken(el, token) {
    if (!el || !token) return false;
    if (el.classList && typeof el.classList.contains === "function") {
      return el.classList.contains(token);
    }
    var cls = typeof el.className === "string" ? el.className : "";
    if (!cls) return false;
    return (" " + cls + " ").indexOf(" " + token + " ") !== -1;
  }

  /**
   * 定位 Orchestrator 二级子菜单行中的推理等级 <span>：
   * 1. 优先复用已标记的 [data-ces-part="orch-picker-effort"]，避免宿主样式变更或重复同步漂移；
   * 2. 在左侧容器（兼容 2.38.0+ 前置图标 <qV> 与 2.34–2.37 无图标旧结构）中过滤图标节点后，
   *    优先匹配带 opacity-70 的非模型名 <span>；
   * 3. 若未来宿主变更透明度类名，兜底在非图标 <span> 列表中跳过模型名节点（按 data-model-base 或首项），
   *    取紧随其后的档位 <span>；单文本节点行返回 null，严格防止误覆写模型名称。
   */
  function findOrchestratorPickerEffortSpan(row, modelBase) {
    if (!row) return null;
    var base = (typeof modelBase === "string" && modelBase)
      ? modelBase.trim()
      : (row.getAttribute ? (row.getAttribute("data-model-base") || "").trim() : "");

    var leftWrap = row.firstElementChild;
    var scope = (
      leftWrap &&
      leftWrap.tagName === "SPAN" &&
      !isModelIconNode(leftWrap) &&
      leftWrap.children &&
      leftWrap.children.length > 0
    )
      ? leftWrap
      : row;

    function markAndReturn(el) {
      if (
        el &&
        typeof el.setAttribute === "function" &&
        (!el.getAttribute || el.getAttribute("data-ces-part") !== "orch-picker-effort")
      ) {
        el.setAttribute("data-ces-part", "orch-picker-effort");
      }
      return el;
    }

    // 1. 复用已标记的档位节点
    if (typeof scope.querySelector === "function") {
      var tagged = scope.querySelector('[data-ces-part="orch-picker-effort"]');
      if (tagged && tagged.tagName === "SPAN" && !isModelIconNode(tagged)) {
        return tagged;
      }
    }

    // 收集直接子级非图标 SPAN
    var textSpans = [];
    var children = scope.children || [];
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (!child || child.tagName !== "SPAN") continue;
      if (isModelIconNode(child)) continue;
      textSpans.push(child);
    }

    // 2. 语义特征优先：匹配非图标且非模型名的 opacity-70 节点
    for (var j = 0; j < textSpans.length; j += 1) {
      var sp = textSpans[j];
      if (!hasClassToken(sp, "opacity-70")) continue;
      var spText = (sp.textContent || "").trim();
      if (base && spText === base) continue;
      return markAndReturn(sp);
    }

    // 2b. 兼容更深层包装的非图标 .opacity-70 <span>
    if (typeof scope.querySelector === "function") {
      var opSpan = scope.querySelector(".opacity-70");
      if (opSpan && opSpan.tagName === "SPAN" && !isModelIconNode(opSpan)) {
        var opText = (opSpan.textContent || "").trim();
        if (!base || opText !== base) {
          return markAndReturn(opSpan);
        }
      }
    }

    // 3. 兜底顺序定位：跳过模型名节点，取其后的第一个非图标 SPAN
    if (textSpans.length >= 2) {
      var nameIdx = -1;
      if (base) {
        for (var k = 0; k < textSpans.length; k += 1) {
          if ((textSpans[k].textContent || "").trim() === base) {
            nameIdx = k;
            break;
          }
        }
      }
      if (nameIdx === -1) {
        nameIdx = 0;
      }
      var nextCandidate = textSpans[nameIdx + 1];
      if (nextCandidate) {
        var nextText = (nextCandidate.textContent || "").trim();
        if (!base || nextText !== base) {
          return markAndReturn(nextCandidate);
        }
      }
    }

    return null;
  }

  function findInferenceRow(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || typeof d.querySelectorAll !== "function") return null;
    var explicit = d.querySelector('[data-ces-effort-row="true"]');
    if (explicit) return explicit;

    var menus = d.querySelectorAll('[role="menu"], .surface-menu, [data-testid="model-selector-panel"]');
    for (var mIdx = 0; mIdx < menus.length; mIdx += 1) {
      var menu = menus[mIdx];
      var items = menu.querySelectorAll('[role="menuitem"], .ces-ag-effort-row, div, button');
      for (var i = 0; i < items.length; i += 1) {
        var el = items[i];
        var txt = (el.textContent || "").trim();
        for (var k = 0; k < INFERENCE_LABELS.length; k += 1) {
          var kw = INFERENCE_LABELS[k];
          if (txt === kw || txt.indexOf(kw) === 0) {
            return el.closest('[role="menuitem"]') || el;
          }
        }
      }
    }
    return null;
  }

  function findValueElement(row) {
    if (!row || typeof row.querySelector !== "function") return null;
    var explicit = row.querySelector('[data-ces-part="value"], .ces-ag-effort-value');
    if (explicit) return explicit;

    var children = row.querySelectorAll("span, div");
    var candidate = null;
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (child.closest && child.closest(".ces-inline")) continue;
      if (child.children && child.children.length > 0) continue;
      var t = (child.textContent || "").trim();
      if (!t) continue;
      var isHeaderLabel = false;
      for (var k = 0; k < INFERENCE_LABELS.length; k += 1) {
        if (t === INFERENCE_LABELS[k]) {
          isHeaderLabel = true;
          break;
        }
      }
      if (!isHeaderLabel) candidate = child;
    }
    return candidate;
  }

  function findEffortTrigger(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || typeof d.querySelectorAll !== "function") return null;

    // 1. 优先匹配 Antigravity 原生模型选择器按钮中的档位 span (<span class="opacity-70"> High</span>)
    var agTrigger = findAntigravityTrigger(d);
    if (agTrigger) {
      var effortSpan = agTrigger.querySelector("span.opacity-70, [data-ces-part='trigger-effort']");
      if (effortSpan) return effortSpan;
      return agTrigger;
    }

    // 2. 兼容通用 composer 触发器（如包含 " · " 的按钮）
    var composers = d.querySelectorAll(".surface-composer, .surface-composer-card, form, body");
    for (var cIdx = 0; cIdx < composers.length; cIdx += 1) {
      var buttons = composers[cIdx].querySelectorAll('button[aria-haspopup="menu"]');
      for (var bIdx = 0; bIdx < buttons.length; bIdx += 1) {
        var btn = buttons[bIdx];
        if ((btn.textContent || "").indexOf(" · ") >= 0) return btn;
      }
    }
    return null;
  }

  var HOST_THEME_ATTR_FILTER = [
    "class",
    "style",
    "data-theme",
    "data-palette",
    "data-color-scheme",
    "data-mode",
    "data-vscode-theme-kind"
  ];

  function inspectThemeTokenOnNode(node) {
    if (!node) return null;
    if (node.classList) {
      if (
        node.classList.contains("dark") ||
        node.classList.contains("vscode-dark") ||
        node.classList.contains("vscode-high-contrast")
      ) {
        return true;
      }
      if (
        node.classList.contains("light") ||
        node.classList.contains("vscode-light") ||
        node.classList.contains("vscode-high-contrast-light")
      ) {
        return false;
      }
    }
    if (typeof node.getAttribute === "function") {
      var pal = node.getAttribute("data-palette");
      if (pal === "velvet") return true;
      if (pal === "moonmist") return false;
      var attrs = ["data-theme", "data-color-scheme", "data-mode", "data-vscode-theme-kind"];
      for (var i = 0; i < attrs.length; i += 1) {
        var val = node.getAttribute(attrs[i]);
        if (!val) continue;
        var low = String(val).toLowerCase();
        if (low.indexOf("light") >= 0) return false;
        if (low.indexOf("dark") >= 0) return true;
      }
    }
    if (node.style && typeof node.style.colorScheme === "string" && node.style.colorScheme) {
      var cs = node.style.colorScheme.toLowerCase();
      if (cs.indexOf("light") >= 0 && cs.indexOf("dark") < 0) return false;
      if (cs.indexOf("dark") >= 0 && cs.indexOf("light") < 0) return true;
    }
    return null;
  }

  function fastThemeAttrIsDark(doc) {
    if (!doc) return null;
    try {
      var rootRes = inspectThemeTokenOnNode(doc.documentElement);
      if (rootRes !== null) return rootRes;
      var bodyRes = inspectThemeTokenOnNode(doc.body);
      if (bodyRes !== null) return bodyRes;
    } catch (err) {}
    return null;
  }

  // 按 document 维护引用计数的共享主题 MutationObserver Hub（先 observe body 再 observe documentElement 守单实例 body MO 契约）
  var sharedThemeMoHub = typeof WeakMap === "function" ? new WeakMap() : null;

  function readNodeThemeStyleSig(node) {
    if (!node || !node.style) return "";
    var st = node.style;
    return (
      String(st.colorScheme || "") +
      "|" +
      String(st.background || "") +
      "|" +
      String(st.backgroundColor || "") +
      "|" +
      String(st.color || "")
    );
  }

  function readDocThemeStyleSig(doc) {
    if (!doc) return "";
    return readNodeThemeStyleSig(doc.documentElement) + "||" + readNodeThemeStyleSig(doc.body);
  }

  function isNonThemeInlineStyleOnly(records, doc, prevStyleSig) {
    if (!Array.isArray(records) || records.length === 0) return false;
    for (var i = 0; i < records.length; i += 1) {
      var rec = records[i];
      // 仅过滤明确标注 attributeName === "style" 的变更；缺少 attributeName 的 mock/未知记录一律放行
      if (!rec || rec.attributeName !== "style") return false;
    }
    return readDocThemeStyleSig(doc) === prevStyleSig;
  }

  /**
   * 监听宿主深浅色主题切换：
   * - 按 document 共享单 MutationObserver（覆盖 <body> 与 <html> 7 项主题属性并过滤无关 style 变更）
   * - 各自独立订阅 prefers-color-scheme change 事件并在释放时彻底清理
   */
  function observeHostThemeChanges(doc, win, onThemeChange) {
    var cleanups = [];
    if (typeof onThemeChange !== "function") return function () {};
    var MO = (win && win.MutationObserver) || (typeof MutationObserver === "function" ? MutationObserver : null);
    if (typeof MO === "function" && doc && (doc.documentElement || doc.body)) {
      if (sharedThemeMoHub) {
        var hub = sharedThemeMoHub.get(doc);
        if (!hub) {
          try {
            var listeners = new Set();
            var lastStyleSig = readDocThemeStyleSig(doc);
            var themeMo = new MO(function (records) {
              if (isNonThemeInlineStyleOnly(records, doc, lastStyleSig)) return;
              lastStyleSig = readDocThemeStyleSig(doc);
              listeners.forEach(function (fn) {
                try { fn(); } catch (err) {}
              });
            });
            var attrOpts = {
              attributes: true,
              attributeFilter: HOST_THEME_ATTR_FILTER
            };
            if (doc.body) {
              themeMo.observe(doc.body, attrOpts);
            }
            if (doc.documentElement) {
              themeMo.observe(doc.documentElement, attrOpts);
            }
            hub = { mo: themeMo, listeners: listeners };
            sharedThemeMoHub.set(doc, hub);
          } catch (err) {
            hub = null;
          }
        }
        if (hub) {
          hub.listeners.add(onThemeChange);
          var moCleaned = false;
          cleanups.push(function () {
            if (moCleaned) return;
            moCleaned = true;
            hub.listeners.delete(onThemeChange);
            if (hub.listeners.size === 0) {
              if (sharedThemeMoHub.get(doc) === hub) {
                sharedThemeMoHub.delete(doc);
              }
              try { hub.mo.disconnect(); } catch (err) {}
            }
          });
        }
      } else {
        try {
          var soloStyleSig = readDocThemeStyleSig(doc);
          var soloMo = new MO(function (records) {
            if (isNonThemeInlineStyleOnly(records, doc, soloStyleSig)) return;
            soloStyleSig = readDocThemeStyleSig(doc);
            onThemeChange();
          });
          var soloOpts = { attributes: true, attributeFilter: HOST_THEME_ATTR_FILTER };
          if (doc.body) soloMo.observe(doc.body, soloOpts);
          if (doc.documentElement) soloMo.observe(doc.documentElement, soloOpts);
          cleanups.push(function () {
            try { soloMo.disconnect(); } catch (err) {}
          });
        } catch (err) {}
      }
    }
    if (win && typeof win.matchMedia === "function") {
      try {
        var darkMql = win.matchMedia("(prefers-color-scheme: dark)");
        if (darkMql && typeof darkMql.addEventListener === "function") {
          var onMqlChange = function () {
            onThemeChange();
          };
          darkMql.addEventListener("change", onMqlChange);
          cleanups.push(function () {
            try { darkMql.removeEventListener("change", onMqlChange); } catch (err) {}
          });
        }
      } catch (err) {}
    }
    return function () {
      for (var k = 0; k < cleanups.length; k += 1) {
        cleanups[k]();
      }
      cleanups.length = 0;
    };
  }

  function syncTriggerColor(doc, label, index, count, isMax, hasOffFirst, isClaude, triggerOverride, themeOverride, isDarkOverride) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d) return;
    var agTrigger = triggerOverride || findAntigravityTrigger(d);
    var trigText = agTrigger ? agTrigger.textContent : "";
    var claudeFlag = typeof isClaude === "boolean" ? isClaude : isClaudeModel(trigText);
    var effTheme = themeOverride || "";
    if (!effTheme && !claudeFlag && isGeminiModel(trigText)) {
      var w = (d && d.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
      if (readSettings(w).geminiStyle === "gemini") effTheme = "gemini";
    }
    var darkFlag = true;
    if (effTheme === "gemini") {
      if (typeof isDarkOverride === "boolean") {
        darkFlag = isDarkOverride;
      } else {
        var fastDark = fastThemeAttrIsDark(d);
        darkFlag = fastDark !== null ? fastDark : surfaceIsDark(d.defaultView, d);
      }
    }
    var color = valueColorFor(label, index, count, isMax, hasOffFirst, claudeFlag, effTheme, darkFlag) || "";

    // 1. Antigravity 原生触发按钮：只给档位后缀 span 着色，保持模型名称本身清晰易读（写前判脏防止互激回流）
    if (agTrigger) {
      var effortSpan = agTrigger.querySelector
        ? agTrigger.querySelector("span.opacity-70, [data-ces-part='trigger-effort']")
        : null;
      if (effortSpan) {
        var splitEffortEl = effortSpan.querySelector
          ? effortSpan.querySelector('[data-ces-part="trigger-orch-effort"]')
          : null;
        if (splitEffortEl) {
          if (splitEffortEl.style) {
            var splitOpacity = color ? "1" : "";
            var splitWeight = color ? "600" : "";
            if (splitEffortEl.style.color !== color) splitEffortEl.style.color = color;
            if (splitEffortEl.style.opacity !== splitOpacity) splitEffortEl.style.opacity = splitOpacity;
            if (splitEffortEl.style.fontWeight !== splitWeight) splitEffortEl.style.fontWeight = splitWeight;
          }
          if (effortSpan.style) {
            if (effortSpan.style.opacity !== "1") effortSpan.style.opacity = "1";
            if (effortSpan.style.color !== "") effortSpan.style.color = "";
            if (effortSpan.style.fontWeight !== "") effortSpan.style.fontWeight = "";
          }
          return;
        }
        if (typeof effortSpan.getAttribute !== "function" || effortSpan.getAttribute("data-ces-part") !== "trigger-effort") {
          effortSpan.setAttribute("data-ces-part", "trigger-effort");
        }
        if (effortSpan.style) {
          var nextOpacity = color ? "1" : "";
          var nextWeight = color ? "600" : "";
          if (effortSpan.style.color !== color) effortSpan.style.color = color;
          if (effortSpan.style.opacity !== nextOpacity) effortSpan.style.opacity = nextOpacity;
          if (effortSpan.style.fontWeight !== nextWeight) effortSpan.style.fontWeight = nextWeight;
        }
      }
      return;
    }

    // 2. 兼容通用触发按钮
    var trigger = findEffortTrigger(d);
    if (!trigger) return;
    var spans = trigger.querySelectorAll ? trigger.querySelectorAll("span") : [];
    var target = spans.length > 0 ? spans[spans.length - 1] : trigger;
    if (target.style && target.style.color !== color) {
      target.style.color = color;
    }
  }

  /**
   * 零强制回流重播 CSS 类动画：
   * 首次触发直接添加类名；重复触发优先通过 Web Animations API (getAnimations) 重启，绝不读 offsetWidth。
   */
  function replayAnimationClasses(el, classNames, options) {
    if (!el || !el.classList || !Array.isArray(classNames) || classNames.length === 0) return;
    var opts = options || {};
    var includeSubtree = Boolean(opts.includeSubtree);
    var allowedNames =
      Array.isArray(opts.animationNames) && opts.animationNames.length > 0 ? opts.animationNames : null;
    var hadAny = false;
    for (var i = 0; i < classNames.length; i += 1) {
      if (el.classList.contains(classNames[i])) {
        hadAny = true;
        break;
      }
    }
    if (!hadAny) {
      for (var j = 0; j < classNames.length; j += 1) {
        el.classList.add(classNames[j]);
      }
      return;
    }
    if (typeof el.getAnimations === "function") {
      try {
        var anims = null;
        if (includeSubtree) {
          try {
            anims = el.getAnimations({ subtree: true });
          } catch (errSub) {
            anims = el.getAnimations();
          }
        } else {
          anims = el.getAnimations();
        }
        for (var k = 0; k < classNames.length; k += 1) {
          el.classList.add(classNames[k]);
        }
        if (anims && anims.length > 0) {
          for (var a = 0; a < anims.length; a += 1) {
            var anim = anims[a];
            if (!anim) continue;
            if (typeof anim.transitionProperty === "string") continue;
            if (typeof anim.animationName === "string") {
              if (allowedNames) {
                if (allowedNames.indexOf(anim.animationName) < 0) continue;
              } else if (anim.animationName.indexOf("ces-") !== 0) {
                continue;
              }
            }
            if (typeof anim.cancel === "function" && typeof anim.play === "function") {
              anim.cancel();
              anim.play();
            }
          }
        }
        return;
      } catch (err) {
        // 忽略 Web Animations API 不可用或异常，降级为无回流类名切换
      }
    }
    for (var r = 0; r < classNames.length; r += 1) {
      el.classList.remove(classNames[r]);
    }
    for (var aIdx = 0; aIdx < classNames.length; aIdx += 1) {
      el.classList.add(classNames[aIdx]);
    }
  }

  var cachedReactFiberKey = "";

  function getReactFiber(el) {
    if (!el || typeof el !== "object") return null;
    var raw = cachedReactFiberKey && el[cachedReactFiberKey] ? el[cachedReactFiberKey] : null;
    if (!raw) {
      var keys = Object.keys(el);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        if (k.indexOf("__reactFiber$") === 0 || k.indexOf("__reactInternalInstance$") === 0) {
          cachedReactFiberKey = k;
          raw = el[k];
          break;
        }
      }
    }
    if (!raw) return null;
    if (raw.alternate) {
      var root = raw;
      var guard = 0;
      while (root.return && guard < 80) {
        root = root.return;
        guard += 1;
      }
      if (root && root.stateNode && root.stateNode.current && root.stateNode.current !== root) {
        return raw.alternate;
      }
    }
    return raw;
  }

  var effortIndexCache = typeof WeakMap === "function" ? new WeakMap() : null;
  var normalizedEffortIndexCache = typeof WeakMap === "function" ? new WeakMap() : null;

  function buildEffortIndexFromOptions(modelOptions) {
    var list = Array.isArray(modelOptions) ? modelOptions : [];
    var firstItem = list[0];
    var lastItem = list[list.length - 1];
    if (effortIndexCache && Array.isArray(modelOptions)) {
      var cached = effortIndexCache.get(modelOptions);
      if (
        cached &&
        cached.length === list.length &&
        cached.first === firstItem &&
        cached.last === lastItem
      ) {
        return cached.map;
      }
    }
    var indexMap = new Map();
    for (var i = 0; i < list.length; i += 1) {
      var opt = list[i];
      if (!opt || opt.isCustom || typeof opt.label !== "string") continue;
      var parsed = parseModelLabel(opt.label);
      if (!parsed) continue;
      var byEffort = indexMap.get(parsed.base);
      if (!byEffort) {
        byEffort = new Map();
        indexMap.set(parsed.base, byEffort);
      }
      if (!byEffort.has(parsed.effort)) {
        byEffort.set(parsed.effort, opt);
      }
    }
    if (effortIndexCache && Array.isArray(modelOptions)) {
      effortIndexCache.set(modelOptions, {
        length: list.length,
        first: firstItem,
        last: lastItem,
        map: indexMap
      });
    }
    return indexMap;
  }

  function normalizeEffortKey(rawKey) {
    var key = String(rawKey || "").trim().toLowerCase().replace(/\s+/g, " ");
    // 兼容展示名 Extra / Extra High 与内部枚举 xhigh，统一归并到 xhigh
    if (key === "extra" || key === "extra high" || key === "extra-high" || key === "extra_high") {
      return "xhigh";
    }
    return key;
  }

  /**
   * 规范化单个模型的档位 Map 键名（小写并将 extra 归并到 xhigh）；
   * 若所有键名均已规范则零拷贝直接返回原 Map，避免热路径额外分配。
   */
  function normalizeEffortByMap(rawByEffort) {
    if (!(rawByEffort instanceof Map) || rawByEffort.size === 0) return null;
    var needsCopy = false;
    rawByEffort.forEach(function (_opt, rawKey) {
      if (needsCopy) return;
      if (typeof rawKey !== "string" || !rawKey || rawKey !== normalizeEffortKey(rawKey)) {
        needsCopy = true;
      }
    });
    if (!needsCopy) return rawByEffort;
    var out = new Map();
    rawByEffort.forEach(function (opt, rawKey) {
      var normKey = normalizeEffortKey(rawKey);
      if (normKey && !out.has(normKey)) {
        out.set(normKey, opt);
      }
    });
    return out;
  }

  /**
   * 将 Antigravity 宿主提供的 selectorCtx.effortIndex 规范化为同时支持「模型 slug ID」
   * （如 gemini-4-neon / gemini-3.8-flash / claude-opus-5-5）与「展示基础名」（如 Gemini 4 Neon）
   * 的双键索引，并通过 WeakMap 缓存实现 O(1) 复用。
   */
  function normalizeEffortIndex(rawEffortIndex, modelOptions, groups) {
    if (!(rawEffortIndex instanceof Map) || rawEffortIndex.size === 0) {
      return buildEffortIndexFromOptions(modelOptions);
    }
    var optsList = Array.isArray(modelOptions) ? modelOptions : [];
    var optsLen = optsList.length;
    var optsFirst = optsList[0];
    var optsLast = optsList[optsLen - 1];
    if (normalizedEffortIndexCache) {
      var cached = normalizedEffortIndexCache.get(rawEffortIndex);
      if (
        cached &&
        cached.rawSize === rawEffortIndex.size &&
        cached.optsRef === modelOptions &&
        cached.optsLen === optsLen &&
        cached.optsFirst === optsFirst &&
        cached.optsLast === optsLast
      ) {
        return cached.map;
      }
    }

    var merged = new Map();

    // 1. 保留原始 key（slug 或旧版显示名），同时从内层 opt.label 反解展示基础名写入别名
    rawEffortIndex.forEach(function (rawByEffort, rawKey) {
      var byEffort = normalizeEffortByMap(rawByEffort);
      if (!byEffort || byEffort.size === 0) return;
      if (typeof rawKey === "string" && rawKey && !merged.has(rawKey)) {
        merged.set(rawKey, byEffort);
      }
      byEffort.forEach(function (opt) {
        if (!opt || opt.isCustom || typeof opt.label !== "string") return;
        var parsed = parseModelLabel(opt.label);
        if (parsed && parsed.base && !merged.has(parsed.base)) {
          merged.set(parsed.base, byEffort);
        }
      });
    });

    // 2. 补充从 selectorCtx.groups 提取的 key -> displayName 别名映射
    if (Array.isArray(groups)) {
      for (var gIdx = 0; gIdx < groups.length; gIdx += 1) {
        var g = groups[gIdx];
        if (!g || typeof g !== "object") continue;
        var gKey = g.key || g.id || g.groupKey || g.familyKey || g.slug || g.baseId;
        var gDisplay = g.baseName || g.base || g.label || g.displayName || g.name;
        if (
          typeof gKey === "string" &&
          gKey &&
          typeof gDisplay === "string" &&
          gDisplay &&
          merged.has(gKey) &&
          !merged.has(gDisplay)
        ) {
          merged.set(gDisplay, merged.get(gKey));
        }
      }
    }

    // 3. 合并由 modelOptions 解析得到的条目，兜底 rawEffortIndex 未覆盖的模型（如单档模型）
    var optIndex = buildEffortIndexFromOptions(modelOptions);
    if (optIndex instanceof Map && optIndex.size > 0) {
      optIndex.forEach(function (byEff, baseKey) {
        if (baseKey && byEff instanceof Map && byEff.size > 0 && !merged.has(baseKey)) {
          merged.set(baseKey, byEff);
        }
      });
    }

    if (normalizedEffortIndexCache) {
      normalizedEffortIndexCache.set(rawEffortIndex, {
        rawSize: rawEffortIndex.size,
        optsRef: modelOptions,
        optsLen: optsLen,
        optsFirst: optsFirst,
        optsLast: optsLast,
        map: merged
      });
    }
    return merged;
  }

  /**
   * 按模型基础名查询档位映射；直查未命中时依次尝试保留小数点 slug（如 gemini-3.8-flash）
   * 与全横杠 slug（如 claude-opus-5-5）兜底，零常规路径额外开销。
   */
  function lookupEffortByBaseName(effortIndex, baseName) {
    if (typeof baseName !== "string" || !baseName || !(effortIndex instanceof Map)) return null;
    var direct = effortIndex.get(baseName);
    if (direct instanceof Map) return direct;
    var lower = baseName.toLowerCase();
    var slugWithDot = lower.replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "");
    if (slugWithDot && slugWithDot !== baseName) {
      var dotHit = effortIndex.get(slugWithDot);
      if (dotHit instanceof Map) return dotHit;
    }
    var slugAllDash = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (slugAllDash && slugAllDash !== slugWithDot && slugAllDash !== baseName) {
      var dashHit = effortIndex.get(slugAllDash);
      if (dashHit instanceof Map) return dashHit;
    }
    return null;
  }

  var docGlobalCtxPresence = typeof WeakMap === "function" ? new WeakMap() : null;

  /**
   * 从 Antigravity 的 DOM 节点向上遍历 React Fiber 树，提取：
   * - ModelSelectorProvider: effortIndex, modelOptions, selectedModel, groups, orchestrator*
   * - ModelSelectorPopover : 未包装 setIsOpen(false) 的外层 setSelectedModel, open, setIsOpen
   * - ConversationModelSelector: conversationId
   * - 旧版 GlobalModelContext: setModelConfigByLabelForConversation（直接切档不关菜单、不抢焦点）
   */
  function readAntigravityFiberContext(el) {
    var startFiber = getReactFiber(el);
    if (!startFiber) return null;

    var ownerDoc = el && el.ownerDocument && typeof el.ownerDocument === "object" ? el.ownerDocument : null;
    var globalCtxConfirmedAbsent = Boolean(
      ownerDoc && docGlobalCtxPresence && docGlobalCtxPresence.get(ownerDoc) === false
    );

    var selectorCtx = null;
    var innerPopoverProps = null;
    var outerPopoverProps = null;
    var conversationId = undefined;
    var hasConversationSelector = false;
    var globalModelCtx = null;

    var cur = startFiber;
    for (var step = 0; cur && step < 500; step += 1, cur = cur.return) {
      var props = cur.memoizedProps;
      if (!props || typeof props !== "object") continue;

      // 1. ModelSelectorProvider
      if (!selectorCtx && props.value && typeof props.value === "object") {
        var val = props.value;
        if (val.effortIndex instanceof Map && Array.isArray(val.modelOptions)) {
          selectorCtx = val;
        }
      }

      // 2. ModelSelectorPopover 及其各层包装
      if (
        typeof props.setIsOpen === "function" &&
        typeof props.setSelectedModel === "function" &&
        Array.isArray(props.modelOptions)
      ) {
        if (!innerPopoverProps) innerPopoverProps = props;
        outerPopoverProps = props;
      }

      // 3. ConversationModelSelector
      if (!hasConversationSelector && ("conversationId" in props) && ("placement" in props)) {
        hasConversationSelector = true;
        conversationId = props.conversationId;
      }

      // 4. 旧版 GlobalModelContext（新版 Antigravity 2.34+ 已移除）
      if (
        !globalModelCtx &&
        props.value &&
        typeof props.value === "object" &&
        typeof props.value.setModelConfigByLabelForConversation === "function"
      ) {
        globalModelCtx = props.value;
        if (ownerDoc && docGlobalCtxPresence) {
          docGlobalCtxPresence.set(ownerDoc, true);
        }
      }

      if (
        selectorCtx &&
        outerPopoverProps &&
        hasConversationSelector &&
        (globalModelCtx || globalCtxConfirmedAbsent)
      ) {
        break;
      }
      if (
        !globalModelCtx &&
        globalCtxConfirmedAbsent &&
        outerPopoverProps &&
        hasConversationSelector &&
        (selectorCtx || step > 60)
      ) {
        break;
      }
    }

    if (
      !cur &&
      !globalModelCtx &&
      outerPopoverProps &&
      hasConversationSelector &&
      ownerDoc &&
      docGlobalCtxPresence &&
      !docGlobalCtxPresence.has(ownerDoc)
    ) {
      docGlobalCtxPresence.set(ownerDoc, false);
    }

    if (!selectorCtx && !innerPopoverProps && !outerPopoverProps && !globalModelCtx) return null;

    var modelOptions =
      (outerPopoverProps && outerPopoverProps.modelOptions) ||
      (innerPopoverProps && innerPopoverProps.modelOptions) ||
      (selectorCtx && selectorCtx.modelOptions) ||
      (globalModelCtx && globalModelCtx.visibleModelConfigs) ||
      [];

    var selectedModel =
      (outerPopoverProps && outerPopoverProps.selectedModel) ||
      (innerPopoverProps && innerPopoverProps.selectedModel) ||
      (selectorCtx && selectorCtx.selectedModel) ||
      (globalModelCtx &&
        (hasConversationSelector && typeof globalModelCtx.getModelConfigForConversation === "function"
          ? globalModelCtx.getModelConfigForConversation(conversationId)
          : globalModelCtx.currentModelConfig)) ||
      null;

    var effortIndex = normalizeEffortIndex(
      selectorCtx && selectorCtx.effortIndex instanceof Map ? selectorCtx.effortIndex : null,
      modelOptions,
      selectorCtx && selectorCtx.groups
    );

    // ★ 关键：在 Antigravity IDE (VSCode / agy.exe) 中：
    // 外层 ConversationModelSelector 将原始未包装的 setSelectedModel 传给外层 Popover；
    // 内层 Popover 包装层将其包装为关闭菜单的版本再传给子组件和 Provider；
    // 爬树遍历时从内部向外爬，innerPopoverProps 是带强制闭合菜单逻辑的内层包装，
    // 而最外层的 outerPopoverProps 才是最原始未包装关菜单的纯净 setter！
    var unwrappedSetter =
      (outerPopoverProps && typeof outerPopoverProps.setSelectedModel === "function" ? outerPopoverProps.setSelectedModel : null) ||
      (innerPopoverProps && typeof innerPopoverProps.setSelectedModel === "function" ? innerPopoverProps.setSelectedModel : null) ||
      (selectorCtx && typeof selectorCtx.setSelectedModel === "function" ? selectorCtx.setSelectedModel : null);

    var setIsOpenFn =
      (outerPopoverProps && typeof outerPopoverProps.setIsOpen === "function" ? outerPopoverProps.setIsOpen : null) ||
      (innerPopoverProps && typeof innerPopoverProps.setIsOpen === "function" ? innerPopoverProps.setIsOpen : null) ||
      (selectorCtx && typeof selectorCtx.setIsOpen === "function" ? selectorCtx.setIsOpen : null);

    var orchestratorPlanners =
      (selectorCtx && Array.isArray(selectorCtx.orchestratorPlanners) ? selectorCtx.orchestratorPlanners : null) ||
      (outerPopoverProps && Array.isArray(outerPopoverProps.orchestratorPlanners) ? outerPopoverProps.orchestratorPlanners : null) ||
      (innerPopoverProps && Array.isArray(innerPopoverProps.orchestratorPlanners) ? innerPopoverProps.orchestratorPlanners : null) ||
      [];

    var rawOrchIndex =
      (selectorCtx && selectorCtx.orchestratorPlannerIndex instanceof Map ? selectorCtx.orchestratorPlannerIndex : null) ||
      (outerPopoverProps && outerPopoverProps.orchestratorPlannerIndex instanceof Map ? outerPopoverProps.orchestratorPlannerIndex : null) ||
      (innerPopoverProps && innerPopoverProps.orchestratorPlannerIndex instanceof Map ? innerPopoverProps.orchestratorPlannerIndex : null);

    var orchestratorPlannerIndex = orchestratorPlanners.length > 0
      ? normalizeEffortIndex(rawOrchIndex, orchestratorPlanners, null)
      : new Map();

    var orchestratorDefaultPlanner =
      (selectorCtx && selectorCtx.orchestratorDefaultPlanner) ||
      (outerPopoverProps && outerPopoverProps.orchestratorDefaultPlanner) ||
      (innerPopoverProps && innerPopoverProps.orchestratorDefaultPlanner) ||
      null;

    var orchestratorPick =
      (selectorCtx && selectorCtx.orchestratorPick) ||
      (outerPopoverProps && outerPopoverProps.orchestratorPick) ||
      (innerPopoverProps && innerPopoverProps.orchestratorPick) ||
      null;

    var orchestratorModelOption = null;
    for (var mIdx = 0; mIdx < modelOptions.length; mIdx += 1) {
      var optItem = modelOptions[mIdx];
      if (!optItem || !isOrchestratorOption(optItem)) continue;
      if (!optItem.disabled) {
        orchestratorModelOption = optItem;
        break;
      }
      if (!orchestratorModelOption) {
        orchestratorModelOption = optItem;
      }
    }

    var hasOrchestratorPlanners = Boolean(
      orchestratorPlanners.length > 0 &&
      orchestratorPick &&
      typeof orchestratorPick.select === "function"
    );

    var isOrchestratorSelected = Boolean(
      selectedModel &&
      isOrchestratorOption(selectedModel) &&
      hasOrchestratorPlanners
    );

    return {
      effortIndex: effortIndex,
      modelOptions: modelOptions,
      selectedModel: selectedModel,
      groups: (selectorCtx && selectorCtx.groups) || [],
      conversationId: conversationId,
      hasConversationSelector: hasConversationSelector,
      setModelConfigByLabelForConversation:
        globalModelCtx && typeof globalModelCtx.setModelConfigByLabelForConversation === "function"
          ? globalModelCtx.setModelConfigByLabelForConversation
          : null,
      setCurrentModelConfigByLabel:
        globalModelCtx && typeof globalModelCtx.setCurrentModelConfigByLabel === "function"
          ? globalModelCtx.setCurrentModelConfigByLabel
          : null,
      unwrappedSetSelectedModel: unwrappedSetter,
      setIsOpen: setIsOpenFn,
      isOpen: Boolean((outerPopoverProps && outerPopoverProps.open) || (innerPopoverProps && innerPopoverProps.open)),
      orchestratorPlanners: orchestratorPlanners,
      orchestratorPlannerIndex: orchestratorPlannerIndex,
      orchestratorDefaultPlanner: orchestratorDefaultPlanner,
      orchestratorPick: orchestratorPick,
      orchestratorModelOption: orchestratorModelOption,
      hasOrchestratorPlanners: hasOrchestratorPlanners,
      isOrchestratorSelected: isOrchestratorSelected
    };
  }

  /**
   * 解析当前 Orchestrator 会话选用的规划器子模型：
   * 1. 若 orchestratorPick.model 为 2.38.0+ 的 "default"（服务端默认），直接回退至 orchestratorDefaultPlanner 或列表首项，
   *    避免误读主行可能残留的旧 data-ces-planner-base 属性；
   * 2. 若非 0 (UNSPECIFIED) 且非 "default"，直接按枚举 value 在 orchestratorPlanners 中查找；
   * 3. 若为 0，则尝试从 DOM（主面板 Orchestrator 行或触发按钮）反查全局默认规划器；
   * 4. 否则回退到 orchestratorDefaultPlanner 或列表首项。
   */
  function resolveCurrentOrchestratorPlanner(ctx, doc) {
    if (!ctx || !Array.isArray(ctx.orchestratorPlanners) || ctx.orchestratorPlanners.length === 0) {
      return null;
    }
    var planners = ctx.orchestratorPlanners;
    var pickModel = ctx.orchestratorPick ? ctx.orchestratorPick.model : undefined;
    var isServerDefault = pickModel === "default";
    if (!isServerDefault && pickModel !== undefined && pickModel !== null && pickModel !== 0) {
      for (var i = 0; i < planners.length; i += 1) {
        if (planners[i] && planners[i].value === pickModel) {
          return planners[i];
        }
      }
    }

    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!isServerDefault && d && typeof d.querySelector === "function" && ctx.orchestratorPlannerIndex instanceof Map) {
      var orchSpan = d.querySelector('[data-testid="model-selector-orchestrator-model"]');
      if (orchSpan) {
        var dataBase = typeof orchSpan.getAttribute === "function" ? orchSpan.getAttribute("data-ces-planner-base") : "";
        var dataEffort = typeof orchSpan.getAttribute === "function" ? orchSpan.getAttribute("data-ces-planner-effort") : "";
        if (dataBase && dataEffort) {
          var dataMap = lookupEffortByBaseName(ctx.orchestratorPlannerIndex, dataBase);
          var normDataEffort = normalizeEffortKey(dataEffort);
          if (dataMap && dataMap.has(normDataEffort)) {
            return dataMap.get(normDataEffort);
          }
        }
        var parsedSpan = parseModelDisplayText(orchSpan.textContent || "");
        if (parsedSpan) {
          var spanMap = lookupEffortByBaseName(ctx.orchestratorPlannerIndex, parsedSpan.base);
          if (spanMap && spanMap.has(parsedSpan.effort)) {
            return spanMap.get(parsedSpan.effort);
          }
        }
      }
      var triggerBtn = findAntigravityTrigger(d);
      if (triggerBtn) {
        var outerSpan = triggerBtn.querySelector ? triggerBtn.querySelector("span.min-w-0") : null;
        var mainText = outerSpan && outerSpan.firstChild && outerSpan.firstChild.nodeType === 3
          ? String(outerSpan.firstChild.nodeValue || "").trim()
          : "";
        if (mainText === "Orchestrator") {
          var trigEffort = outerSpan.querySelector ? outerSpan.querySelector("span.opacity-70, [data-ces-part='trigger-effort']") : null;
          if (trigEffort) {
            var parsedTrig = parseModelDisplayText(trigEffort.textContent || "");
            if (parsedTrig) {
              var trigMap = lookupEffortByBaseName(ctx.orchestratorPlannerIndex, parsedTrig.base);
              if (trigMap && trigMap.has(parsedTrig.effort)) {
                return trigMap.get(parsedTrig.effort);
              }
            }
          }
        }
      }
    }

    if (ctx.orchestratorDefaultPlanner) {
      for (var j = 0; j < planners.length; j += 1) {
        if (planners[j] && planners[j].value === ctx.orchestratorDefaultPlanner.value) {
          return planners[j];
        }
      }
      return ctx.orchestratorDefaultPlanner;
    }
    return planners[0] || null;
  }

  function resolveOrchestratorPlannerProfile(ctx, targetPlannerOrBase, perOrchestratorEffortMap, doc, settingsOverride) {
    if (!ctx || !ctx.hasOrchestratorPlanners) return null;
    var activePlanner = resolveCurrentOrchestratorPlanner(ctx, doc);
    var plannerObj = null;
    var plannerBase = "";
    var activeEffort = "";

    if (typeof targetPlannerOrBase === "string" && targetPlannerOrBase) {
      plannerBase = targetPlannerOrBase;
    } else if (targetPlannerOrBase && typeof targetPlannerOrBase === "object") {
      plannerObj = targetPlannerOrBase;
    } else {
      plannerObj = activePlanner;
    }

    if (plannerObj && typeof plannerObj.label === "string") {
      var parsed = parseModelLabel(plannerObj.label);
      if (parsed) {
        plannerBase = parsed.base;
        activeEffort = parsed.effort;
      } else {
        plannerBase = plannerObj.label;
      }
    }

    var byEffort = lookupEffortByBaseName(ctx.orchestratorPlannerIndex, plannerBase);
    if (byEffort && byEffort.size >= 2) {
      var sortedKeys = [];
      for (var i = 0; i < AG_EFFORT_ORDER.length; i += 1) {
        var key = AG_EFFORT_ORDER[i];
        if (byEffort.has(key)) sortedKeys.push(key);
      }
      if (!activeEffort) {
        if (perOrchestratorEffortMap && perOrchestratorEffortMap.has(plannerBase)) {
          var remembered = perOrchestratorEffortMap.get(plannerBase);
          if (byEffort.has(remembered)) activeEffort = remembered;
        }
        if (!activeEffort) {
          var actParsed = activePlanner && parseModelLabel(activePlanner.label);
          if (actParsed && actParsed.base === plannerBase && byEffort.has(actParsed.effort)) {
            activeEffort = actParsed.effort;
          } else if (byEffort.has("medium")) {
            activeEffort = "medium";
          } else {
            activeEffort = sortedKeys[0] || "";
          }
        }
      }
      var levels = sortedKeys.map(function (k) {
        var opt = byEffort.get(k);
        return {
          effort: k,
          label: AG_EFFORT_LABELS[k] || k,
          modelOption: opt
        };
      });
      var currentIndex = Math.max(0, sortedKeys.indexOf(activeEffort));
      var resolvedEffort = sortedKeys[currentIndex] || activeEffort;
      var isClaude = isClaudeModel(plannerBase);
      var isGemini = !isClaude && isGeminiModel(plannerBase);
      var hostWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
      var effSettings = settingsOverride || (isGemini ? readSettings(hostWin) : null);
      var useCelestial = Boolean(isGemini && effSettings && effSettings.geminiStyle === "gemini");
      return {
        isOrchestrator: true,
        orchestratorLabel: "Orchestrator",
        baseName: plannerBase,
        plannerBaseName: plannerBase,
        isClaude: isClaude,
        isGemini: isGemini,
        theme: isClaude ? "claude" : (useCelestial ? "gemini" : "codex"),
        locked: false,
        levels: levels,
        currentIndex: currentIndex,
        currentEffort: resolvedEffort,
        currentLabel: AG_EFFORT_LABELS[resolvedEffort] || resolvedEffort,
        modelOption: byEffort.get(resolvedEffort) || plannerObj,
        orchestratorOption: ctx.orchestratorModelOption
      };
    }

    var singleParsed = plannerObj && parseModelLabel(plannerObj.label);
    var singleEffort = singleParsed ? singleParsed.effort : "medium";
    var singleLabel = singleParsed ? singleParsed.effortLabel : "固定";
    var resolvedSingleBase = plannerBase || (plannerObj && plannerObj.label) || "";
    var isClaudeSingle = isClaudeModel(resolvedSingleBase);
    var isGeminiSingle = !isClaudeSingle && isGeminiModel(resolvedSingleBase);
    var singleWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    var singleEffSettings = settingsOverride || (isGeminiSingle ? readSettings(singleWin) : null);
    var singleCelestial = Boolean(isGeminiSingle && singleEffSettings && singleEffSettings.geminiStyle === "gemini");
    return {
      isOrchestrator: true,
      orchestratorLabel: "Orchestrator",
      baseName: resolvedSingleBase,
      plannerBaseName: resolvedSingleBase,
      isClaude: isClaudeSingle,
      isGemini: isGeminiSingle,
      theme: isClaudeSingle ? "claude" : (singleCelestial ? "gemini" : "codex"),
      locked: true,
      levels: [
        {
          effort: singleEffort,
          label: singleLabel,
          modelOption: plannerObj
        }
      ],
      currentIndex: 0,
      currentEffort: singleEffort,
      currentLabel: singleLabel,
      modelOption: plannerObj,
      orchestratorOption: ctx.orchestratorModelOption
    };
  }

  /**
   * 剖析当前选中模型（或指定 baseName 模型）在 Antigravity 中的可用推理档位列表
   */
  function resolveModelEffortProfile(ctx, targetModelOrBase, perModelEffortMap, perOrchestratorEffortMap, doc, settingsOverride) {
    if (!ctx) return null;
    var selected = ctx.selectedModel;
    var modelObj = null;
    var baseName = "";
    var activeEffort = "";

    if (typeof targetModelOrBase === "string" && targetModelOrBase) {
      baseName = targetModelOrBase;
    } else if (targetModelOrBase && typeof targetModelOrBase === "object") {
      modelObj = targetModelOrBase;
    } else {
      modelObj = selected;
    }

    if (
      ctx.hasOrchestratorPlanners &&
      ((modelObj && isOrchestratorOption(modelObj)) || (!modelObj && /^orchestrator$/i.test(baseName.trim())))
    ) {
      return resolveOrchestratorPlannerProfile(ctx, null, perOrchestratorEffortMap || null, doc, settingsOverride);
    }

    if (modelObj && typeof modelObj.label === "string") {
      var parsed = parseModelLabel(modelObj.label);
      if (parsed) {
        baseName = parsed.base;
        activeEffort = parsed.effort;
      } else {
        baseName = modelObj.label;
      }
    }

    var byEffort = lookupEffortByBaseName(ctx.effortIndex, baseName);
    if (byEffort && byEffort.size >= 2) {
      var sortedKeys = [];
      for (var i = 0; i < AG_EFFORT_ORDER.length; i += 1) {
        var key = AG_EFFORT_ORDER[i];
        if (byEffort.has(key)) sortedKeys.push(key);
      }
      if (!activeEffort) {
        if (perModelEffortMap && perModelEffortMap.has(baseName)) {
          var remembered = perModelEffortMap.get(baseName);
          if (byEffort.has(remembered)) activeEffort = remembered;
        }
        if (!activeEffort) {
          var selParsed = selected && parseModelLabel(selected.label);
          if (selParsed && selParsed.base === baseName && byEffort.has(selParsed.effort)) {
            activeEffort = selParsed.effort;
          } else if (byEffort.has("medium")) {
            activeEffort = "medium";
          } else {
            activeEffort = sortedKeys[0] || "";
          }
        }
      }
      var levels = sortedKeys.map(function (k) {
        var opt = byEffort.get(k);
        return {
          effort: k,
          label: AG_EFFORT_LABELS[k] || k,
          modelOption: opt
        };
      });
      var currentIndex = Math.max(0, sortedKeys.indexOf(activeEffort));
      var isClaude = isClaudeModel(baseName);
      var isGemini = !isClaude && isGeminiModel(baseName);
      var mWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
      var mSettings = settingsOverride || (isGemini ? readSettings(mWin) : null);
      var theme = isClaude ? "claude" : (isGemini && mSettings && mSettings.geminiStyle === "gemini" ? "gemini" : "codex");
      return {
        baseName: baseName,
        isClaude: isClaude,
        isGemini: isGemini,
        theme: theme,
        locked: false,
        levels: levels,
        currentIndex: currentIndex,
        currentEffort: sortedKeys[currentIndex] || activeEffort,
        currentLabel: AG_EFFORT_LABELS[sortedKeys[currentIndex]] || activeEffort,
        modelOption: byEffort.get(sortedKeys[currentIndex]) || modelObj
      };
    }

    // 单档位模型（如 GPT-OSS 120B (Medium)）或自定义模型：锁定不可拖动
    var singleParsed = modelObj && parseModelLabel(modelObj.label);
    var singleEffort = singleParsed ? singleParsed.effort : "medium";
    var singleLabel = singleParsed ? singleParsed.effortLabel : "固定";
    var resolvedBaseSingle = baseName || (modelObj && modelObj.label) || "";
    var isClaudeSingle = isClaudeModel(resolvedBaseSingle);
    var isGeminiSingleModel = !isClaudeSingle && isGeminiModel(resolvedBaseSingle);
    var sWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    var sSettings = settingsOverride || (isGeminiSingleModel ? readSettings(sWin) : null);
    var singleTheme = isClaudeSingle
      ? "claude"
      : (isGeminiSingleModel && sSettings && sSettings.geminiStyle === "gemini" ? "gemini" : "codex");
    return {
      baseName: resolvedBaseSingle,
      isClaude: isClaudeSingle,
      isGemini: isGeminiSingleModel,
      theme: singleTheme,
      locked: true,
      levels: [
        {
          effort: singleEffort,
          label: singleLabel,
          modelOption: modelObj
        }
      ],
      currentIndex: 0,
      currentEffort: singleEffort,
      currentLabel: singleLabel,
      modelOption: modelObj
    };
  }

  function commitOrchestratorPlannerOption(ctx, targetPlannerOption, ensureOrchestratorSelected) {
    if (!ctx || !targetPlannerOption) return false;
    var ok = false;
    if (ctx.orchestratorPick && typeof ctx.orchestratorPick.select === "function") {
      try {
        ctx.orchestratorPick.select(targetPlannerOption.value);
        ok = true;
      } catch (err) {
        tracePush("ag-orch-commit-error", { message: String(err && err.message ? err.message : err) });
      }
    }
    if (ensureOrchestratorSelected && ctx.orchestratorModelOption) {
      ok = commitAntigravityModelOption(ctx, ctx.orchestratorModelOption) || ok;
    }
    return ok;
  }

  var cachedEditableEl = null;

  function commitAntigravityModelOption(ctx, targetOption) {
    if (!ctx || !targetOption || !targetOption.label) return false;
    try {
      // 优先调用旧版 GlobalModelContext 的 setModelConfigByLabelForConversation：
      // 直接更新当前会话与全局默认模型，不触发 Popover 的 setIsOpen(false) 关菜单，也不触发编辑器抢焦点
      if (typeof ctx.setModelConfigByLabelForConversation === "function") {
        ctx.setModelConfigByLabelForConversation(targetOption.label, ctx.conversationId, true);
        return true;
      }
      if (typeof ctx.unwrappedSetSelectedModel === "function") {
        // 核心保护：
        // 1. 宿主 setSelectedModel 内部最后会同步调用 getLexicalEditor()?.focus() 抢夺焦点，
        //    导致 Radix Popover / @base-ui/react 菜单捕获 focusout/onFocusOutside 触发关闭；
        //    此处在调用期间临时屏蔽 Lexical editor 及全局 DOM focus 抢夺
        var doc = typeof document !== "undefined" ? document : null;
        var editable =
          cachedEditableEl && cachedEditableEl.ownerDocument === doc && cachedEditableEl.isConnected === true
            ? cachedEditableEl
            : (doc && doc.querySelector ? doc.querySelector('[contenteditable="true"]') : null);
        if (editable && editable.isConnected === true) {
          cachedEditableEl = editable;
        } else if (!editable) {
          cachedEditableEl = null;
        }
        var editorInst = editable ? editable.__lexicalEditor : null;
        var editorProto = editorInst ? Object.getPrototypeOf(editorInst) : null;
        var origEditorFocus = editorProto && typeof editorProto.focus === "function" ? editorProto.focus : null;
        var origInstFocus = editorInst && Object.prototype.hasOwnProperty.call(editorInst, "focus") ? editorInst.focus : null;

        var origHtmlFocus = typeof HTMLElement !== "undefined" && HTMLElement.prototype ? HTMLElement.prototype.focus : null;
        var origElemFocus = typeof Element !== "undefined" && Element.prototype ? Element.prototype.focus : null;

        var noop = function () {};
        if (origEditorFocus) editorProto.focus = noop;
        if (origInstFocus) editorInst.focus = noop;
        if (origHtmlFocus) HTMLElement.prototype.focus = noop;
        if (origElemFocus) Element.prototype.focus = noop;

        try {
          ctx.unwrappedSetSelectedModel(targetOption);
        } finally {
          if (origEditorFocus) editorProto.focus = origEditorFocus;
          if (origInstFocus) editorInst.focus = origInstFocus;
          if (origHtmlFocus) HTMLElement.prototype.focus = origHtmlFocus;
          if (origElemFocus) Element.prototype.focus = origElemFocus;
        }

        // 2. 强保障：确保菜单保持开启状态
        if (typeof ctx.setIsOpen === "function") {
          try {
            ctx.setIsOpen(true);
          } catch (err) {
            // 忽略外部状态同步异常
          }
        }
        return true;
      }
      if (typeof ctx.setCurrentModelConfigByLabel === "function") {
        ctx.setCurrentModelConfigByLabel(targetOption.label);
        return true;
      }
    } catch (err) {
      tracePush("ag-commit-error", { message: String(err && err.message ? err.message : err) });
    }
    return false;
  }

  // ── 核心滑条挂载器（零外部框架依赖，纯 DOM + 连续物理帧循环） ─────────────────
  function extractEffortKey(item) {
    if (item === null || item === undefined) return "";
    if (typeof item === "string") return item;
    if (typeof item === "object") {
      return String(item.effort || item.id || item.value || item.key || item.label || "");
    }
    return String(item);
  }

  function extractEffortDisplayLabel(item, effortKey, seat) {
    if (item && typeof item === "object" && typeof item.label === "string" && item.label) {
      return item.label;
    }
    if (seat && typeof seat.formatEffortLabel === "function") {
      try {
        var formatted = seat.formatEffortLabel(effortKey);
        if (formatted) return String(formatted);
      } catch (err) {
        // 忽略格式化异常
      }
    }
    var lower = String(effortKey || "").toLowerCase();
    if (AG_EFFORT_LABELS[lower]) return AG_EFFORT_LABELS[lower];
    return String(effortKey || "");
  }

  function mountCodexEffortSlider(options) {
    var opts = options || {};
    var container = opts.container;
    var seat = opts.seat;
    var doc = opts.document || (container && container.ownerDocument) || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);

    if (!container || !doc) {
      return { unmount: function () {}, refresh: function () {} };
    }

    installStyles(doc);

    // 清空宿主容器并构建四层轨道 DOM 结构：fill / energy+sweep / stars+dot / knob
    container.innerHTML = "";
    var rootEl = doc.createElement("div");
    rootEl.className = "ces-root";
    rootEl.setAttribute("role", "slider");
    rootEl.setAttribute("aria-label", t(detectUiLocale(win), "sliderLabel"));

    var trackEl = doc.createElement("div");
    trackEl.className = "ces-track";
    trackEl.setAttribute("data-ces-part", "track");

    var fillEl = doc.createElement("div");
    fillEl.className = "ces-fill";
    fillEl.setAttribute("data-ces-part", "fill");
    trackEl.appendChild(fillEl);

    var energyEl = doc.createElement("div");
    energyEl.className = "ces-energy";
    energyEl.setAttribute("data-ces-part", "energy");
    var sweepEl = doc.createElement("div");
    sweepEl.className = "ces-energy__sweep";
    sweepEl.setAttribute("data-ces-part", "sweep");
    energyEl.appendChild(sweepEl);
    trackEl.appendChild(energyEl);

    var starsEl = doc.createElement("div");
    starsEl.className = "ces-stars";
    starsEl.setAttribute("data-ces-part", "stars");

    var starsStageEl = doc.createElement("div");
    starsStageEl.className = "ces-stars__stage";
    starsStageEl.setAttribute("data-ces-part", "stars-stage");

    var starNodes = [];
    for (var sIdx = 0; sIdx < PARTICLES.length; sIdx += 1) {
      var p = PARTICLES[sIdx];
      var starEl = doc.createElement("span");
      starEl.className = "ces-star is-hidden";
      starEl.setAttribute("data-ces-part", "star");
      starEl.style.top = p.y + "%";

      var dotEl = doc.createElement("span");
      dotEl.className = "ces-star__dot";
      dotEl.setAttribute("data-ces-part", "particle");
      var bStr = p.brightness.toFixed(3);
      dotEl.setAttribute("data-brightness", bStr);
      dotEl.style.setProperty("--ces-b", bStr);
      starEl.appendChild(dotEl);

      starsStageEl.appendChild(starEl);
      starNodes.push({ el: starEl, dot: dotEl, meta: p });
    }
    starsEl.appendChild(starsStageEl);
    trackEl.appendChild(starsEl);

    var ticksEl = doc.createElement("div");
    ticksEl.className = "ces-ticks";
    ticksEl.setAttribute("data-ces-part", "ticks");
    trackEl.appendChild(ticksEl);

    var claudeCanvasEl = doc.createElement("canvas");
    claudeCanvasEl.className = "ces-claude-canvas";
    claudeCanvasEl.setAttribute("data-ces-part", "claude-canvas");
    claudeCanvasEl.width = 280;
    claudeCanvasEl.height = 28;
    trackEl.appendChild(claudeCanvasEl);

    var knobRailEl = doc.createElement("div");
    knobRailEl.className = "ces-knob-rail";
    knobRailEl.setAttribute("data-ces-part", "knob-rail");
    var knobCarrierEl = doc.createElement("div");
    knobCarrierEl.className = "ces-knob-carrier";
    knobCarrierEl.setAttribute("data-ces-part", "knob-carrier");
    var knobEl = doc.createElement("div");
    knobEl.className = "ces-knob";
    knobEl.setAttribute("data-ces-part", "knob");
    var knobNotchEl = doc.createElement("div");
    knobNotchEl.className = "ces-knob-notch";
    knobEl.appendChild(knobNotchEl);
    knobCarrierEl.appendChild(knobEl);
    knobRailEl.appendChild(knobCarrierEl);
    trackEl.appendChild(knobRailEl);

    rootEl.appendChild(trackEl);
    container.appendChild(rootEl);

    // ── 内部状态机 ──────────────────────────────────────────────────────────
    var destroyed = false;
    var rafId = null;
    var lastFrameMs = 0;

    var claudeRafId = null;
    var claudeAnimStart = 0;
    // 点阵流动相位（秒）：按「帧间隔 × 当前速度倍率」累加，而不是 elapsed × 倍率，
    // 这样拖动中速度连续变化时波纹不会因倍率突变而跳帧/倒退
    var claudeFlowTime = 0;
    var claudeLastTs = 0;
    // 当前位置对应的强度、速度与激活标记（由 applyVisualPct 刷新，60fps 循环零 Fiber 遍历读取）
    var claudeIntensity = 0;
    var claudeSpeed = 0;
    var claudeActive = false;

    // Gemini V21「星穹」状态机（按需懒挂载，零默认内存开销，严格零空转停帧）
    var geminiInstanceUid = "g" + (++geminiInstanceUidSeq);
    var geminiShellEl = null;
    var geminiCanvasEl = null;
    var geminiCanvasCtx = null;
    var geminiThumbCarrierEl = null;
    var geminiThumbMotionEl = null;
    var geminiThumbsByKind = {};
    var activeGeminiThumb = null;
    var geminiRenderer = null;
    var geminiRafId = null;
    var geminiLastStepMs = 0;
    var geminiLastPaintMs = -1;
    var geminiActiveTheme = "codex";
    var geminiIsLocked = false;
    var geminiTierCount = 4;
    var geminiCurrentPos = 0;
    var geminiPrevPos = 0;
    var geminiEnergy = 0.22;
    var geminiBreathClock = 0;
    var geminiStationPulses = [0, 0, 0, 0, 0, 0];
    var geminiRailMeteors = null;
    var geminiLongMeteor = { active: false, x0: 0, y0: 0, ux: 0, uy: 0, travelPx: 200, channel: "lower", traveled: 0 };
    var geminiLongMeteorCooldown = 2.4;
    var lastGeminiThumbXStr = "";
    var lastGeminiPaletteAttr = "";
    var lastGeminiThumbAttr = "";
    var winBlurred = false;

    var dragging = false;
    var hasDragged = false;
    var downClientX = null;
    var buttonDown = false;
    var draftPct = null;
    var draftIndex = null;
    var snapIndex = null;
    var detentIndex = -1;
    var lastCommittedIndex = -1;

    var lastPtrPct = null;
    var lastPtrMs = 0;
    var ptrSpeed = 0;

    var motionState = null;
    var tickNodes = [];
    var lastRenderedTickCount = -1;
    var lastAppliedEnergy = -1;
    var lastAppliedSlowdown = -1;
    var lastAppliedVisibleCount = -1;
    var lastAppliedStarSpeed = -1;
    var lastAppliedIsClaude = null;
    var lastAppliedOffsetCss = null;
    var lastAppliedFillBg = null;
    var lastAppliedEnergyStr = null;
    var lastAppliedStarLayerOpacity = null;
    var lastPausedAttr = null;
    var lastVisualSyncSig = "";
    var lastHeaderSyncSig = null;
    var cachedRowEl = null;
    var cachedTitleLabelEl = null;
    var cachedSubtitleEl = null;
    var cachedValEl = null;
    var claudeCanvasCtx = null;
    var lastClaudeCanvasW = 0;
    var lastClaudeCanvasH = 0;
    var dragSnapCache = null;

    var cachedSettings = schemaDefaults();
    var cachedReducedMotion = false;
    var cachedMotionMode = "full";

    function refreshCachedSettings() {
      cachedSettings = readSettings(win);
      cachedReducedMotion = prefersReducedMotion(win);
      cachedMotionMode = cachedReducedMotion ? "quick" : (cachedSettings.motion || "full");
    }
    refreshCachedSettings();

    var cachedTrackRect = null;
    var cachedCanvasTrackW = 280;
    var cachedCanvasTrackH = TRACK_HEIGHT;
    var hasCachedCanvasRect = false;

    function refreshTrackRectCache() {
      var rect = trackEl.getBoundingClientRect ? trackEl.getBoundingClientRect() : null;
      if (rect && rect.width > 0) {
        cachedTrackRect = { left: rect.left, width: rect.width, height: rect.height };
        cachedCanvasTrackW = rect.width;
        cachedCanvasTrackH = rect.height > 0 ? Math.round(rect.height) : TRACK_HEIGHT;
        hasCachedCanvasRect = true;
      }
      return cachedTrackRect;
    }

    var cachedDarkMode = null;
    var cachedDarkTime = 0;
    var cachedDpr = Math.min((win && Number(win.devicePixelRatio)) || 1, 2.5);

    function invalidateDarkCache() {
      cachedDarkMode = null;
      cachedDarkTime = 0;
      cachedDpr = Math.min((win && Number(win.devicePixelRatio)) || 1, 2.5);
    }

    function resolveCachedIsDark(allowStyleRead) {
      var fastDark = fastThemeAttrIsDark(doc);
      if (fastDark !== null) return fastDark;
      if (cachedDarkMode !== null && allowStyleRead === false) {
        return cachedDarkMode;
      }
      var now = nowMs();
      if (cachedDarkMode !== null && now - cachedDarkTime < 500) {
        return cachedDarkMode;
      }
      cachedDarkMode = surfaceIsDark(win, doc);
      cachedDarkTime = now;
      return cachedDarkMode;
    }

    function syncPausedAttr(paused) {
      var nextVal = paused ? "1" : "0";
      if (lastPausedAttr === nextVal) return;
      lastPausedAttr = nextVal;
      rootEl.setAttribute("data-paused", nextVal);
    }

    function isDocHidden() {
      return Boolean(doc && (doc.hidden === true || doc.visibilityState === "hidden"));
    }

    var trackResizeObserver = null;
    var TrackRO = (win && win.ResizeObserver) || (typeof ResizeObserver === "function" ? ResizeObserver : null);
    if (typeof TrackRO === "function") {
      try {
        trackResizeObserver = new TrackRO(function (entries) {
          if (destroyed) return;
          var entry = entries && entries[0];
          var w = entry && entry.contentRect ? entry.contentRect.width : 0;
          var h = entry && entry.contentRect ? entry.contentRect.height : 0;
          if (w > 0) {
            cachedCanvasTrackW = w;
            cachedCanvasTrackH = h > 0 ? Math.round(h) : cachedCanvasTrackH;
            hasCachedCanvasRect = true;
            if (dragging) {
              cachedTrackRect = null;
            }
            if (geminiActiveTheme === "gemini" && geminiShellEl) {
              paintGeminiFrame(nowMs());
            }
          }
        });
        trackResizeObserver.observe(trackEl);
      } catch (err) {
        trackResizeObserver = null;
      }
    }

    var starSyncRafId = null;
    var pendingStarParams = null;
    var lastStarSpeedFactor = -1;
    var lastStarSlowdown = -1;
    var starVisibleStates = new Array(starNodes.length);
    for (var svIdx = 0; svIdx < starVisibleStates.length; svIdx += 1) {
      starVisibleStates[svIdx] = false;
    }

    function applyStarNodesNow(visibleCount, speedFactor, slowdown) {
      var speedChanged =
        slowdown !== lastStarSlowdown ||
        lastStarSpeedFactor < 0 ||
        Math.abs(speedFactor - lastStarSpeedFactor) >= 0.04;
      for (var i = 0; i < starNodes.length; i += 1) {
        var sNode = starNodes[i];
        var shouldShow = i < visibleCount;
        var wasShown = starVisibleStates[i];
        if (shouldShow !== wasShown) {
          if (sNode.el.classList) {
            if (shouldShow) {
              sNode.el.classList.remove("is-hidden");
            } else {
              sNode.el.classList.add("is-hidden");
            }
          }
          starVisibleStates[i] = shouldShow;
        }
        if (shouldShow && (speedChanged || !wasShown)) {
          var dur = starDurationFor(i, speedFactor) * slowdown;
          var delay = starDelayFor(i, dur);
          sNode.el.style.animationDuration = dur.toFixed(3) + "s";
          sNode.el.style.animationDelay = delay.toFixed(3) + "s";
        }
      }
      if (speedChanged) {
        lastStarSpeedFactor = speedFactor;
        lastStarSlowdown = slowdown;
      }
    }

    function cancelStarSync() {
      if (starSyncRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(starSyncRafId);
      }
      starSyncRafId = null;
      pendingStarParams = null;
    }

    function scheduleStarNodesSync(visibleCount, speedFactor, slowdown) {
      if (!(dragging && hasDragged) || !win || typeof win.requestAnimationFrame !== "function") {
        cancelStarSync();
        applyStarNodesNow(visibleCount, speedFactor, slowdown);
        return;
      }
      pendingStarParams = {
        visibleCount: visibleCount,
        speedFactor: speedFactor,
        slowdown: slowdown
      };
      if (starSyncRafId !== null) return;
      starSyncRafId = win.requestAnimationFrame(function () {
        starSyncRafId = null;
        if (destroyed || !pendingStarParams) return;
        var params = pendingStarParams;
        pendingStarParams = null;
        applyStarNodesNow(params.visibleCount, params.speedFactor, params.slowdown);
      });
    }

    function nowMs() {
      if (win && win.performance && typeof win.performance.now === "function") {
        return win.performance.now();
      }
      return Date.now();
    }

    function readSeatSnapshot() {
      var snapSource = seat && typeof seat.getSnapshot === "function" ? seat.getSnapshot() : seat;
      var rawLevels = (snapSource && Array.isArray(snapSource.effortLevels) ? snapSource.effortLevels : []).slice();
      var levels = rawLevels.map(function (item) {
        var key = extractEffortKey(item);
        return {
          raw: item,
          effort: key,
          label: extractEffortDisplayLabel(item, key, seat)
        };
      });
      var count = levels.length;
      var curEffort = extractEffortKey(snapSource && snapSource.currentEffort);
      var officialIndex = 0;
      for (var i = 0; i < count; i += 1) {
        if (String(levels[i].effort).toLowerCase() === String(curEffort).toLowerCase()) {
          officialIndex = i;
          break;
        }
      }
      var locked = Boolean((snapSource && snapSource.locked) || count <= 1);
      var stops = energyStopsFor(levels);
      var baseName = (snapSource && snapSource.baseName) || (snapSource && snapSource.modelName) || "";
      var isClaude = Boolean((snapSource && snapSource.isClaude) || isClaudeModel(baseName));
      var isGemini = Boolean(!isClaude && ((snapSource && snapSource.isGemini) || isGeminiModel(baseName)));
      var explicitSnapTheme = snapSource && snapSource.theme;
      var theme;
      if (isClaude || explicitSnapTheme === "claude") {
        theme = "claude";
      } else if (explicitSnapTheme === "gemini" || explicitSnapTheme === "codex") {
        theme = explicitSnapTheme;
      } else if (isGemini && cachedSettings.geminiStyle === "gemini") {
        theme = "gemini";
      } else {
        theme = "codex";
      }
      var subtitle = snapSource && typeof snapSource.subtitle === "string"
        ? snapSource.subtitle
        : (snapSource && snapSource.isOrchestrator && baseName ? "· " + baseName : "");
      return {
        baseName: baseName,
        subtitle: subtitle,
        isClaude: isClaude,
        isGemini: isGemini,
        theme: theme,
        levels: levels,
        count: count,
        officialIndex: officialIndex,
        locked: locked,
        energyStart: stops.start,
        energyEnd: stops.end,
        hasOffFirst: stops.hasOffFirst
      };
    }

    function currentShownIndex(snap) {
      if (dragging && draftIndex !== null) return draftIndex;
      if (snapIndex !== null) return snapIndex;
      return snap.officialIndex;
    }

    function ensureMotion(snap) {
      if (!motionState) {
        var initPct = pctFromIndex(currentShownIndex(snap), snap.count);
        motionState = {
          x: initPct,
          v: 0,
          a: 0,
          target: initPct
        };
      }
      return motionState;
    }

    function syncHeaderAndTrigger(snap, showIdx, visualOpts) {
      var count = snap.count;
      var safeIdx = Math.max(0, Math.min(Math.max(0, count - 1), showIdx));
      var levelItem = snap.levels[safeIdx];
      var label = levelItem ? levelItem.label : "";
      var effortKey = levelItem ? levelItem.effort : "";
      var isMax = !snap.locked && count > 1 && safeIdx === count - 1 && !isOffLevel(label);
      var effTheme = snap.theme || "codex";
      var isGeminiCelestial = effTheme === "gemini";
      var isDark = isGeminiCelestial ? resolveCachedIsDark() : true;
      var palId = isDark ? "velvet" : "moonmist";

      var headerSyncSig =
        cachedUiLocale +
        "|" +
        (snap.baseName || "") +
        "|" +
        (snap.subtitle || "") +
        "|" +
        safeIdx +
        "|" +
        effortKey +
        "|" +
        label +
        "|" +
        count +
        "|" +
        (isMax ? "1" : "0") +
        "|" +
        (snap.locked ? "1" : "0") +
        "|" +
        (snap.hasOffFirst ? "1" : "0") +
        "|" +
        (snap.isClaude ? "1" : "0") +
        "|" +
        effTheme +
        "|" +
        (isGeminiCelestial ? palId : "");

      // 连续拖动或物理滑行帧内离散档位与上下文均未变时直接早退，省去每帧 closest/querySelector DOM 查询
      if (lastHeaderSyncSig !== null && headerSyncSig === lastHeaderSyncSig && (dragging || rafId !== null)) {
        return;
      }

      var expectedTitle = t(cachedUiLocale, isGeminiCelestial ? "geminiSliderLabel" : "sliderLabel");
      if (rootEl.getAttribute("aria-label") !== expectedTitle) {
        rootEl.setAttribute("aria-label", expectedTitle);
      }

      var prevRowEl = cachedRowEl;
      var rowEl = opts.row || (cachedRowEl && cachedRowEl.isConnected !== false ? cachedRowEl : null);
      if (!rowEl && container.closest) {
        rowEl =
          container.closest(".ces-ag-effort-row") ||
          container.closest('[data-ces-effort-row="true"]') ||
          container.closest('[role="menuitem"]');
      }
      if (rowEl !== prevRowEl) {
        cachedRowEl = rowEl || null;
        cachedTitleLabelEl = null;
        cachedSubtitleEl = null;
        cachedValEl = null;
      }

      if (rowEl) {
        if (rowEl.getAttribute("data-ces-effort-row") !== "true") {
          rowEl.setAttribute("data-ces-effort-row", "true");
        }
        if (rowEl.getAttribute("data-theme") !== effTheme) {
          rowEl.setAttribute("data-theme", effTheme);
        }
        if (isGeminiCelestial) {
          if (rowEl.getAttribute("data-gemini-palette") !== palId) {
            rowEl.setAttribute("data-gemini-palette", palId);
          }
        } else if (rowEl.hasAttribute && rowEl.hasAttribute("data-gemini-palette")) {
          rowEl.removeAttribute("data-gemini-palette");
        }
        if (isMax) {
          if (rowEl.getAttribute("data-ces-max") !== "true") {
            rowEl.setAttribute("data-ces-max", "true");
          }
        } else if (rowEl.hasAttribute("data-ces-max")) {
          rowEl.removeAttribute("data-ces-max");
        }
      }

      var titleLabelEl =
        opts.titleLabelElement ||
        (cachedTitleLabelEl && cachedTitleLabelEl.isConnected !== false ? cachedTitleLabelEl : null);
      if (!titleLabelEl && rowEl && rowEl.querySelector) {
        titleLabelEl = rowEl.querySelector(".ces-ag-effort-title-label");
        cachedTitleLabelEl = titleLabelEl || null;
      }
      if (titleLabelEl && titleLabelEl.textContent !== expectedTitle) {
        titleLabelEl.textContent = expectedTitle;
      }

      var subtitleEl =
        opts.subtitleElement ||
        (cachedSubtitleEl && cachedSubtitleEl.isConnected !== false ? cachedSubtitleEl : null);
      if (!subtitleEl && rowEl && rowEl.querySelector) {
        subtitleEl = rowEl.querySelector('[data-ces-part="subtitle"]');
        cachedSubtitleEl = subtitleEl || null;
      }
      if (subtitleEl) {
        var nextSub = snap.subtitle || "";
        if (subtitleEl.textContent !== nextSub) {
          subtitleEl.textContent = nextSub;
        }
        if (subtitleEl.style) {
          var nextSubDisplay = nextSub ? "" : "none";
          if (subtitleEl.style.display !== nextSubDisplay) {
            subtitleEl.style.display = nextSubDisplay;
          }
        }
      }

      var valEl =
        opts.valueElement ||
        (cachedValEl && cachedValEl.isConnected !== false ? cachedValEl : null);
      if (!valEl && rowEl) {
        valEl = findValueElement(rowEl);
        cachedValEl = valEl || null;
      }
      if (valEl) {
        if (label && valEl.textContent !== label) {
          valEl.textContent = label;
          // 无论是 Claude、Codex 还是星穹，文字切换时统一触发零回流向上翻转动效
          if (!cachedReducedMotion) {
            if (valEl.__cesRiseTimer) {
              clearTimeout(valEl.__cesRiseTimer);
              valEl.__cesRiseTimer = null;
            }
            replayAnimationClasses(valEl, ["ces-text-rise", "is-claude-changing"], {
              includeSubtree: false,
              animationNames: ["ces-claude-rise", "ces-text-rise"]
            });
            valEl.__cesRiseTimer = setTimeout(function () {
              if (valEl && valEl.classList) {
                valEl.classList.remove("ces-text-rise");
                valEl.classList.remove("is-claude-changing");
              }
              valEl.__cesRiseTimer = null;
            }, 320);
          }
        }
        var vColor = snap.locked
          ? ""
          : valueColorFor(label, safeIdx, count, isMax, snap.hasOffFirst, snap.isClaude, effTheme, isDark) || "";
        if (valEl.style && valEl.style.color !== vColor) {
          valEl.style.color = vColor;
        }
      }

      lastHeaderSyncSig = headerSyncSig;

      var visualSig =
        (snap.baseName || "") +
        "|" +
        (snap.subtitle || "") +
        "|" +
        safeIdx +
        "|" +
        label +
        "|" +
        count +
        "|" +
        (isMax ? "1" : "0") +
        "|" +
        (snap.locked ? "1" : "0") +
        "|" +
        effTheme +
        "|" +
        (isGeminiCelestial ? palId : "");

      if (visualSig !== lastVisualSyncSig) {
        lastVisualSyncSig = visualSig;
        if (typeof opts.onVisualChange === "function") {
          if (!(visualOpts && visualOpts.skipExternalVisualCallback)) {
            try {
              opts.onVisualChange({
                index: safeIdx,
                count: count,
                label: label,
                effort: effortKey,
                isMax: isMax,
                locked: snap.locked,
                theme: effTheme
              });
            } catch (err) {
              // 忽略外部视觉回调错误
            }
          }
        } else {
          syncTriggerColor(doc, label, safeIdx, count, isMax, snap.hasOffFirst, snap.isClaude, null, effTheme, isDark);
        }
      }
    }

    function renderTicks(snap, effectivePct) {
      var tickMode = cachedSettings.ticks || "highlight";
      var count = snap.count;

      if (tickMode === "hidden" || count <= 1) {
        if (ticksEl.style.display !== "none") {
          ticksEl.style.display = "none";
        }
        return;
      }
      if (ticksEl.style.display !== "") {
        ticksEl.style.display = "";
      }

      if (lastRenderedTickCount !== count) {
        ticksEl.innerHTML = "";
        tickNodes = [];
        for (var i = 0; i < count; i += 1) {
          var tick = doc.createElement("span");
          tick.className = "ces-tick";
          tick.setAttribute("data-ces-part", "tick");
          var tickPct = pctFromIndex(i, count);
          tick.style.left = knobOffsetOf(tickPct, KNOB_RADIUS);
          ticksEl.appendChild(tick);
          tickNodes.push({ el: tick, pct: tickPct });
        }
        lastRenderedTickCount = count;
      }

      for (var j = 0; j < tickNodes.length; j += 1) {
        var node = tickNodes[j];
        var reached = effectivePct + 1e-4 >= node.pct;
        var nextTickClass = tickMode === "dim" ? "ces-tick is-dim" : reached ? "ces-tick is-on" : "ces-tick";
        if (node.el.className !== nextTickClass) {
          node.el.className = nextTickClass;
        }
      }
    }

    function stopClaudeCanvasAnimation() {
      if (claudeRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(claudeRafId);
      }
      claudeRafId = null;
    }

    function stepClaudeCanvas(nowTs) {
      claudeRafId = null;
      if (destroyed) return;
      // 强度归零（回到 Low / 切走 Claude / 锁定 / 页面隐藏或失焦）即停止循环，零 Fiber 遍历与布局查询开销
      if (!claudeActive || claudeIntensity <= 0 || isDocHidden() || winBlurred || trackEl.isConnected === false) {
        stopClaudeCanvasAnimation();
        return;
      }
      var now = typeof nowTs === "number" && nowTs > 0 ? nowTs : nowMs();
      var elapsed = Math.max(0, now - claudeAnimStart);
      var progress = Math.min(1, elapsed / CLAUDE_SWEEP_MS);
      // 相位按帧累加：dt 上限 50ms，防止切后台回来后一次性跳很远
      var frameDt = claudeLastTs > 0 ? Math.min(0.05, Math.max(0, (now - claudeLastTs) / 1000)) : 0;
      claudeLastTs = now;
      claudeFlowTime += frameDt * claudeSpeed;
      var isDark = resolveCachedIsDark(false);
      if (!hasCachedCanvasRect) {
        refreshTrackRectCache();
        hasCachedCanvasRect = true;
      }
      var trackW = cachedCanvasTrackW > 0 ? cachedCanvasTrackW : 280;
      var canvasW = Math.max(1, Math.round(trackW));
      var th = cachedCanvasTrackH > 0 ? cachedCanvasTrackH : (claudeCanvasEl.height || 28);
      // 画布像素总宽维持与轨道一致（仅 resize 时重分配），绘制范围按圆钮中心 tw 裁切，零 CSS 宽度重排
      var curPct = motionState ? clamp01(motionState.x) : 0;
      var tw = Math.max(1, Math.round(KNOB_RADIUS + (canvasW - KNOB_RADIUS * 2) * curPct));
      if (lastClaudeCanvasW !== canvasW || claudeCanvasEl.width !== canvasW) {
        claudeCanvasEl.width = canvasW;
        lastClaudeCanvasW = canvasW;
      }
      if (lastClaudeCanvasH !== th || claudeCanvasEl.height !== th) {
        claudeCanvasEl.height = th;
        lastClaudeCanvasH = th;
      }
      if (!claudeCanvasCtx && claudeCanvasEl.getContext) {
        claudeCanvasCtx = claudeCanvasEl.getContext("2d");
      }
      if (claudeCanvasCtx) {
        // tw < canvasW 时单次清全画布并传 skipClear=true，兼顾防右端合并格残影、测试 22 契约与消除双倍 clearRect
        if (tw < canvasW) {
          claudeCanvasCtx.clearRect(0, 0, canvasW, th);
          paintDither(claudeCanvasCtx, tw, th, isDark, progress, claudeFlowTime, claudeIntensity, true);
        } else {
          paintDither(claudeCanvasCtx, tw, th, isDark, progress, claudeFlowTime, claudeIntensity);
        }
      }
      if (win && typeof win.requestAnimationFrame === "function") {
        claudeRafId = win.requestAnimationFrame(stepClaudeCanvas);
      }
    }

    function startClaudeCanvasAnimation() {
      if (destroyed || claudeRafId !== null || isDocHidden() || winBlurred || trackEl.isConnected === false) return;
      if (win && typeof win.requestAnimationFrame === "function") {
        claudeRafId = win.requestAnimationFrame(stepClaudeCanvas);
      } else {
        stepClaudeCanvas(nowMs());
      }
    }

    // ── Gemini V21「星穹」按需懒初始化与零空转 60fps 帧循环 ──────────────────
    function ensureGeminiDom() {
      if (geminiShellEl) return;
      geminiShellEl = doc.createElement("div");
      geminiShellEl.className = "ces-gemini-shell";
      geminiShellEl.setAttribute("data-ces-part", "gemini-shell");

      geminiCanvasEl = doc.createElement("canvas");
      geminiCanvasEl.className = "ces-gemini-canvas";
      geminiCanvasEl.setAttribute("data-ces-part", "gemini-canvas");
      geminiCanvasEl.width = 278;
      geminiCanvasEl.height = 26;
      geminiCanvasCtx = geminiCanvasEl.getContext ? geminiCanvasEl.getContext("2d") : null;
      geminiShellEl.appendChild(geminiCanvasEl);

      var grainEl = doc.createElement("div");
      grainEl.className = "ces-gemini-grain";
      grainEl.setAttribute("aria-hidden", "true");
      geminiShellEl.appendChild(grainEl);

      var thumbTrackEl = doc.createElement("div");
      thumbTrackEl.className = "ces-gemini-thumb-track";
      geminiThumbCarrierEl = doc.createElement("div");
      geminiThumbCarrierEl.className = "ces-gemini-thumb-carrier";
      geminiThumbCarrierEl.setAttribute("data-ces-part", "gemini-thumb-carrier");
      geminiThumbMotionEl = doc.createElement("div");
      geminiThumbMotionEl.className = "ces-gemini-thumb-motion";
      geminiThumbMotionEl.setAttribute("data-ces-part", "gemini-thumb-motion");
      geminiThumbCarrierEl.appendChild(geminiThumbMotionEl);
      thumbTrackEl.appendChild(geminiThumbCarrierEl);
      geminiShellEl.appendChild(thumbTrackEl);

      var sheenEl = doc.createElement("div");
      sheenEl.className = "ces-gemini-sheen";
      sheenEl.setAttribute("aria-hidden", "true");
      geminiShellEl.appendChild(sheenEl);

      trackEl.appendChild(geminiShellEl);
      geminiRenderer = createGeminiRailRenderer();

      geminiRailMeteors = [];
      for (var i = 0; i < 6; i += 1) {
        geminiRailMeteors.push(resetGeminiRadiantMeteor(null, true));
      }
    }

    function ensureActiveGeminiThumb(thumbKind, pal) {
      ensureGeminiDom();
      var kind = GEMINI_THUMB_MAP[thumbKind] ? thumbKind : "bridge-evo";
      if (!activeGeminiThumb || activeGeminiThumb.kind !== kind) {
        var ctrl = geminiThumbsByKind[kind];
        if (!ctrl) {
          ctrl = createGeminiThumbController(doc, kind, geminiInstanceUid + "_" + kind);
          geminiThumbsByKind[kind] = ctrl;
        }
        if (activeGeminiThumb && activeGeminiThumb.el && activeGeminiThumb.el.parentNode === geminiThumbMotionEl) {
          geminiThumbMotionEl.removeChild(activeGeminiThumb.el);
        }
        geminiThumbMotionEl.appendChild(ctrl.el);
        activeGeminiThumb = ctrl;
      }
      if (lastGeminiThumbAttr !== kind) {
        lastGeminiThumbAttr = kind;
        rootEl.setAttribute("data-thumb", kind);
        trackEl.setAttribute("data-thumb", kind);
      }
      activeGeminiThumb.applyPalette(pal);
      return activeGeminiThumb;
    }

    function shouldRunGeminiLoop() {
      if (destroyed) return false;
      if (trackEl.isConnected === false) return false;
      if (isDocHidden() || winBlurred) return false;
      if (geminiActiveTheme !== "gemini" || geminiIsLocked) return false;
      if (cachedMotionMode === "quick") return false;
      if (geminiCurrentPos <= 0.001) return false;
      return true;
    }

    function stopGeminiCanvasAnimation() {
      if (geminiRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(geminiRafId);
      }
      geminiRafId = null;
      geminiLastStepMs = 0;
    }

    function updateGeminiKinematics(dt) {
      var targetEnergy = getGeminiVisualEnergy(geminiCurrentPos);
      geminiEnergy += (targetEnergy - geminiEnergy) * (1 - Math.exp(-11 * dt));
      geminiBreathClock = (geminiBreathClock + dt) % 6200;

      var pulseDecay = Math.exp(-5.0 * dt);
      for (var p = 0; p < geminiStationPulses.length; p += 1) {
        if (geminiStationPulses[p] > 0) {
          geminiStationPulses[p] *= pulseDecay;
          if (geminiStationPulses[p] < 0.008) geminiStationPulses[p] = 0;
        }
      }

      if (!geminiRailMeteors) return;
      var desiredCount = getGeminiDesiredMeteorCount(geminiEnergy);
      var baseSpeed = getGeminiMeteorSpeedPx(geminiEnergy);
      while (geminiRailMeteors.length < desiredCount) {
        geminiRailMeteors.push(resetGeminiRadiantMeteor(null, false));
      }
      for (var i = geminiRailMeteors.length - 1; i >= 0; i -= 1) {
        var m = geminiRailMeteors[i];
        m.traveled += dt * baseSpeed * m.speedScale;
        if (m.traveled >= m.travelPx) {
          if (geminiRailMeteors.length > desiredCount) {
            geminiRailMeteors.splice(i, 1);
          } else {
            resetGeminiRadiantMeteor(m, false);
          }
        }
      }

      if (geminiLongMeteor.active) {
        geminiLongMeteor.traveled += dt * (baseSpeed * 1.42);
        if (geminiLongMeteor.traveled >= geminiLongMeteor.travelPx) {
          geminiLongMeteor.active = false;
        }
      } else if (geminiEnergy >= 0.72) {
        geminiLongMeteorCooldown -= dt;
        if (geminiLongMeteorCooldown <= 0) {
          resetGeminiLongMeteor(geminiLongMeteor);
          geminiLongMeteorCooldown = geminiEnergy >= 0.94
            ? (2.8 + Math.random() * 1.8)
            : (4.8 + Math.random() * 2.2);
        }
      }
    }

    var geminiFrameParams = {
      ctx: null,
      cssW: 278,
      cssH: 26,
      dpr: 1,
      pos: 0,
      energy: 0.22,
      tSec: 0,
      breathClock: 0,
      pal: GEMINI_PALETTES.velvet,
      pad: 13,
      thumbX: 13,
      tierCount: 4,
      stationPulses: geminiStationPulses,
      railMeteors: null,
      longMeteor: geminiLongMeteor,
      tickMode: "highlight"
    };

    var geminiNeedsPaint = false;
    var frameSnapCache = null;
    var cachedUiLocale = detectUiLocale(win);

    function syncGeminiMetaAttrs(isDark) {
      lastSliderDark = isDark;
      var pal = isDark ? GEMINI_PALETTES.velvet : GEMINI_PALETTES.moonmist;
      if (lastGeminiPaletteAttr !== pal.id) {
        lastGeminiPaletteAttr = pal.id;
        rootEl.setAttribute("data-gemini-palette", pal.id);
        trackEl.setAttribute("data-gemini-palette", pal.id);
        if (container && container.setAttribute) {
          container.setAttribute("data-gemini-palette", pal.id);
        }
      }
      var thumbKind = cachedSettings.geminiThumb || "bridge-evo";
      return ensureActiveGeminiThumb(thumbKind, pal);
    }

    function paintGeminiFrame(nowTs) {
      geminiNeedsPaint = false;
      if (!geminiShellEl || !geminiRenderer) return;
      if (!hasCachedCanvasRect) {
        refreshTrackRectCache();
        hasCachedCanvasRect = true;
      }
      var isDark = resolveCachedIsDark();
      var pal = isDark ? GEMINI_PALETTES.velvet : GEMINI_PALETTES.moonmist;
      var thumbCtrl = syncGeminiMetaAttrs(isDark);
      var thumbSpec = GEMINI_THUMB_MAP[thumbCtrl.kind] || GEMINI_THUMB_SPECS[0];

      var outerW = cachedCanvasTrackW > 0 ? cachedCanvasTrackW : 280;
      var outerH = cachedCanvasTrackH > 0 ? cachedCanvasTrackH : TRACK_HEIGHT;
      var cssW = Math.max(20, outerW - 2);
      var cssH = Math.max(10, outerH - 2);
      var dpr = cachedDpr;
      var bw = Math.max(1, Math.round(cssW * dpr));
      var bh = Math.max(1, Math.round(cssH * dpr));
      if (geminiCanvasEl.width !== bw) geminiCanvasEl.width = bw;
      if (geminiCanvasEl.height !== bh) geminiCanvasEl.height = bh;

      var pad = cssH * thumbSpec.padRatio;
      var trackW = Math.max(10, cssW - pad * 2);
      var thumbX = pad + geminiCurrentPos * trackW;
      var tSec = (typeof nowTs === "number" && nowTs > 0 ? nowTs : nowMs()) * 0.001;

      if (geminiCanvasCtx) {
        geminiFrameParams.ctx = geminiCanvasCtx;
        geminiFrameParams.cssW = cssW;
        geminiFrameParams.cssH = cssH;
        geminiFrameParams.dpr = dpr;
        geminiFrameParams.pos = geminiCurrentPos;
        geminiFrameParams.energy = geminiEnergy;
        geminiFrameParams.tSec = tSec;
        geminiFrameParams.breathClock = geminiBreathClock;
        geminiFrameParams.pal = pal;
        geminiFrameParams.pad = pad;
        geminiFrameParams.thumbX = thumbX;
        geminiFrameParams.tierCount = geminiTierCount;
        geminiFrameParams.railMeteors = geminiRailMeteors;
        geminiFrameParams.tickMode = cachedSettings.ticks || "highlight";
        geminiRenderer.renderFrame(geminiFrameParams);
      }

      var thumbXStr = thumbX.toFixed(2);
      if (thumbXStr !== lastGeminiThumbXStr && geminiThumbCarrierEl && geminiThumbCarrierEl.style) {
        lastGeminiThumbXStr = thumbXStr;
        geminiThumbCarrierEl.style.transform = "translate3d(" + thumbXStr + "px, 0px, 0px)";
      }
      thumbCtrl.applyMechanics(geminiCurrentPos, geminiEnergy, tSec);
      geminiLastPaintMs = typeof nowTs === "number" && nowTs > 0 ? nowTs : nowMs();
    }

    function stepGeminiCanvas(nowTs) {
      geminiRafId = null;
      if (!shouldRunGeminiLoop()) {
        stopGeminiCanvasAnimation();
        return;
      }
      var now = typeof nowTs === "number" && nowTs > 0 ? nowTs : nowMs();
      var dt = geminiLastStepMs > 0 ? Math.min(0.04, Math.max(0.001, (now - geminiLastStepMs) / 1000)) : (1 / 60);
      geminiLastStepMs = now;
      updateGeminiKinematics(dt);

      // 合并同帧拖动/物理滑行待绘请求，且同一时间戳内不重复重绘
      if (geminiNeedsPaint || !(geminiLastPaintMs > 0 && Math.abs(now - geminiLastPaintMs) < 2)) {
        paintGeminiFrame(now);
      }

      if (shouldRunGeminiLoop() && win && typeof win.requestAnimationFrame === "function") {
        geminiRafId = win.requestAnimationFrame(stepGeminiCanvas);
      } else {
        stopGeminiCanvasAnimation();
      }
    }

    function syncGeminiLoopState() {
      if (!shouldRunGeminiLoop()) {
        stopGeminiCanvasAnimation();
        return;
      }
      if (geminiRafId === null && win && typeof win.requestAnimationFrame === "function") {
        geminiLastStepMs = 0;
        geminiRafId = win.requestAnimationFrame(stepGeminiCanvas);
      }
    }

    function applyVisualPct(snap, effectivePct, showIdx, visualOpts) {
      var p = clamp01(effectivePct);
      var count = snap.count;
      var safeIdx = Math.max(0, Math.min(Math.max(0, count - 1), showIdx));
      var levelItem = snap.levels[safeIdx];
      var label = levelItem ? levelItem.label : "";

      var theme = snap.theme || "codex";
      var isGeminiTheme = theme === "gemini";
      if (rootEl.getAttribute("data-theme") !== theme) rootEl.setAttribute("data-theme", theme);
      if (trackEl.getAttribute("data-theme") !== theme) trackEl.setAttribute("data-theme", theme);
      if (container && container.setAttribute && container.getAttribute("data-theme") !== theme) {
        container.setAttribute("data-theme", theme);
      }
      trackEl.__cesVisualPos = p;
      trackEl.__cesTheme = theme;

      // 设为 -1，防止 Radix/Base UI FocusScope 在重新打开菜单时将焦点自动抢到推理条上导致框选
      var nextTabIndex = "-1";
      if (rootEl.getAttribute("tabindex") !== nextTabIndex) rootEl.setAttribute("tabindex", nextTabIndex);
      if (rootEl.getAttribute("aria-valuemin") !== "0") rootEl.setAttribute("aria-valuemin", "0");
      var nextValMax = String(Math.max(0, count - 1));
      if (rootEl.getAttribute("aria-valuemax") !== nextValMax) rootEl.setAttribute("aria-valuemax", nextValMax);
      var nextValNow = String(safeIdx);
      if (rootEl.getAttribute("aria-valuenow") !== nextValNow) rootEl.setAttribute("aria-valuenow", nextValNow);
      if (rootEl.getAttribute("aria-valuetext") !== label) rootEl.setAttribute("aria-valuetext", label);
      var nextDisabled = snap.locked ? "true" : "false";
      if (rootEl.getAttribute("aria-disabled") !== nextDisabled) rootEl.setAttribute("aria-disabled", nextDisabled);

      if (snap.locked) {
        if (!trackEl.classList.contains("is-locked")) trackEl.classList.add("is-locked");
      } else if (trackEl.classList.contains("is-locked")) {
        trackEl.classList.remove("is-locked");
      }

      // 星穹模式下隐藏的 Codex/Claude 轨道层无需更新继承 CSS 变量，避免每帧使整棵星穹子树样式失效；
      // 跳过写入时不覆盖 lastAppliedOffsetCss / lastAppliedFillBg，确保切回 Codex/Claude 首帧必补写
      if (!isGeminiTheme) {
        var offsetCss = knobOffsetOf(p, KNOB_RADIUS);
        if (offsetCss !== lastAppliedOffsetCss) {
          lastAppliedOffsetCss = offsetCss;
          trackEl.style.setProperty("--ces-fill", offsetCss);
          trackEl.style.setProperty("--ces-p", String(p));
        }

        var fillBg = fillBackgroundFor(p, snap.energyStart, snap.energyEnd, snap.isClaude);
        if (fillBg !== lastAppliedFillBg) {
          lastAppliedFillBg = fillBg;
          fillEl.style.background = fillBg;
        }
      }

      // Claude 点阵：按圆钮实际位置连续计算强度/速度（Medium ≈0.35 强度、半速；High 全量、全速）
      claudeIntensity = snap.isClaude && !snap.locked && count > 1 ? claudeIntensityFor(p, snap.energyStart) : 0;
      claudeSpeed = claudeSpeedFor(p, snap.energyStart);
      claudeActive = Boolean(snap.isClaude && !snap.locked && count > 1 && claudeIntensity > 0);
      if (claudeActive) {
        if (claudeCanvasEl.style.display !== "block") {
          // 仅「无特效 → 有特效」时重置入场扫掠；之后拖动只调强度/速度，不重播
          claudeCanvasEl.style.display = "block";
          claudeAnimStart = nowMs();
          claudeLastTs = 0;
        }
        startClaudeCanvasAnimation();
      } else {
        if (claudeCanvasEl.style.display !== "none") {
          claudeCanvasEl.style.display = "none";
        }
        stopClaudeCanvasAnimation();
      }

      var energy = snap.locked ? 0 : energyForPct(p, snap.energyStart);
      var slowdown = cachedMotionMode === "quick" ? REDUCED_MOTION_SLOWDOWN : 1;
      var themeChanged = lastAppliedIsClaude !== theme;
      if (Math.abs(energy - lastAppliedEnergy) > 1e-5 || slowdown !== lastAppliedSlowdown || themeChanged) {
        lastAppliedEnergy = energy;
        lastAppliedSlowdown = slowdown;
        lastAppliedIsClaude = theme;

        var energyOn = energy > 0 ? "1" : "0";
        var energyStr = String(Math.round(energy * 50) / 50);
        if (rootEl.getAttribute("data-energy") !== energyOn) rootEl.setAttribute("data-energy", energyOn);
        if (container && container.setAttribute && container.getAttribute("data-energy") !== energyOn) {
          container.setAttribute("data-energy", energyOn);
        }
        if (energyStr !== lastAppliedEnergyStr) {
          lastAppliedEnergyStr = energyStr;
          trackEl.style.setProperty("--ces-energy", energyStr);
          energyEl.style.opacity = energyStr;
        }

        if (!snap.isClaude && !isGeminiTheme) {
          var starLayerOpacityStr = String(starLayerOpacityFor(energy));
          if (starLayerOpacityStr !== lastAppliedStarLayerOpacity) {
            lastAppliedStarLayerOpacity = starLayerOpacityStr;
            starsEl.style.opacity = starLayerOpacityStr;
          }

          var visibleCount = Math.round(energy * PARTICLES.length);
          var speedFactor = speedFor(p, snap.energyStart);
          if (
            visibleCount !== lastAppliedVisibleCount ||
            Math.abs(speedFactor - lastAppliedStarSpeed) >= 0.04 ||
            themeChanged
          ) {
            lastAppliedVisibleCount = visibleCount;
            lastAppliedStarSpeed = speedFactor;
            var nextCountStr = String(visibleCount);
            if (starsEl.getAttribute("data-count") !== nextCountStr) {
              starsEl.setAttribute("data-count", nextCountStr);
            }
            scheduleStarNodesSync(visibleCount, speedFactor, slowdown);
          }
        } else {
          cancelStarSync();
        }
      }

      geminiActiveTheme = theme;
      geminiIsLocked = Boolean(snap.locked);
      if (isGeminiTheme) {
        ensureGeminiDom();
        geminiTierCount = Math.max(2, count);
        var prevGPos = geminiPrevPos;
        geminiCurrentPos = p;
        geminiPrevPos = p;
        if (cachedMotionMode === "quick" || snap.locked || p <= 0.001) {
          geminiEnergy = getGeminiVisualEnergy(p);
          for (var spClr = 0; spClr < geminiStationPulses.length; spClr += 1) {
            geminiStationPulses[spClr] = 0;
          }
        } else if (count > 1 && Math.abs(p - prevGPos) > 1e-4) {
          for (var stIdx = 1; stIdx < count; stIdx += 1) {
            var stPct = stIdx === count - 1 ? 0.985 : (stIdx / (count - 1));
            if ((prevGPos < stPct && p >= stPct) || (prevGPos > stPct && p <= stPct)) {
              geminiStationPulses[stIdx] = 1.0;
            }
          }
        }
        // 始终同步对齐 data-gemini-palette / data-thumb 属性（满足同步 rescan 契约）；
        // 仅当 60fps 循环已在跑且处于连续拖动/滑行时合并至当帧 stepGeminiCanvas 绘一次，彻底消除双倍重绘
        syncGeminiMetaAttrs(resolveCachedIsDark());
        if (visualOpts && visualOpts.deferGeminiPaint && geminiRafId !== null && shouldRunGeminiLoop()) {
          geminiNeedsPaint = true;
        } else {
          paintGeminiFrame(nowMs());
        }
        syncGeminiLoopState();
      } else {
        stopGeminiCanvasAnimation();
      }

      if (!isGeminiTheme) {
        renderTicks(snap, p);
      }
      syncHeaderAndTrigger(snap, safeIdx, visualOpts);
    }

    function getActiveSnapshot() {
      return dragging && dragSnapCache ? dragSnapCache : readSeatSnapshot();
    }

    function stopFrames() {
      if (rafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(rafId);
      }
      rafId = null;
      lastFrameMs = 0;
      frameSnapCache = null;
    }

    function stepFrame(ts) {
      rafId = null;
      if (destroyed) return;
      var snap = frameSnapCache || (frameSnapCache = readSeatSnapshot());
      var m = ensureMotion(snap);
      var mode = cachedMotionMode;
      var params = motionParamsForMode(mode);

      var now = typeof ts === "number" && ts > 0 ? ts : nowMs();
      var dt = lastFrameMs > 0 ? (now - lastFrameMs) / 1000 : 1 / 60;
      lastFrameMs = now;

      motionStep(m, dt, params);
      var showIdx = currentShownIndex(snap);
      applyVisualPct(snap, m.x, showIdx, { deferGeminiPaint: true });

      if (!motionSettled(m, params)) {
        startFrames();
      } else {
        m.x = clamp01(m.target);
        m.v = 0;
        m.a = 0;
        lastFrameMs = 0;
        frameSnapCache = null;
        if (!dragging) {
          snapIndex = null;
        }
        applyVisualPct(snap, m.x, currentShownIndex(snap));
      }
    }

    function startFrames() {
      if (destroyed || rafId !== null) return;
      if (win && typeof win.requestAnimationFrame === "function") {
        rafId = win.requestAnimationFrame(stepFrame);
      } else {
        stepFrame(nowMs());
      }
    }

    function resolveShakePanelEl() {
      return (
        opts.panel ||
        (container.closest &&
          (container.closest('[data-testid="model-selector-panel"]') ||
            container.closest(".ces-ag-panel-enhanced") ||
            container.closest(".ag-menu-popup"))) ||
        findAntigravityPanel(doc)
      );
    }

    function clearMaxEffects() {
      var rowEl =
        opts.row ||
        (container.closest &&
          (container.closest(".ces-ag-effort-row") ||
            container.closest('[data-ces-effort-row="true"]')));
      var valEl = opts.valueElement || findValueElement(rowEl);
      if (valEl && valEl.classList && valEl.classList.contains("is-glowing")) {
        valEl.classList.remove("is-glowing");
      }
      if (valEl && valEl.__cesGlowTimer) {
        clearTimeout(valEl.__cesGlowTimer);
        valEl.__cesGlowTimer = null;
      }
      var panelEl = resolveShakePanelEl();
      if (panelEl && panelEl.classList && panelEl.classList.contains("ces-panel-shaking")) {
        panelEl.classList.remove("ces-panel-shaking");
      }
      if (panelEl && panelEl.__cesShakeTimer) {
        clearTimeout(panelEl.__cesShakeTimer);
        panelEl.__cesShakeTimer = null;
      }
    }

    function triggerMaxEffects(isClaude, activeTheme) {
      if (cachedReducedMotion) return;

      if (activeTheme === "gemini" && activeGeminiThumb && cachedMotionMode !== "quick") {
        activeGeminiThumb.triggerBloom(false);
      }

      // 1. 整个模型选择面板物理微震颤（左右 ±2.5px、0.18s 快速阻尼撞墙感；简洁动画模式下自动静默）
      if (cachedMotionMode !== "quick") {
        var panelEl = resolveShakePanelEl();
        if (panelEl && panelEl.classList) {
          if (panelEl.__cesShakeTimer) {
            clearTimeout(panelEl.__cesShakeTimer);
          }
          replayAnimationClasses(panelEl, ["ces-panel-shaking"], {
            includeSubtree: false,
            animationNames: ["ces-panel-shake"]
          });
          panelEl.__cesShakeTimer = setTimeout(function () {
            if (panelEl && panelEl.classList) panelEl.classList.remove("ces-panel-shaking");
            panelEl.__cesShakeTimer = null;
          }, 220);
        }
      }

      // 2. "High" / "Extra" 文字到达最高档时的模糊光斑爆散 (约 0.4s 淡淡消失)
      var rowEl =
        opts.row ||
        (container.closest &&
          (container.closest(".ces-ag-effort-row") ||
            container.closest('[data-ces-effort-row="true"]')));
      var valEl = opts.valueElement || findValueElement(rowEl);
      if (valEl && valEl.classList) {
        var glowColor;
        if (activeTheme === "gemini") {
          glowColor = resolveCachedIsDark() ? GEMINI_PALETTES.velvet.maxGlowColor : GEMINI_PALETTES.moonmist.maxGlowColor;
        } else {
          glowColor = isClaude ? "rgba(196, 181, 253, 0.9)" : "rgba(168, 85, 247, 0.9)";
        }
        if (valEl.style && typeof valEl.style.setProperty === "function") {
          valEl.style.setProperty("--ces-glow-color", glowColor);
        }
        if (valEl.__cesGlowTimer) {
          clearTimeout(valEl.__cesGlowTimer);
        }
        replayAnimationClasses(valEl, ["is-glowing"], {
          includeSubtree: true,
          animationNames: ["ces-text-bloom", "ces-glow-flash"]
        });
        valEl.__cesGlowTimer = setTimeout(function () {
          if (valEl && valEl.classList) valEl.classList.remove("is-glowing");
          valEl.__cesGlowTimer = null;
        }, 450);
      }
    }

    /**
     * 立即把目标档位写回宿主（Antigravity React Fiber 或 Seat）：
     * 拖过档位边界时同步触发，无需等待 pointerup 松手。
     */
    function commitAtIndex(targetIndex, reason, snapHint) {
      var snap = snapHint || readSeatSnapshot();
      if (snap.locked || snap.count <= 1) return;
      var clampedIdx = Math.max(0, Math.min(snap.count - 1, targetIndex));
      var item = snap.levels[clampedIdx];
      if (!item) return;

      var isNowMax = clampedIdx === snap.count - 1 && !isOffLevel(item.label);
      var wasMax = lastCommittedIndex === snap.count - 1;

      lastCommittedIndex = clampedIdx;
      tracePush("commit", {
        reason: reason || "drag",
        index: clampedIdx,
        effort: item.effort,
        label: item.label
      });

      if (isNowMax && !wasMax) {
        triggerMaxEffects(snap.isClaude, snap.theme);
      } else if (!isNowMax && wasMax) {
        clearMaxEffects();
      }

      if (seat && typeof seat.selectEffort === "function") {
        try {
          seat.selectEffort(item.raw !== undefined ? item.raw : item.effort, clampedIdx);
        } catch (err) {
          tracePush("commit-error", { message: String(err && err.message ? err.message : err) });
        }
      }
      if (dragSnapCache && dragSnapCache === snap) {
        dragSnapCache.officialIndex = clampedIdx;
      }
      frameSnapCache = null;
      if (typeof opts.onCommit === "function") {
        try {
          opts.onCommit(item, clampedIdx, reason || "drag");
        } catch (err) {
          // 忽略外部回调异常
        }
      }
    }

    function pctAtClientX(clientX) {
      var rect = dragging && cachedTrackRect ? cachedTrackRect : refreshTrackRectCache();
      if (!rect || !(rect.width > 0)) return null;
      var edgePad = KNOB_RADIUS;
      if (geminiActiveTheme === "gemini") {
        var spec = GEMINI_THUMB_MAP[cachedSettings.geminiThumb] || GEMINI_THUMB_SPECS[0];
        var innerH = Math.max(10, (rect.height || TRACK_HEIGHT) - 2);
        edgePad = 1 + innerH * spec.padRatio;
      }
      var usable = Math.max(1, rect.width - edgePad * 2);
      var raw = (clientX - rect.left - edgePad) / usable;
      return clamp01(raw);
    }

    function moveToClientX(clientX, isInitialDown) {
      var snap = getActiveSnapshot();
      if (snap.locked || snap.count <= 0) return;

      var ptrPct = pctAtClientX(clientX);
      if (ptrPct === null) ptrPct = pctFromIndex(snap.officialIndex, snap.count);

      var now = nowMs();
      if (lastPtrPct !== null && lastPtrMs > 0) {
        var dt = (now - lastPtrMs) / 1000;
        if (dt > 1e-4 && dt < 0.25) {
          var instSpeed = (ptrPct - lastPtrPct) / dt;
          ptrSpeed = ptrSpeed * (1 - POINTER_SPEED_EMA) + instSpeed * POINTER_SPEED_EMA;
        }
      } else {
        ptrSpeed = 0;
      }
      lastPtrPct = ptrPct;
      lastPtrMs = now;

      var mode = cachedMotionMode;
      var nowIndex;
      var targetPct;

      if (mode === "fast") {
        if (isInitialDown || detentIndex < 0 || detentIndex >= snap.count) {
          // 按下时若点击位置跨格，直接按最近格响应；随后的拖动按 1/3 边界迟滞棘轮触发
          nowIndex = isInitialDown
            ? indexFromPct(ptrPct, snap.count)
            : detentTargetIndex(snap.officialIndex, ptrPct, snap.count);
        } else {
          nowIndex = detentTargetIndex(detentIndex, ptrPct, snap.count);
        }
        // 仅当指针已进入 nowIndex 自身的稳定死区时才把棘轮锚点推进到 nowIndex，
        // 否则保持在过渡区来源侧相邻格，防止在 [1/3, 2/3] 区间连续微移或松手时来回翻转
        if (detentTargetIndex(nowIndex, ptrPct, snap.count) === nowIndex) {
          detentIndex = nowIndex;
        } else if (ptrPct < pctFromIndex(nowIndex, snap.count)) {
          detentIndex = Math.max(0, nowIndex - 1);
        } else {
          detentIndex = Math.min(snap.count - 1, nowIndex + 1);
        }
        targetPct = ptrPct;
      } else {
        nowIndex = indexFromPct(ptrPct, snap.count);
        targetPct = ptrPct;
      }

      draftPct = ptrPct;
      draftIndex = nowIndex;

      var m = ensureMotion(snap);

      // ★ 核心交互：只要滑过档位边界（或者点击了另一档位），不用等松手，立即切换官方真实档位 ★
      if (nowIndex !== lastCommittedIndex) {
        commitAtIndex(nowIndex, isInitialDown ? "down" : "drag", snap);
      }

      if (isInitialDown && !hasDragged) {
        var slotPct = pctFromIndex(nowIndex, snap.count);
        m.target = slotPct;
        if (mode === "quick") {
          m.x = slotPct;
          m.v = 0;
          m.a = 0;
          stopFrames();
          applyVisualPct(snap, m.x, nowIndex);
        } else {
          // 纯点击（full / fast）：保留当前 m.x / m.v，从原位平滑滑行至目标档位圆心
          applyVisualPct(snap, m.x, nowIndex);
          if (!motionSettled(m, motionParamsForMode(mode))) {
            startFrames();
          }
        }
        return;
      }

      m.target = targetPct;

      // ★ 顺滑连续跟手：拖动中圆钮直接 1:1 跟随鼠标连续浮点位置，不卡顿、不硬吸附 ★
      // 松手（endDrag）时再以 ~100ms 轻快阻尼磁吸至最终离散档位圆心
      m.x = targetPct;
      m.v = 0;
      m.a = 0;
      stopFrames();
      applyVisualPct(snap, m.x, nowIndex, { deferGeminiPaint: true });
    }

    function endDrag(clientX) {
      if (!dragging) return;
      var wasDragged = hasDragged;
      var clickedIndex = draftIndex;
      var snap = getActiveSnapshot();
      var ptrPct = draftPct !== null ? draftPct : pctFromIndex(snap.officialIndex, snap.count);
      if (wasDragged && typeof clientX === "number") {
        var p = pctAtClientX(clientX);
        if (p !== null) ptrPct = p;
      }

      var mode = cachedMotionMode;
      var finalIndex;
      if (!wasDragged) {
        finalIndex = clickedIndex !== null ? clickedIndex : indexFromPct(ptrPct, snap.count);
      } else if (mode === "fast") {
        var baseDetent = detentIndex >= 0 && detentIndex < snap.count ? detentIndex : snap.officialIndex;
        finalIndex = detentTargetIndex(baseDetent, ptrPct, snap.count);
      } else if (mode === "quick") {
        finalIndex = indexFromPct(ptrPct, snap.count);
      } else {
        var idleS = lastPtrMs > 0 ? Math.max(0, (nowMs() - lastPtrMs) / 1000) : 1;
        finalIndex = releaseIndexFor(ptrPct, ptrSpeed, idleS, snap.count);
      }

      dragging = false;
      dragSnapCache = null;
      hasDragged = false;
      downClientX = null;
      activePointerId = null;
      detachWinDragFallback();
      cachedTrackRect = null;
      buttonDown = false;
      draftPct = null;
      draftIndex = null;
      detentIndex = -1;
      lastPtrPct = null;
      ptrSpeed = 0;
      snapIndex = finalIndex;
      notifyDraggingChange(false);

      if (finalIndex !== lastCommittedIndex) {
        commitAtIndex(finalIndex, "release", snap);
      }

      var m = ensureMotion(snap);
      m.target = pctFromIndex(finalIndex, snap.count);

      if (mode === "quick") {
        m.x = m.target;
        m.v = 0;
        m.a = 0;
        snapIndex = null;
        stopFrames();
        applyVisualPct(snap, m.x, finalIndex);
      } else if (wasDragged) {
        m.x = ptrPct;
        m.v = 0;
        m.a = 0;
        applyVisualPct(snap, m.x, finalIndex);
        startFrames();
      } else {
        if (motionSettled(m, motionParamsForMode(mode))) {
          m.x = m.target;
          m.v = 0;
          m.a = 0;
          snapIndex = null;
          stopFrames();
          applyVisualPct(snap, m.x, finalIndex);
        } else {
          applyVisualPct(snap, m.x, finalIndex);
          startFrames();
        }
      }
    }

    function swallowEvent(ev) {
      if (!ev) return;
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    }

    var activePointerId = null;
    var winDragFallbackBound = false;
    var lastHandledPointerEv = null;
    var lastNotifiedDragging = false;

    function notifyDraggingChange(isNowDragging) {
      var next = Boolean(isNowDragging);
      if (trackEl && trackEl.classList) {
        if (next) trackEl.classList.add("is-dragging");
        else trackEl.classList.remove("is-dragging");
      }
      if (next === lastNotifiedDragging) return;
      lastNotifiedDragging = next;
      if (typeof opts.onDraggingChange === "function") {
        try {
          opts.onDraggingChange(next);
        } catch (err) {
          // 忽略外部拖动状态回调异常
        }
      }
    }

    function onWinPointerMove(ev) {
      if (!dragging || ev === lastHandledPointerEv) return;
      if (activePointerId !== null && ev && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
      if (ev && typeof ev.buttons === "number" && (ev.buttons & 1) === 0) {
        buttonDown = false;
        endDrag(typeof ev.clientX === "number" ? ev.clientX : undefined);
        return;
      }
      onPointerMove(ev);
    }

    function onWinPointerUp(ev) {
      if (!dragging || ev === lastHandledPointerEv) return;
      if (activePointerId !== null && ev && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
      onPointerUp(ev);
    }

    function onWinPointerCancel(ev) {
      if (!dragging || ev === lastHandledPointerEv) return;
      if (activePointerId !== null && ev && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
      onPointerCancel(ev);
    }

    function attachWinDragFallback() {
      if (winDragFallbackBound || !win || typeof win.addEventListener !== "function") return;
      winDragFallbackBound = true;
      try {
        win.addEventListener("pointermove", onWinPointerMove, false);
        win.addEventListener("pointerup", onWinPointerUp, false);
        win.addEventListener("pointercancel", onWinPointerCancel, false);
      } catch (err) {
        winDragFallbackBound = false;
      }
    }

    function detachWinDragFallback() {
      if (!winDragFallbackBound || !win || typeof win.removeEventListener !== "function") {
        winDragFallbackBound = false;
        return;
      }
      winDragFallbackBound = false;
      try {
        win.removeEventListener("pointermove", onWinPointerMove, false);
        win.removeEventListener("pointerup", onWinPointerUp, false);
        win.removeEventListener("pointercancel", onWinPointerCancel, false);
      } catch (err) {
        // 忽略窗口监听器移除失败
      }
    }

    function onPointerDown(ev) {
      if (ev && typeof ev.button === "number" && ev.button !== 0) return;
      winBlurred = false;
      lastHandledPointerEv = ev || null;
      refreshCachedSettings();
      var snap = readSeatSnapshot();
      if (snap.locked || snap.count <= 1) return;
      swallowEvent(ev);
      if (typeof ev.preventDefault === "function") ev.preventDefault();

      refreshTrackRectCache();
      dragging = true;
      dragSnapCache = snap;
      hasDragged = false;
      downClientX = ev && typeof ev.clientX === "number" ? ev.clientX : null;
      activePointerId = ev && ev.pointerId !== undefined ? ev.pointerId : null;
      buttonDown = true;
      // 起手时对齐当前官方档位，若起手点就在当前档位则不重复触发无意义的写入；若点在其他档位则立即切过去
      lastCommittedIndex = snap.officialIndex;
      detentIndex = snap.officialIndex;
      snapIndex = null;
      lastPtrPct = null;
      notifyDraggingChange(true);
      attachWinDragFallback();

      try {
        if (trackEl.setPointerCapture && ev.pointerId !== undefined) {
          trackEl.setPointerCapture(ev.pointerId);
        }
      } catch (err) {
        // 忽略不支持 pointerCapture 的环境
      }

      moveToClientX(ev.clientX, true);
    }

    function onPointerMove(ev) {
      if (!dragging) return;
      lastHandledPointerEv = ev || null;
      if (ev && ev.buttons === 0 && !buttonDown) return;
      swallowEvent(ev);
      if (
        !hasDragged &&
        downClientX !== null &&
        ev &&
        typeof ev.clientX === "number" &&
        Math.abs(ev.clientX - downClientX) < DRAG_THRESHOLD_PX
      ) {
        return;
      }
      hasDragged = true;
      moveToClientX(ev.clientX, false);
    }

    function onPointerUp(ev) {
      if (!dragging) return;
      lastHandledPointerEv = ev || null;
      swallowEvent(ev);
      buttonDown = false;
      try {
        if (trackEl.releasePointerCapture && ev && ev.pointerId !== undefined) {
          trackEl.releasePointerCapture(ev.pointerId);
        }
      } catch (err) {
        // 忽略释放失败
      }
      endDrag(ev && typeof ev.clientX === "number" ? ev.clientX : undefined);
    }

    function onPointerCancel(ev) {
      if (!dragging) return;
      lastHandledPointerEv = ev || null;
      swallowEvent(ev);
      buttonDown = false;
      endDrag(undefined);
    }

    // 拖动按住期间若因宿主重绘或焦点波动提前丢失指针捕获，不直接终止拖动，交由 window 级兜底监听无缝接管
    function onLostPointerCapture(ev) {
      if (!dragging) return;
      if (!buttonDown || (ev && typeof ev.buttons === "number" && (ev.buttons & 1) === 0)) {
        buttonDown = false;
        endDrag(undefined);
        return;
      }
      attachWinDragFallback();
    }

    function onKeyDown(ev) {
      winBlurred = false;
      refreshCachedSettings();
      var snap = readSeatSnapshot();
      if (snap.locked || snap.count <= 1) return;
      var key = ev && ev.key;
      var curIdx = currentShownIndex(snap);
      var nextIdx = null;
      if (key === "ArrowLeft" || key === "ArrowDown") {
        nextIdx = Math.max(0, curIdx - 1);
      } else if (key === "ArrowRight" || key === "ArrowUp") {
        nextIdx = Math.min(snap.count - 1, curIdx + 1);
      } else if (key === "Home") {
        nextIdx = 0;
      } else if (key === "End") {
        nextIdx = snap.count - 1;
      } else {
        return;
      }
      swallowEvent(ev);
      if (typeof ev.preventDefault === "function") ev.preventDefault();

      if (lastCommittedIndex < 0) {
        lastCommittedIndex = snap.officialIndex;
      }
      if (nextIdx === curIdx && nextIdx === snap.officialIndex) return;

      snapIndex = nextIdx;
      commitAtIndex(nextIdx, "key", snap);
      var m = ensureMotion(snap);
      m.target = pctFromIndex(nextIdx, snap.count);
      var visualSnap = readSeatSnapshot();

      if (cachedMotionMode === "quick") {
        m.x = m.target;
        m.v = 0;
        m.a = 0;
        snapIndex = null;
        stopFrames();
        applyVisualPct(visualSnap, m.x, nextIdx);
      } else {
        applyVisualPct(visualSnap, m.x, nextIdx);
        startFrames();
      }
    }

    // 阻断 click / mouseup 冒泡到外层 MenuItem，防止拖动松手时意外关闭官方菜单
    function onBlockMenuClose(ev) {
      swallowEvent(ev);
    }

    trackEl.addEventListener("pointerdown", onPointerDown);
    trackEl.addEventListener("pointermove", onPointerMove);
    trackEl.addEventListener("pointerup", onPointerUp);
    trackEl.addEventListener("pointercancel", onPointerCancel);
    trackEl.addEventListener("lostpointercapture", onLostPointerCapture);
    trackEl.addEventListener("click", onBlockMenuClose);
    trackEl.addEventListener("mouseup", onBlockMenuClose);
    rootEl.addEventListener("keydown", onKeyDown);

    function syncFromExternal() {
      if (destroyed || dragging) return;
      frameSnapCache = null;
      var snap = readSeatSnapshot();
      var m = ensureMotion(snap);
      var targetIdx = snap.officialIndex;
      var targetPct = pctFromIndex(targetIdx, snap.count);
      m.target = targetPct;
      lastCommittedIndex = targetIdx;

      if (
        snap.locked ||
        cachedMotionMode === "quick" ||
        motionSettled(m, motionParamsForMode(cachedMotionMode))
      ) {
        m.x = targetPct;
        m.v = 0;
        m.a = 0;
        snapIndex = null;
        stopFrames();
        applyVisualPct(snap, m.x, targetIdx, { skipExternalVisualCallback: true });
      } else {
        applyVisualPct(snap, m.x, targetIdx, { skipExternalVisualCallback: true });
        startFrames();
      }
    }

    var offSeat =
      seat && typeof seat.subscribe === "function"
        ? seat.subscribe(function () {
            syncFromExternal();
          })
        : function () {};

    var offSettings = onSettingsChange(function (nextSettings) {
      cachedSettings = nextSettings || readSettings(win);
      cachedReducedMotion = prefersReducedMotion(win);
      cachedMotionMode = cachedReducedMotion ? "quick" : (cachedSettings.motion || "full");
      frameSnapCache = null;
      var snap = readSeatSnapshot();
      var m = ensureMotion(snap);
      applyVisualPct(snap, m.x, currentShownIndex(snap));
    }, win);

    var motionMql = null;
    var onMotionMqlChange = null;
    try {
      if (win && typeof win.matchMedia === "function") {
        motionMql = win.matchMedia("(prefers-reduced-motion: reduce)");
        if (motionMql && typeof motionMql.addEventListener === "function") {
          onMotionMqlChange = function () {
            refreshCachedSettings();
            syncGeminiLoopState();
          };
          motionMql.addEventListener("change", onMotionMqlChange);
        }
      }
    } catch (err) {
      motionMql = null;
    }

    function onLifecycleActivityChange() {
      if (destroyed) return;
      // 脱离 DOM 的节点本身无 CSS 合成层动画，切勿因 isConnected === false 写入 data-paused="1"，
      // 避免先 mount 离屏容器再 appendChild 入树时永久锁死 Codex 星尘动画
      var isHiddenOrBlurred = isDocHidden() || winBlurred;
      syncPausedAttr(isHiddenOrBlurred);
      if (isHiddenOrBlurred || trackEl.isConnected === false) {
        stopGeminiCanvasAnimation();
        stopClaudeCanvasAnimation();
        return;
      }
      if (geminiActiveTheme === "gemini") {
        paintGeminiFrame(nowMs());
        syncGeminiLoopState();
      } else if (claudeActive && claudeIntensity > 0) {
        claudeLastTs = 0;
        startClaudeCanvasAnimation();
      }
    }

    function onDocVisibilityChange() {
      onLifecycleActivityChange();
    }

    function onWinBlur() {
      if (dragging) return;
      winBlurred = true;
      onLifecycleActivityChange();
    }

    function onWinFocus() {
      winBlurred = false;
      onLifecycleActivityChange();
    }

    function onWinResize() {
      invalidateDarkCache();
      cachedTrackRect = null;
      if (!trackResizeObserver) {
        hasCachedCanvasRect = false;
      }
      if (geminiActiveTheme === "gemini" && geminiShellEl) {
        paintGeminiFrame(nowMs());
      }
    }

    var lastSliderDark = null;
    var offSliderThemeObserver = observeHostThemeChanges(doc, win, function () {
      if (destroyed) return;
      invalidateDarkCache();
      var nextDark = resolveCachedIsDark();
      if (lastSliderDark !== null && nextDark === lastSliderDark) return;
      lastSliderDark = nextDark;
      if (geminiActiveTheme === "gemini") {
        frameSnapCache = null;
        var tSnap = readSeatSnapshot();
        var tMotion = ensureMotion(tSnap);
        applyVisualPct(tSnap, tMotion.x, currentShownIndex(tSnap), { skipExternalVisualCallback: true });
      }
    });

    if (doc && typeof doc.addEventListener === "function") {
      try {
        doc.addEventListener("visibilitychange", onDocVisibilityChange);
      } catch (err) {}
    }
    if (win && typeof win.addEventListener === "function") {
      try {
        win.addEventListener("resize", onWinResize);
        win.addEventListener("blur", onWinBlur);
        win.addEventListener("focus", onWinFocus);
        win.addEventListener("pagehide", onWinBlur);
        win.addEventListener("pageshow", onWinFocus);
      } catch (err) {
        // 忽略窗口事件监听失败
      }
    }

    // 首次同步渲染
    var initSnap = readSeatSnapshot();
    lastCommittedIndex = initSnap.officialIndex;
    var initMotion = ensureMotion(initSnap);
    initMotion.x = pctFromIndex(initSnap.officialIndex, initSnap.count);
    initMotion.target = initMotion.x;
    geminiPrevPos = initMotion.x;
    geminiCurrentPos = initMotion.x;
    geminiEnergy = getGeminiVisualEnergy(initMotion.x);
    applyVisualPct(initSnap, initMotion.x, initSnap.officialIndex);
    syncPausedAttr(isDocHidden() || winBlurred);

    return {
      unmount: function () {
        destroyed = true;
        dragging = false;
        dragSnapCache = null;
        buttonDown = false;
        activePointerId = null;
        detachWinDragFallback();
        notifyDraggingChange(false);
        stopFrames();
        stopClaudeCanvasAnimation();
        stopGeminiCanvasAnimation();
        cancelStarSync();
        clearMaxEffects();
        cachedTrackRect = null;
        claudeCanvasCtx = null;
        lastClaudeCanvasW = 0;
        lastClaudeCanvasH = 0;
        if (claudeCanvasEl) {
          claudeCanvasEl.width = 0;
          claudeCanvasEl.height = 0;
        }
        cachedRowEl = null;
        cachedTitleLabelEl = null;
        cachedSubtitleEl = null;
        cachedValEl = null;
        if (typeof offSliderThemeObserver === "function") {
          try {
            offSliderThemeObserver();
          } catch (err) {}
          offSliderThemeObserver = null;
        }
        if (trackResizeObserver) {
          try {
            trackResizeObserver.disconnect();
          } catch (err) {}
          trackResizeObserver = null;
        }
        if (motionMql && onMotionMqlChange && typeof motionMql.removeEventListener === "function") {
          try {
            motionMql.removeEventListener("change", onMotionMqlChange);
          } catch (err) {}
        }
        if (doc && typeof doc.removeEventListener === "function") {
          try {
            doc.removeEventListener("visibilitychange", onDocVisibilityChange);
          } catch (err) {}
        }
        if (win && typeof win.removeEventListener === "function") {
          try {
            win.removeEventListener("resize", onWinResize);
            win.removeEventListener("blur", onWinBlur);
            win.removeEventListener("focus", onWinFocus);
            win.removeEventListener("pagehide", onWinBlur);
            win.removeEventListener("pageshow", onWinFocus);
          } catch (err) {}
        }
        if (geminiRenderer) {
          geminiRenderer.destroy();
          geminiRenderer = null;
        }
        geminiThumbsByKind = {};
        activeGeminiThumb = null;
        geminiRailMeteors = null;
        geminiCanvasCtx = null;
        geminiCanvasEl = null;
        geminiThumbCarrierEl = null;
        geminiThumbMotionEl = null;
        geminiShellEl = null;
        var rowEl =
          opts.row ||
          (container.closest &&
            (container.closest(".ces-ag-effort-row") ||
              container.closest('[data-ces-effort-row="true"]')));
        var valEl = opts.valueElement || findValueElement(rowEl);
        if (valEl && valEl.__cesRiseTimer) {
          clearTimeout(valEl.__cesRiseTimer);
          valEl.__cesRiseTimer = null;
        }
        if (typeof offSeat === "function") offSeat();
        if (typeof offSettings === "function") offSettings();
        trackEl.removeEventListener("pointerdown", onPointerDown);
        trackEl.removeEventListener("pointermove", onPointerMove);
        trackEl.removeEventListener("pointerup", onPointerUp);
        trackEl.removeEventListener("pointercancel", onPointerCancel);
        trackEl.removeEventListener("lostpointercapture", onLostPointerCapture);
        trackEl.removeEventListener("click", onBlockMenuClose);
        trackEl.removeEventListener("mouseup", onBlockMenuClose);
        rootEl.removeEventListener("keydown", onKeyDown);
        if (rootEl.parentNode === container) {
          container.removeChild(rootEl);
        }
      },
      refresh: function () {
        syncFromExternal();
      }
    };
  }

  // ── 通用菜单观察器（兼容预置「推理等级」行的 DOM 结构与独立预览页） ────────────
  function installMenuObserver(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    if (!doc || !doc.body) {
      return { stop: function () {}, rescan: function () {}, getCurrent: function () { return null; } };
    }

    var current = null;
    var observer = null;
    var isInternalMutating = false;
    var scanRafId = null;
    var scanScheduled = false;
    var stopped = false;

    function isOwnMenuNode(node) {
      if (!node) return false;
      var el = node.nodeType === 1 ? node : node.parentElement || node.parentNode;
      if (!el) return false;
      if (typeof el.closest === "function" && el.closest(".ces-inline, .ces-root, .ces-set, .ces-update-toast, .ces-legacy-style-toast")) {
        return true;
      }
      return Boolean(typeof el.getAttribute === "function" && el.getAttribute("data-ces-part"));
    }

    function isOwnMenuMutation(record) {
      if (!record) return false;
      if (isOwnMenuNode(record.target)) return true;
      if (record.type === "childList") {
        var added = record.addedNodes;
        var removed = record.removedNodes;
        var i;
        if (added) {
          for (i = 0; i < added.length; i += 1) {
            if (!isOwnMenuNode(added[i])) return false;
          }
        }
        if (removed) {
          for (i = 0; i < removed.length; i += 1) {
            if (!isOwnMenuNode(removed[i])) return false;
          }
        }
        return true;
      }
      return false;
    }

    function detach() {
      if (!current) return;
      var prev = current;
      current = null;
      try {
        if (prev.container && prev.container.parentNode) {
          prev.container.parentNode.removeChild(prev.container);
        }
        if (prev.row && prev.previousStyle) {
          prev.row.style.height = prev.previousStyle.height;
          prev.row.style.flexWrap = prev.previousStyle.flexWrap;
          prev.row.style.paddingTop = prev.previousStyle.paddingTop;
          prev.row.style.paddingBottom = prev.previousStyle.paddingBottom;
        }
      } catch (err) {
        // 忽略清理异常
      }
      onChange(null);
    }

    function scan() {
      if (stopped || isInternalMutating) return;
      isInternalMutating = true;
      try {
        // 若页面存在 Antigravity 原生模型面板，交由 installAntigravityObserver 接管
        if (findAntigravityPanel(doc) || findAntigravityTrigger(doc)) return;

        var row = findInferenceRow(doc);
        if (!row) {
          if (current) detach();
          return;
        }
        if (current && current.row === row && current.container && row.contains(current.container)) {
          return;
        }
        if (current) detach();

        var previousStyle = {
          height: row.style.height || "",
          flexWrap: row.style.flexWrap || "",
          paddingTop: row.style.paddingTop || "",
          paddingBottom: row.style.paddingBottom || ""
        };

        row.setAttribute("data-ces-effort-row", "true");
        row.style.height = "auto";
        row.style.flexWrap = "wrap";
        row.style.paddingTop = "8px";
        row.style.paddingBottom = "8px";

        var valEl = findValueElement(row);
        var host = doc.createElement("div");
        host.className = "ces-inline";
        host.setAttribute("data-ces-part", "host");
        row.appendChild(host);

        current = {
          row: row,
          container: host,
          value: valEl ? (valEl.textContent || "").trim() : "",
          previousStyle: previousStyle
        };
        onChange(current);
      } finally {
        if (observer && typeof observer.takeRecords === "function") {
          try {
            observer.takeRecords();
          } catch (err) {}
        }
        isInternalMutating = false;
      }
    }

    function scheduleScan() {
      if (stopped || scanScheduled) return;
      scanScheduled = true;
      if (win && typeof win.requestAnimationFrame === "function") {
        scanRafId = win.requestAnimationFrame(function () {
          scanRafId = null;
          scanScheduled = false;
          if (!stopped) scan();
        });
      } else {
        scanScheduled = false;
        scan();
      }
    }

    scan();
    var MO = (win && win.MutationObserver) || (typeof MutationObserver === "function" ? MutationObserver : null);
    if (typeof MO === "function") {
      observer = new MO(function (records) {
        if (stopped || isInternalMutating) return;
        for (var i = 0; i < records.length; i += 1) {
          if (!isOwnMenuMutation(records[i])) {
            scheduleScan();
            return;
          }
        }
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }

    return {
      stop: function () {
        stopped = true;
        if (scanRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
          win.cancelAnimationFrame(scanRafId);
        }
        scanRafId = null;
        scanScheduled = false;
        if (observer) {
          observer.disconnect();
          observer = null;
        }
        detach();
      },
      rescan: scan,
      getCurrent: function () {
        return current;
      }
    };
  }

  // ── Antigravity 原生模型选择器深度桥接器 ───────────────────────────────────
  function installAntigravityObserver(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) {
      return { stop: function () {}, rescan: function () {} };
    }

    installStyles(doc);

    // 记录每个基础模型在当前会话最后选定的推理档位（默认跟随 selectedModel 或 medium）
    // Orchestrator 规划器与普通模型分开独立记忆
    var perModelEffortMap = new Map();
    var perOrchestratorEffortMap = new Map();
    var activeMount = null;
    var activePanel = null;
    var activeSection = null;
    var activeSeatListeners = new Set();
    var activeBaseOverride = null;
    var activeModelOptionOverride = null;
    var activeOrchestratorMode = false;
    var activeOrchestratorPlannerOverride = null;
    var isInternalMutating = false;
    var isStopped = false;
    var nativeDetected = false;

    var MO = (win && win.MutationObserver) || (typeof MutationObserver === "function" ? MutationObserver : null);
    var bodyPortalObserver = null;
    var triggerObserver = null;
    var observedTriggerEl = null;
    var panelObserver = null;
    var observedPanelEl = null;
    var orchSubmenuObserver = null;
    var observedOrchSubmenuEl = null;
    var bootObserver = null;
    var panelResizeObserver = null;
    var postMountRafId = null;
    var scanRafId = null;
    var scanScheduled = false;
    var panelResizeDispatched = false;

    var lastTriggerEl = null;
    var lastTriggerSig = "";
    var triggerDomDirty = true;
    var lastPanelEl = null;
    var lastPanelSig = "";
    var cachedGroupSpans = null;
    var cachedSingleItems = null;
    var cachedOrchRow = null;
    var panelRowsDirty = true;
    var panelDecorDirty = true;
    var lastOrchSubmenuEl = null;
    var lastOrchSubmenuSig = "";
    var orchSubmenuDirty = true;
    var lastCommittedSyncKey = "";
    var isSliderDragging = false;
    var deferredScanWhileDragging = false;
    var mayHaveOrchSubmenu = false;
    // 拖动期零回流轻量回正快照：缓存当前已提交档位与目标 DOM 引用，阻止宿主 React 异步回写 "Extra High"
    var dragDecorTarget = null;
    var EXTRA_HIGH_ONLY_RE = /^(\s*)extra[\s_-]+high(\s*)$/i;
    var obsSettings = readSettings(win);
    var obsCachedDark = null;
    var obsCachedDarkTime = 0;
    var lastSyncedThemeDark = null;
    var offObsThemeObserver = null;
    var themeRecheckTimer = null;

    function obsNowMs() {
      if (win && win.performance && typeof win.performance.now === "function") {
        return win.performance.now();
      }
      return Date.now();
    }

    function resolveObserverIsDark(forceFresh) {
      var fastDark = fastThemeAttrIsDark(doc);
      if (fastDark !== null) {
        obsCachedDark = fastDark;
        obsCachedDarkTime = obsNowMs();
        return fastDark;
      }
      var now = obsNowMs();
      if (!forceFresh && obsCachedDark !== null && now - obsCachedDarkTime < 500) {
        return obsCachedDark;
      }
      obsCachedDark = surfaceIsDark(win, doc);
      obsCachedDarkTime = now;
      return obsCachedDark;
    }

    function isNodeDetached(node) {
      return Boolean(node && node.isConnected === false);
    }

    function isOwnCesNode(node) {
      if (!node) return false;
      var el = node.nodeType === 1 ? node : node.parentElement || node.parentNode;
      if (!el) return false;
      if (typeof el.closest === "function") {
        if (el.closest(".ces-ag-section, .ces-inline, .ces-root, .ces-set, .ces-update-toast, .ces-legacy-style-toast")) {
          return true;
        }
      }
      if (typeof el.getAttribute === "function") {
        var cesPart = el.getAttribute("data-ces-part");
        if (
          cesPart &&
          cesPart !== "trigger-effort" &&
          cesPart !== "trigger-orch-name" &&
          cesPart !== "trigger-orch-effort" &&
          cesPart !== "orch-model-name" &&
          cesPart !== "orch-effort" &&
          cesPart !== "orch-picker-effort"
        ) {
          return true;
        }
      }
      if (activeSection && (el === activeSection || (typeof activeSection.contains === "function" && activeSection.contains(el)))) {
        return true;
      }
      return false;
    }

    function isOwnMutationRecord(record) {
      if (!record) return false;
      if (isOwnCesNode(record.target)) return true;
      if (record.type === "childList") {
        var added = record.addedNodes;
        var removed = record.removedNodes;
        var inspected = 0;
        var i;
        if (added) {
          for (i = 0; i < added.length; i += 1) {
            inspected += 1;
            if (!isOwnCesNode(added[i])) return false;
          }
        }
        if (removed) {
          for (i = 0; i < removed.length; i += 1) {
            inspected += 1;
            if (!isOwnCesNode(removed[i])) return false;
          }
        }
        return inspected > 0;
      }
      return false;
    }

    function drainObservers(targetObservers) {
      var list =
        targetObservers && targetObservers.length > 0
          ? targetObservers
          : [bodyPortalObserver, triggerObserver, panelObserver, orchSubmenuObserver, bootObserver];
      for (var i = 0; i < list.length; i += 1) {
        var obs = list[i];
        if (obs && typeof obs.takeRecords === "function") {
          try {
            obs.takeRecords();
          } catch (err) {
            // 忽略 takeRecords 异常
          }
        }
      }
    }

    function runInternalMutation(fn, targetObservers) {
      if (isInternalMutating) {
        return fn();
      }
      isInternalMutating = true;
      try {
        return fn();
      } finally {
        drainObservers(targetObservers);
        isInternalMutating = false;
      }
    }

    function notifySeatListeners() {
      activeSeatListeners.forEach(function (fn) {
        try {
          fn();
        } catch (err) {
          // 忽略订阅者异常
        }
      });
    }

    /**
     * 定位模型菜单弹层外层宽度容器（在 Antigravity 中通常为带 !w-max 的 [role="menu"]），
     * 若面板本身无外层 [role="menu"] 则回退到 panel 自身。
     */
    function resolvePanelWidthTarget(panel) {
      if (!panel) return null;
      var popup = typeof panel.closest === "function" ? panel.closest('[role="menu"]') : null;
      return popup || panel;
    }

    /**
     * 锁定面板开启后的最小布局宽度，防止因字重、档位文本长度或右侧指示器微调导致面板收缩抖动。
     * 异步 ResizeObserver 回调直接传入 measuredWidthHint（零强制同步回流）；仅无提示时兜底读取布局宽度。
     */
    function stabilizePanelWidth(panel, measuredWidthHint) {
      var target = resolvePanelWidthTarget(panel);
      if (!target || !target.style) return;
      var layoutW = typeof measuredWidthHint === "number" && measuredWidthHint > 0
        ? Math.ceil(measuredWidthHint)
        : 0;
      if (!(layoutW > 0)) {
        layoutW = Number(target.offsetWidth) || 0;
      }
      if (!(layoutW > 0) && typeof target.getBoundingClientRect === "function") {
        var rect = target.getBoundingClientRect();
        layoutW = rect && rect.width > 0 ? Math.ceil(rect.width) : 0;
      }
      if (!(layoutW > 0)) return;
      var prevLocked = Number(target.getAttribute("data-ces-locked-width") || "0");
      var nextLocked = Math.max(prevLocked, layoutW);
      if (nextLocked > prevLocked) {
        target.setAttribute("data-ces-locked-width", String(nextLocked));
        target.style.minWidth = nextLocked + "px";
        if (panel !== target && panel.style && panel.style.minWidth !== "100%") {
          panel.style.minWidth = "100%";
        }
      }
    }

    function clearPanelWidthLock(panel) {
      if (!panel) return;
      var target = resolvePanelWidthTarget(panel);
      if (target && target.style && target.hasAttribute && target.hasAttribute("data-ces-locked-width")) {
        target.removeAttribute("data-ces-locked-width");
        target.style.minWidth = "";
      }
      if (panel.style && panel.hasAttribute && panel.hasAttribute("data-ces-locked-width")) {
        panel.removeAttribute("data-ces-locked-width");
        panel.style.minWidth = "";
      }
      if (panel !== target && panel.style && panel.style.minWidth === "100%") {
        panel.style.minWidth = "";
      }
    }

    function getLiveContext(triggerHint, panelHint) {
      var trigger =
        triggerHint !== undefined
          ? triggerHint
          : (observedTriggerEl && !isNodeDetached(observedTriggerEl) ? observedTriggerEl : findAntigravityTrigger(doc));
      var panel =
        panelHint !== undefined
          ? panelHint
          : (activePanel && !isNodeDetached(activePanel) ? activePanel : findAntigravityPanel(doc));
      var target = trigger || panel;
      if (!target) {
        target =
          observedOrchSubmenuEl && !isNodeDetached(observedOrchSubmenuEl)
            ? observedOrchSubmenuEl
            : findOrchestratorSubmenu(doc);
      }
      return readAntigravityFiberContext(target);
    }

    function resolveOrchSubmenuForSync(orchMenuHint, profile) {
      if (orchMenuHint !== undefined) return orchMenuHint;
      if (observedOrchSubmenuEl && !isNodeDetached(observedOrchSubmenuEl)) {
        return observedOrchSubmenuEl;
      }
      if (mayHaveOrchSubmenu || activeOrchestratorMode || (profile && profile.isOrchestrator)) {
        return findOrchestratorSubmenu(doc);
      }
      return null;
    }

    function ensureDragDecorTarget() {
      if (!dragDecorTarget) {
        dragDecorTarget = {
          isOrchestrator: false,
          locked: true,
          baseName: "",
          effort: "",
          label: "",
          color: "",
          orchRowBaseName: "",
          orchRowEffort: "",
          orchRowLabel: "",
          orchRowColor: "",
          triggerOuterSpan: null,
          triggerEffortSpan: null,
          activeRowGroupSpan: null,
          activeRowEffortSpan: null,
          orchModelSpan: null,
          orchSubmenuRowEl: null,
          orchSubmenuEffortSpan: null
        };
      }
      return dragDecorTarget;
    }

    function clearDragDecorPanelRefs() {
      if (!dragDecorTarget) return;
      dragDecorTarget.activeRowGroupSpan = null;
      dragDecorTarget.activeRowEffortSpan = null;
      dragDecorTarget.orchModelSpan = null;
      dragDecorTarget.orchSubmenuRowEl = null;
      dragDecorTarget.orchSubmenuEffortSpan = null;
    }

    function applyEffortSpanStyleFast(el, color) {
      if (!el || !el.style) return;
      var nextColor = color || "";
      var nextOpacity = nextColor ? "1" : "";
      var nextWeight = nextColor ? "600" : "";
      if (el.style.color !== nextColor) el.style.color = nextColor;
      if (el.style.opacity !== nextOpacity) el.style.opacity = nextOpacity;
      if (el.style.fontWeight !== nextWeight) el.style.fontWeight = nextWeight;
    }

    function resolveDragTriggerSpans(target) {
      var outer = target.triggerOuterSpan;
      if ((!outer || outer.isConnected === false) && observedTriggerEl && observedTriggerEl.isConnected !== false) {
        var tChildren = observedTriggerEl.children || [];
        outer = null;
        for (var ti = 0; ti < tChildren.length; ti += 1) {
          var tc = tChildren[ti];
          if (tc && tc.tagName === "SPAN" && tc.classList && tc.classList.contains("min-w-0")) {
            outer = tc;
            break;
          }
        }
        target.triggerOuterSpan = outer;
      }
      if (!outer || outer.isConnected === false) {
        return { outer: null, effort: null };
      }
      var eff = target.triggerEffortSpan;
      if (!eff || eff.isConnected === false || eff.parentNode !== outer) {
        var oChildren = outer.children || [];
        eff = null;
        for (var oi = 0; oi < oChildren.length; oi += 1) {
          var oc = oChildren[oi];
          if (oc && oc.tagName === "SPAN") {
            if (!eff) {
              eff = oc;
            } else if (oc.parentNode === outer && typeof outer.removeChild === "function") {
              var prevLen = oChildren.length;
              outer.removeChild(oc);
              if (oChildren.length < prevLen) {
                oi -= 1;
              }
            }
          }
        }
        target.triggerEffortSpan = eff;
      }
      return { outer: outer, effort: eff };
    }

    function repairOrchSubmenuEffortWhileDragging(target) {
      if (!target || !target.isOrchestrator || !target.label) return;
      var subRow = target.orchSubmenuRowEl;
      // 仅当已缓存的二级子菜单行因 React 整行重挂而失联时按 data-model-base 零 Fiber 复定位
      if (
        subRow &&
        subRow.isConnected === false &&
        observedOrchSubmenuEl &&
        observedOrchSubmenuEl.isConnected !== false &&
        observedOrchSubmenuEl.querySelectorAll
      ) {
        var subRows = observedOrchSubmenuEl.querySelectorAll('[data-testid="orchestrator-picker-row"]');
        subRow = null;
        for (var sr = 0; sr < subRows.length; sr += 1) {
          var candRow = subRows[sr];
          var candBase = candRow && candRow.getAttribute ? (candRow.getAttribute("data-model-base") || "") : "";
          if (candBase === target.baseName) {
            subRow = candRow;
            break;
          }
        }
        target.orchSubmenuRowEl = subRow;
        target.orchSubmenuEffortSpan = null;
      }
      var subEff = target.orchSubmenuEffortSpan;
      if ((!subEff || subEff.isConnected === false) && subRow && subRow.isConnected !== false) {
        subEff = findOrchestratorPickerEffortSpan(subRow, target.baseName);
        target.orchSubmenuEffortSpan = subEff;
      }
      if (subEff && subEff.isConnected !== false) {
        if (subEff.textContent !== target.label) {
          subEff.textContent = target.label;
        }
        applyEffortSpanStyleFast(subEff, target.color);
      }
    }

    /**
     * 拖动未松手期间的零 Fiber 遍历、零回流即时回正：
     * 宿主 React 异步提交重渲染会把模型行/触发按钮/Orchestrator 的 "Extra" 回写为 "Extra High"，
     * 此处仅对已缓存的目标 DOM 节点执行 O(1) 文本与样式纠正，同时保留完整 scan() 延后至松手收口。
     */
    function repairDecorationsWhileDragging(surface) {
      if (isStopped || !isSliderDragging || !dragDecorTarget) return;
      var target = dragDecorTarget;
      // 仅排空本次写入对应的表面观察器，避免同帧跨表面重渲染时吞掉其余观察器待派发的宿主队列
      var drainScope =
        surface === "trigger"
          ? [triggerObserver]
          : surface === "orch-submenu"
            ? [orchSubmenuObserver]
            : target.isOrchestrator
              ? [panelObserver, orchSubmenuObserver]
              : [panelObserver];
      runInternalMutation(function () {
        if (surface === "trigger") {
          var resolvedTrig = resolveDragTriggerSpans(target);
          var outerSpan = resolvedTrig.outer;
          var effortSpan = resolvedTrig.effort;
          if (!outerSpan) return;
          if (target.isOrchestrator && target.baseName) {
            var orchFirst = outerSpan.firstChild;
            if (orchFirst && orchFirst.nodeType === 3 && orchFirst.nodeValue !== "Orchestrator") {
              orchFirst.nodeValue = "Orchestrator";
            }
            if (effortSpan) {
              renderSplitEffortSpan(
                effortSpan,
                " " + target.baseName + " ",
                target.label,
                target.color,
                "trigger-orch-name",
                "trigger-orch-effort"
              );
            }
          } else if (!target.locked && target.baseName && target.label) {
            var firstNode = outerSpan.firstChild;
            if (firstNode && firstNode.nodeType === 3 && firstNode.nodeValue !== target.baseName) {
              firstNode.nodeValue = target.baseName;
            }
            if (effortSpan) {
              var expectedTrigText = " " + target.label;
              if (effortSpan.children && effortSpan.children.length > 0 && typeof effortSpan.removeChild === "function") {
                effortSpan.textContent = expectedTrigText;
                while (effortSpan.children.length > 0) {
                  effortSpan.removeChild(effortSpan.children[effortSpan.children.length - 1]);
                }
              } else if (effortSpan.textContent !== expectedTrigText) {
                effortSpan.textContent = expectedTrigText;
              }
              if (typeof effortSpan.getAttribute !== "function" || effortSpan.getAttribute("data-ces-part") !== "trigger-effort") {
                if (typeof effortSpan.setAttribute === "function") {
                  effortSpan.setAttribute("data-ces-part", "trigger-effort");
                }
              }
              applyEffortSpanStyleFast(effortSpan, target.color);
            }
          }
          return;
        }

        if (surface === "orch-submenu") {
          repairOrchSubmenuEffortWhileDragging(target);
          return;
        }

        if (surface === "panel") {
          // 仅当已缓存的模型行节点出现失联（罕见整行重挂）时零 Fiber 刷新 cachedGroupSpans
          var needRefreshGroupSpans = Boolean(target.activeRowGroupSpan && target.activeRowGroupSpan.isConnected === false);
          if (!needRefreshGroupSpans && cachedGroupSpans && cachedGroupSpans.length > 0) {
            for (var chk = 0; chk < cachedGroupSpans.length; chk += 1) {
              if (cachedGroupSpans[chk] && cachedGroupSpans[chk].isConnected === false) {
                needRefreshGroupSpans = true;
                break;
              }
            }
          }
          if (needRefreshGroupSpans && activePanel && activePanel.isConnected !== false && activePanel.querySelectorAll) {
            cachedGroupSpans = activePanel.querySelectorAll('[data-testid="model-selector-effort-group"]');
            if (!target.isOrchestrator && !target.locked && target.baseName) {
              var rematchedG = null;
              for (var rFind = 0; rFind < cachedGroupSpans.length; rFind += 1) {
                var cand = cachedGroupSpans[rFind];
                var cBase = (cand.getAttribute && cand.getAttribute("data-model-base")) || (cand.textContent || "").trim();
                if (cBase === target.baseName) {
                  rematchedG = cand;
                  break;
                }
              }
              target.activeRowGroupSpan = rematchedG;
              target.activeRowEffortSpan = rematchedG ? rematchedG.nextElementSibling : null;
            }
          }

          // 1. 纠正当前选中普通模型行的档位文本与颜色
          if (!target.isOrchestrator && !target.locked && target.label) {
            var gSpan = target.activeRowGroupSpan;
            var rowSib = target.activeRowEffortSpan;
            if ((!rowSib || rowSib.isConnected === false) && gSpan && gSpan.isConnected !== false) {
              rowSib = gSpan.nextElementSibling;
              target.activeRowEffortSpan = rowSib;
            }
            if (rowSib && rowSib.isConnected !== false && rowSib.tagName === "SPAN") {
              if (rowSib.textContent !== target.label) {
                rowSib.textContent = target.label;
              }
              applyEffortSpanStyleFast(rowSib, target.color);
            }
          }

          // 2. 若宿主整表重绘把其他缓存行的 "Extra" 回写为 "Extra High"，同样零 Fiber 纠正
          if (cachedGroupSpans && cachedGroupSpans.length > 0) {
            for (var gi = 0; gi < cachedGroupSpans.length; gi += 1) {
              var otherG = cachedGroupSpans[gi];
              if (!otherG || otherG === target.activeRowGroupSpan || otherG.isConnected === false) continue;
              var otherSib = otherG.nextElementSibling;
              if (otherSib && otherSib.tagName === "SPAN") {
                var rawTxt = otherSib.textContent || "";
                var xMatch = EXTRA_HIGH_ONLY_RE.exec(rawTxt);
                if (xMatch) {
                  otherSib.textContent = xMatch[1] + AG_EFFORT_LABELS.xhigh + xMatch[2];
                }
              }
            }
          }

          // 3. 纠正 Orchestrator 主行拆分节点（仅在缓存节点失联时零 Fiber 复定位，绝不对初始 null 扫描）
          var oBase = target.isOrchestrator ? target.baseName : target.orchRowBaseName;
          var oLabel = target.isOrchestrator ? target.label : target.orchRowLabel;
          var oColor = target.isOrchestrator ? target.color : target.orchRowColor;
          var oSpan = target.orchModelSpan;
          if (oSpan && oSpan.isConnected === false) {
            if (cachedOrchRow && cachedOrchRow.isConnected !== false && cachedOrchRow.querySelector) {
              oSpan = cachedOrchRow.querySelector('[data-testid="model-selector-orchestrator-model"]');
            } else if (activePanel && activePanel.isConnected !== false && activePanel.querySelector) {
              oSpan = activePanel.querySelector('[data-testid="model-selector-orchestrator-model"]');
            } else {
              oSpan = null;
            }
            target.orchModelSpan = oSpan;
          }
          if (oSpan && oSpan.isConnected !== false && oBase && oLabel) {
            var oEffort = target.isOrchestrator ? target.effort : target.orchRowEffort;
            if (typeof oSpan.setAttribute === "function") {
              if (oSpan.getAttribute("data-ces-planner-base") !== oBase) {
                oSpan.setAttribute("data-ces-planner-base", oBase);
              }
              if (oEffort && oSpan.getAttribute("data-ces-planner-effort") !== oEffort) {
                oSpan.setAttribute("data-ces-planner-effort", oEffort);
              }
            }
            renderSplitEffortSpan(
              oSpan,
              oBase + " ",
              oLabel,
              oColor,
              "orch-model-name",
              "orch-effort"
            );
          }

          // 4. 若 Orchestrator 二级子菜单挂载在 observedPanelEl 内部，一并即时回正
          if (target.isOrchestrator) {
            repairOrchSubmenuEffortWhileDragging(target);
          }
        }
      }, drainScope);
    }

    function requestForeignScan(forceImmediate) {
      if (isStopped) return;
      // 拖动途中宿主 React 异步回响不立即打断当前帧，延后到松手后统一合帧同步
      if (isSliderDragging && !forceImmediate) {
        deferredScanWhileDragging = true;
        return;
      }
      scheduleScan();
    }

    function getActiveProfile(ctx) {
      if (!ctx) return null;
      if (activeOrchestratorMode && ctx.hasOrchestratorPlanners) {
        return resolveOrchestratorPlannerProfile(ctx, activeOrchestratorPlannerOverride, perOrchestratorEffortMap, doc, obsSettings);
      }
      var target = activeModelOptionOverride || activeBaseOverride || ctx.selectedModel;
      return resolveModelEffortProfile(ctx, target, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings);
    }

    function buildSeatSnapshot(ctx, prof) {
      if (!prof) {
        return {
          effortLevels: [],
          currentEffort: "",
          locked: true,
          baseName: "",
          isOrchestrator: false,
          subtitle: "",
          isClaude: false,
          theme: "codex"
        };
      }
      return {
        effortLevels: prof.levels,
        currentEffort: prof.currentEffort,
        locked: prof.locked,
        baseName: prof.baseName,
        isOrchestrator: Boolean(prof.isOrchestrator),
        subtitle: prof.isOrchestrator && prof.baseName ? "· " + prof.baseName : "",
        isClaude: Boolean(prof.isClaude),
        isGemini: Boolean(prof.isGemini),
        theme: prof.theme || "codex"
      };
    }

    /**
     * 将承载「规划器名称 + 档位词」的 span 拆分为两段内联子 span：
     * 前段保持柔和半透明灰（opacity: 0.7），仅末尾档位词按所属主题色板高亮着色（opacity: 1, fontWeight: 600）。
     */
    function renderSplitEffortSpan(hostSpan, leadingText, effortLabel, color, namePart, effortPart) {
      if (!hostSpan || !doc) return;
      var nameNode = null;
      var effortNode = null;
      if (hostSpan.children && hostSpan.children.length === 2) {
        var c0 = hostSpan.children[0];
        var c1 = hostSpan.children[1];
        if (
          c0 && c1 &&
          typeof c0.getAttribute === "function" &&
          typeof c1.getAttribute === "function" &&
          c0.getAttribute("data-ces-part") === namePart &&
          c1.getAttribute("data-ces-part") === effortPart
        ) {
          nameNode = c0;
          effortNode = c1;
        }
      }
      if (!nameNode || !effortNode) {
        hostSpan.textContent = "";
        if (hostSpan.children && hostSpan.children.length > 0 && typeof hostSpan.removeChild === "function") {
          while (hostSpan.children.length > 0) {
            hostSpan.removeChild(hostSpan.children[hostSpan.children.length - 1]);
          }
        }
        nameNode = doc.createElement("span");
        nameNode.setAttribute("data-ces-part", namePart);
        effortNode = doc.createElement("span");
        effortNode.setAttribute("data-ces-part", effortPart);
        hostSpan.appendChild(nameNode);
        hostSpan.appendChild(effortNode);
      }
      if (hostSpan.style) {
        if (hostSpan.style.opacity !== "1") hostSpan.style.opacity = "1";
        if (hostSpan.style.color !== "") hostSpan.style.color = "";
        if (hostSpan.style.fontWeight !== "") hostSpan.style.fontWeight = "";
      }
      if (nameNode.style && nameNode.style.opacity !== "0.7") {
        nameNode.style.opacity = "0.7";
      }
      if (nameNode.textContent !== leadingText) {
        nameNode.textContent = leadingText;
      }
      if (effortNode.textContent !== effortLabel) {
        effortNode.textContent = effortLabel;
      }
      if (effortNode.style) {
        var nextColor = color || "";
        var nextOpacity = nextColor ? "1" : "";
        var nextWeight = nextColor ? "600" : "";
        if (effortNode.style.color !== nextColor) effortNode.style.color = nextColor;
        if (effortNode.style.opacity !== nextOpacity) effortNode.style.opacity = nextOpacity;
        if (effortNode.style.fontWeight !== nextWeight) effortNode.style.fontWeight = nextWeight;
      }
    }

    function bindOrchestratorSubmenuInteractions(orchMenu) {
      if (!orchMenu || orchMenu.__cesAgOrchBound) return;
      orchMenu.__cesAgOrchBound = true;

      function findClickedOrchRow(target) {
        if (!target || typeof target.closest !== "function") return null;
        var row = target.closest('[data-testid="orchestrator-picker-row"]');
        if (!row || (typeof orchMenu.contains === "function" && !orchMenu.contains(row))) return null;
        return {
          row: row,
          base: row.getAttribute ? (row.getAttribute("data-model-base") || "") : "",
          label: row.getAttribute ? (row.getAttribute("data-model-label") || "") : ""
        };
      }

      function onOrchPointerOrMouseUpCapture(ev) {
        var hit = findClickedOrchRow(ev.target);
        if (!hit) return;
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      }

      function onOrchClickCapture(ev) {
        var hit = findClickedOrchRow(ev.target);
        if (!hit) return;

        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();

        var livePanel = activePanel || findAntigravityPanel(doc);
        var ctx = getLiveContext(undefined, livePanel || orchMenu);
        if (!ctx || !ctx.hasOrchestratorPlanners) return;

        var targetOption = null;
        if (hit.base) {
          var orchProf = resolveOrchestratorPlannerProfile(ctx, hit.base, perOrchestratorEffortMap, doc, obsSettings);
          if (orchProf && orchProf.modelOption) {
            targetOption = orchProf.modelOption;
          }
        } else if (hit.label) {
          var planners = Array.isArray(ctx.orchestratorPlanners) ? ctx.orchestratorPlanners : [];
          for (var i = 0; i < planners.length; i += 1) {
            if (planners[i] && planners[i].label === hit.label) {
              targetOption = planners[i];
              break;
            }
          }
        }

        if (targetOption) {
          var parsed = parseModelLabel(targetOption.label);
          if (parsed) {
            perOrchestratorEffortMap.set(parsed.base, parsed.effort);
          }
          activeOrchestratorMode = true;
          activeOrchestratorPlannerOverride = targetOption;
          activeBaseOverride = null;
          activeModelOptionOverride = ctx.orchestratorModelOption || null;

          tracePush("ag-select-orchestrator-planner", { label: targetOption.label });
          commitOrchestratorPlannerOption(ctx, targetOption, !ctx.isOrchestratorSelected);
          runInternalMutation(function () {
            var nextProf = resolveOrchestratorPlannerProfile(ctx, targetOption, perOrchestratorEffortMap, doc, obsSettings);
            syncAntigravityDomDecorations(ctx, nextProf, undefined, livePanel, orchMenu);
            notifySeatListeners();
          });
        }
      }

      orchMenu.addEventListener("pointerup", onOrchPointerOrMouseUpCapture, true);
      orchMenu.addEventListener("mouseup", onOrchPointerOrMouseUpCapture, true);
      orchMenu.addEventListener("click", onOrchClickCapture, true);
    }

    function syncOrchestratorSubmenuDecorations(ctx, activeProfile, orchMenuHint) {
      var profile = activeProfile || getActiveProfile(ctx);
      var orchMenu = resolveOrchSubmenuForSync(orchMenuHint, profile);
      if (!orchMenu || !ctx || !ctx.hasOrchestratorPlanners) {
        lastOrchSubmenuEl = null;
        lastOrchSubmenuSig = "";
        orchSubmenuDirty = true;
        if (dragDecorTarget) {
          dragDecorTarget.orchSubmenuRowEl = null;
          dragDecorTarget.orchSubmenuEffortSpan = null;
        }
        return;
      }
      if (orchMenu.classList && !orchMenu.classList.contains("ces-ag-orch-submenu")) {
        orchMenu.classList.add("ces-ag-orch-submenu");
      }
      bindOrchestratorSubmenuInteractions(orchMenu);

      var rows = orchMenu.querySelectorAll ? orchMenu.querySelectorAll('[data-testid="orchestrator-picker-row"]') : [];
      var curOrchPlanner = resolveCurrentOrchestratorPlanner(ctx, doc);
      var curOrchParsed = curOrchPlanner && curOrchPlanner.label ? parseModelLabel(curOrchPlanner.label) : null;
      var activePlannerBase =
        profile && profile.isOrchestrator
          ? profile.baseName
          : (curOrchParsed ? curOrchParsed.base : (curOrchPlanner && curOrchPlanner.label) || "");
      var activePlannerLabel =
        profile && profile.isOrchestrator
          ? profile.currentLabel
          : (curOrchParsed ? curOrchParsed.effortLabel : "");

      var isCelestialOn = obsSettings && obsSettings.geminiStyle === "gemini";
      var obsDark = isCelestialOn ? resolveObserverIsDark() : true;

      var submenuSig =
        (profile && profile.isOrchestrator ? "O" : "M") +
        "|" +
        activePlannerBase +
        "|" +
        activePlannerLabel +
        "|" +
        rows.length +
        "|" +
        (ctx.orchestratorPick ? String(ctx.orchestratorPick.model) : "") +
        "|" +
        (isCelestialOn ? (obsDark ? "GD" : "GL") : "C");

      if (!orchSubmenuDirty && orchMenu === lastOrchSubmenuEl && submenuSig === lastOrchSubmenuSig) {
        return;
      }

      var selectedOrchRowEl = null;
      var selectedOrchEffSpan = null;
      for (var rIdx = 0; rIdx < rows.length; rIdx += 1) {
        var rowEl = rows[rIdx];
        var rBase = rowEl.getAttribute ? (rowEl.getAttribute("data-model-base") || "") : "";
        var rLabel = rowEl.getAttribute ? (rowEl.getAttribute("data-model-label") || "") : "";
        if (rBase) {
          var rowProf = resolveOrchestratorPlannerProfile(ctx, rBase, perOrchestratorEffortMap, doc, obsSettings);
          if (!rowProf) continue;
          var isRowSelected = Boolean(profile && profile.isOrchestrator && activePlannerBase === rBase);
          var nextAttr = isRowSelected ? "true" : "false";
          if (rowEl.getAttribute("data-ces-model-selected") !== nextAttr) {
            rowEl.setAttribute("data-ces-model-selected", nextAttr);
          }
          if (rowEl.classList) {
            if (isRowSelected) {
              if (rowEl.classList.contains("text-secondary-foreground")) rowEl.classList.remove("text-secondary-foreground");
              if (!rowEl.classList.contains("text-foreground")) rowEl.classList.add("text-foreground");
            } else {
              if (rowEl.classList.contains("text-foreground")) rowEl.classList.remove("text-foreground");
              if (!rowEl.classList.contains("text-secondary-foreground")) rowEl.classList.add("text-secondary-foreground");
            }
          }
          var effSpan = findOrchestratorPickerEffortSpan(rowEl, rBase);
          if (effSpan) {
            var dispLabel = isRowSelected ? profile.currentLabel : rowProf.currentLabel;
            var dispIdx = isRowSelected ? profile.currentIndex : rowProf.currentIndex;
            var dispCount = rowProf.levels.length;
            var dispMax = dispCount > 1 && dispIdx === dispCount - 1 && !isOffLevel(dispLabel);
            if (effSpan.textContent !== dispLabel) {
              effSpan.textContent = dispLabel;
            }
            var rColor = valueColorFor(dispLabel, dispIdx, dispCount, dispMax, false, rowProf.isClaude, rowProf.theme, obsDark) || "";
            if (effSpan.style) {
              if (effSpan.style.color !== rColor) effSpan.style.color = rColor;
              var rOpacity = rColor ? "1" : "";
              if (effSpan.style.opacity !== rOpacity) effSpan.style.opacity = rOpacity;
              var rWeight = rColor ? "600" : "";
              if (effSpan.style.fontWeight !== rWeight) effSpan.style.fontWeight = rWeight;
            }
            if (isRowSelected) {
              selectedOrchRowEl = rowEl;
              selectedOrchEffSpan = effSpan;
            }
          }
        } else if (rLabel) {
          var isSingleSel = Boolean(
            profile &&
            profile.isOrchestrator &&
            ((profile.modelOption && profile.modelOption.label === rLabel) || activePlannerBase === rLabel)
          );
          var nextSingleOrchAttr = isSingleSel ? "true" : "false";
          if (rowEl.getAttribute && rowEl.getAttribute("data-ces-model-selected") !== nextSingleOrchAttr) {
            rowEl.setAttribute("data-ces-model-selected", nextSingleOrchAttr);
          }
          if (rowEl.classList) {
            if (isSingleSel) {
              if (rowEl.classList.contains("text-secondary-foreground")) rowEl.classList.remove("text-secondary-foreground");
              if (!rowEl.classList.contains("text-foreground")) rowEl.classList.add("text-foreground");
            } else {
              if (rowEl.classList.contains("text-foreground")) rowEl.classList.remove("text-foreground");
              if (!rowEl.classList.contains("text-secondary-foreground")) rowEl.classList.add("text-secondary-foreground");
            }
          }
        }
      }

      if (dragDecorTarget) {
        dragDecorTarget.orchSubmenuRowEl = selectedOrchRowEl;
        dragDecorTarget.orchSubmenuEffortSpan = selectedOrchEffSpan;
      }
      lastOrchSubmenuEl = orchMenu;
      lastOrchSubmenuSig = submenuSig;
      orchSubmenuDirty = false;
    }

    /**
     * 立即同步更新：
     * 1. 底部 Composer 折叠触发按钮的模型名与档位颜色
     * 2. 展开菜单中每一行模型右侧的档位文字与颜色、以及选中态高亮
     * 3. Orchestrator 主行及右侧二级子菜单的规划器档位与颜色
     */
    function syncAntigravityDomDecorations(ctx, activeProfile, triggerHint, panelHint, orchMenuHint) {
      if (!ctx) return;
      var profile = activeProfile || getActiveProfile(ctx);
      if (!profile) return;

      if (!profile.locked && profile.baseName && profile.currentEffort) {
        if (profile.isOrchestrator) {
          perOrchestratorEffortMap.set(profile.baseName, profile.currentEffort);
        } else {
          perModelEffortMap.set(profile.baseName, profile.currentEffort);
        }
      }

      var count = profile.levels.length;
      var idx = profile.currentIndex;
      var isMax = !profile.locked && count > 1 && idx === count - 1 && !isOffLevel(profile.currentLabel);
      var isCelestialActive = obsSettings && obsSettings.geminiStyle === "gemini";
      var obsIsDark = isCelestialActive ? resolveObserverIsDark() : true;
      var themeModeSig = isCelestialActive ? (obsIsDark ? "GD" : "GL") : "C";
      var activeEffortColor = profile.locked
        ? ""
        : valueColorFor(profile.currentLabel, idx, count, isMax, false, profile.isClaude, profile.theme, obsIsDark) || "";

      var dTarget = ensureDragDecorTarget();
      dTarget.isOrchestrator = Boolean(profile.isOrchestrator);
      dTarget.locked = Boolean(profile.locked);
      dTarget.baseName = profile.baseName || "";
      dTarget.effort = profile.currentEffort || "";
      dTarget.label = profile.currentLabel || "";
      dTarget.color = activeEffortColor;

      // 1. 同步底部折叠按钮 (button[data-testid="model-selector-trigger"])
      var triggerBtn = triggerHint !== undefined ? triggerHint : findAntigravityTrigger(doc);
      var triggerSig =
        (profile.isOrchestrator ? "O" : "M") +
        "|" +
        (profile.locked ? "1" : "0") +
        "|" +
        (profile.baseName || "") +
        "|" +
        (profile.currentLabel || "") +
        "|" +
        idx +
        "|" +
        count +
        "|" +
        (isMax ? "1" : "0") +
        "|" +
        (profile.theme || "codex") +
        "|" +
        themeModeSig;

      if (triggerBtn) {
        if (triggerDomDirty || triggerBtn !== lastTriggerEl || triggerSig !== lastTriggerSig) {
          var outerSpan = triggerBtn.querySelector ? triggerBtn.querySelector("span.min-w-0") : null;
          if (outerSpan) {
            var allSpans = outerSpan.querySelectorAll ? outerSpan.querySelectorAll("span") : [];
            for (var sIdx = 1; sIdx < allSpans.length; sIdx += 1) {
              if (allSpans[sIdx].parentNode === outerSpan) {
                outerSpan.removeChild(allSpans[sIdx]);
              }
            }
            var effortSpan = outerSpan.querySelector
              ? outerSpan.querySelector("span.opacity-70, [data-ces-part='trigger-effort']")
              : null;
            dTarget.triggerOuterSpan = outerSpan;
            dTarget.triggerEffortSpan = effortSpan;
            if (profile.isOrchestrator && profile.baseName) {
              var orchFirstNode = outerSpan.firstChild;
              if (orchFirstNode && orchFirstNode.nodeType === 3 && orchFirstNode.nodeValue !== "Orchestrator") {
                orchFirstNode.nodeValue = "Orchestrator";
              }
              if (effortSpan) {
                var trigOrchColor = profile.locked
                  ? ""
                  : valueColorFor(profile.currentLabel, idx, count, isMax, false, profile.isClaude, profile.theme, obsIsDark) || "";
                renderSplitEffortSpan(
                  effortSpan,
                  " " + profile.baseName + " ",
                  profile.currentLabel,
                  trigOrchColor,
                  "trigger-orch-name",
                  "trigger-orch-effort"
                );
              }
            } else if (!profile.locked && profile.baseName) {
              var firstNode = outerSpan.firstChild;
              if (firstNode && firstNode.nodeType === 3 && firstNode.nodeValue !== profile.baseName) {
                firstNode.nodeValue = profile.baseName;
              }
              if (effortSpan) {
                var nextEffortText = " " + profile.currentLabel;
                if (effortSpan.querySelector && effortSpan.querySelector('[data-ces-part="trigger-orch-name"]')) {
                  effortSpan.textContent = nextEffortText;
                  if (effortSpan.children && effortSpan.children.length > 0 && typeof effortSpan.removeChild === "function") {
                    while (effortSpan.children.length > 0) {
                      effortSpan.removeChild(effortSpan.children[effortSpan.children.length - 1]);
                    }
                  }
                } else if (effortSpan.textContent !== nextEffortText) {
                  effortSpan.textContent = nextEffortText;
                }
              }
            }
          }
          syncTriggerColor(doc, profile.currentLabel, idx, count, isMax, false, profile.isClaude, triggerBtn, profile.theme, obsIsDark);
          lastTriggerEl = triggerBtn;
          lastTriggerSig = triggerSig;
          triggerDomDirty = false;
        }
      } else {
        lastTriggerEl = null;
        lastTriggerSig = "";
        dTarget.triggerOuterSpan = null;
        dTarget.triggerEffortSpan = null;
        syncTriggerColor(doc, profile.currentLabel, idx, count, isMax, false, profile.isClaude, null, profile.theme, obsIsDark);
      }

      // 2. 同步展开菜单中的各模型行
      var panel = panelHint !== undefined ? panelHint : findAntigravityPanel(doc);
      if (!panel) {
        lastPanelEl = null;
        lastPanelSig = "";
        cachedGroupSpans = null;
        cachedSingleItems = null;
        cachedOrchRow = null;
        clearDragDecorPanelRefs();
        panelRowsDirty = true;
        syncOrchestratorSubmenuDecorations(ctx, profile, orchMenuHint);
        return;
      }

      var orchRowProf = null;
      var orchRowSig = "";
      if (ctx.hasOrchestratorPlanners) {
        if (profile.isOrchestrator) {
          orchRowProf = profile;
          orchRowSig = orchRowProf.baseName + ":" + orchRowProf.currentLabel;
        } else if (
          ctx.orchestratorPick &&
          (ctx.orchestratorPick.model === 0 || ctx.orchestratorPick.model === undefined) &&
          !panelRowsDirty &&
          !panelDecorDirty &&
          cachedOrchRow
        ) {
          var cachedOrchModelSpan = cachedOrchRow.querySelector
            ? cachedOrchRow.querySelector('[data-testid="model-selector-orchestrator-model"]')
            : null;
          var cBase = cachedOrchModelSpan && cachedOrchModelSpan.getAttribute
            ? (cachedOrchModelSpan.getAttribute("data-ces-planner-base") || "")
            : "";
          var cEffort = cachedOrchModelSpan && cachedOrchModelSpan.getAttribute
            ? (cachedOrchModelSpan.getAttribute("data-ces-planner-effort") || "")
            : "";
          if (cBase && cEffort) {
            orchRowSig = cBase + ":" + (AG_EFFORT_LABELS[normalizeEffortKey(cEffort)] || cEffort);
          }
        }
        if (!orchRowSig) {
          orchRowProf = resolveOrchestratorPlannerProfile(ctx, null, perOrchestratorEffortMap, doc, obsSettings);
          orchRowSig = orchRowProf ? (orchRowProf.baseName + ":" + orchRowProf.currentLabel) : "";
        }
      }

      var panelSig =
        (profile.isOrchestrator ? "O" : "M") +
        "|" +
        orchRowSig +
        "|" +
        (profile.baseName || "") +
        "|" +
        (profile.currentLabel || "") +
        "|" +
        idx +
        "|" +
        count +
        "|" +
        (isMax ? "1" : "0") +
        "|" +
        (profile.theme || "codex") +
        "|" +
        themeModeSig +
        "|" +
        (profile.locked ? "1" : "0") +
        "|" +
        (ctx.effortIndex instanceof Map ? ctx.effortIndex.size : 0);

      if (!panelDecorDirty && !panelRowsDirty && panel === lastPanelEl && panelSig === lastPanelSig) {
        syncOrchestratorSubmenuDecorations(ctx, profile, orchMenuHint);
        return;
      }

      if (panelRowsDirty || panel !== lastPanelEl || !cachedGroupSpans || !cachedSingleItems || typeof MO !== "function") {
        cachedGroupSpans = panel.querySelectorAll('[data-testid="model-selector-effort-group"]');
        cachedSingleItems = panel.querySelectorAll('[data-testid="model-selector-item"]');
        cachedOrchRow = panel.querySelector('[data-testid="model-selector-orchestrator"]');
        panelRowsDirty = false;
      }

      if (cachedOrchRow && orchRowProf) {
        var isOrchRowSelected = Boolean(profile.isOrchestrator);
        var nextOrchAttr = isOrchRowSelected ? "true" : "false";
        if (cachedOrchRow.getAttribute("data-ces-model-selected") !== nextOrchAttr) {
          cachedOrchRow.setAttribute("data-ces-model-selected", nextOrchAttr);
        }
        if (cachedOrchRow.classList) {
          if (isOrchRowSelected) {
            if (cachedOrchRow.classList.contains("text-secondary-foreground")) {
              cachedOrchRow.classList.remove("text-secondary-foreground");
            }
            if (!cachedOrchRow.classList.contains("text-foreground")) {
              cachedOrchRow.classList.add("text-foreground");
            }
          } else {
            if (cachedOrchRow.classList.contains("text-foreground")) {
              cachedOrchRow.classList.remove("text-foreground");
            }
            if (!cachedOrchRow.classList.contains("text-secondary-foreground")) {
              cachedOrchRow.classList.add("text-secondary-foreground");
            }
          }
        }
        var orchModelSpan = cachedOrchRow.querySelector
          ? cachedOrchRow.querySelector('[data-testid="model-selector-orchestrator-model"]')
          : null;
        if (orchModelSpan) {
          if (orchRowProf.baseName && orchModelSpan.getAttribute("data-ces-planner-base") !== orchRowProf.baseName) {
            orchModelSpan.setAttribute("data-ces-planner-base", orchRowProf.baseName);
          }
          if (orchRowProf.currentEffort && orchModelSpan.getAttribute("data-ces-planner-effort") !== orchRowProf.currentEffort) {
            orchModelSpan.setAttribute("data-ces-planner-effort", orchRowProf.currentEffort);
          }
          var orchRowCount = orchRowProf.levels.length;
          var orchRowIdx = orchRowProf.currentIndex;
          var orchRowMax = !orchRowProf.locked && orchRowCount > 1 && orchRowIdx === orchRowCount - 1 && !isOffLevel(orchRowProf.currentLabel);
          var orchRowColor = orchRowProf.locked
            ? ""
            : valueColorFor(orchRowProf.currentLabel, orchRowIdx, orchRowCount, orchRowMax, false, orchRowProf.isClaude, orchRowProf.theme, obsIsDark) || "";
          renderSplitEffortSpan(
            orchModelSpan,
            orchRowProf.baseName + " ",
            orchRowProf.currentLabel,
            orchRowColor,
            "orch-model-name",
            "orch-effort"
          );
          dTarget.orchModelSpan = orchModelSpan;
          dTarget.orchRowBaseName = orchRowProf.baseName || "";
          dTarget.orchRowEffort = orchRowProf.currentEffort || "";
          dTarget.orchRowLabel = orchRowProf.currentLabel || "";
          dTarget.orchRowColor = orchRowColor;
        }
      }

      var selectedRowGroupSpan = null;
      var selectedRowEffortSpan = null;
      var groupSpans = cachedGroupSpans;
      for (var i = 0; i < groupSpans.length; i += 1) {
        var gSpan = groupSpans[i];
        var base = gSpan.getAttribute("data-model-base") || (gSpan.textContent || "").trim();
        var menuItem = gSpan.closest('[role="menuitem"]');
        var rowProf = resolveModelEffortProfile(ctx, base, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings);
        if (!rowProf) continue;

        var isSelectedModel = !profile.isOrchestrator && profile.baseName === base;
        if (menuItem) {
          var nextSelectedAttr = isSelectedModel ? "true" : "false";
          if (menuItem.getAttribute("data-ces-model-selected") !== nextSelectedAttr) {
            menuItem.setAttribute("data-ces-model-selected", nextSelectedAttr);
          }
          if (isSelectedModel) {
            if (menuItem.classList.contains("text-secondary-foreground")) {
              menuItem.classList.remove("text-secondary-foreground");
            }
            if (!menuItem.classList.contains("text-foreground")) {
              menuItem.classList.add("text-foreground");
            }
          } else {
            if (menuItem.classList.contains("text-foreground")) {
              menuItem.classList.remove("text-foreground");
            }
            if (!menuItem.classList.contains("text-secondary-foreground")) {
              menuItem.classList.add("text-secondary-foreground");
            }
          }
        }

        // 模型名右侧的档位标签 (<span class="shrink-0 opacity-70 text-xs">)
        var sib = gSpan.nextElementSibling;
        if (sib && sib.tagName === "SPAN") {
          var displayEffort = isSelectedModel ? profile.currentLabel : rowProf.currentLabel;
          var displayIdx = isSelectedModel ? profile.currentIndex : rowProf.currentIndex;
          var displayCount = rowProf.levels.length;
          var displayMax = displayCount > 1 && displayIdx === displayCount - 1 && !isOffLevel(displayEffort);
          if (sib.textContent !== displayEffort) {
            sib.textContent = displayEffort;
          }
          var rowColor = valueColorFor(displayEffort, displayIdx, displayCount, displayMax, false, rowProf.isClaude, rowProf.theme, obsIsDark) || "";
          if (sib.style.color !== rowColor) sib.style.color = rowColor;
          var rowOpacity = rowColor ? "1" : "";
          if (sib.style.opacity !== rowOpacity) sib.style.opacity = rowOpacity;
          var rowWeight = rowColor ? "600" : "";
          if (sib.style.fontWeight !== rowWeight) sib.style.fontWeight = rowWeight;
          if (isSelectedModel) {
            selectedRowGroupSpan = gSpan;
            selectedRowEffortSpan = sib;
          }
        }
      }
      dTarget.activeRowGroupSpan = selectedRowGroupSpan;
      dTarget.activeRowEffortSpan = selectedRowEffortSpan;

      var singleItems = cachedSingleItems;
      for (var j = 0; j < singleItems.length; j += 1) {
        var sItem = singleItems[j];
        var sLabel = sItem.getAttribute("data-model-label") || "";
        var isSingleSelected =
          !profile.isOrchestrator &&
          ((profile.modelOption && profile.modelOption.label === sLabel) ||
            profile.baseName === sLabel);
        var nextSingleAttr = isSingleSelected ? "true" : "false";
        if (sItem.getAttribute("data-ces-model-selected") !== nextSingleAttr) {
          sItem.setAttribute("data-ces-model-selected", nextSingleAttr);
        }
        if (isSingleSelected) {
          if (sItem.classList.contains("text-secondary-foreground")) {
            sItem.classList.remove("text-secondary-foreground");
          }
          if (!sItem.classList.contains("text-foreground")) {
            sItem.classList.add("text-foreground");
          }
        } else {
          if (sItem.classList.contains("text-foreground")) {
            sItem.classList.remove("text-foreground");
          }
          if (!sItem.classList.contains("text-secondary-foreground")) {
            sItem.classList.add("text-secondary-foreground");
          }
        }
      }

      lastPanelEl = panel;
      lastPanelSig = panelSig;
      panelDecorDirty = false;
      syncOrchestratorSubmenuDecorations(ctx, profile, orchMenuHint);
    }

    var agSeatAdapter = {
      getSnapshot: function () {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return buildSeatSnapshot(ctx, prof);
      },
      get effortLevels() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? prof.levels : [];
      },
      get currentEffort() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? prof.currentEffort : "";
      },
      get locked() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? prof.locked : true;
      },
      get baseName() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? prof.baseName : "";
      },
      get isClaude() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? Boolean(prof.isClaude) : false;
      },
      get theme() {
        var ctx = getLiveContext();
        var prof = getActiveProfile(ctx);
        return prof ? (prof.theme || "codex") : "codex";
      },
      selectEffort: function (levelItem) {
        var ctx = getLiveContext();
        if (!ctx || !levelItem) return;
        var targetOpt = levelItem.modelOption || (levelItem.raw && levelItem.raw.modelOption);
        if (!targetOpt) return;

        var curProf = getActiveProfile(ctx);
        var isOrchMode = Boolean(curProf && curProf.isOrchestrator && ctx.hasOrchestratorPlanners);
        var parsed = parseModelLabel(targetOpt.label);

        if (isOrchMode) {
          if (parsed) {
            perOrchestratorEffortMap.set(parsed.base, parsed.effort);
          }
          activeOrchestratorMode = true;
          activeOrchestratorPlannerOverride = targetOpt;
          if (!ctx.isOrchestratorSelected && ctx.orchestratorModelOption) {
            activeModelOptionOverride = ctx.orchestratorModelOption;
            activeBaseOverride = null;
          }
          commitOrchestratorPlannerOption(ctx, targetOpt, !ctx.isOrchestratorSelected);
          runInternalMutation(function () {
            var updatedProfile = resolveOrchestratorPlannerProfile(ctx, targetOpt, perOrchestratorEffortMap, doc, obsSettings);
            syncAntigravityDomDecorations(
              ctx,
              updatedProfile,
              observedTriggerEl || undefined,
              activePanel || undefined,
              observedOrchSubmenuEl || null
            );
            lastCommittedSyncKey = updatedProfile
              ? ("O|" + (updatedProfile.baseName || "") + "|" + (updatedProfile.currentLabel || ""))
              : "";
          });
          return;
        }

        activeOrchestratorMode = false;
        activeOrchestratorPlannerOverride = null;
        if (parsed) {
          perModelEffortMap.set(parsed.base, parsed.effort);
          activeBaseOverride = parsed.base;
        }
        activeModelOptionOverride = targetOpt;

        commitAntigravityModelOption(ctx, targetOpt);

        runInternalMutation(function () {
          var updatedProfile = resolveModelEffortProfile(ctx, targetOpt, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings);
          syncAntigravityDomDecorations(
            ctx,
            updatedProfile,
            observedTriggerEl || undefined,
            activePanel || undefined,
            observedOrchSubmenuEl || null
          );
          lastCommittedSyncKey = updatedProfile
            ? ("M|" + (updatedProfile.baseName || "") + "|" + (updatedProfile.currentLabel || ""))
            : "";
        });
      },
      subscribe: function (fn) {
        activeSeatListeners.add(fn);
        return function () {
          activeSeatListeners.delete(fn);
        };
      }
    };

    function bindPanelInteractions(panel) {
      if (!panel || panel.__cesAgBound) return;
      panel.__cesAgBound = true;

      function findClickedModelRow(target) {
        if (!target || typeof target.closest !== "function") return null;
        if (target.closest(".ces-ag-section, .ces-set")) return null;
        if (target.closest('button[aria-label="Edit Model"]')) return null;
        if (target.closest('[data-testid="orchestrator-picker-row"]')) return null;

        var orchRow = target.closest('[data-testid="model-selector-orchestrator"]');
        if (orchRow && panel.contains(orchRow)) {
          return { type: "orchestrator", row: orchRow };
        }

        var singleRow = target.closest('[data-testid="model-selector-item"]');
        if (singleRow && panel.contains(singleRow)) {
          return { type: "single", row: singleRow, label: singleRow.getAttribute("data-model-label") || "" };
        }

        var menuItem = target.closest('[role="menuitem"]');
        if (!menuItem || !panel.contains(menuItem)) return null;
        var groupSpan = menuItem.querySelector('[data-testid="model-selector-effort-group"]');
        if (groupSpan) {
          var base = groupSpan.getAttribute("data-model-base") || (groupSpan.textContent || "").trim();
          return { type: "group", row: menuItem, base: base };
        }
        return null;
      }

      // 捕获阶段拦截模型行 pointerup / mouseup，阻止 @base-ui/react 菜单因抬起指针而自动关闭
      function onPointerOrMouseUpCapture(ev) {
        if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(".ces-ag-section")) {
          return;
        }
        var hit = findClickedModelRow(ev.target);
        if (!hit) return;
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      }

      // 捕获阶段拦截模型行 click：切换选中模型但保持菜单常开，下方滑条即时联动该模型的档位
      function onClickCapture(ev) {
        if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(".ces-ag-section")) {
          return;
        }
        var hit = findClickedModelRow(ev.target);
        if (!hit) return;

        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();

        var ctx = getLiveContext(undefined, panel);
        if (!ctx) return;

        if (hit.type === "orchestrator") {
          if (ctx.hasOrchestratorPlanners && ctx.orchestratorModelOption) {
            var orchProf = resolveOrchestratorPlannerProfile(ctx, null, perOrchestratorEffortMap, doc, obsSettings);
            activeOrchestratorMode = true;
            activeOrchestratorPlannerOverride = (orchProf && orchProf.modelOption) || null;
            activeBaseOverride = null;
            activeModelOptionOverride = ctx.orchestratorModelOption;

            tracePush("ag-select-orchestrator-in-menu", {
              label: orchProf ? (orchProf.baseName + " " + orchProf.currentLabel) : ctx.orchestratorModelOption.label
            });
            commitAntigravityModelOption(ctx, ctx.orchestratorModelOption);
            runInternalMutation(function () {
              var nextProf = resolveOrchestratorPlannerProfile(
                ctx,
                activeOrchestratorPlannerOverride,
                perOrchestratorEffortMap,
                doc,
                obsSettings
              );
              syncAntigravityDomDecorations(ctx, nextProf, undefined, panel);
              notifySeatListeners();
            });
          }
          return;
        }

        activeOrchestratorMode = false;
        activeOrchestratorPlannerOverride = null;

        var targetOption = null;
        if (hit.type === "group" && hit.base) {
          var prof = resolveModelEffortProfile(ctx, hit.base, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings);
          if (prof && prof.modelOption) {
            targetOption = prof.modelOption;
            activeBaseOverride = hit.base;
            activeModelOptionOverride = targetOption;
          }
        } else if (hit.type === "single" && hit.label) {
          var optsList = Array.isArray(ctx.modelOptions) ? ctx.modelOptions : [];
          for (var i = 0; i < optsList.length; i += 1) {
            if (optsList[i] && optsList[i].label === hit.label) {
              targetOption = optsList[i];
              break;
            }
          }
          if (targetOption) {
            activeBaseOverride = hit.label;
            activeModelOptionOverride = targetOption;
          }
        }

        if (targetOption) {
          tracePush("ag-select-model-in-menu", { label: targetOption.label });
          commitAntigravityModelOption(ctx, targetOption);
          runInternalMutation(function () {
            var nextProf = resolveModelEffortProfile(ctx, targetOption, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings);
            syncAntigravityDomDecorations(ctx, nextProf, undefined, panel);
            notifySeatListeners();
          });
        }
      }

      // 拦截 View Usage 触发项的划过展开，增加 0.3s (300ms) 停留防误触展开延迟
      var usageHoverTimer = null;
      var usageTriggerEl = null;
      var usageHoverAllowed = false;
      var isDispatchingSynthetic = false;

      function findViewUsageTrigger(target) {
        if (!target || typeof target.closest !== "function") return null;
        var item = target.closest('[role="menuitem"], .agy-overlay-item, button');
        if (!item) {
          var div = target.closest('div');
          if (div && div !== panel && panel.contains(div)) {
            var text = (div.textContent || "").trim();
            if ((text.startsWith("View Usage") || text === "Usage") && !text.includes("Claude") && !text.includes("Gemini") && !text.includes("GPT")) {
              item = div;
            }
          }
        }
        if (!item || !panel.contains(item) || item === panel) return null;
        var itemText = (item.textContent || "").trim();
        if (itemText.includes("View Usage") || itemText.includes("Usage")) {
          return item;
        }
        return null;
      }

      function resetUsageHover() {
        if (usageHoverTimer) {
          clearTimeout(usageHoverTimer);
          usageHoverTimer = null;
        }
        usageHoverAllowed = false;
        usageTriggerEl = null;
      }

      function onTriggerLeave() {
        resetUsageHover();
      }

      function onPointerEnterCapture(ev) {
        if (isDispatchingSynthetic) return;

        var trigger = findViewUsageTrigger(ev.target);
        if (!trigger) {
          resetUsageHover();
          return;
        }

        if (usageHoverAllowed && usageTriggerEl === trigger) {
          return;
        }

        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();

        resetUsageHover();
        usageTriggerEl = trigger;

        // 直接在目标元素上注册离开监听（W3C 规范：pointerleave 仅在离开该元素时触发且不冒泡）
        try {
          trigger.addEventListener("pointerleave", onTriggerLeave, { once: true });
          trigger.addEventListener("mouseleave", onTriggerLeave, { once: true });
        } catch (e) {}

        var clientX = ev.clientX;
        var clientY = ev.clientY;
        var pointerId = ev.pointerId || 1;
        var pointerType = ev.pointerType || "mouse";

        usageHoverTimer = setTimeout(function () {
          usageHoverTimer = null;
          if (trigger && panel.contains(trigger)) {
            usageHoverAllowed = true;
            isDispatchingSynthetic = true;
            try {
              var PE = (win && win.PointerEvent) || (typeof PointerEvent !== "undefined" ? PointerEvent : null);
              var ME = (win && win.MouseEvent) || (typeof MouseEvent !== "undefined" ? MouseEvent : null);
              var EV = (win && win.Event) || (typeof Event !== "undefined" ? Event : null);

              if (typeof PE === "function") {
                trigger.dispatchEvent(new PE("pointerenter", {
                  bubbles: false,
                  cancelable: true,
                  pointerId: pointerId,
                  pointerType: pointerType,
                  clientX: clientX,
                  clientY: clientY
                }));
                trigger.dispatchEvent(new PE("pointerover", {
                  bubbles: true,
                  cancelable: true,
                  pointerId: pointerId,
                  pointerType: pointerType,
                  clientX: clientX,
                  clientY: clientY
                }));
                trigger.dispatchEvent(new PE("pointermove", {
                  bubbles: true,
                  cancelable: true,
                  pointerId: pointerId,
                  pointerType: pointerType,
                  clientX: clientX,
                  clientY: clientY
                }));
              } else if (typeof ME === "function") {
                trigger.dispatchEvent(new ME("mouseenter", {
                  bubbles: false,
                  cancelable: true,
                  clientX: clientX,
                  clientY: clientY
                }));
              } else if (typeof EV === "function") {
                trigger.dispatchEvent(new EV("pointerenter", { bubbles: false, cancelable: true }));
              }
            } catch (err) {
              // 忽略派发失败
            } finally {
              isDispatchingSynthetic = false;
            }
          }
        }, 300);
      }

      function onPointerOverCapture(ev) {
        if (isDispatchingSynthetic) return;
        var trigger = findViewUsageTrigger(ev.target);
        if (!trigger) {
          // 鼠标移动到模型项或其它非 View Usage 元素，立即重置延迟状态
          if (usageHoverAllowed || usageHoverTimer) {
            resetUsageHover();
          }
          return;
        }
        if (!usageHoverAllowed) {
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        }
      }

      function onPointerOutCapture(ev) {
        if (isDispatchingSynthetic) return;
        var trigger = findViewUsageTrigger(ev.target);
        if (trigger) {
          var rel = ev.relatedTarget;
          // 若相关目标已不在当前 trigger 内部，说明鼠标已移出 View Usage
          if (!rel || !trigger.contains(rel)) {
            resetUsageHover();
          }
        }
      }

      function onPointerMoveCapture(ev) {
        if (isDispatchingSynthetic) return;
        var trigger = findViewUsageTrigger(ev.target);
        if (trigger && !usageHoverAllowed) {
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        }
      }

      function onPointerLeaveCapture(ev) {
        // panel 自身的 pointerleave，或鼠标彻底移出面板
        var rel = ev.relatedTarget;
        if (!rel || !panel.contains(rel)) {
          resetUsageHover();
        }
      }

      panel.addEventListener("pointerenter", onPointerEnterCapture, true);
      panel.addEventListener("pointerover", onPointerOverCapture, true);
      panel.addEventListener("pointerout", onPointerOutCapture, true);
      panel.addEventListener("pointerleave", onPointerLeaveCapture, true);
      panel.addEventListener("pointermove", onPointerMoveCapture, true);
      panel.addEventListener("pointerup", onPointerOrMouseUpCapture, true);
      panel.addEventListener("mouseup", onPointerOrMouseUpCapture, true);
      panel.addEventListener("click", onClickCapture, true);

      panel.__cesAgResetUsageHover = resetUsageHover;
    }

    function rebindPanelObserver(panel) {
      if (isStopped) return;
      var target = panel ? resolvePanelWidthTarget(panel) || panel : null;
      if (observedPanelEl === target && (!target || panelObserver)) return;
      if (panelObserver) {
        panelObserver.disconnect();
        panelObserver = null;
      }
      observedPanelEl = target;
      if (!observedPanelEl || typeof MO !== "function") return;
      panelObserver = new MO(function (records) {
        if (isStopped || isInternalMutating) return;
        var hasForeign = false;
        for (var i = 0; i < records.length; i += 1) {
          var rec = records[i];
          if (isOwnMutationRecord(rec)) continue;
          hasForeign = true;
          panelDecorDirty = true;
          if (rec.type === "childList") {
            panelRowsDirty = true;
            mayHaveOrchSubmenu = true;
          }
        }
        if (hasForeign) {
          if (isSliderDragging) {
            repairDecorationsWhileDragging("panel");
          }
          requestForeignScan(false);
        }
      });
      try {
        panelObserver.observe(observedPanelEl, {
          childList: true,
          subtree: true,
          characterData: true
        });
      } catch (err) {
        panelObserver = null;
      }
    }

    function rebindOrchestratorSubmenuObserver(orchMenu) {
      if (isStopped) return;
      if (observedOrchSubmenuEl === orchMenu && (!orchMenu || orchSubmenuObserver)) return;
      if (orchSubmenuObserver) {
        orchSubmenuObserver.disconnect();
        orchSubmenuObserver = null;
      }
      observedOrchSubmenuEl = orchMenu || null;
      if (!observedOrchSubmenuEl || typeof MO !== "function") return;
      orchSubmenuObserver = new MO(function (records) {
        if (isStopped || isInternalMutating) return;
        for (var i = 0; i < records.length; i += 1) {
          if (!isOwnMutationRecord(records[i])) {
            orchSubmenuDirty = true;
            mayHaveOrchSubmenu = true;
            if (isSliderDragging) {
              repairDecorationsWhileDragging("orch-submenu");
            }
            requestForeignScan(false);
            return;
          }
        }
      });
      try {
        orchSubmenuObserver.observe(observedOrchSubmenuEl, {
          childList: true,
          subtree: true,
          characterData: true
        });
      } catch (err) {
        orchSubmenuObserver = null;
      }
    }

    function unmountActiveSection() {
      if (postMountRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(postMountRafId);
      }
      postMountRafId = null;
      if (panelResizeObserver) {
        try {
          panelResizeObserver.disconnect();
        } catch (err) {}
        panelResizeObserver = null;
      }
      rebindPanelObserver(null);
      rebindOrchestratorSubmenuObserver(null);
      if (activePanel && typeof activePanel.__cesAgResetUsageHover === "function") {
        try {
          activePanel.__cesAgResetUsageHover();
        } catch (e) {}
      }
      if (activePanel) {
        clearPanelWidthLock(activePanel);
      }
      if (doc && doc.activeElement && activeSection && activeSection.contains(doc.activeElement)) {
        try {
          doc.activeElement.blur();
        } catch (e) {}
      }
      if (activeMount) {
        activeMount.unmount();
        activeMount = null;
      }
      if (activeSection && activeSection.parentNode) {
        activeSection.parentNode.removeChild(activeSection);
      }
      activeSection = null;
      activePanel = null;
      activeBaseOverride = null;
      activeModelOptionOverride = null;
      activeOrchestratorMode = false;
      activeOrchestratorPlannerOverride = null;
      panelResizeDispatched = false;
      lastPanelEl = null;
      lastPanelSig = "";
      cachedGroupSpans = null;
      cachedSingleItems = null;
      cachedOrchRow = null;
      panelRowsDirty = true;
      panelDecorDirty = true;
      lastOrchSubmenuEl = null;
      lastOrchSubmenuSig = "";
      orchSubmenuDirty = true;
      lastCommittedSyncKey = "";
      isSliderDragging = false;
      deferredScanWhileDragging = false;
      mayHaveOrchSubmenu = false;
      clearDragDecorPanelRefs();
    }

    function mountSectionIntoPanel(panel, ctx) {
      obsSettings = readSettings(win);
      if (typeof opts.onPanelOpen === "function") {
        try {
          opts.onPanelOpen();
        } catch (err) {
          // 忽略面板展开对账回调异常
        }
      }
      if (!panel.classList.contains("ces-ag-panel-enhanced")) {
        panel.classList.add("ces-ag-panel-enhanced");
      }
      bindPanelInteractions(panel);

      var section = doc.createElement("div");
      section.className = "ces-ag-section";
      section.setAttribute("data-ces-part", "ag-section");
      section.addEventListener("pointerdown", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      });
      section.addEventListener("mousedown", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      });
      section.addEventListener("pointerup", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      });
      section.addEventListener("mouseup", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      });
      section.addEventListener("click", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      });

      var sep = doc.createElement("div");
      sep.setAttribute("role", "separator");
      sep.setAttribute("aria-orientation", "horizontal");
      sep.className = "h-px bg-border my-1 -mx-1";
      section.appendChild(sep);

      var row = doc.createElement("div");
      row.className = "ces-ag-effort-row text-foreground";
      row.setAttribute("data-ces-effort-row", "true");

      var head = doc.createElement("div");
      head.className = "ces-ag-effort-head";

      var title = doc.createElement("span");
      title.className = "ces-ag-effort-title";

      var titleLabel = doc.createElement("span");
      titleLabel.className = "ces-ag-effort-title-label";
      titleLabel.textContent = t(detectUiLocale(win), "sliderLabel");

      var subtitleEl = doc.createElement("span");
      subtitleEl.className = "ces-ag-effort-subtitle";
      subtitleEl.setAttribute("data-ces-part", "subtitle");

      var initProf = getActiveProfile(ctx);
      var initLabelKey = initProf && initProf.theme === "gemini" ? "geminiSliderLabel" : "sliderLabel";
      titleLabel.textContent = t(detectUiLocale(win), initLabelKey);
      var initSubtitle = initProf && initProf.isOrchestrator && initProf.baseName ? "· " + initProf.baseName : "";
      subtitleEl.textContent = initSubtitle;
      if (!initSubtitle && subtitleEl.style) {
        subtitleEl.style.display = "none";
      }
      title.appendChild(titleLabel);
      title.appendChild(subtitleEl);

      var valueEl = doc.createElement("span");
      valueEl.className = "ces-ag-effort-value";
      valueEl.setAttribute("data-ces-part", "value");
      if (initProf && initProf.currentLabel) {
        valueEl.textContent = initProf.currentLabel;
      }

      head.appendChild(title);
      head.appendChild(valueEl);
      row.appendChild(head);

      var hostEl = doc.createElement("div");
      hostEl.className = "ces-inline";
      hostEl.setAttribute("data-ces-part", "host");
      row.appendChild(hostEl);

      section.appendChild(row);

      // 挂载位置：模型列表容器 (panel.firstElementChild) 之后、View Usage 分隔线之前
      var modelListWrapper = panel.firstElementChild;
      if (modelListWrapper && modelListWrapper.nextSibling) {
        panel.insertBefore(section, modelListWrapper.nextSibling);
      } else {
        panel.appendChild(section);
      }

      activePanel = panel;
      activeSection = section;
      panelResizeDispatched = false;
      panelRowsDirty = true;
      panelDecorDirty = true;
      mayHaveOrchSubmenu = true;

      activeMount = mountCodexEffortSlider({
        container: hostEl,
        panel: panel,
        row: row,
        titleLabelElement: titleLabel,
        valueElement: valueEl,
        subtitleElement: subtitleEl,
        seat: agSeatAdapter,
        document: doc,
        window: win,
        onDraggingChange: function (isNowDragging) {
          isSliderDragging = Boolean(isNowDragging);
          if (!isSliderDragging && deferredScanWhileDragging && !isStopped) {
            deferredScanWhileDragging = false;
            scheduleScan();
          }
        },
        onVisualChange: function (vState) {
          if (lastCommittedSyncKey) {
            var expectedSuffix = "|" + (vState && vState.label ? vState.label : "");
            if (lastCommittedSyncKey.slice(-expectedSuffix.length) === expectedSuffix) {
              lastCommittedSyncKey = "";
              return;
            }
            lastCommittedSyncKey = "";
          }
          runInternalMutation(function () {
            var liveCtx = getLiveContext(observedTriggerEl || undefined, panel);
            if (liveCtx) {
              syncAntigravityDomDecorations(
                liveCtx,
                getActiveProfile(liveCtx),
                observedTriggerEl || undefined,
                panel,
                observedOrchSubmenuEl || null
              );
            } else {
              syncTriggerColor(doc, vState.label, vState.index, vState.count, vState.isMax, false, undefined, observedTriggerEl, vState.theme);
            }
          });
        }
      });

      var widthTarget = resolvePanelWidthTarget(panel);
      var RO = (win && win.ResizeObserver) || (typeof ResizeObserver === "function" ? ResizeObserver : null);
      if (typeof RO === "function" && widthTarget) {
        try {
          panelResizeObserver = new RO(function (entries) {
            if (isStopped || activePanel !== panel) return;
            var measuredW = 0;
            if (entries && entries.length > 0) {
              var entry = entries[0];
              if (entry && entry.borderBoxSize) {
                var box = Array.isArray(entry.borderBoxSize) ? entry.borderBoxSize[0] : entry.borderBoxSize;
                if (box && box.inlineSize > 0) measuredW = box.inlineSize;
              }
              if (!(measuredW > 0) && entry && entry.contentRect && entry.contentRect.width > 0) {
                measuredW = entry.contentRect.width;
              }
            }
            if (measuredW > 0) {
              runInternalMutation(function () {
                stabilizePanelWidth(panel, measuredW);
              });
            }
          });
          panelResizeObserver.observe(widthTarget);
        } catch (err) {
          panelResizeObserver = null;
        }
      } else {
        stabilizePanelWidth(panel);
      }

      try {
        if (win && typeof win.requestAnimationFrame === "function") {
          postMountRafId = win.requestAnimationFrame(function () {
            postMountRafId = null;
            if (isStopped || activePanel !== panel) return;
            if (doc.body && typeof doc.body.contains === "function" && !doc.body.contains(panel)) return;
            if (!panelResizeObserver) {
              runInternalMutation(function () {
                stabilizePanelWidth(panel);
              });
            }
            if (!panelResizeDispatched && widthTarget && typeof widthTarget.getBoundingClientRect === "function") {
              var rect = widthTarget.getBoundingClientRect();
              var vh = Number(win.innerHeight) || 0;
              var vw = Number(win.innerWidth) || 0;
              var outOfBounds =
                Boolean(rect && rect.height > 0 && vh > 0) &&
                (rect.top < 4 ||
                  rect.bottom > vh - 4 ||
                  (vw > 0 && (rect.left < 4 || rect.right > vw - 4)));
              if (outOfBounds) {
                panelResizeDispatched = true;
                try {
                  if (typeof win.dispatchEvent === "function" && typeof win.Event === "function") {
                    win.dispatchEvent(new win.Event("resize"));
                  }
                } catch (err) {
                  // 忽略 resize 触发失败
                }
              }
            }
          });
        }
      } catch (err) {
        // 忽略 rAF 不可用环境
      }
    }

    function isPotentialPanelPortalNode(node) {
      if (!node || node.nodeType !== 1 || isOwnCesNode(node)) return false;
      if (typeof node.getAttribute === "function") {
        if (node.getAttribute("data-testid") === "model-selector-panel") return true;
        var role = node.getAttribute("role");
        if (role === "menu" || role === "dialog") return true;
        if (
          node.hasAttribute &&
          (node.hasAttribute("data-radix-portal") ||
            node.hasAttribute("data-base-ui-portal") ||
            node.hasAttribute("data-floating-ui-portal"))
        ) {
          return true;
        }
      }
      if (typeof node.querySelector === "function") {
        if (node.querySelector('[data-testid="model-selector-panel"], [data-testid="orchestrator-picker-row"]')) return true;
        if (!observedTriggerEl && node.querySelector('[data-testid="model-selector-trigger"], button[aria-label^="Select model"]')) {
          return true;
        }
      }
      return false;
    }

    function listContainsTarget(nodeList, target) {
      if (!nodeList || !target) return false;
      for (var i = 0; i < nodeList.length; i += 1) {
        var n = nodeList[i];
        if (n === target || (typeof n.contains === "function" && n.contains(target))) {
          return true;
        }
      }
      return false;
    }

    function rebindTriggerObserver(triggerBtn) {
      if (isStopped) return;
      if (observedTriggerEl === triggerBtn && triggerObserver) return;
      if (triggerObserver) {
        triggerObserver.disconnect();
        triggerObserver = null;
      }
      observedTriggerEl = triggerBtn || null;
      if (dragDecorTarget) {
        dragDecorTarget.triggerOuterSpan = null;
        dragDecorTarget.triggerEffortSpan = null;
      }
      if (!observedTriggerEl || typeof MO !== "function") return;
      triggerObserver = new MO(function (records) {
        if (isStopped || isInternalMutating) return;
        for (var i = 0; i < records.length; i += 1) {
          if (!isOwnMutationRecord(records[i])) {
            triggerDomDirty = true;
            if (isSliderDragging) {
              repairDecorationsWhileDragging("trigger");
            }
            requestForeignScan(false);
            return;
          }
        }
      });
      try {
        triggerObserver.observe(observedTriggerEl, {
          attributes: true,
          attributeFilter: ["aria-expanded", "data-state", "data-popup-open"],
          childList: true,
          subtree: true,
          characterData: true
        });
      } catch (err) {
        triggerObserver = null;
      }
    }

    function ensureBootObserver() {
      if (isStopped || bootObserver || typeof MO !== "function") return;
      bootObserver = new MO(function (records) {
        if (isStopped || isInternalMutating) return;
        for (var i = 0; i < records.length; i += 1) {
          if (isOwnMutationRecord(records[i])) continue;
          if (findAntigravityTrigger(doc) || findAntigravityPanel(doc)) {
            if (bootObserver) {
              bootObserver.disconnect();
              bootObserver = null;
            }
            scheduleScan();
            return;
          }
        }
      });
      try {
        bootObserver.observe(doc.body, { childList: true, subtree: true });
      } catch (err) {
        bootObserver = null;
      }
    }

    function scan(scanOpts) {
      if (isStopped || isInternalMutating) return;
      var explicitRescan = Boolean(scanOpts && scanOpts.explicitRescan);
      runInternalMutation(function () {
        var trigger = findAntigravityTrigger(doc);
        var panel = findAntigravityPanel(doc);

        if ((trigger || panel) && !nativeDetected) {
          nativeDetected = true;
          if (bootObserver) {
            bootObserver.disconnect();
            bootObserver = null;
          }
          if (typeof opts.onNativeDetected === "function") {
            try {
              opts.onNativeDetected();
            } catch (err) {
              // 忽略原生探测通知异常
            }
          }
        }

        rebindTriggerObserver(trigger);

        if (!trigger && !panel) {
          ensureBootObserver();
        } else if (bootObserver) {
          bootObserver.disconnect();
          bootObserver = null;
        }

        if (!panel) {
          if (activeSection) {
            unmountActiveSection();
          } else {
            rebindPanelObserver(null);
            rebindOrchestratorSubmenuObserver(null);
          }
          if (trigger && (triggerDomDirty || trigger !== lastTriggerEl || explicitRescan)) {
            var idleCtx = getLiveContext(trigger, null);
            if (idleCtx) {
              syncAntigravityDomDecorations(
                idleCtx,
                resolveModelEffortProfile(idleCtx, idleCtx.selectedModel, perModelEffortMap, perOrchestratorEffortMap, doc, obsSettings),
                trigger,
                null
              );
            }
          }
          return;
        }

        var ctx = getLiveContext(trigger, panel);

        // 若外部修改了 selectedModel，清除临时 override 对齐最新模型
        if (ctx && ctx.selectedModel && activeModelOptionOverride) {
          if (ctx.selectedModel.label === activeModelOptionOverride.label) {
            activeModelOptionOverride = null;
            activeBaseOverride = null;
          }
        }
        if (ctx && ctx.orchestratorPick && activeOrchestratorPlannerOverride) {
          if (ctx.orchestratorPick.model === activeOrchestratorPlannerOverride.value) {
            activeOrchestratorPlannerOverride = null;
          }
        }
        if (ctx && activeOrchestratorMode && !activeModelOptionOverride && !ctx.isOrchestratorSelected) {
          activeOrchestratorMode = false;
          activeOrchestratorPlannerOverride = null;
        }

        if (activePanel !== panel || !activeSection || !panel.contains(activeSection)) {
          unmountActiveSection();
          mountSectionIntoPanel(panel, ctx);
        } else if (explicitRescan && !panelResizeObserver) {
          stabilizePanelWidth(panel);
        }

        if (explicitRescan) {
          panelRowsDirty = true;
          panelDecorDirty = true;
          orchSubmenuDirty = true;
          mayHaveOrchSubmenu = true;
        }

        var activeProfForScan = ctx ? getActiveProfile(ctx) : null;
        var orchMenu = resolveOrchSubmenuForSync(undefined, activeProfForScan);
        if (!orchMenu && !activeOrchestratorMode && !(activeProfForScan && activeProfForScan.isOrchestrator)) {
          mayHaveOrchSubmenu = false;
        }
        rebindPanelObserver(panel);
        var needsSeparateOrchObserver = Boolean(
          orchMenu &&
          (!observedPanelEl || typeof observedPanelEl.contains !== "function" || !observedPanelEl.contains(orchMenu))
        );
        rebindOrchestratorSubmenuObserver(needsSeparateOrchObserver ? orchMenu : null);

        if (ctx) {
          syncAntigravityDomDecorations(ctx, activeProfForScan, trigger, panel, orchMenu);
        }
        notifySeatListeners();
      });
    }

    function cancelScheduledScan() {
      if (scanRafId !== null && win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(scanRafId);
      }
      scanRafId = null;
      scanScheduled = false;
    }

    function scheduleScan() {
      if (isStopped || scanScheduled) return;
      scanScheduled = true;
      if (win && typeof win.requestAnimationFrame === "function") {
        scanRafId = win.requestAnimationFrame(function () {
          scanRafId = null;
          scanScheduled = false;
          if (!isStopped) {
            scan();
          }
        });
      } else {
        scanScheduled = false;
        scan();
      }
    }

    scan();

    if (typeof MO === "function") {
      bodyPortalObserver = new MO(function (records) {
        if (isStopped || isInternalMutating) return;
        if (isNodeDetached(observedTriggerEl) || isNodeDetached(activePanel)) {
          requestForeignScan(true);
          return;
        }
        for (var i = 0; i < records.length; i += 1) {
          var rec = records[i];
          if (isOwnMutationRecord(rec)) continue;
          if (rec.addedNodes) {
            for (var a = 0; a < rec.addedNodes.length; a += 1) {
              if (isPotentialPanelPortalNode(rec.addedNodes[a])) {
                mayHaveOrchSubmenu = true;
                requestForeignScan(false);
                return;
              }
            }
          }
          if (rec.removedNodes) {
            if (listContainsTarget(rec.removedNodes, observedOrchSubmenuEl)) {
              mayHaveOrchSubmenu = false;
              requestForeignScan(false);
              return;
            }
            if (
              listContainsTarget(rec.removedNodes, activePanel) ||
              listContainsTarget(rec.removedNodes, observedTriggerEl)
            ) {
              requestForeignScan(true);
              return;
            }
          }
        }
      });
      bodyPortalObserver.observe(doc.body, {
        childList: true,
        subtree: false
      });
    }

    function onDocPointerOrClickCapture(ev) {
      if (isStopped || !ev) return;
      var target = ev.target;
      if (isOwnCesNode(target)) return;
      var hitTrigger =
        (observedTriggerEl && typeof observedTriggerEl.contains === "function" && observedTriggerEl.contains(target)) ||
        (target &&
          typeof target.closest === "function" &&
          target.closest('[data-testid="model-selector-trigger"], button[aria-label^="Select model"]'));
      if (hitTrigger || isNodeDetached(observedTriggerEl) || activePanel) {
        requestForeignScan(false);
      }
    }

    function onDocKeyDownCapture(ev) {
      if (isStopped || !ev) return;
      var key = ev.key;
      var mayToggleMenu =
        activePanel ||
        key === "Escape" ||
        key === "Enter" ||
        key === " " ||
        key === "ArrowDown" ||
        key === "ArrowUp" ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.altKey;
      if (!mayToggleMenu || isOwnCesNode(ev.target)) return;
      if (
        activePanel ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.altKey ||
        (observedTriggerEl &&
          (ev.target === observedTriggerEl ||
            (typeof observedTriggerEl.contains === "function" && observedTriggerEl.contains(ev.target))))
      ) {
        requestForeignScan(false);
      }
    }

    if (typeof doc.addEventListener === "function") {
      doc.addEventListener("pointerdown", onDocPointerOrClickCapture, true);
      doc.addEventListener("click", onDocPointerOrClickCapture, true);
      doc.addEventListener("keydown", onDocKeyDownCapture, true);
    }

    var offObsSettings = onSettingsChange(function (nextSettings) {
      if (isStopped) return;
      var prevStyle = obsSettings && obsSettings.geminiStyle;
      obsSettings = nextSettings || readSettings(win);
      if (obsSettings.geminiStyle !== prevStyle) {
        triggerDomDirty = true;
        panelDecorDirty = true;
        orchSubmenuDirty = true;
        if (!isSliderDragging) {
          runInternalMutation(function () {
            var liveCtx = getLiveContext();
            if (liveCtx) {
              syncAntigravityDomDecorations(
                liveCtx,
                getActiveProfile(liveCtx),
                observedTriggerEl || undefined,
                activePanel || undefined,
                observedOrchSubmenuEl || null
              );
            }
          });
        } else {
          deferredScanWhileDragging = true;
        }
      }
    }, win);

    function triggerThemeRefresh(withDelayedRecheck) {
      if (isStopped) return;
      obsCachedDark = null;
      obsCachedDarkTime = 0;
      var isNowDark = resolveObserverIsDark(true);
      var darkChanged = lastSyncedThemeDark !== null && isNowDark !== lastSyncedThemeDark;
      lastSyncedThemeDark = isNowDark;
      if (darkChanged) {
        triggerDomDirty = true;
        panelDecorDirty = true;
        orchSubmenuDirty = true;
        requestForeignScan(false);
      }
      if (withDelayedRecheck && obsSettings && obsSettings.geminiStyle === "gemini" && typeof setTimeout === "function") {
        if (themeRecheckTimer) clearTimeout(themeRecheckTimer);
        // 兼容宿主主题切换时的 CSS transition 或异步样式落盘，短延迟复核一次确保触发按钮颜色绝不滞留旧主题
        themeRecheckTimer = setTimeout(function () {
          themeRecheckTimer = null;
          if (isStopped) return;
          obsCachedDark = null;
          obsCachedDarkTime = 0;
          var settledDark = resolveObserverIsDark(true);
          if (settledDark !== lastSyncedThemeDark) {
            lastSyncedThemeDark = settledDark;
            triggerDomDirty = true;
            panelDecorDirty = true;
            orchSubmenuDirty = true;
            requestForeignScan(false);
          }
        }, 180);
      }
    }

    lastSyncedThemeDark = resolveObserverIsDark(true);
    offObsThemeObserver = observeHostThemeChanges(doc, win, function () {
      if (isStopped || isInternalMutating) return;
      triggerThemeRefresh(true);
    });

    function onWindowThemeRecheck() {
      if (isStopped || (doc && (doc.hidden === true || doc.visibilityState === "hidden"))) return;
      obsCachedDark = null;
      obsCachedDarkTime = 0;
      var currentDark = resolveObserverIsDark(true);
      if (currentDark !== lastSyncedThemeDark) {
        triggerThemeRefresh(false);
      }
    }

    if (win && typeof win.addEventListener === "function") {
      try {
        win.addEventListener("focus", onWindowThemeRecheck);
      } catch (err) {}
    }
    if (doc && typeof doc.addEventListener === "function") {
      try {
        doc.addEventListener("visibilitychange", onWindowThemeRecheck);
      } catch (err) {}
    }

    return {
      stop: function () {
        isStopped = true;
        cancelScheduledScan();
        if (themeRecheckTimer) {
          clearTimeout(themeRecheckTimer);
          themeRecheckTimer = null;
        }
        if (typeof offObsSettings === "function") {
          offObsSettings();
          offObsSettings = null;
        }
        if (typeof offObsThemeObserver === "function") {
          offObsThemeObserver();
          offObsThemeObserver = null;
        }
        if (win && typeof win.removeEventListener === "function") {
          try {
            win.removeEventListener("focus", onWindowThemeRecheck);
          } catch (err) {}
        }
        if (doc && typeof doc.removeEventListener === "function") {
          try {
            doc.removeEventListener("visibilitychange", onWindowThemeRecheck);
          } catch (err) {}
        }
        if (typeof doc.removeEventListener === "function") {
          doc.removeEventListener("pointerdown", onDocPointerOrClickCapture, true);
          doc.removeEventListener("click", onDocPointerOrClickCapture, true);
          doc.removeEventListener("keydown", onDocKeyDownCapture, true);
        }
        if (bodyPortalObserver) {
          bodyPortalObserver.disconnect();
          bodyPortalObserver = null;
        }
        if (triggerObserver) {
          triggerObserver.disconnect();
          triggerObserver = null;
        }
        if (panelObserver) {
          panelObserver.disconnect();
          panelObserver = null;
        }
        if (orchSubmenuObserver) {
          orchSubmenuObserver.disconnect();
          orchSubmenuObserver = null;
        }
        if (bootObserver) {
          bootObserver.disconnect();
          bootObserver = null;
        }
        observedTriggerEl = null;
        observedPanelEl = null;
        observedOrchSubmenuEl = null;
        lastTriggerEl = null;
        lastTriggerSig = "";
        dragDecorTarget = null;
        unmountActiveSection();
      },
      rescan: function () {
        scan({ explicitRescan: true });
      },
      bindPanelInteractions: bindPanelInteractions
    };
  }

  // ── 一键安装到当前窗口（同时兼容 Antigravity 原生环境与 Seat 预览环境） ────────
  function installCodexEffortSlider(options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var win = opts.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : globalRoot);
    if (!doc || !doc.body) return null;

    if (win && win.__agCodexEffortSliderInstance && typeof win.__agCodexEffortSliderInstance.stop === "function") {
      try {
        win.__agCodexEffortSliderInstance.stop();
      } catch (err) {
        // 忽略旧实例卸载错误
      }
    }

    installStyles(doc);
    var settingsUi = installSettingsUi({ document: doc, window: win });
    var bridge = resolveHostBridge(win, opts.bridge);
    var hostHub = bridge ? getHostStateHub(win, bridge) : null;
    var closeUpdateToast = null;
    var activeUpdateToastVersion = null;
    var closeLegacyStyleToast = null;
    var legacyStyleNoticeTimer = null;
    var latestHostState = null;
    var isStopped = false;
    var offUpdateReady = null;
    var offStateChanged = null;
    var offUninstalled = null;
    var offLocalSettingsSync = null;
    var offHostFocusSync = null;
    var updateToastDismissed = false;
    var clearedStalePendingOnBoot = false;
    var legacyNoticeDelayMs =
      typeof opts.legacyNoticeDelayMs === "number" && isFinite(opts.legacyNoticeDelayMs)
        ? Math.max(0, opts.legacyNoticeDelayMs)
        : 1200;

    function clearLegacyStyleNoticeTimer() {
      if (legacyStyleNoticeTimer !== null) {
        try {
          if (win && typeof win.clearTimeout === "function") {
            win.clearTimeout(legacyStyleNoticeTimer);
          } else {
            clearTimeout(legacyStyleNoticeTimer);
          }
        } catch (err) {}
        legacyStyleNoticeTimer = null;
      }
    }

    function hideLegacyStyleToastOnly() {
      clearLegacyStyleNoticeTimer();
      if (closeLegacyStyleToast) {
        var closer = closeLegacyStyleToast;
        closeLegacyStyleToast = null;
        try { closer(); } catch (err) {}
      }
    }

    function persistLegacyStyleNoticeConfig(patch) {
      if (!bridge || !hostHub || typeof bridge.saveConfig !== "function") return;
      var saveSeq = hostHub.bumpSeq();
      Promise.resolve(bridge.saveConfig(patch))
        .then(function (st) {
          if (st && typeof st === "object" && hostHub.getSeq() === saveSeq) {
            hostHub.notifyState(st, "legacy-notice-save");
          }
        })
        .catch(function () {});
    }

    function scheduleLegacyStyleNotice(st) {
      if (st && typeof st === "object") {
        if (st.__isFallbackDefault === true) return;
        latestHostState = st;
      }
      var targetState = latestHostState;
      if (!targetState || typeof targetState !== "object" || targetState.__isFallbackDefault === true) return;
      if (targetState.legacyStyleNoticeDismissed === true || targetState.geminiStyle === "gemini") {
        markLegacyStyleNoticeLocallyDismissed(win);
        hideLegacyStyleToastOnly();
        return;
      }
      if (isStopped || closeLegacyStyleToast || legacyStyleNoticeTimer !== null) return;
      if (doc && (doc.hidden === true || doc.visibilityState === "hidden")) return;
      if (!shouldShowLegacyStyleNotice(targetState, win)) return;
      if (doc.querySelector(".ces-update-toast")) return;

      var setTimer = (win && typeof win.setTimeout === "function") ? win.setTimeout.bind(win) : setTimeout;
      legacyStyleNoticeTimer = setTimer(function () {
        legacyStyleNoticeTimer = null;
        if (isStopped || closeLegacyStyleToast) return;
        if (doc && (doc.hidden === true || doc.visibilityState === "hidden")) return;
        if (doc.querySelector(".ces-update-toast")) return;
        if (!shouldShowLegacyStyleNotice(latestHostState, win)) return;
        closeLegacyStyleToast = showLegacyStyleNoticeToast({
          document: doc,
          window: win,
          onDismiss: function () {
            closeLegacyStyleToast = null;
            markLegacyStyleNoticeLocallyDismissed(win);
            persistLegacyStyleNoticeConfig({ legacyStyleNoticeDismissed: true });
          },
          onSwitch: function () {
            closeLegacyStyleToast = null;
            markLegacyStyleNoticeLocallyDismissed(win);
            writeSettings({ geminiStyle: "gemini" }, win, { fromRemote: true });
            persistLegacyStyleNoticeConfig({
              geminiStyle: "gemini",
              legacyStyleNoticeDismissed: true
            });
          }
        });
      }, legacyNoticeDelayMs);
    }

    function syncRemoteAppearance(st) {
      var changed = applyRemoteAppearancePatch(st, win);
      scheduleLegacyStyleNotice(st);
      return changed;
    }

    function clearStalePendingIfNeeded(st) {
      if (clearedStalePendingOnBoot || !st || !st.pendingUpdateVersion) return;
      if (hasActionablePendingUpdate(st, PLUGIN_VERSION)) return;
      clearedStalePendingOnBoot = true;
      if (bridge && typeof bridge.saveConfig === "function") {
        Promise.resolve(bridge.saveConfig({ clearPendingUpdate: true })).catch(function () {});
      }
    }

    function presentUpdateToast(version, presentOpts) {
      var optsObj = presentOpts || {};
      if (!version) return;
      if (!optsObj.force && updateToastDismissed) return;
      // 同一版本的更新 Toast 已在页面展示时直接去重，避免主进程推送与手动检查回调重复创建 DOM
      if (activeUpdateToastVersion === String(version) && doc.querySelector(".ces-update-toast")) {
        return;
      }
      if (optsObj.force) {
        updateToastDismissed = false;
      }
      hideLegacyStyleToastOnly();
      if (closeUpdateToast) closeUpdateToast();
      activeUpdateToastVersion = String(version);
      closeUpdateToast = showUpdateReadyToast({
        document: doc,
        window: win,
        version: version,
        platform: bridge ? bridge.platform : "desktop",
        onDismiss: function () {
          updateToastDismissed = true;
          activeUpdateToastVersion = null;
          closeUpdateToast = null;
          scheduleLegacyStyleNotice(latestHostState);
        },
        onRestart: function () {
          return bridge && typeof bridge.relaunch === "function" ? bridge.relaunch() : null;
        }
      });
    }

    if (bridge && hostHub) {
      if (typeof bridge.saveConfig === "function" && win && typeof win.addEventListener === "function") {
        var onLocalSettingsForBridge = function (ev) {
          var detail = ev && ev.detail;
          if (!detail || detail.__fromRemote) return;
          var savePayload = {};
          if (detail.__isReset) {
            savePayload = {
              resetAppearance: true,
              geminiStyle: detail.geminiStyle,
              geminiThumb: detail.geminiThumb,
              motion: detail.motion,
              ticks: detail.ticks,
              legacyStyleNoticeDismissed: true
            };
          } else if (Array.isArray(detail.__patchKeys) && detail.__patchKeys.length > 0) {
            for (var pk = 0; pk < detail.__patchKeys.length; pk += 1) {
              var k = detail.__patchKeys[pk];
              if (k === "geminiStyle" || k === "geminiThumb" || k === "motion" || k === "ticks") {
                savePayload[k] = detail[k];
              }
            }
          } else {
            savePayload = {
              geminiStyle: detail.geminiStyle,
              geminiThumb: detail.geminiThumb,
              motion: detail.motion,
              ticks: detail.ticks
            };
          }
          if (Object.keys(savePayload).length === 0) return;
          if (savePayload.geminiStyle === "gemini") {
            markLegacyStyleNoticeLocallyDismissed(win);
            hideLegacyStyleToastOnly();
            savePayload.legacyStyleNoticeDismissed = true;
          }
          var saveSeq = hostHub.bumpSeq();
          Promise.resolve(bridge.saveConfig(savePayload))
            .then(function (st) {
              if (st && typeof st === "object" && hostHub.getSeq() === saveSeq) {
                hostHub.notifyState(st, "local-save-config");
              }
            })
            .catch(function () {});
        };
        win.addEventListener(SETTINGS_EVENT, onLocalSettingsForBridge);
        offLocalSettingsSync = function () {
          win.removeEventListener(SETTINGS_EVENT, onLocalSettingsForBridge);
        };
      }
      // 主入口作为常驻订阅者长期持有唯一底层推送通路，确保右键面板开关绝不影响跨端热同步
      offStateChanged = hostHub.subscribe(function (st) {
        syncRemoteAppearance(st);
      });
      if (typeof bridge.onUninstalled === "function") {
        offUninstalled = bridge.onUninstalled(function () {
          var openPanel = doc.querySelector(".ces-set");
          if (openPanel) {
            if (typeof openPanel.__cesClose === "function") {
              try { openPanel.__cesClose(); } catch (err) {}
            } else if (openPanel.parentNode) {
              openPanel.parentNode.removeChild(openPanel);
            }
          }
          instance.stop();
          showUninstallCompleteToast({
            document: doc,
            window: win,
            platform: bridge.platform,
            onRestart: function () {
              return typeof bridge.relaunch === "function" ? bridge.relaunch() : null;
            }
          });
        });
      }
      if (typeof bridge.onUpdateReady === "function") {
        offUpdateReady = bridge.onUpdateReady(function (payload) {
          if (
            payload &&
            payload.version &&
            (payload.loaderUpgraded || isNewerVersion(payload.version, PLUGIN_VERSION))
          ) {
            presentUpdateToast(payload.version);
          }
        });
      }
      if (typeof bridge.getState === "function") {
        hostHub.pullState("boot", { force: true })
          .then(function (st) {
            if (hasActionablePendingUpdate(st, PLUGIN_VERSION)) {
              presentUpdateToast(st.pendingUpdateVersion);
            } else {
              clearStalePendingIfNeeded(st);
            }
          })
          .catch(function () {});

        var onHostWindowFocus = function () {
          scheduleLegacyStyleNotice(latestHostState);
          hostHub.pullState("window-focus", { minIntervalMs: 300 }).catch(function () {});
        };
        var onHostVisibilityChange = function () {
          if (doc && (doc.hidden === true || doc.visibilityState === "hidden")) return;
          scheduleLegacyStyleNotice(latestHostState);
          hostHub.pullState("visibility-visible", { minIntervalMs: 300 }).catch(function () {});
        };
        if (win && typeof win.addEventListener === "function") {
          try { win.addEventListener("focus", onHostWindowFocus); } catch (err) {}
        }
        if (doc && typeof doc.addEventListener === "function") {
          try { doc.addEventListener("visibilitychange", onHostVisibilityChange); } catch (err) {}
        }
        offHostFocusSync = function () {
          if (win && typeof win.removeEventListener === "function") {
            try { win.removeEventListener("focus", onHostWindowFocus); } catch (err) {}
          }
          if (doc && typeof doc.removeEventListener === "function") {
            try { doc.removeEventListener("visibilitychange", onHostVisibilityChange); } catch (err) {}
          }
        };
      }
    }

    var activeGenericMount = null;
    var menuObs = null;

    function stopMenuObserver() {
      if (menuObs) {
        menuObs.stop();
        menuObs = null;
      }
      if (activeGenericMount) {
        activeGenericMount.unmount();
        activeGenericMount = null;
      }
    }

    var agObs = installAntigravityObserver({
      document: doc,
      window: win,
      onPanelOpen: function () {
        if (hostHub) {
          hostHub.pullState("panel-open", { force: true }).catch(function () {});
        }
      }
    });

    if (opts.seat) {
      menuObs = installMenuObserver({
        document: doc,
        window: win,
        onChange: function (current) {
          if (activeGenericMount) {
            activeGenericMount.unmount();
            activeGenericMount = null;
          }
          if (!current || !current.container) return;
          var seat = opts.seat;
          if (!seat) return;
          activeGenericMount = mountCodexEffortSlider({
            container: current.container,
            row: current.row,
            seat: seat,
            document: doc,
            window: win
          });
        }
      });
    }

    var instance = {
      stop: function () {
        isStopped = true;
        hideLegacyStyleToastOnly();
        stopMenuObserver();
        agObs.stop();
        settingsUi.stop();
        if (offUpdateReady) {
          try { offUpdateReady(); } catch (err) {}
          offUpdateReady = null;
        }
        if (offStateChanged) {
          try { offStateChanged(); } catch (err) {}
          offStateChanged = null;
        }
        if (offUninstalled) {
          try { offUninstalled(); } catch (err) {}
          offUninstalled = null;
        }
        if (offLocalSettingsSync) {
          try { offLocalSettingsSync(); } catch (err) {}
          offLocalSettingsSync = null;
        }
        if (offHostFocusSync) {
          try { offHostFocusSync(); } catch (err) {}
          offHostFocusSync = null;
        }
        if (closeUpdateToast) {
          try { closeUpdateToast(); } catch (err) {}
          closeUpdateToast = null;
          activeUpdateToastVersion = null;
        }
        if (win && win.__agCodexEffortSliderInstance === instance) {
          delete win.__agCodexEffortSliderInstance;
        }
      },
      presentUpdateToast: presentUpdateToast,
      rescan: function () {
        agObs.rescan();
        if (menuObs) {
          menuObs.rescan();
        }
      }
    };

    if (win) {
      win.__agCodexEffortSliderInstance = instance;
    }
    return instance;
  }

  // 在浏览器主世界（非 Node 测试环境且非禁用自动启动）下自动挂载
  if (
    typeof window !== "undefined" &&
    typeof document !== "undefined" &&
    !window.__agCodexEffortSliderDisableAutoBoot
  ) {
    var boot = function () {
      if (document.body) {
        installCodexEffortSlider({ document: document, window: window });
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }

  return {
    PLUGIN_VERSION: PLUGIN_VERSION,
    isNewerVersion: isNewerVersion,
    hasActionablePendingUpdate: hasActionablePendingUpdate,
    resolveUiLocale: resolveUiLocale,
    detectUiLocale: detectUiLocale,
    I18N_MESSAGES: I18N_MESSAGES,
    resolveHostBridge: resolveHostBridge,
    showUpdateReadyToast: showUpdateReadyToast,
    showUninstallCompleteToast: showUninstallCompleteToast,
    showLegacyStyleNoticeToast: showLegacyStyleNoticeToast,
    shouldShowLegacyStyleNotice: shouldShowLegacyStyleNotice,
    NOTICE_KEY: NOTICE_KEY,
    mountCodexEffortSlider: mountCodexEffortSlider,
    installMenuObserver: installMenuObserver,
    installAntigravityObserver: installAntigravityObserver,
    installCodexEffortSlider: installCodexEffortSlider,
    findInferenceRow: findInferenceRow,
    findEffortTrigger: findEffortTrigger,
    findAntigravityTrigger: findAntigravityTrigger,
    findAntigravityPanel: findAntigravityPanel,
    findOrchestratorSubmenu: findOrchestratorSubmenu,
    findOrchestratorPickerEffortSpan: findOrchestratorPickerEffortSpan,
    readAntigravityFiberContext: readAntigravityFiberContext,
    resolveModelEffortProfile: resolveModelEffortProfile,
    resolveCurrentOrchestratorPlanner: resolveCurrentOrchestratorPlanner,
    resolveOrchestratorPlannerProfile: resolveOrchestratorPlannerProfile,
    commitAntigravityModelOption: commitAntigravityModelOption,
    commitOrchestratorPlannerOption: commitOrchestratorPlannerOption,
    parseModelLabel: parseModelLabel,
    parseModelDisplayText: parseModelDisplayText,
    isOrchestratorOption: isOrchestratorOption,
    syncTriggerColor: syncTriggerColor,
    pctFromIndex: pctFromIndex,
    indexFromPct: indexFromPct,
    detentTargetIndex: detentTargetIndex,
    energyForPct: energyForPct,
    energyStopsFor: energyStopsFor,
    speedFor: speedFor,
    particleCountFor: particleCountFor,
    starCountFor: starCountFor,
    PARTICLES: PARTICLES,
    starBrightnessFor: starBrightnessFor,
    starDurationFor: starDurationFor,
    starDelayFor: starDelayFor,
    starLayerOpacityFor: starLayerOpacityFor,
    starHash01: starHash01,
    STARFIELD_DURATION_MEAN: STARFIELD_DURATION_MEAN,
    STARFIELD_DURATION_SPREAD: STARFIELD_DURATION_SPREAD,
    STARFIELD_MIN: STARFIELD_MIN,
    GOLDEN_RATIO: GOLDEN_RATIO,
    MAX_SPEED_FACTOR: MAX_SPEED_FACTOR,
    REDUCED_MOTION_SLOWDOWN: REDUCED_MOTION_SLOWDOWN,
    readSettings: readSettings,
    writeSettings: writeSettings,
    resetSettings: resetSettings,
    onSettingsChange: onSettingsChange,
    normalizeSettings: normalizeSettings,
    schemaDefaults: schemaDefaults,
    motionMode: motionMode,
    motionParamsForMode: motionParamsForMode,
    tracePush: tracePush,
    dumpTrace: dumpTrace,
    traceClear: traceClear,
    installSettingsUi: installSettingsUi,
    openSettingsPanel: openSettingsPanel,
    SETTINGS_SCHEMA: SETTINGS_SCHEMA,
    SETTINGS_VERSION: SETTINGS_VERSION,
    SETTINGS_KEY: SETTINGS_KEY,
    SETTINGS_EVENT: SETTINGS_EVENT,
    MIN_HEIGHT_SLOTS: MIN_HEIGHT_SLOTS,
    fillColorFor: fillColorFor,
    fillBackgroundFor: fillBackgroundFor,
    valueColorFor: valueColorFor,
    isOffLevel: isOffLevel,
    findValueElement: findValueElement,
    knobOffsetOf: knobOffsetOf,
    KNOB_RADIUS: KNOB_RADIUS,
    KNOB_SIZE: KNOB_SIZE,
    TRACK_HEIGHT: TRACK_HEIGHT,
    ENERGY_START: ENERGY_START,
    ENERGY_END: ENERGY_END,
    clamp01: clamp01,
    clampAbs: clampAbs,
    installStyles: installStyles,
    MOTION: MOTION,
    MOTION_REDUCED: MOTION_REDUCED,
    MOTION_FAST: MOTION_FAST,
    RELEASE_PROJECT_S: RELEASE_PROJECT_S,
    POINTER_SPEED_EMA: POINTER_SPEED_EMA,
    POINTER_STALE_S: POINTER_STALE_S,
    POINTER_SPEED_TAU: POINTER_SPEED_TAU,
    DRAG_THRESHOLD_PX: DRAG_THRESHOLD_PX,
    motionStep: motionStep,
    motionSettled: motionSettled,
    decayPointerSpeed: decayPointerSpeed,
    releaseIndexFor: releaseIndexFor,
    isClaudeModel: isClaudeModel,
    isGeminiModel: isGeminiModel,
    GEMINI_PALETTES: GEMINI_PALETTES,
    GEMINI_THUMB_SPECS: GEMINI_THUMB_SPECS,
    GEMINI_SCROLL_STARS: GEMINI_SCROLL_STARS,
    GEMINI_DEEP_FIELD_STARS: GEMINI_DEEP_FIELD_STARS,
    getGeminiHarmonicTicks: getGeminiHarmonicTicks,
    createGeminiThumbController: createGeminiThumbController,
    createGeminiRailRenderer: createGeminiRailRenderer,
    claudeIntensityFor: claudeIntensityFor,
    claudeSpeedFor: claudeSpeedFor,
    paintDither: paintDither,
    ditherAlphaAt: ditherAlphaAt,
    valueNoise: valueNoise,
    hash01: hash01,
    fillRoundRect: fillRoundRect,
    surfaceIsDark: surfaceIsDark,
    CLAUDE_CELL: CLAUDE_CELL,
    CLAUDE_ROWS: CLAUDE_ROWS,
    CLAUDE_SWEEP_MS: CLAUDE_SWEEP_MS,
    CLAUDE_KNOB_W: CLAUDE_KNOB_W,
    CLAUDE_KNOB_H: CLAUDE_KNOB_H,
    CLAUDE_KNOB_R: CLAUDE_KNOB_R
  };
});
