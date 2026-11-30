/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CourseDrawer } from './components/CourseDrawer';
import { CurriculumBoard } from './components/CurriculumBoard';
import { CyclePlannerPage } from './components/CyclePlannerPage';
import { HeaderBar } from './components/HeaderBar';
import { LegendStrip } from './components/LegendStrip';
import { INITIAL_COURSES, normCode } from './data/courses';
import type { AppPage, Course, CourseStatus, FilterValue } from './types/curriculum';

const STORAGE_KEY = 'utp_malla_sist26p3a_statuses_v1';
const CURRENT_CYCLE_STORAGE_KEY = 'utp_malla_sist26p3a_current_cycle_v1';
const HIDE_PREV_CYCLES_STORAGE_KEY = 'utp_malla_sist26p3a_hide_prev_cycles_v1';

function loadSavedStatuses(): Record<string, CourseStatus> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function inferCurrentCycle(courses: Course[]): number {
  const inProgressCycles = courses
    .filter((c) => c.status === 'EN CURSO' && c.cycle > 0)
    .map((c) => c.cycle);
  if (inProgressCycles.length > 0) {
    return Math.min(...inProgressCycles);
  }
  const pendingCycles = courses
    .filter((c) => (c.status === 'PENDIENTE' || c.status === 'DESAPROBADO') && c.cycle > 0)
    .map((c) => c.cycle);
  if (pendingCycles.length > 0) {
    return Math.min(...pendingCycles);
  }
  return 1;
}

function loadSavedCurrentCycle(fallbackCourses: Course[]): number {
  try {
    const raw = window.localStorage.getItem(CURRENT_CYCLE_STORAGE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 10) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return inferCurrentCycle(fallbackCourses);
}

function loadSavedHidePreviousCycles(): boolean {
  try {
    return window.localStorage.getItem(HIDE_PREV_CYCLES_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [statusOverrides, setStatusOverrides] = useState<Record<string, CourseStatus>>(() =>
    loadSavedStatuses()
  );
  const [activePage, setActivePage] = useState<AppPage>('curriculum');
  const [activeFilter, setActiveFilter] = useState<FilterValue>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [showAllLines, setShowAllLines] = useState(false);
  const [scrollTargetCode, setScrollTargetCode] = useState<string | null>(null);
  const [currentCycle, setCurrentCycle] = useState<number>(() =>
    loadSavedCurrentCycle(INITIAL_COURSES)
  );
  const [hidePreviousCycles, setHidePreviousCycles] = useState<boolean>(() =>
    loadSavedHidePreviousCycles()
  );

  const courses: Course[] = useMemo(() => {
    return INITIAL_COURSES.map((c) => ({
      ...c,
      status: statusOverrides[c.code] || c.status,
    }));
  }, [statusOverrides]);

  const { courseMap, unlocksMap } = useMemo(() => {
    const cMap = new Map<string, Course>();
    const uMap = new Map<string, string[]>();

    courses.forEach((c) => {
      cMap.set(c.code, c);
      uMap.set(c.code, []);
    });

    courses.forEach((c) => {
      c.prereqs.forEach((p) => {
        const np = normCode(p);
        const list = uMap.get(np);
        if (list) {
          list.push(c.code);
        }
      });
    });

    return { courseMap: cMap, unlocksMap: uMap };
  }, [courses]);

  const hasCustomEdits = Object.keys(statusOverrides).length > 0;

  useEffect(() => {
    try {
      if (Object.keys(statusOverrides).length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(statusOverrides));
      }
    } catch {
      // Ignore storage quota or private mode failures
    }
  }, [statusOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENT_CYCLE_STORAGE_KEY, String(currentCycle));
    } catch {
      // Ignore storage errors
    }
  }, [currentCycle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDE_PREV_CYCLES_STORAGE_KEY, String(hidePreviousCycles));
    } catch {
      // Ignore storage errors
    }
  }, [hidePreviousCycles]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedCode) {
        setSelectedCode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCode]);

  const handleToggleSelectCourse = useCallback((code: string) => {
    setSelectedCode((prev) => (prev === code ? null : code));
  }, []);

  const handleNavigateCourse = useCallback((code: string) => {
    setSelectedCode(code);
    setScrollTargetCode(code);
  }, []);

  const handleStatusChange = useCallback((code: string, newStatus: CourseStatus) => {
    const defaultCourse = INITIAL_COURSES.find((c) => c.code === code);
    setStatusOverrides((prev) => {
      const next = { ...prev };
      if (defaultCourse && defaultCourse.status === newStatus) {
        delete next[code];
      } else {
        next[code] = newStatus;
      }
      return next;
    });
  }, []);

  const handleResetStatuses = useCallback(() => {
    setStatusOverrides({});
  }, []);

  const handleScrollHandled = useCallback(() => {
    setScrollTargetCode(null);
  }, []);

  const selectedCourse = selectedCode ? courseMap.get(selectedCode) || null : null;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <HeaderBar
        courses={courses}
        activePage={activePage}
        onPageChange={setActivePage}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        showAllLines={showAllLines}
        onToggleLines={() => setShowAllLines((prev) => !prev)}
        currentCycle={currentCycle}
        onCurrentCycleChange={setCurrentCycle}
        hidePreviousCycles={hidePreviousCycles}
        onToggleHidePreviousCycles={() => setHidePreviousCycles((prev) => !prev)}
        hasCustomEdits={hasCustomEdits}
        onResetStatuses={handleResetStatuses}
      />

      <main className="flex-1 flex flex-col relative max-w-[1680px] w-full mx-auto px-5 py-4 gap-3">
        {activePage === 'curriculum' ? (
          <>
            <LegendStrip onSelectCourse={handleNavigateCourse} />

            <CurriculumBoard
              courses={courses}
              courseMap={courseMap}
              unlocksMap={unlocksMap}
              activeFilter={activeFilter}
              searchQuery={searchQuery}
              selectedCode={selectedCode}
              showAllLines={showAllLines}
              currentCycle={currentCycle}
              hidePreviousCycles={hidePreviousCycles}
              onSelectCourse={handleToggleSelectCourse}
              scrollTargetCode={scrollTargetCode}
              onScrollHandled={handleScrollHandled}
            />
          </>
        ) : (
          <CyclePlannerPage
            courses={courses}
            courseMap={courseMap}
            unlocksMap={unlocksMap}
            onInspectCourse={(code) => setSelectedCode(code)}
          />
        )}
      </main>

      <CourseDrawer
        course={selectedCourse}
        courseMap={courseMap}
        unlocksMap={unlocksMap}
        onClose={() => setSelectedCode(null)}
        onStatusChange={handleStatusChange}
        onNavigateCourse={handleNavigateCourse}
      />
    </div>
  );
}
