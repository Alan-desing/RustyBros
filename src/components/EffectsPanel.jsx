const effects = [
  { id: 'grayscale', name: 'Grayscale', description: 'Escala de grises', icon: '◐' },
  { id: 'sepia', name: 'Sepia', description: 'Tono cálido vintage', icon: '◒' },
  { id: 'blur', name: 'Blur', description: 'Desenfoque', icon: '◌' },
  { id: 'sharpen', name: 'Sharpen', description: 'Aumentar nitidez', icon: '✧' },
  { id: 'pixelate', name: 'Pixelate', description: 'Estilo pixel art', icon: '▦' },
  { id: 'glitch', name: 'Glitch', description: 'Desplazamiento RGB', icon: '⌁' }
];

export default function EffectsPanel({ selected, onSelect, onApply, disabled, processing }) {
  return (
    <section className="panel effects-panel">
      <div className="section-heading">
        <div><span className="eyebrow">PROCESAMIENTO RUST</span><h3>Efectos</h3></div>
        <span className="count-pill">06</span>
      </div>
      <div className="effects-grid">
        {effects.map((effect) => (
          <button key={effect.id} className={`effect-card ${selected === effect.id ? 'selected' : ''}`} onClick={() => onSelect(effect.id)} disabled={disabled || processing}>
            <span className="effect-icon">{effect.icon}</span>
            <span className="effect-name">{effect.name}</span>
            <span className="effect-description">{effect.description}</span>
          </button>
        ))}
      </div>
      <button className="button button-primary button-wide" onClick={onApply} disabled={disabled || processing}>
        {processing ? 'Procesando…' : `Aplicar ${effects.find((effect) => effect.id === selected)?.name || 'efecto'}`}
      </button>
      <p className="muted small">El procesamiento se ejecuta en Rust mediante FFmpeg.</p>
    </section>
  );
}
