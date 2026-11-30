import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { STATUS_META, normCode } from '../data/courses';
import type { Course, DraftCycle } from '../types/curriculum';

const DRAFT_CYCLES_STORAGE_KEY = 'utp_malla_sist26p3a_draft_cycles_v1';
const CREDIT_LIMIT_STORAGE_KEY = 'utp_malla_sist26p3a_credit_limit_v1';

const DEFAULT_CREDIT_LIMIT = 22;
const CREDIT_PRESETS = [18, 20, 22, 24, 26];

type CatalogFilter = 'AVAILABLE' | 'ALL' | 'PENDIENTE' | 'DESAPROBADO' | 'EN CURSO';

interface CyclePlannerPageProps {
  courses: Course[];
  courseMap: Map<string, Course>;
  onInspectCourse: (code: string) => void;
}

function createDefaultDrafts(): DraftCycle[] {
  return [{ id: 'draft-1', name: 'Boceto Ciclo 1', courseCodes: [] }];
}

function loadDraftCycles(): DraftCycle[] {
  try {
    const raw = window.localStorage.getItem(DRAFT_CYCLES_STORAGE_KEY);
    if (!raw) return createDefaultDrafts();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return createDefaultDrafts();
    const valid = parsed.filter(
      (item): item is DraftCycle =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Array.isArray(item.courseCodes)
    );
    return valid.length > 0 ? valid : createDefaultDrafts();
  } catch {
    return createDefaultDrafts();
  }
}

function loadCreditLimit(): number {
  try {
    const raw = window.localStorage.getItem(CREDIT_LIMIT_STORAGE_KEY);
    if (!raw) return DEFAULT_CREDIT_LIMIT;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_CREDIT_LIMIT;
  } catch {
    return DEFAULT_CREDIT_LIMIT;
  }
}

function parseCredits(credits: string): number {
  const value = parseFloat(credits);
  return Number.isFinite(value) ? value : 0;
}

