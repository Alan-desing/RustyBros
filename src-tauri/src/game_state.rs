use serde::{Deserialize, Serialize};
use std::sync::Mutex;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameState {
    pub score: u32,
    pub level: u8,
    pub lives: u8,
    pub coins: u32,
    pub elapsed_seconds: u32,
    pub completed_levels: Vec<u8>,
    pub powerups: u32,
}

impl Default for GameState {
    fn default() -> Self {
        Self {
            score: 0,
            level: 1,
            lives: 3,
            coins: 0,
            elapsed_seconds: 0,
            completed_levels: Vec::new(),
            powerups: 0,
        }
    }
}

#[derive(Default)]
pub struct GameStateStore(pub Mutex<GameState>);
