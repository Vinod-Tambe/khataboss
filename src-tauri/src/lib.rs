mod backend_launcher;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![backend_launcher::ping_backend_health])
    .setup(|app| {
      app.handle().plugin(
        tauri_plugin_log::Builder::default()
          .level(log::LevelFilter::Info)
          .build(),
      )?;

      let ready = backend_launcher::start_backend_server(app);

      if let Some(window) = app.get_webview_window("main") {
        if ready {
          let _ = window.show();
        }
      }

      Ok(())
    })
    .build(tauri::generate_context!())
    .expect("error while running tauri application")
    .run(|app_handle, event| {
      backend_launcher::on_run_event(app_handle, &event);
    });
}
