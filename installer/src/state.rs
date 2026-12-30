//! 运行时状态持久化模块：管理 <plugin_root>/state.json 的读取、默认初始化与原子写入。

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use crate::paths;

static STATE_IO_LOCK: OnceLock<Mutex<()>> = OnceLock::new();
static TMP_SEQ: AtomicU64 = AtomicU64::new(1);

fn state_io_lock() -> &'static Mutex<()> {
    STATE_IO_LOCK.get_or_init(|| Mutex::new(()))
}

/// 当前动态引导器协议版本（v7：全新默认星穹样式 + 老用户一次性样式提醒跨端状态同步）
pub const LOADER_VERSION: u32 = 7;

/// 当前二进制内置打包的客户端版本号
pub const BUNDLED_VERSION: &str = env!("CARGO_PKG_VERSION");

/// 默认自动检查更新周期（小时）
pub const DEFAULT_CHECK_INTERVAL_HOURS: u64 = 12;

pub fn default_gemini_style() -> String {
    "gemini".to_string()
}

pub fn default_legacy_style_notice_dismissed() -> bool {
    true
}

pub fn default_gemini_thumb() -> String {
    "bridge-evo".to_string()
}

pub fn default_motion() -> String {
    "full".to_string()
}

pub fn default_ticks() -> String {
    "highlight".to_string()
}

pub fn default_check_interval_hours() -> u64 {
    DEFAULT_CHECK_INTERVAL_HOURS
}

/// 归一化 Gemini 滑条风格（"gemini" | "codex"）
pub fn normalize_gemini_style(raw: &str) -> &'static str {
    match raw.trim() {
        "codex" => "codex",
        _ => "gemini",
    }
}

/// 归一化星穹按钮样式（"bridge-evo" | "armillary-evo" | "astrolabe-evo"）
pub fn normalize_gemini_thumb(raw: &str) -> &'static str {
    match raw.trim() {
        "armillary-evo" => "armillary-evo",
        "astrolabe-evo" => "astrolabe-evo",
        _ => "bridge-evo",
    }
}

/// 归一化动画模式（"full" | "fast" | "quick"）
pub fn normalize_motion(raw: &str) -> &'static str {
    match raw.trim() {
        "fast" => "fast",
        "quick" => "quick",
        _ => "full",
    }
}

/// 归一化刻度点显示模式（"highlight" | "dim" | "hidden"）
pub fn normalize_ticks(raw: &str) -> &'static str {
    match raw.trim() {
        "dim" => "dim",
        "hidden" => "hidden",
        _ => "highlight",
    }
}

/// 插件运行状态与用户更新配置（同时作为 Sidecar 与 Desktop/IDE 外观设置的单一事实源）
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PluginState {
    /// 当前本地已安装的 client.js 版本号
    pub version: String,
    /// 当前本地引导器协议版本
    pub loader_version: u32,
    /// Gemini 滑条风格："gemini"（默认星穹样式）| "codex"（经典 Codex 样式）
    #[serde(default = "default_gemini_style")]
    pub gemini_style: String,
    /// 老用户「星穹」新样式一次性提醒是否已关闭（全新安装默认 true；旧版升级仍用 codex 时迁移为 false）
    #[serde(default = "default_legacy_style_notice_dismissed")]
    pub legacy_style_notice_dismissed: bool,
    /// 星穹按钮样式："bridge-evo"（默认）| "armillary-evo" | "astrolabe-evo"
    #[serde(default = "default_gemini_thumb")]
    pub gemini_thumb: String,
    /// 滑条动画模式："full" | "fast" | "quick"
    #[serde(default = "default_motion")]
    pub motion: String,
    /// 已到达档位刻度点模式："highlight" | "dim" | "hidden"
    #[serde(default = "default_ticks")]
    pub ticks: String,
    /// 是否开启自动检查并静默下载更新（默认开启）
    pub auto_update: bool,
    /// 自动检查周期（小时，默认 12 小时）
    #[serde(default = "default_check_interval_hours")]
    pub check_interval_hours: u64,
    /// 可选自定义 GitHub Release 镜像前缀（如 https://gh-proxy.com/）
    pub mirror_prefix: String,
    /// 上次检查更新的 Unix 秒级时间戳
    pub last_check_at: u64,
    /// 已下载就绪、等待重启 Antigravity 生效的版本号
    #[serde(default)]
    pub pending_update_version: Option<String>,
    /// 待生效版本的更新摘要
    #[serde(default)]
    pub pending_update_notes: Option<String>,
    /// 本次更新是否同时升级了底层引导器（可能需要等待 app.asar 释放锁）
    #[serde(default)]
    pub pending_loader_upgrade: bool,
    /// 上一次由 SessionStart 钩子触发自动修复时的未修补文件指纹，用于去重避免重复弹出内联卡片
    #[serde(default)]
    pub last_repaired_fingerprint: Option<String>,
    /// 未知扩展字段透传表：防止未来低版本二进制读改写 state.json 时意外剥离高版本新增字段
    #[serde(flatten)]
    pub extra: BTreeMap<String, serde_json::Value>,
}

