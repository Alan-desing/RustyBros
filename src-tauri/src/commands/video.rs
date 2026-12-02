use rayon::prelude::*;
use serde::Serialize;
use serde_json::Value;
use std::env;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::Emitter;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoMetadata {
    pub file_name: String,
    pub duration: f64,
    pub width: u32,
    pub height: u32,
    pub frame_rate: f64,
    pub format: String,
    pub size_bytes: u64,
}

fn executable_from_env(variable: &str, fallback: &str) -> PathBuf {
    env::var_os(variable)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(fallback))
}

fn parse_rate(value: Option<&Value>) -> f64 {
    let Some(text) = value.and_then(Value::as_str) else {
        return 0.0;
    };
    let Some((numerator, denominator)) = text.split_once('/') else {
        return text.parse::<f64>().unwrap_or(0.0);
    };
    let numerator = numerator.parse::<f64>().unwrap_or(0.0);
    let denominator = denominator.parse::<f64>().unwrap_or(1.0);
    if denominator == 0.0 { 0.0 } else { numerator / denominator }
}

fn probe(path: &str) -> Result<Value, String> {
    let output = Command::new(executable_from_env("FFPROBE_PATH", "ffprobe"))
        .args([
            "-v",
            "error",
            "-show_entries",
            "format=duration,format_name,size:stream=codec_type,width,height,r_frame_rate,duration",
            "-of",
            "json",
            path,
        ])
        .output()
        .map_err(|error| format!("No se pudo ejecutar FFprobe: {error}"))?;

    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr);
        return Err(format!("FFprobe no pudo leer el archivo: {}", detail.trim()));
    }

    serde_json::from_slice::<Value>(&output.stdout)
        .map_err(|error| format!("La respuesta de FFprobe no es válida: {error}"))
}

fn metadata_from_probe(path: &str, data: &Value) -> Result<VideoMetadata, String> {
    let streams = data
        .get("streams")
        .and_then(Value::as_array)
        .ok_or_else(|| "El archivo no contiene una pista de video reconocible".to_string())?;
    let stream = streams
        .iter()
        .find(|item| item.get("codec_type").and_then(Value::as_str) == Some("video"))
        .ok_or_else(|| "No se encontró una pista de video".to_string())?;
    let format = data.get("format");
    let stream_duration = stream.get("duration").and_then(Value::as_str).and_then(|v| v.parse().ok());
    let duration = format
        .and_then(|value| value.get("duration"))
        .and_then(Value::as_str)
        .and_then(|value| value.parse::<f64>().ok())
        .or(stream_duration)
        .unwrap_or(0.0);
    let file_name = Path::new(path)
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("video")
        .to_string();
    let size_bytes = format
        .and_then(|value| value.get("size"))
        .and_then(Value::as_str)
        .and_then(|value| value.parse::<u64>().ok())
        .unwrap_or(0);

    Ok(VideoMetadata {
        file_name,
        duration,
        width: stream.get("width").and_then(Value::as_u64).unwrap_or(0) as u32,
        height: stream.get("height").and_then(Value::as_u64).unwrap_or(0) as u32,
        frame_rate: parse_rate(stream.get("r_frame_rate")),
        format: format
            .and_then(|value| value.get("format_name"))
            .and_then(Value::as_str)
            .unwrap_or("desconocido")
            .to_string(),
        size_bytes,
    })
}

#[tauri::command]
pub fn get_video_metadata(path: String) -> Result<VideoMetadata, String> {
    if !Path::new(&path).is_file() {
        return Err("El archivo seleccionado no existe".to_string());
    }
    let data = probe(&path)?;
    metadata_from_probe(&path, &data)
}

fn filter_for(effect: &str) -> Result<&'static str, String> {
    match effect {
        "grayscale" => Ok("hue=s=0"),
        "sepia" => Ok("colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131"),
        "blur" => Ok("boxblur=5:1"),
        "sharpen" => Ok("unsharp=5:5:1.0:5:5:0.0"),
        "pixelate" => Ok("scale=iw/16:ih/16:flags=neighbor,scale=iw*16:ih*16:flags=neighbor"),
        "glitch" => Ok("rgbashift=rh=8:rv=-2:gh=-8:gv=2:bh=4:bv=0"),
        _ => Err("Efecto desconocido".to_string()),
    }
}

fn output_for_effect(input: &str, effect: &str) -> Result<PathBuf, String> {
    let source = Path::new(input);
    let stem = source
        .file_stem()
        .and_then(|value| value.to_str())
        .unwrap_or("rustybros-video");
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|error| error.to_string())?
        .as_millis();
    let directory = env::temp_dir().join("RustyBros");
    std::fs::create_dir_all(&directory).map_err(|error| error.to_string())?;
    Ok(directory.join(format!("{stem}_{effect}_{timestamp}.mp4")))
}

fn process_effect(input: &str, effect: &str) -> Result<String, String> {
    if !Path::new(input).is_file() {
        return Err(format!("No se encontró el archivo de entrada: {input}"));
    }
    let filter = filter_for(effect)?;
    let output = output_for_effect(input, effect)?;
    let result = Command::new(executable_from_env("FFMPEG_PATH", "ffmpeg"))
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(input)
        .args(["-vf", filter, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "192k"])
        .arg(&output)
        .output()
        .map_err(|error| format!("No se pudo ejecutar FFmpeg: {error}"))?;

    if !result.status.success() {
        let detail = String::from_utf8_lossy(&result.stderr);
        return Err(format!("FFmpeg no pudo aplicar el efecto: {}", detail.trim()));
    }

    output
        .to_str()
        .map(str::to_string)
        .ok_or_else(|| "La ruta de salida no es válida".to_string())
}

#[tauri::command]
pub async fn apply_video_effect(
    app: tauri::AppHandle,
    input: String,
    effect: String,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let output = process_effect(&input, &effect)?;
        let _ = app.emit(
            "editor-reward",
            serde_json::json!({
                "kind": "effect",
                "points": 100,
                "coins": 1,
                "powerup": false
            }),
        );
        Ok(output)
    })
    .await
    .map_err(|error| format!("No se pudo completar el proceso: {error}"))?
}

#[tauri::command]
pub async fn batch_apply_effects(inputs: Vec<String>, effect: String) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        inputs
            .par_iter()
            .map(|path| process_effect(path, &effect))
            .collect::<Result<Vec<_>, _>>()
    })
    .await
    .map_err(|error| format!("No se pudo completar el procesamiento paralelo: {error}"))?
}
