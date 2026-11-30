import { CalendarPlus, Eye, EyeOff, LayoutGrid, Network, RotateCcw, Search, Waypoints } from 'lucide-react';
import { FILTER_OPTIONS } from '../data/courses';
import type { AppPage, Course, FilterValue } from '../types/curriculum';

interface HeaderBarProps {
  courses: Course[];
  activePage: AppPage;
  onPageChange: (page: AppPage) => void;
  activeFilter: FilterValue;
  onFilterChange: (filter: FilterValue) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  showAllLines: boolean;
  onToggleLines: () => void;
  currentCycle: number;
  onCurrentCycleChange: (cycle: number) => void;
  hidePreviousCycles: boolean;
  onToggleHidePreviousCycles: () => void;
  hasCustomEdits: boolean;
  onResetStatuses: () => void;
}

export function HeaderBar({
  courses,
  activePage,
  onPageChange,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  showAllLines,
  onToggleLines,
  currentCycle,
  onCurrentCycleChange,
  hidePreviousCycles,
  onToggleHidePreviousCycles,
  hasCustomEdits,
  onResetStatuses,
}: HeaderBarProps) {
  const counts = {
    APROBADO: 0,
    'EN CURSO': 0,
    DESAPROBADO: 0,
    CONVALIDADO: 0,
    PENDIENTE: 0,
  };
  courses.forEach((c) => {
    counts[c.status] = (counts[c.status] || 0) + 1;
  });

  const completed = counts.APROBADO + counts.CONVALIDADO;
  const pct = Math.round((completed / courses.length) * 100);

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-5 py-4">
      <div className="max-w-[1680px] mx-auto flex flex-col gap-3">
        {/* Row 1: Title + Student Info + Progress Metrics */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Network className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                Malla Curricular — Ing. de Sistemas e Informática
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Universidad Tecnológica del Perú (UTP) · Plan SIST26P3A · Piero Rodrigo Suarez Chilca
              </p>
            </div>
          </div>

          {/* Progress Metrics */}
          <div className="flex flex-wrap items-center gap-2" id="metrics-bar">
            <article className="bg-light-surface-container-low border border-light-outline-variant rounded-[10px] px-3 py-2 flex items-center gap-3">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase">
                  Avance
                </p>
                <p className="font-headline text-headline-md text-light-primary tabular-nums">
                  {pct}%
                </p>
              </div>
              <div
                className="w-24 h-2 rounded-full bg-light-surface-container-highest overflow-hidden"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Porcentaje de avance curricular"
              >
                <div
                  className="h-full bg-light-primary rounded-full transition-all duration-150 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </article>

            <div className="flex flex-wrap items-center gap-1 bg-light-surface-container-low border border-light-outline-variant rounded-[10px] px-3 py-2">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-success-container bg-success-container px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap">
                <span>{completed}</span> Aprobados
              </span>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-in-progress-container bg-in-progress-container px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap">
                <span>{counts['EN CURSO']}</span> En curso
              </span>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-error-container bg-light-error-container px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap">
                <span>{counts.DESAPROBADO}</span> Desaprobados
              </span>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-pending-container bg-pending-container px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap">
                <span>{counts.PENDIENTE}</span> Pendientes
              </span>
            </div>
          </div>
        </div>

        {/* Page Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-2" aria-label="Navegación principal">
          <button
            type="button"
            aria-current={activePage === 'curriculum' ? 'page' : undefined}
            onClick={() => onPageChange('curriculum')}
            className={
              activePage === 'curriculum'
                ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-light-primary text-light-on-primary font-label text-label-lg transition-colors cursor-pointer'
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer'
            }
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            <span>Malla Curricular</span>
          </button>

          <button
            type="button"
            aria-current={activePage === 'planner' ? 'page' : undefined}
            onClick={() => onPageChange('planner')}
            className={
              activePage === 'planner'
                ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-light-primary text-light-on-primary font-label text-label-lg transition-colors cursor-pointer'
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer'
            }
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            <span>Bocetos de Ciclos</span>
          </button>
        </nav>

        {/* Row 2: Filters, Search & Connection Controls (Curriculum view only) */}
        {activePage === 'curriculum' && (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Status Filter Chips */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar por estado">
            {FILTER_OPTIONS.map((opt) => {
              const isSelected = activeFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onFilterChange(opt.value)}
                  className={
                    isSelected
                      ? 'inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
                      : 'inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg transition-colors duration-150 hover:bg-light-surface-container-low whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
                  }
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search + Cycle Visibility + Connection Mode + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-[16px] h-[16px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar curso o código..."
                aria-label="Buscar curso o código"
                className="pl-9 pr-3 py-1.5 w-56 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant">
              <label
                htmlFor="current-cycle-select"
                className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
              >
                Ciclo actual:
              </label>
              <select
                id="current-cycle-select"
                value={currentCycle}
                onChange={(e) => onCurrentCycleChange(Number(e.target.value))}
                aria-label="Seleccionar ciclo actual"
                className="bg-transparent font-label text-label-lg text-light-on-surface focus:outline-none cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                  <option key={c} value={c}>
                    Ciclo {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-pressed={hidePreviousCycles}
              onClick={onToggleHidePreviousCycles}
              title={
                hidePreviousCycles
                  ? `Mostrando desde Ciclo ${currentCycle} en adelante`
                  : `Ocultar ciclos anteriores al Ciclo ${currentCycle}`
              }
              className={
                hidePreviousCycles
                  ? 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-primary-container text-light-on-primary-container border border-light-primary/30 font-label text-label-lg transition-colors duration-150 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
                  : 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg transition-colors duration-150 hover:bg-light-surface-container-low whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
              }
            >
              {hidePreviousCycles ? (
                <EyeOff className="w-[16px] h-[16px]" aria-hidden="true" />
              ) : (
                <Eye className="w-[16px] h-[16px]" aria-hidden="true" />
              )}
              <span>
                {hidePreviousCycles ? `Desde Ciclo ${currentCycle}` : 'Ocultar anteriores'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={showAllLines}
              onClick={onToggleLines}
              className={
                showAllLines
                  ? 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-primary-container text-light-on-primary-container border border-light-primary/30 font-label text-label-lg transition-colors duration-150 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
                  : 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg transition-colors duration-150 hover:bg-light-surface-container-low whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary'
              }
            >
              <Waypoints className="w-[16px] h-[16px]" aria-hidden="true" />
              <span>{showAllLines ? 'Conexiones visibles' : 'Solo al seleccionar'}</span>
            </button>

            {hasCustomEdits && (
              <button
                type="button"
                onClick={onResetStatuses}
                title="Restablecer estados originales"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg transition-colors duration-150 hover:bg-light-surface-container-low hover:text-light-on-surface whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <RotateCcw className="w-[15px] h-[15px]" aria-hidden="true" />
                <span>Restablecer</span>
              </button>
            )}
          </div>
        </div>
        )}
      </div>
    </header>
  );
}
