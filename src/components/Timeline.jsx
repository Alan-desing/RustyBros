function formatTime(value) {
  const total = Math.max(0, Math.floor(value || 0));
  const minutes = Math.floor(total / 60).toString().padStart(2, '0');
  const seconds = (total % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export default function Timeline({ duration, start, end, playhead, onStartChange, onEndChange, disabled }) {
  const total = Math.max(duration || 0, 0.1);
  const safeStart = Math.min(start, Math.max(0, total - 0.1));
  const safeEnd = Math.max(end, safeStart + 0.1);
  const left = `${(safeStart / total) * 100}%`;
  const right = `${100 - (safeEnd / total) * 100}%`;
  const progress = `${(Math.min(playhead || 0, total) / total) * 100}%`;

  return (
    <section className="panel timeline-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">EDICIÓN</span>
          <h3>Timeline</h3>
        </div>
        <div className="time-pair"><span>IN {formatTime(start)}</span><span>OUT {formatTime(end)}</span></div>
      </div>
      <div className="timeline-track-wrap">
        <div className="timeline-track">
          <div className="timeline-selection" style={{ left, right }} />
          <div className="timeline-playhead" style={{ left: progress }} />
        </div>
        <div className="timeline-handles">
          <label className="range-label">Inicio
            <input type="range" min="0" max={total} step="0.1" value={safeStart} disabled={disabled} onChange={(event) => onStartChange(Math.min(Number(event.target.value), safeEnd - 0.1))} />
          </label>
          <label className="range-label">Final
            <input type="range" min="0" max={total} step="0.1" value={safeEnd} disabled={disabled} onChange={(event) => onEndChange(Math.max(Number(event.target.value), safeStart + 0.1))} />
          </label>
        </div>
      </div>
      <div className="timeline-scale"><span>00:00</span><span>{formatTime(total / 2)}</span><span>{formatTime(total)}</span></div>
      <p className="muted small">Arrastrá los controles de inicio y final para definir el fragmento que se exportará.</p>
    </section>
  );
}
