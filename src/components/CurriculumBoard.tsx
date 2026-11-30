import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STATUS_META, normCode } from '../data/courses';
import type { ConnectionPath, Course, FilterValue } from '../types/curriculum';

interface CurriculumBoardProps {
  courses: Course[];
  courseMap: Map<string, Course>;
  unlocksMap: Map<string, string[]>;
  activeFilter: FilterValue;
  searchQuery: string;
  selectedCode: string | null;
  showAllLines: boolean;
  currentCycle: number;
  hidePreviousCycles: boolean;
  onSelectCourse: (code: string) => void;
  scrollTargetCode: string | null;
  onScrollHandled: () => void;
}

export function CurriculumBoard({
  courses,
  courseMap,
  unlocksMap,
  activeFilter,
  searchQuery,
  selectedCode,
  showAllLines,
  currentCycle,
  hidePreviousCycles,
  onSelectCourse,
  scrollTargetCode,
  onScrollHandled,
}: CurriculumBoardProps) {
  const boardCanvasRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [paths, setPaths] = useState<ConnectionPath[]>([]);

  const setCardRef = useCallback((code: string, el: HTMLDivElement | null) => {
    if (el) {
      cardRefs.current.set(code, el);
    } else {
      cardRefs.current.delete(code);
    }
  }, []);

  const related = (() => {
    if (!selectedCode) return null;
    const prereqSet = new Set<string>();
    const unlockSet = new Set<string>();
    const c = courseMap.get(selectedCode);
    if (c) {
      c.prereqs.forEach((p) => prereqSet.add(normCode(p)));
    }
    (unlocksMap.get(selectedCode) || []).forEach((u) => unlockSet.add(u));
    return { focus: selectedCode, prereqSet, unlockSet };
  })();

  const computePaths = useCallback(() => {
    const canvas = boardCanvasRef.current;
    if (!canvas) return;

    const boardRect = canvas.getBoundingClientRect();
    const width = canvas.scrollWidth;
    const height = canvas.scrollHeight;
    setSvgSize({ width, height });

    const nextPaths: ConnectionPath[] = [];
    const highlightedPaths: ConnectionPath[] = [];

    courses.forEach((course) => {
      const targetEl = cardRefs.current.get(course.code);
      if (!targetEl) return;

      course.prereqs.forEach((rawPrereq) => {
        const pCode = normCode(rawPrereq);
        const sourceEl = cardRefs.current.get(pCode);
        if (!sourceEl) return;

        const isIncomingToFocus = related !== null && related.focus === course.code;
        const isOutgoingFromFocus = related !== null && related.focus === pCode;
        const isHighlighted = isIncomingToFocus || isOutgoingFromFocus;

        if (!showAllLines && !isHighlighted) return;

        const sRect = sourceEl.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();

        const x1 = sRect.right - boardRect.left;
        const y1 = sRect.top + sRect.height / 2 - boardRect.top;
        const x2 = tRect.left - boardRect.left;
        const y2 = tRect.top + tRect.height / 2 - boardRect.top;

        const dx = Math.max(36, Math.abs(x2 - x1) * 0.45);
        const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

        if (isIncomingToFocus) {
          highlightedPaths.push({
            id: `${pCode}->${course.code}`,
            d,
            kind: 'prereq',
            opacity: 0.95,
          });
        } else if (isOutgoingFromFocus) {
          highlightedPaths.push({
            id: `${pCode}->${course.code}`,
            d,
            kind: 'unlock',
            opacity: 0.95,
          });
        } else {
          nextPaths.push({
            id: `${pCode}->${course.code}`,
            d,
            kind: 'muted',
            opacity: related ? 0.18 : 0.65,
          });
        }
      });
    });

    setPaths([...nextPaths, ...highlightedPaths]);
  }, [courses, related, showAllLines]);

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(computePaths);
    return () => cancelAnimationFrame(raf);
  }, [computePaths, activeFilter, searchQuery, currentCycle, hidePreviousCycles]);

  useEffect(() => {
    const handleResize = () => requestAnimationFrame(computePaths);
    window.addEventListener('resize', handleResize);

    const canvas = boardCanvasRef.current;
    let observer: ResizeObserver | null = null;
    if (canvas && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => requestAnimationFrame(computePaths));
      observer.observe(canvas);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(computePaths));
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (observer) observer.disconnect();
    };
  }, [computePaths]);

  useEffect(() => {
    if (!scrollTargetCode) return;
    const el = cardRefs.current.get(scrollTargetCode);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    onScrollHandled();
  }, [scrollTargetCode, onScrollHandled]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const cycles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const visibleCycles = [
    ...(hidePreviousCycles ? cycles.filter((c) => c >= currentCycle) : cycles),
    0, // 0 represents the dedicated "Electivos" category column
  ];

  return (
    <div className="relative flex-1 bg-light-surface-container-low border border-light-outline-variant rounded-[12px] overflow-hidden">
      <div
        id="board-viewport"
        className="board-scroll overflow-x-auto overflow-y-visible p-4 relative"
      >
        <div
          id="board-canvas"
          ref={boardCanvasRef}
          className="relative inline-block min-w-full"
        >
          {/* SVG Connections Layer */}
          <svg
            id="connections-svg"
            width={svgSize.width || undefined}
            height={svgSize.height || undefined}
            className="absolute inset-0 pointer-events-none z-10"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#757682" />
              </marker>
              <marker
                id="arrow-prereq"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#00236F" />
              </marker>
              <marker
                id="arrow-unlock"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803D" />
              </marker>
            </defs>
            <g id="svg-paths">
              {paths.map((p) => {
                if (p.kind === 'prereq') {
                  return (
                    <path
                      key={p.id}
                      d={p.d}
                      fill="none"
                      stroke="#00236F"
                      strokeWidth={2.5}
                      strokeOpacity={p.opacity}
                      markerEnd="url(#arrow-prereq)"
                    />
                  );
                }
                if (p.kind === 'unlock') {
                  return (
                    <path
                      key={p.id}
                      d={p.d}
                      fill="none"
                      stroke="#15803D"
                      strokeWidth={2.5}
                      strokeOpacity={p.opacity}
                      markerEnd="url(#arrow-unlock)"
                    />
                  );
                }
                return (
                  <path
                    key={p.id}
                    d={p.d}
                    fill="none"
                    stroke="#C5C5D3"
                    strokeWidth={1.25}
                    strokeOpacity={p.opacity}
                    markerEnd="url(#arrow-muted)"
                  />
                );
              })}
            </g>
          </svg>

          {/* Cycle Columns */}
          <div
            id="cycles-grid"
            className="grid grid-flow-col auto-cols-[220px] gap-6 relative z-20 items-start"
          >
            {visibleCycles.map((cycle) => {
              const isElectiveColumn = cycle === 0;
              const cycleCourses = isElectiveColumn
                ? courses.filter((c) => c.type === 'E' || c.cycle === 0)
                : courses.filter((c) => c.cycle === cycle && c.type !== 'E');
              const totalCredits = cycleCourses.reduce(
                (acc, c) => acc + (parseFloat(c.credits) || 0),
                0
              );
              const creditsLabel =
                totalCredits > 0 ? `${Math.round(totalCredits * 10) / 10} cr.` : '';
              const isCurrentCycle = !isElectiveColumn && cycle === currentCycle;
              const columnLabel = isElectiveColumn ? 'Electivos' : `Ciclo ${cycle}`;

              return (
                <section
                  key={cycle}
                  className="flex flex-col gap-2"
                  aria-label={columnLabel}
                >
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-light-outline-variant">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-headline text-headline-md text-light-on-surface">
                        {columnLabel}
                      </h2>
                      <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-mono-sm tabular-nums">
                        {cycleCourses.length}
                      </span>
                      {isCurrentCycle && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm">
                          Actual
                        </span>
                      )}
                    </div>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {creditsLabel}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {cycleCourses.map((course) => {
                      const meta = STATUS_META[course.status] || STATUS_META.PENDIENTE;
                      const matchesFilter =
                        activeFilter === 'ALL'
                          ? true
                          : activeFilter === 'ELECTIVO'
                            ? course.type === 'E'
                            : course.status === activeFilter;
                      const matchesSearch =
                        !normalizedQuery ||
                        course.name.toLowerCase().includes(normalizedQuery) ||
                        course.code.toLowerCase().includes(normalizedQuery);

                      let dimClass = '';
                      let cardStateClass = `bg-light-surface-container-lowest border ${meta.cardBorder}`;

                      if (!matchesFilter || !matchesSearch) {
                        dimClass = 'opacity-25';
                      } else if (related) {
                        if (related.focus === course.code) {
                          cardStateClass =
                            'bg-light-surface-container-lowest border-2 border-light-primary ring-4 ring-light-primary/20';
                        } else if (related.prereqSet.has(course.code)) {
                          cardStateClass =
                            'bg-light-primary-container/25 border-2 border-light-primary ring-2 ring-light-primary/20';
                        } else if (related.unlockSet.has(course.code)) {
                          cardStateClass =
                            'bg-success-container/30 border-2 border-success ring-2 ring-success/20';
                        } else {
                          dimClass = 'opacity-35';
                        }
                      }

                      const credText =
                        course.credits !== '-' ? `${course.credits} cr.` : '— cr.';
                      const hrText =
                        course.hours !== '-' ? `${course.hours}h` : '— h';

                      return (
                        <div
                          key={course.code}
                          ref={(el) => setCardRef(course.code, el)}
                          role="button"
                          tabIndex={0}
                          aria-pressed={selectedCode === course.code}
                          data-course-code={course.code}
                          onClick={() => onSelectCourse(course.code)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectCourse(course.code);
                            }
                          }}
                          className={`course-card ${cardStateClass} ${dimClass} rounded-[10px] p-3 text-left cursor-pointer transition-colors duration-150 hover:border-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {course.code}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full ${meta.badgeBg} font-label text-label-sm whitespace-nowrap`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div>
                            <p className="font-title text-title-sm text-light-on-surface leading-snug mb-1 text-pretty">
                              {course.name}
                            </p>
                            <div className="flex items-center justify-between gap-1">
                              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                {credText} · {hrText}
                              </p>
                              {course.type === 'E' && (
                                <span className="font-label text-label-sm text-light-primary bg-light-primary-container px-1.5 py-0.5 rounded-[6px] whitespace-nowrap">
                                  Electivo
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
