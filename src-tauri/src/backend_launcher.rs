use log::{error, info, warn};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{App, Manager, RunEvent};

const DEFAULT_BACKEND_PORT: u16 = 9000;
const BACKEND_START_TIMEOUT_SECS: u64 = 90;

pub struct BackendProcess(pub Mutex<Option<Child>>);

fn path_has_index_js(dir: &Path) -> bool {
  dir.join("index.js").is_file()
}

fn push_unique(paths: &mut Vec<PathBuf>, path: PathBuf) {
  if paths.iter().any(|p| p == &path) {
    return;
  }
  paths.push(path);
}

fn candidate_backend_dirs(app: &App) -> Vec<PathBuf> {
  let mut dirs = Vec::new();

  if let Ok(resource) = app.path().resource_dir() {
    push_unique(&mut dirs, resource.join("backend"));
    push_unique(&mut dirs, resource.join("Backend"));
  }

  if let Ok(exe_dir) = app.path().executable_dir() {
    push_unique(&mut dirs, exe_dir.join("backend"));
    push_unique(&mut dirs, exe_dir.join("Backend"));
    push_unique(&mut dirs, exe_dir.join("resources").join("backend"));
    push_unique(&mut dirs, exe_dir.join("_up_").join("backend"));
    push_unique(&mut dirs, exe_dir.join("..").join("backend"));
    push_unique(&mut dirs, exe_dir.join("..").join("Backend"));
    push_unique(
      &mut dirs,
      exe_dir.join("..").join("resources").join("backend"),
    );
  }

  if let Ok(exe) = std::env::current_exe() {
    let mut walk = exe.parent();
    for _ in 0..6 {
      if let Some(dir) = walk {
        push_unique(&mut dirs, dir.join("backend"));
        push_unique(&mut dirs, dir.join("Backend"));
        push_unique(&mut dirs, dir.join("resources").join("backend"));
        push_unique(
          &mut dirs,
          dir.join("bundle-resources").join("backend"),
        );
        walk = dir.parent();
      } else {
        break;
      }
    }
  }

  if let Ok(cwd) = std::env::current_dir() {
    push_unique(&mut dirs, cwd.join("backend"));
    push_unique(&mut dirs, cwd.join("Backend"));
    push_unique(&mut dirs, cwd.join("..").join("..").join("Backend"));
    push_unique(
      &mut dirs,
      cwd.join("src-tauri").join("bundle-resources").join("backend"),
    );
  }

  dirs
}

fn resolve_backend_dir(app: &App) -> Option<PathBuf> {
  for dir in candidate_backend_dirs(app) {
    if !path_has_index_js(&dir) {
      continue;
    }
    if let Ok(canonical) = dir.canonicalize() {
      if path_has_index_js(&canonical) {
        info!("Using backend directory: {}", canonical.display());
        return Some(canonical);
      }
    }
    info!("Using backend directory: {}", dir.display());
    return Some(dir);
  }
  None
}

fn candidate_node_executables(app: &App) -> Vec<PathBuf> {
  let mut paths = Vec::new();

  if let Ok(resource) = app.path().resource_dir() {
    push_unique(
      &mut paths,
      resource.join("node").join("win-x64").join("node.exe"),
    );
    push_unique(&mut paths, resource.join("node").join("node.exe"));
  }

  if let Ok(exe_dir) = app.path().executable_dir() {
    push_unique(
      &mut paths,
      exe_dir.join("node").join("win-x64").join("node.exe"),
    );
    push_unique(
      &mut paths,
      exe_dir
        .join("resources")
        .join("node")
        .join("win-x64")
        .join("node.exe"),
    );
  }

  if let Ok(exe) = std::env::current_exe() {
    if let Some(parent) = exe.parent() {
      push_unique(
        &mut paths,
        parent
          .join("bundle-resources")
          .join("node")
          .join("win-x64")
          .join("node.exe"),
      );
    }
  }

  paths
}

fn resolve_node_executable(app: &App) -> Option<PathBuf> {
  for path in candidate_node_executables(app) {
    if path.is_file() {
      info!("Using bundled Node: {}", path.display());
      return Some(path);
    }
  }

  for name in ["node.exe", "node"] {
    if Command::new(name)
      .arg("--version")
      .stdout(Stdio::null())
      .stderr(Stdio::null())
      .status()
      .map(|s| s.success())
      .unwrap_or(false)
    {
      warn!("Using Node from system PATH ({name}). Ship bundled Node for customers.");
      return Some(PathBuf::from(name));
    }
  }

  None
}

