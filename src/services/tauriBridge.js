import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { open, save } from '@tauri-apps/plugin-dialog';

export function isDesktopApp() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export function localVideoSource(path) {
  return isDesktopApp() ? convertFileSrc(path) : path;
}

export async function selectVideo() {
  if (!isDesktopApp()) return null;
  return open({
    multiple: false,
    directory: false,
    filters: [{ name: 'Videos', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] }]
  });
}

export async function selectExportPath(format) {
  if (!isDesktopApp()) return null;
  return save({
    defaultPath: `RustyBros-export.${format}`,
    filters: [{ name: format.toUpperCase(), extensions: [format] }]
  });
}

export { invoke, listen };
