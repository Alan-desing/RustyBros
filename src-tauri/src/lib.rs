mod commands;
mod game_state;

use game_state::GameStateStore;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(GameStateStore::default())
        .invoke_handler(tauri::generate_handler![
            commands::video::get_video_metadata,
            commands::video::apply_video_effect,
            commands::video::batch_apply_effects,
            commands::export::export_video,
            commands::game::get_game_state,
            commands::game::update_game_state,
            commands::game::reset_game_state
        ])
        .run(tauri::generate_context!())
        .expect("No se pudo iniciar RustyBros");
}