function formatCredits(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function CyclePlannerPage({
  courses,
  courseMap,
  onInspectCourse,
}: CyclePlannerPageProps) {
  const [draftCycles, setDraftCycles] = useState<DraftCycle[]>(() => loadDraftCycles());
  const [creditLimit, setCreditLimit] = useState<number>(() => loadCreditLimit());
  const [activeDraftId, setActiveDraftId] = useState<string>(() => draftCycles[0]?.id || 'draft-1');
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('AVAILABLE');
  const [cycleFilter, setCycleFilter] = useState<number | 'ALL'>('ALL');

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_CYCLES_STORAGE_KEY, JSON.stringify(draftCycles));
    } catch {
      // Ignore storage errors
    }
  }, [draftCycles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CREDIT_LIMIT_STORAGE_KEY, String(creditLimit));
    } catch {
      // Ignore storage errors
    }
  }, [creditLimit]);

  useEffect(() => {
    if (!draftCycles.some((d) => d.id === activeDraftId) && draftCycles[0]) {
      setActiveDraftId(draftCycles[0].id);
    }
  }, [draftCycles, activeDraftId]);

  // Map each course code to the draft cycle(s) containing it
  const courseDraftIndexMap = useMemo(() => {
    const map = new Map<string, { draftIndex: number; draft: DraftCycle }[]>();
    draftCycles.forEach((draft, draftIndex) => {
      draft.courseCodes.forEach((code) => {
        const list = map.get(code) || [];
        list.push({ draftIndex, draft });
        map.set(code, list);
      });
    });
    return map;
  }, [draftCycles]);

  const activeDraft = draftCycles.find((d) => d.id === activeDraftId) || draftCycles[0];

  const getMissingPrereqs = (course: Course, targetDraftIndex: number): Course[] => {
    const missing: Course[] = [];
    course.prereqs.forEach((rawPrereq) => {
      const pCode = normCode(rawPrereq);
      const prereqCourse = courseMap.get(pCode);
      if (!prereqCourse) return;

      const isAlreadyPassed =
        prereqCourse.status === 'APROBADO' || prereqCourse.status === 'CONVALIDADO';
      if (isAlreadyPassed) return;

      // Also consider it satisfied if planned in an earlier draft cycle
      const plannedEntries = courseDraftIndexMap.get(pCode) || [];
      const plannedEarlier = plannedEntries.some((entry) => entry.draftIndex < targetDraftIndex);
      if (!plannedEarlier) {
        missing.push(prereqCourse);
      }
    });
    return missing;
  };

  const filteredCatalog = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      if (cycleFilter !== 'ALL' && course.cycle !== cycleFilter) return false;

      if (catalogFilter === 'AVAILABLE') {
        if (course.status === 'APROBADO' || course.status === 'CONVALIDADO') return false;
      } else if (catalogFilter !== 'ALL' && course.status !== catalogFilter) {
        return false;
      }

      if (query) {
        const matchesName = course.name.toLowerCase().includes(query);
        const matchesCode = course.code.toLowerCase().includes(query);
        if (!matchesName && !matchesCode) return false;
      }
      return true;
    });
  }, [courses, searchQuery, catalogFilter, cycleFilter]);

  const handleAddDraftCycle = () => {
    const nextNum = draftCycles.length + 1;
    const newDraft: DraftCycle = {
      id: `draft-${Date.now()}`,
      name: `Boceto Ciclo ${nextNum}`,
      courseCodes: [],
    };
    setDraftCycles((prev) => [...prev, newDraft]);
    setActiveDraftId(newDraft.id);
  };

  const handleDeleteDraftCycle = (draftId: string) => {
    if (draftCycles.length <= 1) return;
    setDraftCycles((prev) => prev.filter((d) => d.id !== draftId));
  };

  const handleRenameDraftCycle = (draftId: string, name: string) => {
    setDraftCycles((prev) =>
      prev.map((d) => (d.id === draftId ? { ...d, name } : d))
    );
  };

  const handleToggleCourseInActiveDraft = (code: string) => {
    if (!activeDraft) return;
    setDraftCycles((prev) =>
      prev.map((d) => {
        if (d.id !== activeDraft.id) return d;
        const exists = d.courseCodes.includes(code);
        return {
          ...d,
          courseCodes: exists
            ? d.courseCodes.filter((c) => c !== code)
            : [...d.courseCodes, code],
        };
      })
    );
  };

  const handleRemoveCourseFromDraft = (draftId: string, code: string) => {
    setDraftCycles((prev) =>
      prev.map((d) =>
        d.id === draftId
          ? { ...d, courseCodes: d.courseCodes.filter((c) => c !== code) }
          : d
      )
    );
  };

  const handleMoveCourse = (fromDraftId: string, toDraftIndex: number, code: string) => {
    setDraftCycles((prev) => {
      const target = prev[toDraftIndex];
      if (!target) return prev;
      return prev.map((d) => {
        if (d.id === fromDraftId) {
          return { ...d, courseCodes: d.courseCodes.filter((c) => c !== code) };
        }
        if (d.id === target.id && !d.courseCodes.includes(code)) {
          return { ...d, courseCodes: [...d.courseCodes, code] };
        }
        return d;
      });
    });
  };

  const handleResetAllDrafts = () => {
    const fresh = createDefaultDrafts();
    setDraftCycles(fresh);
    setActiveDraftId(fresh[0].id);
  };

  const hasAnyDraftContent =
    draftCycles.length > 1 || draftCycles.some((d) => d.courseCodes.length > 0);

  const activeDraftIndex = Math.max(
    0,
    draftCycles.findIndex((d) => d.id === activeDraft?.id)
  );

  return (
    <div className="flex flex-col gap-3 flex-1">
      {/* Top Planner Controls: Credit Limit + Draft Actions */}
      <section
        aria-label="Configuración de bocetos de ciclos"
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-light-surface-container-low border border-light-outline-variant rounded-[12px] px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="credit-limit-input"
              className="font-label text-label-lg text-light-on-surface whitespace-nowrap"
            >
              Tope de créditos:
            </label>
            <input
              id="credit-limit-input"
              type="number"
              min={1}
              max={45}
              step={1}
              value={creditLimit}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (Number.isFinite(val) && val >= 1) {
                  setCreditLimit(Math.min(45, val));
                }
              }}
              className="w-18 px-2.5 py-1 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant font-mono text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Topes rápidos de créditos">
            {CREDIT_PRESETS.map((preset) => {
              const isSelected = creditLimit === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCreditLimit(preset)}
                  className={
                    isSelected
                      ? 'px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums cursor-pointer'
                      : 'px-2.5 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm tabular-nums hover:bg-light-surface-container cursor-pointer'
                  }
                >
                  {preset} cr.
                </button>
              );
            })}
          </div>

          <p className="inline-flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
            <Info className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
            <span>Si superas el tope verás una alerta, pero podrás seguir armando tu boceto sin bloqueo.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAddDraftCycle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nuevo boceto de ciclo</span>
          </button>

          {hasAnyDraftContent && (
            <button
              type="button"
              onClick={handleResetAllDrafts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Limpiar bocetos</span>
            </button>
          )}
        </div>
      </section>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 items-start">
        {/* Left: Course Catalog */}
        <section
          aria-label="Catálogo de cursos disponibles"
          className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-[12px] p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Cursos para elegir
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Agregando a:{' '}
                <strong className="text-light-primary font-semibold">
                  {activeDraft?.name || 'Boceto'}
                </strong>
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-mono-sm tabular-nums">
              {filteredCatalog.length} cursos
            </span>
          </div>

          {/* Search & Cycle Filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar curso o código..."
                aria-label="Buscar curso en catálogo"
                className="w-full pl-9 pr-3 py-1.5 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <select
              value={cycleFilter}
              onChange={(e) =>
                setCycleFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              aria-label="Filtrar catálogo por ciclo"
              className="px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            >
              <option value="ALL">Todos los ciclos</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                <option key={c} value={c}>
                  Ciclo {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter Chips */}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar catálogo por estado">
            {(
              [
                { value: 'AVAILABLE', label: 'Por llevar' },
                { value: 'ALL', label: 'Todos' },
                { value: 'PENDIENTE', label: 'Pendientes' },
                { value: 'DESAPROBADO', label: 'Desaprobados' },
                { value: 'EN CURSO', label: 'En curso' },
              ] as const
            ).map((opt) => {
              const isSelected = catalogFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCatalogFilter(opt.value)}
                  className={
                    isSelected
                      ? 'px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer'
                      : 'px-2.5 py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container cursor-pointer'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Course List */}
          <div className="flex flex-col gap-2 max-h-[580px] overflow-y-auto pr-1 board-scroll">
            {filteredCatalog.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant py-6 text-center">
                No se encontraron cursos con los filtros actuales.
              </p>
            ) : (
              filteredCatalog.map((course) => {
                const meta = STATUS_META[course.status] || STATUS_META.PENDIENTE;
                const isInActiveDraft = activeDraft?.courseCodes.includes(course.code) ?? false;
                const assignedDrafts = courseDraftIndexMap.get(course.code) || [];
                const missingPrereqs = getMissingPrereqs(course, activeDraftIndex);
                const credNum = parseCredits(course.credits);

                return (
                  <div
                    key={course.code}
                    className="flex items-start justify-between gap-3 p-3 rounded-[10px] bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <button
                          type="button"
                          onClick={() => onInspectCourse(course.code)}
                          className="font-mono text-mono-sm text-light-primary hover:underline cursor-pointer"
                          title="Ver detalles del curso"
                        >
                          {course.code}
                        </button>
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          · Ciclo {course.cycle}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full ${meta.badgeBg} font-label text-label-sm`}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {credNum > 0 ? `${formatCredits(credNum)} cr.` : '— cr.'}
                        </span>
                      </div>

                      <p className="font-title text-title-sm text-light-on-surface leading-snug">
                        {course.name}
                      </p>

                      {(missingPrereqs.length > 0 || assignedDrafts.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {missingPrereqs.length > 0 && (
                            <span
                              title={`Prerrequisitos pendientes: ${missingPrereqs
                                .map((p) => p.name)
                                .join(', ')}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-in-progress-container text-on-in-progress-container font-label text-label-sm"
                            >
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              Falta {missingPrereqs.length} prereq.
                            </span>
                          )}
                          {assignedDrafts.map(({ draft }) => (
                            <span
                              key={draft.id}
                              className="px-2 py-0.5 rounded-[6px] bg-light-primary-container text-light-on-primary-container font-label text-label-sm"
                            >
                              En {draft.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleCourseInActiveDraft(course.code)}
                      className={
                        isInActiveDraft
                          ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-success-container text-on-success-container font-label text-label-sm shrink-0 hover:opacity-90 cursor-pointer'
                          : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-primary border border-light-primary/40 font-label text-label-sm shrink-0 hover:bg-light-primary-container/40 cursor-pointer'
                      }
                    >
                      {isInActiveDraft ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Agregado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Agregar</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Draft Cycles Board */}
        <section
          aria-label="Bocetos de ciclos armados"
          className="lg:col-span-7 flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {draftCycles.map((draft, draftIndex) => {
              const draftCourses = draft.courseCodes
                .map((code) => courseMap.get(code))
                .filter((c): c is Course => Boolean(c));

              const totalCredits = draftCourses.reduce(
                (sum, c) => sum + parseCredits(c.credits),
                0
              );
              const isOverLimit = totalCredits > creditLimit;
              const excessCredits = totalCredits - creditLimit;
              const progressPct = Math.min(100, Math.round((totalCredits / creditLimit) * 100));
              const isActiveTarget = draft.id === activeDraft?.id;

              return (
                <article
                  key={draft.id}
                  onClick={() => setActiveDraftId(draft.id)}
                  className={`flex flex-col gap-3 rounded-[12px] p-4 bg-light-surface-container-lowest border transition-colors ${
                    isActiveTarget
                      ? 'border-2 border-light-primary ring-2 ring-light-primary/15'
                      : 'border-light-outline-variant hover:border-light-primary/50'
                  }`}
                >
                  {/* Draft Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={draft.name}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleRenameDraftCycle(draft.id, e.target.value)}
                          aria-label="Nombre del boceto de ciclo"
                          className="font-headline text-headline-md text-light-on-surface bg-transparent border-b border-transparent hover:border-light-outline-variant focus:border-light-primary focus:outline-none w-full"
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {draftCourses.length}{' '}
                          {draftCourses.length === 1 ? 'curso' : 'cursos'}
                        </span>
                        {isActiveTarget ? (
                          <span className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm">
                            Destino activo
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveDraftId(draft.id);
                            }}
                            className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                          >
                            Seleccionar destino
                          </button>
                        )}
                      </div>
                    </div>

                    {draftCycles.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDraftCycle(draft.id);
                        }}
                        title="Eliminar este boceto"
                        aria-label={`Eliminar ${draft.name}`}
                        className="p-1.5 rounded-[6px] text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Credit Counter & Bar */}
                  <div className="flex flex-col gap-1.5 bg-light-surface-container-low rounded-[8px] p-2.5 border border-light-outline-variant">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                        Créditos del boceto
                      </span>
                      <span
                        className={`font-mono text-title-sm tabular-nums ${
                          isOverLimit ? 'text-in-progress' : 'text-light-primary'
                        }`}
                      >
                        {formatCredits(totalCredits)} / {formatCredits(creditLimit)} cr.
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          isOverLimit ? 'bg-in-progress' : 'bg-light-primary'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Non-blocking Credit Limit Alert */}
                  {isOverLimit && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-[8px] px-3 py-2 bg-in-progress-container border border-in-progress/40 text-on-in-progress-container"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="font-body text-body-sm">
                        <strong>Tope superado (+{formatCredits(excessCredits)} cr.):</strong>{' '}
                        este es solo un aviso informativo, puedes seguir agregando cursos.
                      </p>
                    </div>
                  )}

                  {/* Courses in Draft */}
                  {draftCourses.length === 0 ? (
                    <div className="py-8 px-3 rounded-[8px] border border-dashed border-light-outline-variant text-center">
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Aún no hay cursos en este boceto. Haz clic en{' '}
                        <strong>+ Agregar</strong> desde el catálogo de la izquierda.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {draftCourses.map((course) => {
                        const missingPrereqs = getMissingPrereqs(course, draftIndex);
                        const credNum = parseCredits(course.credits);

                        return (
                          <div
                            key={course.code}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-start justify-between gap-2 p-2.5 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onInspectCourse(course.code)}
                                  className="font-mono text-mono-sm text-light-primary hover:underline cursor-pointer"
                                >
                                  {course.code}
                                </button>
                                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                  · Ciclo {course.cycle} ·{' '}
                                  {credNum > 0 ? `${formatCredits(credNum)} cr.` : '— cr.'}
                                </span>
                              </div>
                              <p className="font-title text-title-sm text-light-on-surface leading-snug">
                                {course.name}
                              </p>
                              {missingPrereqs.length > 0 && (
                                <p className="font-body text-body-sm text-on-in-progress-container mt-0.5">
                                  Aviso: falta aprobar{' '}
                                  {missingPrereqs.map((p) => p.name).join(', ')}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {draftIndex > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveCourse(draft.id, draftIndex - 1, course.code)
                                  }
                                  title={`Mover a ${draftCycles[draftIndex - 1].name}`}
                                  aria-label={`Mover ${course.name} al boceto anterior`}
                                  className="p-1 rounded-[6px] text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              {draftIndex < draftCycles.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveCourse(draft.id, draftIndex + 1, course.code)
                                  }
                                  title={`Mover a ${draftCycles[draftIndex + 1].name}`}
                                  aria-label={`Mover ${course.name} al boceto siguiente`}
                                  className="p-1 rounded-[6px] text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveCourseFromDraft(draft.id, course.code)}
                                title="Quitar del boceto"
                                aria-label={`Quitar ${course.name} de ${draft.name}`}
                                className="p-1 rounded-[6px] text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
