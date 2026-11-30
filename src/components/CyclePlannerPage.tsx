import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Info,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { STATUS_META, normCode } from '../data/courses';
import type { Course, DraftCycle } from '../types/curriculum';

const DRAFT_CYCLES_STORAGE_KEY = 'utp_malla_sist26p3a_draft_cycles_v1';
const CREDIT_LIMIT_STORAGE_KEY = 'utp_malla_sist26p3a_credit_limit_v1';
const SMART_MIN_CREDITS_STORAGE_KEY = 'utp_malla_sist26p3a_smart_min_credits_v1';
const SMART_MAX_CREDITS_STORAGE_KEY = 'utp_malla_sist26p3a_smart_max_credits_v1';

const DEFAULT_CREDIT_LIMIT = 22;
const CREDIT_PRESETS = [18, 20, 22, 24, 26];
const SMART_RANGE_PRESETS: { min: number; max: number; label: string }[] = [
  { min: 14, max: 18, label: '14–18 cr.' },
  { min: 16, max: 20, label: '16–20 cr.' },
  { min: 18, max: 22, label: '18–22 cr.' },
  { min: 20, max: 24, label: '20–24 cr.' },
];

type CatalogFilter =
  | 'AVAILABLE'
  | 'ALL'
  | 'ELECTIVO'
  | 'PENDIENTE'
  | 'DESAPROBADO'
  | 'EN CURSO';

