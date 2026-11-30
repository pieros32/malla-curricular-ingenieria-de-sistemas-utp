export type CourseStatus =
  | 'APROBADO'
  | 'EN CURSO'
  | 'DESAPROBADO'
  | 'CONVALIDADO'
  | 'PENDIENTE';

export type FilterValue = 'ALL' | CourseStatus | 'ELECTIVO';

export type CourseType = 'O' | 'E';

export interface Course {
  code: string;
  name: string;
  cycle: number;
  hours: string;
  credits: string;
  type: CourseType;
  prereqs: string[];
  status: CourseStatus;
}

export interface StatusMeta {
  label: string;
  badgeBg: string;
  cardBorder: string;
}

export interface ConnectionPath {
  id: string;
  d: string;
  kind: 'prereq' | 'unlock' | 'muted';
  opacity: number;
}

export type AppPage = 'curriculum' | 'planner';

export interface DraftCycle {
  id: string;
  name: string;
  courseCodes: string[];
}
