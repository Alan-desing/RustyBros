use serde::{Deserialize, Serialize};
use std::env;
use std::io::{BufRead, BufReader, Read};
use std::path::Path;
use std::process::{Command, Stdio};
use std::thread;
use tauri::Emitter;

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportSettings {
    pub start_seconds: f64,
    pub end_seconds: f64,
    pub quality: u8,
    pub resolution: String,
    pub fps: u8,
    pub format: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub output: String,
    pub duration: f64,
    pub format: String,
}

fn ffmpeg_path() -> std::path::PathBuf {
    env::var_os("FFMPEG_PATH")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| "ffmpeg".into())
}

fn resolution_filter(resolution: &str) -> Result<Option<String>, String> {
    match resolution {
        "original" => Ok(None),
        "1080p" => Ok(Some("scale=-2:1080".to_string())),
        "720p" => Ok(Some("scale=-2:720".to_string())),
        "480p" => Ok(Some("scale=-2:480".to_string())),
        _ => Err("La resolución seleccionada no es válida".to_string()),
    }
}

fn progress_time(value: &str) -> Option<f64> {
    let parts: Vec<&str> = value.split(':').collect();
    if parts.len() != 3 {
        return None;
    }
    let hours = parts[0].parse::<f64>().ok()?;
    let minutes = parts[1].parse::<f64>().ok()?;
    let seconds = parts[2].parse::<f64>().ok()?;
    Some(hours * 3600.0 + minutes * 60.0 + seconds)
}

fn export_inner(
    app: &tauri::AppHandle,
    input: &str,
    output: &str,
    settings: &ExportSettings,
) -> Result<ExportResult, String> {
    if !Path::new(input).is_file() {
        return Err("El video de entrada no existe".to_string());
    }
    if !matches!(settings.format.as_str(), "mp4" | "webm" | "gif") {
        return Err("El formato de exportación no es compatible".to_string());
    }
    if settings.start_seconds < 0.0 || settings.end_seconds <= settings.start_seconds {
        return Err("El punto de inicio y el punto final del recorte no son válidos".to_string());
    }
    if Path::new(output).extension().and_then(|value| value.to_str()) != Some(settings.format.as_str()) {
        return Err("La extensión del archivo de salida no coincide con el formato elegido".to_string());
    }

    let duration = settings.end_seconds - settings.start_seconds;
    let quality = settings.quality.clamp(1, 100);
    let fps = settings.fps.clamp(10, 60);
    let width_filter = resolution_filter(&settings.resolution)?;
    let crf = ((100.0 - quality as f64) * 0.45).round().clamp(0.0, 45.0) as u8;
    let mut filters = Vec::new();

    if settings.format == "gif" {
        filters.push(format!("fps={fps}"));
        filters.push("scale=640:-1:flags=lanczos".to_string());
    } else {
        if let Some(filter) = width_filter {
            filters.push(filter);
        }
        filters.push(format!("fps={fps}"));
    }

    let filter_chain = filters.join(",");
    let mut command = Command::new(ffmpeg_path());
    command
        .args(["-hide_banner", "-y", "-ss"])
        .arg(format!("{:.3}", settings.start_seconds))
        .arg("-i")
        .arg(input)
        .arg("-t")
        .arg(format!("{duration:.3}"))
        .args(["-vf", &filter_chain]);

    match settings.format.as_str() {
        "mp4" => {
            command.args(["-c:v", "libx264", "-preset", "veryfast", "-crf"]);
            command.arg(crf.to_string()).args(["-c:a", "aac", "-b:a", "192k"]);
        }
        "webm" => {
            command.args(["-c:v", "libvpx-vp9", "-deadline", "realtime", "-crf"]);
            command.arg(crf.to_string()).args(["-b:v", "0", "-c:a", "libopus"]);
        }
        "gif" => {
            command.args(["-an", "-loop", "0"]);
        }
        _ => return Err("Formato no soportado".to_string()),
    }

    command
        .args(["-progress", "pipe:1", "-nostats"])
        .arg(output)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = command
        .spawn()
        .map_err(|error| format!("No se pudo iniciar FFmpeg: {error}"))?;
    let stdout = child.stdout.take().ok_or_else(|| "No se pudo leer el progreso de FFmpeg".to_string())?;
    let stderr = child.stderr.take().ok_or_else(|| "No se pudo leer la salida de FFmpeg".to_string())?;
    let stderr_thread = thread::spawn(move || {
        let mut detail = String::new();
        let mut reader = BufReader::new(stderr);
        let _ = reader.read_to_string(&mut detail);
        detail
    });

    let reader = BufReader::new(stdout);
    for line in reader.lines() {
        let line = line.map_err(|error| format!("Error leyendo el progreso: {error}"))?;
        if let Some(value) = line.strip_prefix("out_time=") {
            if let Some(elapsed) = progress_time(value) {
                let percent = ((elapsed / duration) * 100.0).clamp(0.0, 99.0) as u8;
                let _ = app.emit(
                    "video-progress",
                    serde_json::json!({
                        "percent": percent,
                        "elapsed": elapsed,
                        "duration": duration
                    }),
                );
            }
        }
        if line == "progress=end" {
            let _ = app.emit(
                "video-progress",
                serde_json::json!({ "percent": 100, "elapsed": duration, "duration": duration }),
            );
        }
    }

    let status = child.wait().map_err(|error| error.to_string())?;
    let detail = stderr_thread.join().unwrap_or_default();
    if !status.success() {
        return Err(format!("La exportación falló: {}", detail.trim()));
    }

    let result = ExportResult {
        output: output.to_string(),
        duration,
        format: settings.format.clone(),
    };
    let _ = app.emit("video-exported", &result);
    let _ = app.emit(
        "editor-reward",
        serde_json::json!({
            "kind": "export",
            "points": 300,
            "coins": 3,
            "powerup": true
        }),
    );
    Ok(result)
}

#[tauri::command]
pub async fn export_video(
    app: tauri::AppHandle,
    input: String,
    output: String,
    settings: ExportSettings,
) -> Result<ExportResult, String> {
    tauri::async_runtime::spawn_blocking(move || export_inner(&app, &input, &output, &settings))
        .await
        .map_err(|error| format!("No se pudo completar la exportación: {error}"))?
}
