export default function ExportPanel({ settings, onChange, onExport, progress, processing, disabled }) {
  const update = (key, value) => onChange((current) => ({ ...current, [key]: value }));

  return (
    <section className="panel export-panel">
      <div className="section-heading">
        <div><span className="eyebrow">RENDER</span><h3>Exportar video</h3></div>
        <span className="format-pill">{settings.format.toUpperCase()}</span>
      </div>
      <div className="export-fields">
        <label>Formato
          <select value={settings.format} onChange={(event) => update('format', event.target.value)} disabled={processing}>
            <option value="mp4">MP4 · H.264</option>
            <option value="webm">WebM · VP9</option>
            <option value="gif">GIF animado</option>
          </select>
        </label>
        <label>Resolución
          <select value={settings.resolution} onChange={(event) => update('resolution', event.target.value)} disabled={processing || settings.format === 'gif'}>
            <option value="original">Original</option>
            <option value="1080p">1080p</option>
            <option value="720p">720p</option>
            <option value="480p">480p</option>
          </select>
        </label>
        <label>FPS
          <select value={settings.fps} onChange={(event) => update('fps', Number(event.target.value))} disabled={processing}>
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
        </label>
        <label className="quality-control">Calidad <strong>{settings.quality}%</strong>
          <input type="range" min="40" max="100" step="5" value={settings.quality} onChange={(event) => update('quality', Number(event.target.value))} disabled={processing} />
        </label>
      </div>
      {processing && (
        <div className="progress-block">
          <div className="progress-label"><span>Exportando</span><strong>{progress}%</strong></div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
        </div>
      )}
      <button className="button button-export button-wide" onClick={onExport} disabled={disabled || processing}>
        {processing ? 'Exportando…' : 'Exportar proyecto'} <span>↗</span>
      </button>
      <p className="muted small">La exportación permite elegir calidad, resolución y frecuencia de cuadros.</p>
    </section>
  );
}