interface CyclePlannerPageProps {
  courses: Course[];
  courseMap: Map<string, Course>;
  unlocksMap: Map<string, string[]>;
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
  unlocksMap,
  onInspectCourse,
}: CyclePlannerPageProps) {
  const [draftCycles, setDraftCycles] = useState<DraftCycle[]>(() => loadDraftCycles());
  const [creditLimit, setCreditLimit] = useState<number>(() => loadCreditLimit());
  const [activeDraftId, setActiveDraftId] = useState<string>(() => draftCycles[0]?.id || 'draft-1');
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('AVAILABLE');
  const [cycleFilter, setCycleFilter] = useState<number | 'ALL'>('ALL');
  const [expandedCourseCode, setExpandedCourseCode] = useState<string | null>(null);
  const [smartCyclesCount, setSmartCyclesCount] = useState<number | 'ACTIVE' | 'ALL'>(2);
  const [assumeInProgressPassed, setAssumeInProgressPassed] = useState<boolean>(true);
  const [smartMinInput, setSmartMinInput] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SMART_MIN_CREDITS_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [smartMaxInput, setSmartMaxInput] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SMART_MAX_CREDITS_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [smartSummary, setSmartSummary] = useState<string | null>(null);
  const [smartError, setSmartError] = useState<string | null>(null);
  const [plannerBlockAlert, setPlannerBlockAlert] = useState<string | null>(null);
  const [isSmartPanelOpen, setIsSmartPanelOpen] = useState<boolean>(false);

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
    try {
      if (smartMinInput) {
        window.localStorage.setItem(SMART_MIN_CREDITS_STORAGE_KEY, smartMinInput);
      } else {
        window.localStorage.removeItem(SMART_MIN_CREDITS_STORAGE_KEY);
      }
      if (smartMaxInput) {
        window.localStorage.setItem(SMART_MAX_CREDITS_STORAGE_KEY, smartMaxInput);
      } else {
        window.localStorage.removeItem(SMART_MAX_CREDITS_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [smartMinInput, smartMaxInput]);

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

  const isCourseBaseSatisfied = (course: Course): boolean => {
    if (course.status === 'APROBADO' || course.status === 'CONVALIDADO') return true;
    if (assumeInProgressPassed && course.status === 'EN CURSO') return true;
    return false;
  };

  // Returns prerequisites of `course` that are NOT satisfied strictly before `targetDraftIndex`
  const getMissingPrereqs = (course: Course, targetDraftIndex: number): Course[] => {
    const missing: Course[] = [];
    course.prereqs.forEach((rawPrereq) => {
      const pCode = normCode(rawPrereq);
      const prereqCourse = courseMap.get(pCode);
      if (!prereqCourse) return;

      if (isCourseBaseSatisfied(prereqCourse)) return;

      // Must be planned in a STRICTLY EARLIER draft cycle (draftIndex < targetDraftIndex)
      const plannedEntries = courseDraftIndexMap.get(pCode) || [];
      const plannedEarlier = plannedEntries.some((entry) => entry.draftIndex < targetDraftIndex);
      if (!plannedEarlier) {
        missing.push(prereqCourse);
      }
    });
    return missing;
  };

  // Checks if any prerequisite of `course` is placed in the SAME draft cycle (`targetDraftIndex`)
  const getPrereqsInSameDraft = (course: Course, targetDraftIndex: number): Course[] => {
    const targetDraft = draftCycles[targetDraftIndex];
    if (!targetDraft) return [];
    const inSame: Course[] = [];
    course.prereqs.forEach((rawPrereq) => {
      const pCode = normCode(rawPrereq);
      if (targetDraft.courseCodes.includes(pCode)) {
        const prereqCourse = courseMap.get(pCode);
        if (prereqCourse) inSame.push(prereqCourse);
      }
    });
    return inSame;
  };

  // Finds any courses in drafts at or after `minDraftIndex` that depend on `prereqCode`
  const getDependentCoursesInDrafts = (
    prereqCode: string,
    minDraftIndex: number,
    maxDraftIndex: number = draftCycles.length - 1
  ): { course: Course; draft: DraftCycle; draftIndex: number }[] => {
    const dependents: { course: Course; draft: DraftCycle; draftIndex: number }[] = [];
    for (let idx = minDraftIndex; idx <= maxDraftIndex; idx++) {
      const draft = draftCycles[idx];
      if (!draft) continue;
      draft.courseCodes.forEach((cCode) => {
        const c = courseMap.get(cCode);
        if (!c) return;
        const dependsOnPrereq = c.prereqs.some((rawP) => normCode(rawP) === prereqCode);
        if (dependsOnPrereq) {
          dependents.push({ course: c, draft, draftIndex: idx });
        }
      });
    }
    return dependents;
  };

  const filteredCatalog = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      if (cycleFilter !== 'ALL') {
        if (cycleFilter === 0) {
          if (course.type !== 'E' && course.cycle !== 0) return false;
        } else if (course.cycle !== cycleFilter || course.type === 'E') {
          return false;
        }
      }

      if (catalogFilter === 'AVAILABLE') {
        if (course.status === 'APROBADO' || course.status === 'CONVALIDADO') return false;
      } else if (catalogFilter === 'ELECTIVO') {
        if (course.type !== 'E') return false;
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
    const draftIdx = draftCycles.findIndex((d) => d.id === draftId);
    const draftToDelete = draftCycles[draftIdx];
    if (draftToDelete && draftIdx >= 0) {
      // Check if any course in this draft unlocks a course in a later draft
      for (const code of draftToDelete.courseCodes) {
        const deps = getDependentCoursesInDrafts(code, draftIdx + 1);
        if (deps.length > 0) {
          const parentCourse = courseMap.get(code);
          setPlannerBlockAlert(
            `No puedes eliminar "${draftToDelete.name}" porque contiene "${parentCourse?.name || code}", que es prerrequisito de "${deps[0].course.name}" en "${deps[0].draft.name}".`
          );
          return;
        }
      }
    }
    setPlannerBlockAlert(null);
    setDraftCycles((prev) => prev.filter((d) => d.id !== draftId));
  };

  const handleRenameDraftCycle = (draftId: string, name: string) => {
    setDraftCycles((prev) =>
      prev.map((d) => (d.id === draftId ? { ...d, name } : d))
    );
  };

  const handleToggleCourseInActiveDraft = (code: string) => {
    if (!activeDraft) return;
    const targetIdx = Math.max(
      0,
      draftCycles.findIndex((d) => d.id === activeDraft.id)
    );
    const course = courseMap.get(code);
    if (!course) return;

    const isCurrentlyInActive = activeDraft.courseCodes.includes(code);

    if (isCurrentlyInActive) {
      // Removing from active draft: verify no course in a later draft depends on it
      const dependents = getDependentCoursesInDrafts(code, targetIdx + 1);
      if (dependents.length > 0) {
        setPlannerBlockAlert(
          `No puedes quitar "${course.name}" de "${activeDraft.name}" porque abre a "${dependents.map((d) => `${d.course.name} (${d.draft.name})`).join(', ')}". Quita primero el curso posterior.`
        );
        return;
      }
      setPlannerBlockAlert(null);
      setDraftCycles((prev) =>
        prev.map((d) =>
          d.id === activeDraft.id
            ? { ...d, courseCodes: d.courseCodes.filter((c) => c !== code) }
            : d
        )
      );
      return;
    }

    // Adding to active draft:
    // 1. Check if already in another draft cycle
    const existingEntries = courseDraftIndexMap.get(code) || [];
    if (existingEntries.length > 0) {
      setPlannerBlockAlert(
        `"${course.name}" ya está asignado en "${existingEntries[0].draft.name}". Usa las flechas del boceto si deseas moverlo de ciclo.`
      );
      return;
    }

    // 2. Enforce strict prerequisite ordering: all prereqs must be approved or in a strictly earlier draft cycle (< targetIdx)
    const missingPrereqs = getMissingPrereqs(course, targetIdx);
    if (missingPrereqs.length > 0) {
      const sameDraftPrereqs = getPrereqsInSameDraft(course, targetIdx);
      if (sameDraftPrereqs.length > 0) {
        setPlannerBlockAlert(
          `Bloqueado por prerrequisito: "${course.name}" no puede llevarse en el mismo ciclo que su requisito (${sameDraftPrereqs.map((p) => p.name).join(', ')}). Primero se lleva y aprueba el requisito en "${activeDraft.name}" y recién en un boceto posterior podrás agregar "${course.name}".`
        );
      } else {
        setPlannerBlockAlert(
          `Bloqueado por prerrequisito: para agregar "${course.name}" en "${activeDraft.name}", primero debes haber aprobado o colocado en un boceto de ciclo anterior: ${missingPrereqs.map((p) => p.name).join(', ')}.`
        );
      }
      return;
    }

    setPlannerBlockAlert(null);
    setDraftCycles((prev) =>
      prev.map((d) =>
        d.id === activeDraft.id
          ? { ...d, courseCodes: [...d.courseCodes, code] }
          : d
      )
    );
  };

  const handleRemoveCourseFromDraft = (draftId: string, code: string) => {
    const draftIdx = draftCycles.findIndex((d) => d.id === draftId);
    const draft = draftCycles[draftIdx];
    const course = courseMap.get(code);
    if (draftIdx >= 0) {
      const dependents = getDependentCoursesInDrafts(code, draftIdx + 1);
      if (dependents.length > 0) {
        setPlannerBlockAlert(
          `No puedes quitar "${course?.name || code}" de "${draft?.name || 'este ciclo'}" porque es prerrequisito de "${dependents.map((d) => `${d.course.name} (${d.draft.name})`).join(', ')}". Quita primero el curso que abre.`
        );
        return;
      }
    }
    setPlannerBlockAlert(null);
    setDraftCycles((prev) =>
      prev.map((d) =>
        d.id === draftId
          ? { ...d, courseCodes: d.courseCodes.filter((c) => c !== code) }
          : d
      )
    );
  };

  const handleMoveCourse = (fromDraftId: string, toDraftIndex: number, code: string) => {
    const fromIdx = draftCycles.findIndex((d) => d.id === fromDraftId);
    const targetDraft = draftCycles[toDraftIndex];
    const course = courseMap.get(code);
    if (fromIdx < 0 || !targetDraft || !course) return;

    // Moving to an earlier cycle: all prerequisites of `course` must be satisfied strictly BEFORE `toDraftIndex`
    if (toDraftIndex < fromIdx) {
      const missingAtTarget = getMissingPrereqs(course, toDraftIndex);
      if (missingAtTarget.length > 0) {
        const sameAtTarget = getPrereqsInSameDraft(course, toDraftIndex);
        if (sameAtTarget.length > 0) {
          setPlannerBlockAlert(
            `No puedes adelantar "${course.name}" a "${targetDraft.name}" porque su prerrequisito (${sameAtTarget.map((p) => p.name).join(', ')}) se está llevando en ese mismo ciclo.`
          );
        } else {
          setPlannerBlockAlert(
            `No puedes adelantar "${course.name}" a "${targetDraft.name}" porque antes debe aprobarse: ${missingAtTarget.map((p) => p.name).join(', ')}.`
          );
        }
        return;
      }
    }

    // Moving to a later cycle: no course in (fromIdx + 1 .. toDraftIndex) can depend on `course`
    if (toDraftIndex > fromIdx) {
      const dependentsInWay = getDependentCoursesInDrafts(code, fromIdx + 1, toDraftIndex);
      if (dependentsInWay.length > 0) {
        setPlannerBlockAlert(
          `No puedes retrasar "${course.name}" a "${targetDraft.name}" porque abre a "${dependentsInWay[0].course.name}" en "${dependentsInWay[0].draft.name}" (primero debe aprobarse el requisito en un ciclo anterior).`
        );
        return;
      }
    }

    setPlannerBlockAlert(null);
    setDraftCycles((prev) =>
      prev.map((d) => {
        if (d.id === fromDraftId) {
          return { ...d, courseCodes: d.courseCodes.filter((c) => c !== code) };
        }
        if (d.id === targetDraft.id && !d.courseCodes.includes(code)) {
          return { ...d, courseCodes: [...d.courseCodes, code] };
        }
        return d;
      })
    );
  };

  const handleResetAllDrafts = () => {
    const fresh = createDefaultDrafts();
    setDraftCycles(fresh);
    setActiveDraftId(fresh[0].id);
    setSmartSummary(null);
  };

  // Precompute transitive unlocks and dependency chain depth for smart scheduling
  const impactMetrics = useMemo(() => {
    const metrics = new Map<
      string,
      { directUnlocks: number; transitiveUnlocks: number; chainDepth: number }
    >();

    const getDepth = (code: string, visited = new Set<string>()): number => {
      if (visited.has(code)) return 0;
      const nextVisited = new Set(visited);
      nextVisited.add(code);
      const children = unlocksMap.get(code) || [];
      if (children.length === 0) return 0;
      let maxChild = 0;
      children.forEach((child) => {
        const d = 1 + getDepth(child, nextVisited);
        if (d > maxChild) maxChild = d;
      });
      return maxChild;
    };

    courses.forEach((course) => {
      const direct = unlocksMap.get(course.code) || [];
      const transitive = new Set<string>();
      const queue = [...direct];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (!transitive.has(curr)) {
          transitive.add(curr);
          const next = unlocksMap.get(curr) || [];
          next.forEach((n) => {
            if (!transitive.has(n)) queue.push(n);
          });
        }
      }
      metrics.set(course.code, {
        directUnlocks: direct.length,
        transitiveUnlocks: transitive.size,
        chainDepth: getDepth(course.code),
      });
    });

    return metrics;
  }, [courses, unlocksMap]);

  const scoreCourseForSmartBuild = (course: Course): number => {
    const impact = impactMetrics.get(course.code) || {
      directUnlocks: 0,
      transitiveUnlocks: 0,
      chainDepth: 0,
    };
    const failedBonus = course.status === 'DESAPROBADO' ? 1000 : 0;
    const mandatoryBonus = course.type === 'O' ? 200 : 0;
    const impactScore =
      impact.chainDepth * 120 + impact.transitiveUnlocks * 55 + impact.directUnlocks * 35;
    const effectiveCycle = course.cycle > 0 ? course.cycle : 8;
    const earlyCycleBonus = (11 - effectiveCycle) * 45;
    return failedBonus + mandatoryBonus + impactScore + earlyCycleBonus;
  };

  const handleSmartBuild = () => {
    const minCr = Number(smartMinInput);
    const maxCr = Number(smartMaxInput);

    if (
      !smartMinInput.trim() ||
      !smartMaxInput.trim() ||
      !Number.isFinite(minCr) ||
      !Number.isFinite(maxCr) ||
      minCr < 1 ||
      maxCr < 1
    ) {
      setSmartError(
        'Prerrequisito requerido: ingresa primero el rango de créditos por ciclo (Mín. y Máx.) para poder generar el armado inteligente.'
      );
      setSmartSummary(null);
      return;
    }

    if (minCr > maxCr) {
      setSmartError(
        'El mínimo de créditos no puede ser mayor que el máximo de créditos.'
      );
      setSmartSummary(null);
      return;
    }

    setSmartError(null);
    setCreditLimit(Math.min(45, Math.round(maxCr)));

    // Base set of satisfied courses before planning starts
    const baseSatisfied = new Set<string>();
    courses.forEach((c) => {
      if (
        c.status === 'APROBADO' ||
        c.status === 'CONVALIDADO' ||
        (assumeInProgressPassed && c.status === 'EN CURSO')
      ) {
        baseSatisfied.add(c.code);
      }
    });

    const isEligible = (course: Course, satisfiedSet: Set<string>): boolean => {
      return course.prereqs.every((rawPrereq) => {
        const pCode = normCode(rawPrereq);
        if (!courseMap.has(pCode)) return true;
        return satisfiedSet.has(pCode);
      });
    };

    // Pack a single cycle aiming for targetCr within [minCr, maxCr] and targetCount courses
    const packBalancedCycle = (
      pool: Course[],
      satisfiedSet: Set<string>,
      targetCr: number,
      targetCount: number,
      remainingCodesSet: Set<string>
    ): Course[] => {
      const eligible = pool
        .filter((c) => isEligible(c, satisfiedSet))
        .sort((a, b) => {
          // Courses that unlock other remaining courses get an extra boost
          const aUnlocksPending = (unlocksMap.get(a.code) || []).filter((u) =>
            remainingCodesSet.has(u)
          ).length;
          const bUnlocksPending = (unlocksMap.get(b.code) || []).filter((u) =>
            remainingCodesSet.has(u)
          ).length;
          const scoreA = scoreCourseForSmartBuild(a) + aUnlocksPending * 90;
          const scoreB = scoreCourseForSmartBuild(b) + bUnlocksPending * 90;
          return scoreB - scoreA;
        });

      if (eligible.length === 0) return [];

      const chosen: Course[] = [];
      let usedCredits = 0;
      const maxCoursesCap = Math.max(2, targetCount + 1);

      // Pass 1: Add highest priority courses up to targetCr (and within maxCr & maxCoursesCap)
      for (const candidate of eligible) {
        if (chosen.length >= maxCoursesCap && usedCredits >= minCr) break;
        const cred = parseCredits(candidate.credits);

        // If we already reached targetCr and minCr, stop greedy addition so we don't front-load
        if (usedCredits >= targetCr && usedCredits >= minCr && chosen.length >= Math.max(1, targetCount - 1)) {
          break;
        }

        if (usedCredits + cred <= maxCr || (chosen.length === 0 && cred > maxCr)) {
          // If adding this course overshoots targetCr significantly while another smaller eligible course fits closer to targetCr, check alternatives
          if (
            usedCredits + cred > targetCr + 1.5 &&
            usedCredits >= minCr - 2 &&
            eligible.some((alt) => {
              if (alt.code === candidate.code || chosen.includes(alt)) return false;
              const altCr = parseCredits(alt.credits);
              return (
                usedCredits + altCr <= maxCr &&
                Math.abs(usedCredits + altCr - targetCr) < Math.abs(usedCredits + cred - targetCr)
              );
            })
          ) {
            continue;
          }
          chosen.push(candidate);
          usedCredits += cred;
        }
      }

      // Pass 2: If we are still below minCr, try to add any remaining eligible course that fits <= maxCr
      if (usedCredits < minCr) {
        for (const candidate of eligible) {
          if (chosen.includes(candidate)) continue;
          const cred = parseCredits(candidate.credits);
          if (usedCredits + cred <= maxCr) {
            chosen.push(candidate);
            usedCredits += cred;
            if (usedCredits >= minCr) break;
          }
        }
      }

      // Pass 3: If still below minCr because remaining eligible courses would slightly exceed maxCr,
      // allow the smallest overflow (+1..2 cr.) so the cycle isn't left way below the range when avoidable
      if (usedCredits < minCr) {
        const remainingEligible = eligible
          .filter((c) => !chosen.includes(c) && parseCredits(c.credits) > 0)
          .sort((a, b) => parseCredits(a.credits) - parseCredits(b.credits));
        if (remainingEligible.length > 0) {
          const smallest = remainingEligible[0];
          const sCred = parseCredits(smallest.credits);
          if (
            Math.abs(usedCredits + sCred - targetCr) < Math.abs(usedCredits - targetCr) &&
            usedCredits + sCred <= maxCr + 2
          ) {
            chosen.push(smallest);
            usedCredits += sCred;
          }
        }
      }

      return chosen;
    };

    if (smartCyclesCount === 'ACTIVE') {
      if (!activeDraft) return;
      const satisfied = new Set(baseSatisfied);
      const activeIdx = Math.max(
        0,
        draftCycles.findIndex((d) => d.id === activeDraft.id)
      );
      const alreadyAssignedInOtherDrafts = new Set<string>();
      draftCycles.forEach((d, idx) => {
        if (d.id !== activeDraft.id) {
          d.courseCodes.forEach((code) => alreadyAssignedInOtherDrafts.add(code));
        }
        if (idx < activeIdx) {
          d.courseCodes.forEach((code) => satisfied.add(code));
        }
      });

      const remainingPool = courses.filter(
        (c) => !satisfied.has(c.code) && !alreadyAssignedInOtherDrafts.has(c.code)
      );
      const remainingCodes = new Set(remainingPool.map((c) => c.code));
      const targetCr = (minCr + maxCr) / 2;
      const chosen = packBalancedCycle(
        remainingPool,
        satisfied,
        targetCr,
        6,
        remainingCodes
      );
      const chosenCodes = chosen.map((c) => c.code);
      const totalCr = chosen.reduce((s, c) => s + parseCredits(c.credits), 0);

      setDraftCycles((prev) =>
        prev.map((d) =>
          d.id === activeDraft.id ? { ...d, courseCodes: chosenCodes } : d
        )
      );
      setSmartSummary(
        `Se armó "${activeDraft.name}" con ${chosen.length} cursos (${formatCredits(totalCr)} cr. dentro del rango objetivo ${formatCredits(minCr)}–${formatCredits(maxCr)} cr.).`
      );
      return;
    }

    // Multi-cycle smart generation with dynamic equitable targets + post-pass rebalancing
    const satisfied = new Set(baseSatisfied);
    let remainingPool = courses.filter((c) => !satisfied.has(c.code));
    const totalPoolCredits = remainingPool.reduce((s, c) => s + parseCredits(c.credits), 0);
    const midCr = (minCr + maxCr) / 2;

    const requestedCycles =
      smartCyclesCount === 'ALL'
        ? Math.max(1, Math.min(12, Math.ceil(totalPoolCredits / Math.max(1, midCr))))
        : smartCyclesCount;

    const cycleBuckets: Course[][] = [];

    for (let i = 0; i < requestedCycles; i++) {
      if (remainingPool.length === 0) break;
      const cyclesLeft = Math.max(1, requestedCycles - i);
      const remCredits = remainingPool.reduce((s, c) => s + parseCredits(c.credits), 0);

      // Equitable credit target for this cycle: share of remaining credits clamped to [minCr, maxCr]
      // (or equal share if total remaining credits are less than minCr * cyclesLeft)
      const equalShareCr = remCredits / cyclesLeft;
      const targetCr =
        remCredits < minCr * cyclesLeft
          ? Math.min(maxCr, Math.max(equalShareCr, minCr * 0.85))
          : Math.min(maxCr, Math.max(minCr, equalShareCr));

      const targetCount = Math.max(
        2,
        Math.min(7, Math.ceil(remainingPool.length / cyclesLeft))
      );

      const remainingCodes = new Set(remainingPool.map((c) => c.code));
      const chosen = packBalancedCycle(
        remainingPool,
        satisfied,
        targetCr,
        targetCount,
        remainingCodes
      );
      if (chosen.length === 0) break;

      const chosenSet = new Set(chosen.map((c) => c.code));
      chosen.forEach((c) => satisfied.add(c.code));
      remainingPool = remainingPool.filter((c) => !chosenSet.has(c.code));
      cycleBuckets.push(chosen);
    }

    // If 'ALL' was selected and some courses still remain because of prerequisite depth, continue until empty
    while (smartCyclesCount === 'ALL' && remainingPool.length > 0 && cycleBuckets.length < 12) {
      const remainingCodes = new Set(remainingPool.map((c) => c.code));
      const chosen = packBalancedCycle(remainingPool, satisfied, midCr, 6, remainingCodes);
      if (chosen.length === 0) break;
      const chosenSet = new Set(chosen.map((c) => c.code));
      chosen.forEach((c) => satisfied.add(c.code));
      remainingPool = remainingPool.filter((c) => !chosenSet.has(c.code));
      cycleBuckets.push(chosen);
    }

    // Post-Pass Rebalancing across consecutive cycles for equitable credits and course counts
    const getBucketCredits = (b: Course[]) =>
      b.reduce((s, c) => s + parseCredits(c.credits), 0);

    const canMoveToLater = (course: Course, fromIdx: number): boolean => {
      // A course in cycle fromIdx can move to fromIdx + 1 only if no course in fromIdx + 1 depends on it
      const nextBucket = cycleBuckets[fromIdx + 1];
      if (!nextBucket) return false;
      return !nextBucket.some((nextCourse) =>
        nextCourse.prereqs.some((rawP) => normCode(rawP) === course.code)
      );
    };

    const canMoveToEarlier = (course: Course, fromIdx: number): boolean => {
      // A course in cycle fromIdx can move to fromIdx - 1 only if all its prereqs are satisfied BEFORE fromIdx - 1
      if (fromIdx <= 0) return false;
      const satisfiedBeforeEarlier = new Set(baseSatisfied);
      for (let k = 0; k < fromIdx - 1; k++) {
        cycleBuckets[k].forEach((c) => satisfiedBeforeEarlier.add(c.code));
      }
      return isEligible(course, satisfiedBeforeEarlier);
    };

    for (let pass = 0; pass < 10; pass++) {
      let improved = false;
      for (let i = 0; i < cycleBuckets.length - 1; i++) {
        const bucketA = cycleBuckets[i];
        const bucketB = cycleBuckets[i + 1];
        const crA = getBucketCredits(bucketA);
        const crB = getBucketCredits(bucketB);
        const diffBefore = Math.abs(crA - crB) + Math.abs(bucketA.length - bucketB.length) * 1.5;

        // Case 1: Bucket A is heavier than Bucket B -> try moving a leaf course from A to B
        if (crA > crB + 1 || bucketA.length > bucketB.length + 1) {
          const candidatesA = bucketA.filter((c) => canMoveToLater(c, i));
          let bestCandidate: Course | null = null;
          let bestDiff = diffBefore;

          for (const cand of candidatesA) {
            const cCr = parseCredits(cand.credits);
            const nextCrA = crA - cCr;
            const nextCrB = crB + cCr;
            if (nextCrB > maxCr) continue;
            // Avoid dropping A below minCr unless B is currently even further below minCr
            if (nextCrA < minCr && crB >= minCr) continue;
            const diffAfter =
              Math.abs(nextCrA - nextCrB) +
              Math.abs(bucketA.length - 1 - (bucketB.length + 1)) * 1.5;
            if (diffAfter + 0.1 < bestDiff) {
              bestDiff = diffAfter;
              bestCandidate = cand;
            }
          }

          if (bestCandidate) {
            cycleBuckets[i] = bucketA.filter((c) => c.code !== bestCandidate!.code);
            cycleBuckets[i + 1] = [...bucketB, bestCandidate];
            improved = true;
            continue;
          }
        }

        // Case 2: Bucket B is heavier than Bucket A (or A is below minCr) -> try pulling an eligible course from B to A
        if (crB > crA + 1 || crA < minCr || bucketB.length > bucketA.length + 1) {
          const candidatesB = bucketB.filter((c) => canMoveToEarlier(c, i + 1));
          let bestCandidate: Course | null = null;
          let bestDiff = diffBefore;

          for (const cand of candidatesB) {
            const cCr = parseCredits(cand.credits);
            const nextCrA = crA + cCr;
            const nextCrB = crB - cCr;
            if (nextCrA > maxCr) continue;
            if (nextCrB < minCr && crA >= minCr) continue;
            const diffAfter =
              Math.abs(nextCrA - nextCrB) +
              Math.abs(bucketA.length + 1 - (bucketB.length - 1)) * 1.5;
            if (diffAfter + 0.1 < bestDiff || (crA < minCr && nextCrA <= maxCr && nextCrB >= Math.min(minCr, crA))) {
              bestDiff = diffAfter;
              bestCandidate = cand;
            }
          }

          if (bestCandidate) {
            cycleBuckets[i] = [...bucketA, bestCandidate];
            cycleBuckets[i + 1] = bucketB.filter((c) => c.code !== bestCandidate!.code);
            improved = true;
          }
        }
      }
      if (!improved) break;
    }

    const generatedDrafts: DraftCycle[] = cycleBuckets
      .filter((b) => b.length > 0)
      .map((bucket, idx) => ({
        id: `draft-smart-${Date.now()}-${idx + 1}`,
        name: `Boceto Ciclo ${idx + 1}`,
        courseCodes: bucket.map((c) => c.code),
      }));

    if (generatedDrafts.length > 0) {
      const totalAssignedCourses = cycleBuckets.reduce((s, b) => s + b.length, 0);
      const perCycleSummary = cycleBuckets
        .filter((b) => b.length > 0)
        .map(
          (b, idx) =>
            `C${idx + 1}: ${b.length} cursos (${formatCredits(getBucketCredits(b))} cr.)`
        )
        .join(' · ');

      setDraftCycles(generatedDrafts);
      setActiveDraftId(generatedDrafts[0].id);
      setSmartSummary(
        `Armado equitativo completado (${totalAssignedCourses} cursos en ${generatedDrafts.length} ciclos, rango ${formatCredits(minCr)}–${formatCredits(maxCr)} cr.): ${perCycleSummary}`
      );
    } else {
      setSmartSummary(
        'No se encontraron cursos pendientes elegibles para armar con los criterios seleccionados.'
      );
    }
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

      {/* Collapsible Smart Cycle Builder Section */}
      <section
        aria-label="Armado inteligente de ciclos"
        className="bg-light-surface-container-lowest border border-light-primary/30 rounded-[12px] overflow-hidden shadow-2xs"
      >
        {/* Compressed Header Bar (Always Visible) */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isSmartPanelOpen}
          onClick={() => setIsSmartPanelOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsSmartPanelOpen((prev) => !prev);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-light-primary-container/35 hover:bg-light-primary-container/50 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-[7px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h2 className="font-title text-title-sm text-light-on-surface">
                Armado inteligente y equitativo
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {smartMinInput && smartMaxInput
                  ? `Rango: ${smartMinInput}–${smartMaxInput} cr.`
                  : 'Rango: sin definir'}
              </span>
              <span className="hidden sm:inline font-body text-body-sm text-light-on-surface-variant">
                · Balancea cursos, créditos y prerrequisitos automáticamente
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-label text-label-sm text-light-primary">
              {isSmartPanelOpen ? 'Ocultar opciones' : 'Configurar y armar'}
            </span>
            {isSmartPanelOpen ? (
              <ChevronUp className="w-4 h-4 text-light-primary" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-light-primary" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Collapsible Body */}
        {isSmartPanelOpen && (
          <div className="p-4 border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {/* Step 1: Required Credit Range */}
              <div className="flex flex-col justify-between gap-2.5 p-3 rounded-[10px] bg-light-surface-container-low border border-light-outline-variant">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wide">
                    1. Rango de créditos por ciclo (obligatorio)
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    Define el mínimo y máximo aproximado para repartir la carga de forma equitativa.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="smart-min-credits"
                      className="block font-label text-label-sm text-light-on-surface-variant mb-1"
                    >
                      Mínimo
                    </label>
                    <input
                      id="smart-min-credits"
                      type="number"
                      min={1}
                      max={45}
                      placeholder="Ej. 18"
                      value={smartMinInput}
                      onChange={(e) => {
                        setSmartMinInput(e.target.value);
                        setSmartError(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant font-mono text-body-sm text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
                    />
                  </div>
                  <span className="text-light-on-surface-variant font-body text-body-sm pt-4">
                    —
                  </span>
                  <div className="flex-1">
                    <label
                      htmlFor="smart-max-credits"
                      className="block font-label text-label-sm text-light-on-surface-variant mb-1"
                    >
                      Máximo
                    </label>
                    <input
                      id="smart-max-credits"
                      type="number"
                      min={1}
                      max={45}
                      placeholder="Ej. 22"
                      value={smartMaxInput}
                      onChange={(e) => {
                        setSmartMaxInput(e.target.value);
                        setSmartError(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant font-mono text-body-sm text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Rápidos:
                  </span>
                  {SMART_RANGE_PRESETS.map((preset) => {
                    const isSelected =
                      Number(smartMinInput) === preset.min &&
                      Number(smartMaxInput) === preset.max;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setSmartMinInput(String(preset.min));
                          setSmartMaxInput(String(preset.max));
                          setSmartError(null);
                        }}
                        className={
                          isSelected
                            ? 'px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums cursor-pointer'
                            : 'px-2 py-0.5 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm tabular-nums hover:bg-light-surface-container cursor-pointer'
                        }
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Scope & Assumptions */}
              <div className="flex flex-col justify-between gap-2.5 p-3 rounded-[10px] bg-light-surface-container-low border border-light-outline-variant">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wide">
                    2. Ciclos a proyectar
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    Elige si quieres armar solo el boceto activo o varios ciclos seguidos.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="smart-cycles-select"
                    className="block font-label text-label-sm text-light-on-surface-variant mb-1"
                  >
                    Alcance del armado
                  </label>
                  <select
                    id="smart-cycles-select"
                    value={smartCyclesCount}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'ACTIVE' || val === 'ALL') {
                        setSmartCyclesCount(val);
                      } else {
                        setSmartCyclesCount(Number(val));
                      }
                    }}
                    className="w-full px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-lg text-light-on-surface focus:outline-none focus:border-light-primary cursor-pointer"
                  >
                    <option value="ACTIVE">
                      Solo destino activo ({activeDraft?.name || 'Boceto'})
                    </option>
                    <option value={1}>Próximo 1 ciclo</option>
                    <option value={2}>Próximos 2 ciclos</option>
                    <option value={3}>Próximos 3 ciclos</option>
                    <option value={4}>Próximos 4 ciclos</option>
                    <option value="ALL">Todos los ciclos restantes</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={assumeInProgressPassed}
                    onChange={(e) => setAssumeInProgressPassed(e.target.checked)}
                    className="accent-light-primary rounded cursor-pointer shrink-0"
                  />
                  <span>Asumir cursos &quot;En curso&quot; como aprobados</span>
                </label>
              </div>

              {/* Step 3: Generate Action */}
              <div className="flex flex-col justify-between gap-2.5 p-3 rounded-[10px] bg-light-primary-container/25 border border-light-primary/25">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wide">
                    3. Generar distribución
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    Prioriza prerrequisitos, cursos que abren cadenas largas y equilibra créditos y número de cursos entre cada ciclo.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSmartBuild}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 transition-opacity cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Generar armado inteligente</span>
                </button>
              </div>
            </div>

            {smartError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] bg-in-progress-container border border-in-progress/40 font-body text-body-sm text-on-in-progress-container"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{smartError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSmartError(null)}
                  aria-label="Cerrar alerta"
                  className="p-0.5 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {smartSummary && (
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-light-primary/20 bg-light-surface-container-low font-body text-body-sm text-light-on-surface">
            <span className="inline-flex items-center gap-2">
              <Check className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <span>{smartSummary}</span>
            </span>
            <button
              type="button"
              onClick={() => setSmartSummary(null)}
              aria-label="Cerrar resumen de armado inteligente"
              className="p-0.5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {plannerBlockAlert && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-[10px] bg-light-error-container border border-light-error/40 font-body text-body-sm text-light-on-error-container"
        >
          <span className="inline-flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{plannerBlockAlert}</span>
          </span>
          <button
            type="button"
            onClick={() => setPlannerBlockAlert(null)}
            aria-label="Cerrar aviso de bloqueo"
            className="p-0.5 hover:opacity-80 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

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
              <option value={0}>Electivos</option>
            </select>
          </div>

          {/* Status Filter Chips */}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar catálogo por estado">
            {(
              [
                { value: 'AVAILABLE', label: 'Por llevar' },
                { value: 'ALL', label: 'Todos' },
                { value: 'ELECTIVO', label: 'Electivos' },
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
                const isAssignedElsewhere = !isInActiveDraft && assignedDrafts.length > 0;
                const missingPrereqs = getMissingPrereqs(course, activeDraftIndex);
                const sameDraftPrereqs = getPrereqsInSameDraft(course, activeDraftIndex);
                const isBlockedByPrereq =
                  !isInActiveDraft && !isAssignedElsewhere && missingPrereqs.length > 0;
                const credNum = parseCredits(course.credits);
                const unlockedCourses = (unlocksMap.get(course.code) || [])
                  .map((uCode) => courseMap.get(uCode))
                  .filter((c): c is Course => Boolean(c));
                const isExpanded = expandedCourseCode === course.code;

                return (
                  <div
                    key={course.code}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedCourseCode((prev) => (prev === course.code ? null : course.code))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedCourseCode((prev) =>
                          prev === course.code ? null : course.code
                        );
                      }
                    }}
                    className={`flex flex-col gap-2.5 p-3 rounded-[10px] border transition-colors cursor-pointer ${
                      isExpanded
                        ? 'bg-light-surface-container border-light-primary ring-1 ring-light-primary/20'
                        : isBlockedByPrereq
                          ? 'bg-light-surface-container-low/60 border-light-outline-variant/70'
                          : 'bg-light-surface-container-low border-light-outline-variant hover:border-light-primary/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-mono text-mono-sm text-light-primary">
                            {course.code}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            · {course.type === 'E' || course.cycle === 0 ? 'Electivo' : `Ciclo ${course.cycle}`}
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

                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                            <GitBranch className="w-3 h-3 text-success" aria-hidden="true" />
                            <span>
                              {unlockedCourses.length === 0
                                ? 'No abre cursos'
                                : unlockedCourses.length === 1
                                  ? 'Abre 1 curso'
                                  : `Abre ${unlockedCourses.length} cursos`}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3 h-3" aria-hidden="true" />
                            )}
                          </span>

                          {missingPrereqs.length > 0 && !isInActiveDraft && (
                            <span
                              title={`Prerrequisitos pendientes: ${missingPrereqs
                                .map((p) => p.name)
                                .join(', ')}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-light-error-container text-light-on-error-container font-label text-label-sm"
                            >
                              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>
                                {sameDraftPrereqs.length > 0
                                  ? `Requisito en este mismo ciclo: ${sameDraftPrereqs.map((p) => p.name).join(', ')}`
                                  : `Requiere llevar antes: ${missingPrereqs.map((p) => p.name).join(', ')}`}
                              </span>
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
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCourseInActiveDraft(course.code);
                        }}
                        className={
                          isInActiveDraft
                            ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-success-container text-on-success-container font-label text-label-sm shrink-0 hover:opacity-90 cursor-pointer'
                            : isBlockedByPrereq || isAssignedElsewhere
                              ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm shrink-0 opacity-75 cursor-not-allowed'
                              : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-light-surface-container-lowest text-light-primary border border-light-primary/40 font-label text-label-sm shrink-0 hover:bg-light-primary-container/40 cursor-pointer'
                        }
                      >
                        {isInActiveDraft ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Agregado</span>
                          </>
                        ) : isAssignedElsewhere ? (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Asignado</span>
                          </>
                        ) : isBlockedByPrereq ? (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Bloqueado</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Agregar</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Expanded Section: Connected Subsequent Courses (Unlocks) */}
                    {isExpanded && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-2.5 border-t border-light-outline-variant flex flex-col gap-2 cursor-default"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-sm text-on-success-container uppercase tracking-wide">
                            Cursos que abre (posteriores)
                          </span>
                          <button
                            type="button"
                            onClick={() => onInspectCourse(course.code)}
                            className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                          >
                            Ver ficha completa
                          </button>
                        </div>

                        {unlockedCourses.length === 0 ? (
                          <p className="font-body text-body-sm text-light-on-surface-variant italic">
                            Este curso no es prerrequisito directo de ningún curso posterior.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            {unlockedCourses.map((unlocked) => {
                              const uMeta = STATUS_META[unlocked.status] || STATUS_META.PENDIENTE;
                              const uCred = parseCredits(unlocked.credits);
                              const uDrafts = courseDraftIndexMap.get(unlocked.code) || [];

                              return (
                                <div
                                  key={unlocked.code}
                                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] bg-success-container/35 border border-success/30"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => onInspectCourse(unlocked.code)}
                                        className="font-mono text-mono-sm text-light-primary hover:underline cursor-pointer"
                                      >
                                        {unlocked.code}
                                      </button>
                                      <span className="font-label text-label-sm text-light-on-surface-variant">
                                        · {unlocked.type === 'E' || unlocked.cycle === 0 ? 'Electivo' : `Ciclo ${unlocked.cycle}`}
                                      </span>
                                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                        · {uCred > 0 ? `${formatCredits(uCred)} cr.` : '— cr.'}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded-full ${uMeta.badgeBg} font-label text-label-sm`}
                                      >
                                        {uMeta.label}
                                      </span>
                                      {uDrafts.map(({ draft }) => (
                                        <span
                                          key={draft.id}
                                          className="px-1.5 py-0.5 rounded-[4px] bg-light-primary-container text-light-on-primary-container font-label text-label-sm"
                                        >
                                          En {draft.name}
                                        </span>
                                      ))}
                                    </div>
                                    <p className="font-title text-title-sm text-light-on-surface leading-snug mt-0.5">
                                      {unlocked.name}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Draft Cycles Board (single horizontal row with scroll) */}
        <section
          aria-label="Bocetos de ciclos armados"
          className="lg:col-span-7 min-w-0 flex flex-col gap-4"
        >
          <div className="flex flex-row gap-4 overflow-x-auto pb-3 board-scroll items-start">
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
                  className={`w-[320px] sm:w-[340px] shrink-0 flex flex-col gap-3 rounded-[12px] p-4 bg-light-surface-container-lowest border transition-colors ${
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
                                  · {course.type === 'E' || course.cycle === 0 ? 'Electivo' : `Ciclo ${course.cycle}`} ·{' '}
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
