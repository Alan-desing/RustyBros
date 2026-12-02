import { useEffect, useRef, useState } from 'react';
import EditorPanel from './components/EditorPanel';
import Timeline from './components/Timeline';
import EffectsPanel from './components/EffectsPanel';
import ExportPanel from './components/ExportPanel';
import GameCanvas from './components/GameCanvas';
import { isDesktopApp, invoke, listen, localVideoSource, selectExportPath, selectVideo } from './services/tauriBridge';
import { connectSyncServer, publishSharedState } from './services/sync';

const DEFAULT_STATE = {
  score: 0,
  level: 1,
  lives: 3,
  coins: 0,
  elapsedSeconds: 0,
  completedLevels: [],
  powerups: 0
};

const DEFAULT_EXPORT = {
  format: 'mp4',
  resolution: 'original',
  fps: 30,
  quality: 85
};

function basename(path) {
  return path?.split(/[\\/]/).pop() || 'video';
}

function ensureExtension(path, format) {
  return path.toLowerCase().endsWith(`.${format}`) ? path : `${path}.${format}`;
}

function formatTime(value) {
  const total = Math.max(0, Math.floor(value || 0));
  return `${Math.floor(total / 60).toString().padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`;
}

export default function App() {
  const fileInputRef = useRef(null);
  const gameRef = useRef(null);
  const [videoPath, setVideoPath] = useState(null);
  const [videoSrc, setVideoSrc] = useState(null);
  const [fileName, setFileName] = useState('');
  const [metadata, setMetadata] = useState(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [playhead, setPlayhead] = useState(0);
  const [selectedEffect, setSelectedEffect] = useState('grayscale');
  const [exportSettings, setExportSettings] = useState(DEFAULT_EXPORT);
  const [exportProgress, setExportProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('Listo para crear');
  const [toast, setToast] = useState('');
  const [gameState, setGameState] = useState(DEFAULT_STATE);
  const [achievements, setAchievements] = useState([]);
  const [syncStatus, setSyncStatus] = useState('local');
  const desktop = isDesktopApp();
  const syncUrl = import.meta.env.VITE_SYNC_SERVER_URL || '';

  useEffect(() => {
    if (!desktop) return undefined;
    let unlisteners = [];
    let mounted = true;

    async function attachListeners() {
      const progressOff = await listen('video-progress', (event) => {
        setExportProgress(event.payload?.percent || 0);
      });
      const exportedOff = await listen('video-exported', (event) => {
        setStatus(`Exportación completada: ${basename(event.payload?.output)}`);
        setToast('Video exportado correctamente. ¡Ganaste una recompensa en el juego!');
      });
      const editorRewardOff = await listen('editor-reward', (event) => {
        gameRef.current?.events.emit('editor-reward', event.payload);
      });
      const stateOff = await listen('game-progress', (event) => {
        setGameState(event.payload);
      });
      if (mounted) unlisteners = [progressOff, exportedOff, editorRewardOff, stateOff];
      else [progressOff, exportedOff, editorRewardOff, stateOff].forEach((off) => off());
    }

    attachListeners().catch((error) => setStatus(`No se pudieron registrar los eventos: ${error}`));
    return () => {
      mounted = false;
      unlisteners.forEach((off) => off());
    };
  }, [desktop]);

  useEffect(() => connectSyncServer(syncUrl, (state) => setGameState((current) => ({ ...current, ...state })), setSyncStatus), [syncUrl]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function importVideo() {
    if (desktop) {
      try {
        const path = await selectVideo();
        if (!path) return;
        setStatus('Leyendo metadatos…');
        const data = await invoke('get_video_metadata', { path });
        setVideoPath(path);
        setVideoSrc(localVideoSource(path));
        setFileName(data.fileName || basename(path));
        setMetadata(data);
        setTrimStart(0);
        setTrimEnd(data.duration || 0);
        setPlayhead(0);
        setStatus('Video importado');
        setToast('Video cargado y metadatos obtenidos con FFprobe.');
      } catch (error) {
        setStatus('No se pudo importar el video');
        setToast(String(error));
      }
      return;
    }
    fileInputRef.current?.click();
  }

  function handleBrowserFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (videoSrc?.startsWith('blob:')) URL.revokeObjectURL(videoSrc);
    const url = URL.createObjectURL(file);
    setVideoPath(null);
    setVideoSrc(url);
    setFileName(file.name);
    setMetadata({ format: file.type || 'video', duration: 0, width: 0, height: 0, frameRate: 0, sizeBytes: file.size });
    setTrimStart(0);
    setTrimEnd(0);
    setPlayhead(0);
    setStatus('Video cargado en modo de vista previa');
  }

  function handleBrowserMetadata(data) {
    if (desktop || !videoSrc) return;
    setMetadata((current) => ({
      ...current,
      duration: data.duration || 0,
      width: data.width || 0,
      height: data.height || 0
    }));
    setTrimEnd(data.duration || 0);
  }

  async function applyEffect() {
    if (!desktop || !videoPath) {
      setToast('Abrí RustyBros con Tauri e importá un video para procesar efectos con Rust.');
      return;
    }
    try {
      setProcessing(true);
      setStatus(`Aplicando ${selectedEffect} con Rust…`);
      const output = await invoke('apply_video_effect', { input: videoPath, effect: selectedEffect });
      const data = await invoke('get_video_metadata', { path: output });
      setVideoPath(output);
      setVideoSrc(localVideoSource(output));
      setFileName(basename(output));
      setMetadata(data);
      setTrimStart(0);
      setTrimEnd(data.duration || 0);
      setPlayhead(0);
      setStatus(`Efecto ${selectedEffect} aplicado`);
      setToast('Efecto aplicado en Rust. El juego recibió una recompensa.');
    } catch (error) {
      setStatus('No se pudo aplicar el efecto');
      setToast(String(error));
    } finally {
      setProcessing(false);
    }
  }

  async function exportVideo() {
    if (!desktop || !videoPath) {
      setToast('Para exportar, ejecutá la aplicación de escritorio con Tauri e importá un video.');
      return;
    }
    const duration = metadata?.duration || 0;
    const safeEnd = Math.min(trimEnd || duration, duration);
    if (safeEnd <= trimStart) {
      setToast('El recorte necesita un punto final posterior al inicio.');
      return;
    }

    try {
      const selectedPath = await selectExportPath(exportSettings.format);
      if (!selectedPath) return;
      const output = ensureExtension(selectedPath, exportSettings.format);
      setProcessing(true);
      setExportProgress(0);
      setStatus('Preparando exportación…');
      const result = await invoke('export_video', {
        input: videoPath,
        output,
        settings: {
          startSeconds: trimStart,
          endSeconds: safeEnd,
          quality: exportSettings.quality,
          resolution: exportSettings.resolution,
          fps: exportSettings.fps,
          format: exportSettings.format
        }
      });
      setExportProgress(100);
      setStatus(`Exportado: ${basename(result.output)}`);
      setToast('Exportación finalizada. Se sumaron puntos, monedas y un power-up.');
    } catch (error) {
      setStatus('La exportación no pudo completarse');
      setToast(String(error));
    } finally {
      setProcessing(false);
    }
  }

  function handleGameProgress(state) {
    setGameState(state);
    if (syncUrl) publishSharedState(syncUrl, state).catch(() => setSyncStatus('disconnected'));
  }

  function handleAchievement(achievement) {
    setAchievements((current) => [achievement, ...current].slice(0, 4));
    setToast(`Logro desbloqueado: ${achievement.title}`);
  }

  async function resetGame() {
    try {
      if (desktop) {
        const state = await invoke('reset_game_state');
        setGameState(state);
      } else {
        localStorage.removeItem('rustybros-game-state');
        setGameState(DEFAULT_STATE);
      }
      setToast('Progreso reiniciado.');
      gameRef.current?.scene.start('Level1', { state: DEFAULT_STATE });
    } catch (error) {
      setToast(String(error));
    }
  }

  const hasNativeVideo = desktop && Boolean(videoPath);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><span>R</span><i /></div>
          <div><strong>RUSTY<span>BROS</span></strong><small>CREATIVE STUDIO</small></div>
        </div>
        <div className="topbar-center"><span className="status-led" />{status}</div>
        <div className="topbar-right">
          <span className={`sync-chip ${syncStatus === 'connected' ? 'connected' : ''}`}><i />{syncStatus === 'connected' ? 'SYNC ONLINE' : syncStatus === 'disconnected' ? 'SYNC OFFLINE' : 'LOCAL SESSION'}</span>
          <span className="version-chip">V1.0.0</span>
        </div>
      </header>

      <main className="studio-layout">
        <div className="editor-workspace">
          <EditorPanel
            videoSrc={videoSrc}
            fileName={fileName}
            metadata={metadata}
            onImport={importVideo}
            onFileInput={handleBrowserFile}
            fileInputRef={fileInputRef}
            onMetadataLoaded={handleBrowserMetadata}
            playhead={playhead}
            onPlayheadChange={setPlayhead}
            desktop={desktop}
          />

          <Timeline
            duration={metadata?.duration || 0}
            start={trimStart}
            end={trimEnd || metadata?.duration || 0}
            playhead={playhead}
            onStartChange={setTrimStart}
            onEndChange={setTrimEnd}
            disabled={!metadata?.duration || processing}
          />

          <div className="tool-grid">
            <EffectsPanel
              selected={selectedEffect}
              onSelect={setSelectedEffect}
              onApply={applyEffect}
              disabled={!hasNativeVideo}
              processing={processing}
            />
            <ExportPanel
              settings={exportSettings}
              onChange={setExportSettings}
              onExport={exportVideo}
              progress={exportProgress}
              processing={processing}
              disabled={!hasNativeVideo}
            />
          </div>
        </div>

        <aside className="game-workspace">
          <GameCanvas onProgress={handleGameProgress} onAchievement={handleAchievement} onGameReady={(game) => { gameRef.current = game; }} />

          <section className="panel progress-panel">
            <div className="section-heading">
              <div><span className="eyebrow">SHARED GAME STATE</span><h3>Progreso y logros</h3></div>
              <button className="text-button" onClick={resetGame}>Reiniciar</button>
            </div>
            <div className="progress-stats">
              <div><small>SCORE</small><strong>{(gameState.score || 0).toLocaleString('es-AR')}</strong></div>
              <div><small>MONEDAS</small><strong>{gameState.coins || 0}</strong></div>
              <div><small>VIDAS</small><strong>{gameState.lives ?? 3}</strong></div>
              <div><small>NIVEL</small><strong>{gameState.level || 1}/3</strong></div>
            </div>
            <div className="achievement-list">
              {achievements.length ? achievements.map((item) => (
                <div className="achievement-item" key={`${item.id}-${item.title}`}><span>✦</span><div><strong>{item.title}</strong><small>{item.detail}</small></div></div>
              )) : <div className="empty-achievements"><span>◇</span>Los logros aparecen acá cuando avanzás por los niveles.</div>}
            </div>
            <div className="state-footer"><span>{'Mutex<GameState>'}</span><span>{(gameState.completedLevels || []).length} niveles completados</span></div>
          </section>
        </aside>
      </main>

      <footer className="app-footer">
        <span>RUSTYBROS STUDIO <b>·</b> EDIT + PLAY</span>
        <span>RUST / TAURI 2 <b>·</b> REACT <b>·</b> PHASER 3</span>
        <span>SESION {formatTime(gameState.elapsedSeconds || 0)}</span>
      </footer>

      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  );
}
