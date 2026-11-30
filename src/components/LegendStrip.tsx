interface LegendStripProps {
  onSelectCourse: (code: string) => void;
}

export function LegendStrip({ onSelectCourse }: LegendStripProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-light-surface-container-low border border-light-outline-variant rounded-[10px] px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
          Nivelación:
        </span>
        <button
          type="button"
          onClick={() => onSelectCourse('100000N011')}
          title="Ver Comprensión y Redacción de Textos I"
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-validated-container text-on-validated-container font-body text-body-sm hover:opacity-90 transition-opacity cursor-pointer"
        >
          <span className="font-mono text-mono-sm">100000X101</span>
          <span>Redacción · Convalidado</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectCourse('100000I0N2')}
          title="Ver Matemática I"
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-validated-container text-on-validated-container font-body text-body-sm hover:opacity-90 transition-opacity cursor-pointer"
        >
          <span className="font-mono text-mono-sm">100000X104</span>
          <span>Matemática Ing. · Convalidado</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 font-body text-body-sm text-light-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-[4px] border-2 border-light-primary bg-light-primary-container inline-block"
            aria-hidden="true"
          />
          Prerrequisito
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-[4px] border-2 border-success bg-success-container inline-block"
            aria-hidden="true"
          />
          Desbloquea
        </span>
        <span className="text-light-on-surface-variant">
          Haz clic en un curso para ver sus conexiones
        </span>
      </div>
    </div>
  );
}