fn backend_log_path() -> Option<PathBuf> {
  if let Ok(local) = std::env::var("LOCALAPPDATA") {
    let dir = PathBuf::from(local).join("Khataboss");
    let _ = std::fs::create_dir_all(&dir);
    return Some(dir.join("backend-startup.log"));
  }
  None
}

fn append_log_line(line: &str) {
  if let Some(path) = backend_log_path() {
    if let Ok(mut file) = std::fs::OpenOptions::new()
      .create(true)
      .append(true)
      .open(path)
    {
      let _ = writeln!(file, "{line}");
    }
  }
}

fn log_child_output(mut child: Child) -> Child {
  if let Some(stderr) = child.stderr.take() {
    thread::spawn(move || {
      let mut buf = String::new();
      let mut reader = stderr;
      let _ = reader.read_to_string(&mut buf);
      if !buf.trim().is_empty() {
        append_log_line(&buf);
        error!("Backend stderr: {buf}");
      }
    });
  }
  if let Some(stdout) = child.stdout.take() {
    thread::spawn(move || {
      let mut buf = String::new();
      let mut reader = stdout;
      let _ = reader.read_to_string(&mut buf);
      if !buf.trim().is_empty() {
        append_log_line(&buf);
        info!("Backend stdout: {buf}");
      }
    });
  }
  child
}

fn port_is_listening(port: u16) -> bool {
  let addr = format!("127.0.0.1:{port}");
  TcpStream::connect_timeout(
    &addr.parse().expect("valid localhost addr"),
    Duration::from_millis(400),
  )
  .is_ok()
}

fn backend_port() -> u16 {
  std::env::var("APP_PORT")
    .ok()
    .and_then(|p| p.parse::<u16>().ok())
    .unwrap_or(DEFAULT_BACKEND_PORT)
}

fn fetch_backend_health_once(port: u16) -> bool {
  let url = format!("http://127.0.0.1:{port}/health");
  match ureq::get(&url).timeout(Duration::from_secs(3)).call() {
    Ok(resp) if resp.status() == 200 => resp
      .into_json::<serde_json::Value>()
      .ok()
      .and_then(|body| body.get("status").and_then(|v| v.as_bool()))
      .unwrap_or(true),
    _ => false,
  }
}

fn wait_for_backend_health(port: u16, timeout_secs: u64) -> bool {
  let deadline = Instant::now() + Duration::from_secs(timeout_secs);
  while Instant::now() < deadline {
    if fetch_backend_health_once(port) {
      return true;
    }
    thread::sleep(Duration::from_millis(500));
  }
  false
}

/// Called from the webview when `fetch()` to localhost is blocked (Tauri CSP / mixed content).
#[tauri::command]
pub fn ping_backend_health() -> bool {
  fetch_backend_health_once(backend_port())
}

fn wait_for_backend_port(port: u16, timeout_secs: u64) -> bool {
  let addr = format!("127.0.0.1:{port}");
  let deadline = Instant::now() + Duration::from_secs(timeout_secs);
  while Instant::now() < deadline {
    if TcpStream::connect_timeout(
      &addr.parse().expect("valid localhost addr"),
      Duration::from_millis(400),
    )
    .is_ok()
    {
      return true;
    }
    thread::sleep(Duration::from_millis(500));
  }
  false
}

#[cfg(windows)]
fn show_startup_error(message: &str) {
  use std::ffi::OsStr;
  use std::os::windows::ffi::OsStrExt;
  use std::ptr;

  let text: Vec<u16> = OsStr::new(message)
    .encode_wide()
    .chain(std::iter::once(0))
    .collect();
  let title: Vec<u16> = OsStr::new("Khataboss")
    .encode_wide()
    .chain(std::iter::once(0))
    .collect();

  unsafe {
    windows_sys::Win32::UI::WindowsAndMessaging::MessageBoxW(
      ptr::null_mut(),
      text.as_ptr(),
      title.as_ptr(),
      windows_sys::Win32::UI::WindowsAndMessaging::MB_OK
        | windows_sys::Win32::UI::WindowsAndMessaging::MB_ICONERROR,
    );
  }
}