impl Default for PluginState {
    fn default() -> Self {
        Self {
            version: BUNDLED_VERSION.to_string(),
            loader_version: LOADER_VERSION,
            gemini_style: default_gemini_style(),
            legacy_style_notice_dismissed: default_legacy_style_notice_dismissed(),
            gemini_thumb: default_gemini_thumb(),
            motion: default_motion(),
            ticks: default_ticks(),
            auto_update: true,
            check_interval_hours: DEFAULT_CHECK_INTERVAL_HOURS,
            mirror_prefix: String::new(),
            last_check_at: 0,
            pending_update_version: None,
            pending_update_notes: None,
            pending_loader_upgrade: false,
            last_repaired_fingerprint: None,
            extra: BTreeMap::new(),
        }
    }
}

/// 对加载后的状态字段进行合法性归一化
pub fn normalize_state(mut st: PluginState) -> PluginState {
    st.gemini_style = normalize_gemini_style(&st.gemini_style).to_string();
    if st.gemini_style == "gemini" {
        st.legacy_style_notice_dismissed = true;
    }
    st.gemini_thumb = normalize_gemini_thumb(&st.gemini_thumb).to_string();
    st.motion = normalize_motion(&st.motion).to_string();
    st.ticks = normalize_ticks(&st.ticks).to_string();
    if st.check_interval_hours == 0 {
        st.check_interval_hours = DEFAULT_CHECK_INTERVAL_HOURS;
    }
    st
}

/// 解析已落盘的 state.json 字符串并自动完成老用户状态迁移：
/// - 缺失 legacyStyleNoticeDismissed 视为旧版本存量 state.json：
///   - 原为 gemini 的老用户保持 gemini 且不提醒（dismissed = true）；
///   - 原为 codex 或更早未记录 geminiStyle 的老用户保留 codex，并标记待提醒一次（dismissed = false）。
pub fn parse_state_json(raw: &str) -> PluginState {
    let Ok(val) = serde_json::from_str::<serde_json::Value>(raw) else {
        return PluginState::default();
    };
    let Some(obj) = val.as_object() else {
        return PluginState::default();
    };
    let has_notice_flag = obj
        .get("legacyStyleNoticeDismissed")
        .and_then(|v| v.as_bool())
        .is_some();
    let was_explicit_gemini = obj
        .get("geminiStyle")
        .and_then(|v| v.as_str())
        .map(str::trim)
        == Some("gemini");

    let mut parsed = serde_json::from_value::<PluginState>(val).unwrap_or_default();
    if !has_notice_flag {
        if was_explicit_gemini {
            parsed.gemini_style = "gemini".to_string();
            parsed.legacy_style_notice_dismissed = true;
        } else {
            // 保护老用户原有经典样式不被静默覆盖，并开启一次性发现提醒
            parsed.gemini_style = "codex".to_string();
            parsed.legacy_style_notice_dismissed = false;
        }
    }
    normalize_state(parsed)
}

