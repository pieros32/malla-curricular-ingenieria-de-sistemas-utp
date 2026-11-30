import { X } from 'lucide-react';
import {
  NIVELACION_MAP,
  STATUS_META,
  STATUS_ORDER,
  normCode,
} from '../data/courses';
import type { Course, CourseStatus } from '../types/curriculum';

interface CourseDrawerProps {
  course: Course | null;
  courseMap: Map<string, Course>;
  unlocksMap: Map<string, string[]>;
  onClose: () => void;
  onStatusChange: (code: string, status: CourseStatus) => void;
  onNavigateCourse: (code: string) => void;
}

export function CourseDrawer({
  course,
  courseMap,
  unlocksMap,
  onClose,
  onStatusChange,
  onNavigateCourse,
}: CourseDrawerProps) {
  if (!course) return null;

  const tipoStr = course.type === 'E' ? 'Electivo' : 'Obligatorio';
  const unlocks = unlocksMap.get(course.code) || [];

  return (
    <aside
      id="course-drawer"
      className="fixed right-4 bottom-4 z-40 w-[360px] max-w-[calc(100vw-32px)] bg-light-surface-container-lowest border border-light-outline-variant rounded-[12px] p-4 shadow-lg"
      aria-label="Detalle del curso"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <span className="font-mono text-mono-sm text-light-primary bg-light-primary-container px-2 py-0.5 rounded-[6px] inline-block mb-1 tabular-nums">
            {course.code}
          </span>
          <h2 className="font-headline text-headline-md text-light-on-surface leading-snug">
            {course.name}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1 tabular-nums">
            {course.type === 'E' || course.cycle === 0 ? 'Categoría Electivos' : `Ciclo ${course.cycle}`} · {course.credits} cr. · {course.hours} h/sem · {tipoStr}
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar detalle"
          onClick={onClose}
          className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container hover:text-light-on-surface shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <X className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Status Switcher */}
      <div className="mb-3">
        <p className="font-label text-label-sm text-light-on-surface-variant uppercase mb-1">
          Estado del curso
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_ORDER.map((st) => {
            const meta = STATUS_META[st];
            const isActive = course.status === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={isActive}
                onClick={() => onStatusChange(course.code, st)}
                className={
                  isActive
                    ? `px-2.5 py-1 rounded-full font-label text-label-sm ${meta.badgeBg} ring-2 ring-light-primary cursor-pointer whitespace-nowrap`
                    : 'px-2.5 py-1 rounded-full font-label text-label-sm bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container cursor-pointer whitespace-nowrap'
                }
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prerequisites */}
      <div className="mb-3">
        <p className="font-label text-label-sm text-light-on-surface-variant uppercase mb-1">
          Prerrequisitos
        </p>
        <div className="flex flex-wrap gap-1">
          {course.prereqs.length === 0 ? (
            <span className="font-body text-body-sm text-light-outline">
              Sin prerrequisitos
            </span>
          ) : (
            course.prereqs.map((rawP) => {
              const np = normCode(rawP);
              const pc = courseMap.get(np);
              if (pc) {
                return (
                  <button
                    key={rawP}
                    type="button"
                    onClick={() => onNavigateCourse(pc.code)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-light-primary-container text-light-on-primary-container font-body text-body-sm hover:opacity-90 cursor-pointer text-left"
                  >
                    {pc.name}
                  </button>
                );
              }
              const nivLabel = NIVELACION_MAP[np];
              return (
                <span
                  key={rawP}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-validated-container text-on-validated-container font-body text-body-sm"
                >
                  {nivLabel ? `${nivLabel} (${np})` : rawP}
                </span>
              );
            })
          )}
        </div>
      </div>

      {/* Unlocks */}
      <div>
        <p className="font-label text-label-sm text-light-on-surface-variant uppercase mb-1">
          Desbloquea
        </p>
        <div className="flex flex-wrap gap-1">
          {unlocks.length === 0 ? (
            <span className="font-body text-body-sm text-light-outline">
              No desbloquea cursos posteriores
            </span>
          ) : (
            unlocks.map((ucCode) => {
              const uc = courseMap.get(ucCode);
              if (!uc) return null;
              return (
                <button
                  key={uc.code}
                  type="button"
                  onClick={() => onNavigateCourse(uc.code)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-success-container text-on-success-container font-body text-body-sm hover:opacity-90 cursor-pointer text-left"
                >
                  {uc.name}
                </button>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