#[cfg(not(windows))]
fn show_startup_error(message: &str) {
  error!("{message}");
}

fn spawn_backend(app: &App) -> Result<Child, String> {
  let backend_dir = resolve_backend_dir(app).ok_or_else(|| {
    "Backend folder not found.\n\nRebuild the app with: npm run tauri:build\n(after npm run prepare:desktop)."
      .to_string()
  })?;

  let node = resolve_node_executable(app).ok_or_else(|| {
    let log_hint = backend_log_path()
      .map(|p| format!("\n\nLog: {}", p.display()))
      .unwrap_or_default();
    format!(
      "Node.js was not found.{log_hint}\n\nSet NODE_PORTABLE_DIR when building the installer, or install Node.js on this PC."
    )
  })?;

  let port = std::env::var("APP_PORT")
    .ok()
    .and_then(|p| p.parse::<u16>().ok())
    .unwrap_or(DEFAULT_BACKEND_PORT);

  let mut cmd = Command::new(&node);
  cmd.arg("index.js");
  cmd.current_dir(&backend_dir);
  cmd.env("APP_HOST", "127.0.0.1");
  cmd.env("APP_PORT", port.to_string());
  cmd.stdout(Stdio::piped());
  cmd.stderr(Stdio::piped());

  #[cfg(windows)]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    cmd.creation_flags(CREATE_NO_WINDOW);
  }

  cmd.spawn()
    .map_err(|e| format!("Failed to start backend: {e}"))
}

pub fn start_backend_server(app: &App) -> bool {
  append_log_line("--- Khataboss startup ---");

  let port = std::env::var("APP_PORT")
    .ok()
    .and_then(|p| p.parse::<u16>().ok())
    .unwrap_or(DEFAULT_BACKEND_PORT);

  if port_is_listening(port) {
    if wait_for_backend_health(port, 15) {
      info!("Using existing backend on http://127.0.0.1:{port}/health");
      append_log_line(&format!("Attached to existing backend on port {port}"));
      return true;
    }
    let msg = format!(
      "Port {port} is already in use but health check failed.\n\nClose the other process or fix PostgreSQL, then try again."
    );
    append_log_line(&msg);
    show_startup_error(&msg);
    return false;
  }

  match spawn_backend(app) {
    Ok(child) => {
      let pid = child.id();
      info!("KhataBoss backend process started (pid {pid})");
      append_log_line(&format!("Backend pid {pid}"));

      let child = log_child_output(child);
      app.manage(BackendProcess(Mutex::new(Some(child))));

      if !wait_for_backend_port(port, BACKEND_START_TIMEOUT_SECS) {
        let log_hint = backend_log_path()
          .map(|p| format!("\n\nSee log: {}", p.display()))
          .unwrap_or_default();
        let msg = format!(
          "Backend did not open port {port} within {BACKEND_START_TIMEOUT_SECS} seconds.{log_hint}\n\nCheck PostgreSQL and Backend/.env."
        );
        append_log_line(&msg);
        show_startup_error(&msg);
        stop_backend_server(app.handle());
        return false;
      }

      if !wait_for_backend_health(port, BACKEND_START_TIMEOUT_SECS) {
        let log_hint = backend_log_path()
          .map(|p| format!("\n\nSee log: {}", p.display()))
          .unwrap_or_default();
        let msg = format!(
          "Backend health check failed (database may be down).{log_hint}\n\nEnsure PostgreSQL is running and credentials in .env are correct."
        );
        append_log_line(&msg);
        show_startup_error(&msg);
        stop_backend_server(app.handle());
        return false;
      }

      info!("Backend ready: http://127.0.0.1:{port}/health");
      append_log_line(&format!("Backend health OK on port {port}"));
      true
    }
    Err(err) => {
      append_log_line(&err);
      show_startup_error(&err);
      false
    }
  }
}

pub fn stop_backend_server(app_handle: &tauri::AppHandle) {
  if let Some(state) = app_handle.try_state::<BackendProcess>() {
    if let Ok(mut guard) = state.0.lock() {
      if let Some(mut child) = guard.take() {
        let _ = child.kill();
        info!("KhataBoss backend stopped");
      }
    }
  }
}

pub fn on_run_event(app_handle: &tauri::AppHandle, event: &RunEvent) {
  if matches!(event, RunEvent::Exit) {
    stop_backend_server(app_handle);
  }
}