/// 获取当前 Unix 秒级时间戳
pub fn now_unix_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn load_state_from_unlocked(path: &Path) -> PluginState {
    let Ok(raw) = fs::read_to_string(path) else {
        return PluginState::default();
    };
    parse_state_json(&raw)
}

#[cfg(windows)]
fn replace_file_atomic(tmp: &Path, dst: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{MoveFileExW, MOVEFILE_REPLACE_EXISTING};

    let src_w: Vec<u16> = tmp.as_os_str().encode_wide().chain(std::iter::once(0)).collect();
    let dst_w: Vec<u16> = dst.as_os_str().encode_wide().chain(std::iter::once(0)).collect();

    let mut last_err = std::io::Error::last_os_error();
    for attempt in 0..5u64 {
        let ok = unsafe { MoveFileExW(src_w.as_ptr(), dst_w.as_ptr(), MOVEFILE_REPLACE_EXISTING) };
        if ok != 0 {
            return Ok(());
        }
        last_err = std::io::Error::last_os_error();
        if attempt < 4 {
            thread::sleep(Duration::from_millis(10 * (attempt + 1)));
        }
    }
    let _ = fs::remove_file(tmp);
    Err(format!("替换 state.json 失败: {last_err}"))
}

#[cfg(not(windows))]
fn replace_file_atomic(tmp: &Path, dst: &Path) -> Result<(), String> {
    fs::rename(tmp, dst).map_err(|e| {
        let _ = fs::remove_file(tmp);
        format!("替换 state.json 失败: {e}")
    })
}

fn save_state_to_unlocked(path: &Path, state: &PluginState) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建状态目录失败: {e}"))?;
    }
    let normalized = normalize_state(state.clone());
    let json = serde_json::to_string_pretty(&normalized)
        .map_err(|e| format!("序列化 state.json 失败: {e}"))?;
    let seq = TMP_SEQ.fetch_add(1, Ordering::Relaxed);
    let pid = std::process::id();
    let file_name = path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("state.json");
    let tmp = path.with_file_name(format!(".{file_name}.{pid}.{seq}.tmp"));
    fs::write(&tmp, format!("{json}\n")).map_err(|e| format!("写入临时状态文件失败: {e}"))?;
    replace_file_atomic(&tmp, path)
}

/// 从磁盘加载 state.json；若不存在或损坏则返回默认值
pub fn load_state() -> PluginState {
    load_state_from(&paths::state_json_path())
}

pub fn load_state_from(path: &Path) -> PluginState {
    let _guard = state_io_lock().lock().unwrap_or_else(|e| e.into_inner());
    load_state_from_unlocked(path)
}

/// 原子保存 state.json（先写唯一临时文件再原子覆盖替换，杜绝文件消失空窗）
pub fn save_state(state: &PluginState) -> Result<(), String> {
    save_state_to(&paths::state_json_path(), state)
}

pub fn save_state_to(path: &Path, state: &PluginState) -> Result<(), String> {
    let _guard = state_io_lock().lock().unwrap_or_else(|e| e.into_inner());
    save_state_to_unlocked(path, state)
}

/// 进程内串行化读-改-写事务，防止多线程并发写入导致配置相互覆盖
pub fn update_state<F>(mutator: F) -> Result<PluginState, String>
where
    F: FnOnce(&mut PluginState),
{
    update_state_at(&paths::state_json_path(), mutator)
}

pub fn update_state_at<F>(path: &Path, mutator: F) -> Result<PluginState, String>
where
    F: FnOnce(&mut PluginState),
{
    let _guard = state_io_lock().lock().unwrap_or_else(|e| e.into_inner());
    let mut st = load_state_from_unlocked(path);
    mutator(&mut st);
    let normalized = normalize_state(st);
    save_state_to_unlocked(path, &normalized)?;
    Ok(normalized)
}
