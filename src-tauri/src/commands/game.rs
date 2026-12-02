use crate::game_state::{GameState, GameStateStore};
use tauri::{AppHandle, Emitter, State};

#[tauri::command]
pub fn get_game_state(state: State<'_, GameStateStore>) -> Result<GameState, String> {
    state
        .0
        .lock()
        .map(|current| current.clone())
        .map_err(|_| "No se pudo acceder al estado compartido del juego".to_string())
}

#[tauri::command]
pub fn update_game_state(
    app: AppHandle,
    state: State<'_, GameStateStore>,
    new_state: GameState,
) -> Result<GameState, String> {
    let mut current = state
        .0
        .lock()
        .map_err(|_| "No se pudo actualizar el estado compartido".to_string())?;
    *current = new_state;
    let updated = current.clone();
    drop(current);
    let _ = app.emit("game-progress", &updated);
    Ok(updated)
}

#[tauri::command]
pub fn reset_game_state(
    app: AppHandle,
    state: State<'_, GameStateStore>,
) -> Result<GameState, String> {
    let mut current = state
        .0
        .lock()
        .map_err(|_| "No se pudo reiniciar el estado compartido".to_string())?;
    *current = GameState::default();
    let updated = current.clone();
    drop(current);
    let _ = app.emit("game-progress", &updated);
    Ok(updated)
}
