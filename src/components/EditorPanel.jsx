function formatDuration(value) {
  const total = Math.max(0, Math.floor(value || 0));
  return `${Math.floor(total / 60).toString().padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`;
}

function formatSize(value) {
  if (!value) return '—';
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export default function EditorPanel({ videoSrc, fileName, metadata, onImport, onFileInput, fileInputRef, onMetadataLoaded, playhead, onPlayheadChange, desktop }) {
  return (
    <section className="panel editor-panel">
      <div className="section-heading editor-heading">
        <div><span className="eyebrow">VIDEO WORKSPACE</span><h2>Editor de video</h2></div>
        <div className="editor-actions">
          <span className={`runtime-chip ${desktop ? 'online' : 'preview'}`}>{desktop ? 'RUST ENGINE' : 'WEB PREVIEW'}</span>
          <button className="button button-secondary" onClick={onImport}>＋ Importar video</button>
          <input ref={fileInputRef} type="file" accept="video/mp4,video/quicktime,video/x-msvideo,video/x-matroska,video/webm" hidden onChange={onFileInput} />
        </div>
      </div>
      <div className={`video-stage ${videoSrc ? 'has-video' : ''}`}>
        {videoSrc ? (
          <video
            src={videoSrc}
            controls
            onLoadedMetadata={(event) => onMetadataLoaded?.({ duration: event.currentTarget.duration, width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })}
            onTimeUpdate={(event) => onPlayheadChange(event.currentTarget.currentTime)}
          />
        ) : (
          <div className="empty-video">
            <div className="play-mark">▶</div>
            <strong>Tu próximo proyecto empieza acá</strong>
            <span>Importá un video para visualizarlo y editarlo.</span>
            <button className="button button-primary" onClick={onImport}>Seleccionar archivo</button>
            <small>MP4 · MOV · AVI · MKV · WEBM</small>
          </div>
        )}
        <div className="stage-corner">PREVIEW / 01</div>
      </div>
      <div className="media-meta">
        <div className="media-name"><span className="media-dot" /><div><strong>{fileName || 'Sin video seleccionado'}</strong><small>{metadata?.format || 'Esperando archivo'}</small></div></div>
        <div className="meta-item"><small>DURACIÓN</small><strong>{formatDuration(metadata?.duration)}</strong></div>
        <div className="meta-item"><small>RESOLUCIÓN</small><strong>{metadata?.width ? `${metadata.width} × ${metadata.height}` : '—'}</strong></div>
        <div className="meta-item"><small>FPS</small><strong>{metadata?.frameRate ? `${metadata.frameRate.toFixed(0)} FPS` : '—'}</strong></div>
        <div className="meta-item"><small>TAMAÑO</small><strong>{formatSize(metadata?.sizeBytes)}</strong></div>
      </div>
    </section>
  );
}
