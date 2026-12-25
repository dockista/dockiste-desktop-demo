#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // The dockista plugin is all it takes. Your own commands and other Tauri plugins go next to it,
    // like this one: it remembers where the main window was. The other windows are in the layout.
    let window_state = tauri_plugin_window_state::Builder::new().with_filter(|label| label == "main").build();
    tauri::Builder::default()
        .plugin(tauri_plugin_dockista::Builder::new().build())
        .plugin(window_state)
        .setup(|app| Ok(tauri_plugin_dockista::open_windows(app.handle())?))
        .run(tauri::generate_context!())
        .expect("The trading desk failed to start");
}
