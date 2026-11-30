import type { Course, CourseStatus, FilterValue, StatusMeta } from '../types/curriculum';

export const CODE_ALIASES: Record<string, string> = {
  '10000010N2': '100000I0N2',
  '10000010N3': '100000I0N3',
  '10000010N6': '100000I0N6',
  '10000010N6_ALT': '10000010N6',
  '100000S158': '100000S158',
  '100000SI58': '100000S158',
  '100000S146': '100000S146',
  '100000SI46': '100000S146',
  '10000010N6_ID': '10000010N6',
  '100000N10I': '100000N101',
  '100000I60N': '100000160N',
  '100000N21I': '100000N211',
  '100000164M': '100000I64M',
  '100000R107': '100000RI07',
};

export function normCode(c: string): string {
  if (!c) return '';
  const clean = c.trim().toUpperCase();
  if (clean === '100000I0N6') return '10000010N6';
  return CODE_ALIASES[clean] || clean;
}

export const NIVELACION_MAP: Record<string, string> = {
  '100000X101': 'Nivelación de Redacción',
  '100000X104': 'Nivelación de Matemática - Ingeniería',
};

export const STATUS_ORDER: CourseStatus[] = [
  'APROBADO',
  'EN CURSO',
  'DESAPROBADO',
  'CONVALIDADO',
  'PENDIENTE',
];

export const FILTER_OPTIONS: { value: FilterValue; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'APROBADO', label: 'Aprobado' },
  { value: 'EN CURSO', label: 'En curso' },
  { value: 'DESAPROBADO', label: 'Desaprobado' },
  { value: 'CONVALIDADO', label: 'Convalidado' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'ELECTIVO', label: 'Electivos' },
];

export const STATUS_META: Record<CourseStatus, StatusMeta> = {
  APROBADO: {
    label: 'Aprobado',
    badgeBg: 'bg-success-container text-on-success-container',
    cardBorder: 'border-success/40',
  },
  'EN CURSO': {
    label: 'En curso',
    badgeBg: 'bg-in-progress-container text-on-in-progress-container',
    cardBorder: 'border-in-progress/50',
  },
  DESAPROBADO: {
    label: 'Desaprobado',
    badgeBg: 'bg-light-error-container text-light-on-error-container',
    cardBorder: 'border-light-error/50',
  },
  CONVALIDADO: {
    label: 'Convalidado',
    badgeBg: 'bg-validated-container text-on-validated-container',
    cardBorder: 'border-validated/40',
  },
  PENDIENTE: {
    label: 'Pendiente',
    badgeBg: 'bg-pending-container text-on-pending-container',
    cardBorder: 'border-light-outline-variant',
  },
};

export const INITIAL_COURSES: Course[] = [
  // CICLO 1
  { code: '100000I0N2', name: 'Matemática I', cycle: 1, hours: '-', credits: '-', type: 'O', prereqs: ['100000X104'], status: 'APROBADO' },
  { code: '100000107N', name: 'Principios de Algoritmos', cycle: 1, hours: '2', credits: '2', type: 'O', prereqs: [], status: 'APROBADO' },
  { code: '100000N091', name: 'Individuo y Medio Ambiente', cycle: 1, hours: '2', credits: '2', type: 'O', prereqs: [], status: 'APROBADO' },
  { code: '100000VU01', name: 'Introducción a la Vida Universitaria', cycle: 1, hours: '2', credits: '2', type: 'O', prereqs: [], status: 'APROBADO' },
  { code: '100000N031', name: 'Inglés I', cycle: 1, hours: '3', credits: '3', type: 'O', prereqs: [], status: 'APROBADO' },
  { code: '100000N011', name: 'Comprensión y Redacción de Textos I', cycle: 1, hours: '-', credits: '-', type: 'O', prereqs: ['100000X101'], status: 'APROBADO' },

  // CICLO 2
  { code: '100000N061', name: 'Problemas y Desafíos en el Perú Actual', cycle: 2, hours: '3', credits: '3', type: 'O', prereqs: ['100000N091', '100000N011'], status: 'APROBADO' },
  { code: '100000113N', name: 'Estadística Descriptiva y Probabilidades', cycle: 2, hours: '3', credits: '3', type: 'O', prereqs: ['100000I0N2'], status: 'APROBADO' },
  { code: '100000I0N3', name: 'Matemática II', cycle: 2, hours: '4', credits: '-', type: 'O', prereqs: ['100000I0N2'], status: 'CONVALIDADO' },
  { code: '100000SI13', name: 'Matemática Discreta', cycle: 2, hours: '2', credits: '2', type: 'O', prereqs: ['100000I0N2'], status: 'APROBADO' },
  { code: '100000N051', name: 'Inglés II', cycle: 2, hours: '3', credits: '3', type: 'O', prereqs: ['100000N031'], status: 'CONVALIDADO' },
  { code: '100000A16E', name: 'Comprensión y Redacción de Textos II', cycle: 2, hours: '-', credits: '-', type: 'O', prereqs: ['100000N011'], status: 'APROBADO' },
  { code: '100000T150', name: 'Introducción a las TIC', cycle: 2, hours: '3', credits: '2', type: 'O', prereqs: ['100000VU01'], status: 'APROBADO' },

  // CICLO 3
  { code: '10000010N6', name: 'Cálculo I', cycle: 3, hours: '4', credits: '-', type: 'O', prereqs: ['100000I0N3'], status: 'APROBADO' },
  { code: '100000F112', name: 'Laboratorio de Mecánica Clásica', cycle: 3, hours: '0.44', credits: '0.22', type: 'O', prereqs: ['100000I0N3'], status: 'APROBADO' },
  { code: '100000F111', name: 'Mecánica Clásica', cycle: 3, hours: '4.56', credits: '3.78', type: 'O', prereqs: ['100000I0N3'], status: 'APROBADO' },
  { code: '100000117N', name: 'Estadística Inferencial', cycle: 3, hours: '4', credits: '4', type: 'O', prereqs: ['100000113N'], status: 'APROBADO' },
  { code: '100000N081', name: 'Inglés III', cycle: 3, hours: '3', credits: '3', type: 'O', prereqs: ['100000N051'], status: 'CONVALIDADO' },
  { code: '100000N07C', name: 'Ciudadanía y Reflexión Ética', cycle: 3, hours: '3', credits: '3', type: 'O', prereqs: ['100000N091', '100000N011'], status: 'APROBADO' },
  { code: '100000150N', name: 'Taller de Programación', cycle: 3, hours: '4', credits: '3', type: 'O', prereqs: ['100000T150', '100000107N'], status: 'APROBADO' },

  // CICLO 4
  { code: '10000011N0', name: 'Cálculo II', cycle: 4, hours: '2', credits: '2', type: 'O', prereqs: ['10000010N6'], status: 'EN CURSO' },
  { code: '100000F212', name: 'Lab. Fundamentos de Electromagnetismo', cycle: 4, hours: '0.44', credits: '0.22', type: 'O', prereqs: ['100000F112', '100000F111', '10000010N6'], status: 'APROBADO' },
  { code: '100000F211', name: 'Fundamentos de Electromagnetismo', cycle: 4, hours: '4.56', credits: '3.78', type: 'O', prereqs: ['100000F112', '100000F111', '10000010N6'], status: 'APROBADO' },
  { code: '100000SI35', name: 'Análisis y Diseño de Algoritmos', cycle: 4, hours: '-', credits: '3', type: 'O', prereqs: ['100000SI13', '100000150N'], status: 'APROBADO' },
  { code: '100000N02C', name: 'Investigación Académica', cycle: 4, hours: '4', credits: '-', type: 'O', prereqs: ['100000N091'], status: 'PENDIENTE' },
  { code: '100000N101', name: 'Inglés IV', cycle: 4, hours: '3', credits: '3', type: 'O', prereqs: ['100000N081'], status: 'PENDIENTE' },
  { code: '100000155N', name: 'Programación Orientada a Objetos', cycle: 4, hours: '4', credits: '3', type: 'O', prereqs: ['100000150N'], status: 'APROBADO' },
  { code: '100000152N', name: 'Base de Datos', cycle: 4, hours: '-', credits: '3', type: 'O', prereqs: ['100000150N'], status: 'APROBADO' },

  // CICLO 5
  { code: '100000104N', name: 'Herramientas Informáticas Toma de Decisiones', cycle: 5, hours: '2', credits: '2', type: 'O', prereqs: [], status: 'APROBADO' },
  { code: '100000S147', name: 'Diseño de Patrones', cycle: 5, hours: '3', credits: '2', type: 'O', prereqs: ['100000152N', '100000155N'], status: 'APROBADO' },
  { code: '100000S146', name: 'Base de Datos II', cycle: 5, hours: '4', credits: '-', type: 'O', prereqs: ['100000152N'], status: 'APROBADO' },
  { code: '100000141N', name: 'Redes y Comunicación de Datos I', cycle: 5, hours: '4', credits: '-', type: 'O', prereqs: ['100000155N'], status: 'APROBADO' },
  { code: '100000157N', name: 'Taller de Programación Web', cycle: 5, hours: '3', credits: '2', type: 'O', prereqs: ['100000152N'], status: 'APROBADO' },
  { code: '100000156N', name: 'Sistemas Operativos', cycle: 5, hours: '4', credits: '3', type: 'O', prereqs: ['100000152N'], status: 'APROBADO' },
  { code: '100000153N', name: 'Algoritmos y Estructuras de Datos', cycle: 5, hours: '4', credits: '3', type: 'O', prereqs: ['100000SI35', '100000155N'], status: 'APROBADO' },

  // CICLO 6
  { code: '100000S158', name: 'Hojas de Estilo en Cascada Avanzado', cycle: 6, hours: '2', credits: '2', type: 'O', prereqs: ['100000157N'], status: 'EN CURSO' },
  { code: '100000SI57', name: 'Marcos de Desarrollo Web', cycle: 6, hours: '4', credits: '3', type: 'O', prereqs: ['100000157N'], status: 'EN CURSO' },
  { code: '100000SI56', name: 'JavaScript Avanzado', cycle: 6, hours: '4', credits: '3', type: 'O', prereqs: ['100000157N'], status: 'EN CURSO' },
  { code: '100000133N', name: 'Gestión de Proyectos', cycle: 6, hours: '3', credits: '3', type: 'O', prereqs: ['100000104N'], status: 'EN CURSO' },
  { code: '100000N211', name: 'Administración y Org. de Empresas', cycle: 6, hours: '3', credits: '3', type: 'O', prereqs: [], status: 'EN CURSO' },
  { code: '100000160N', name: 'Análisis y Diseño de Sist. de Información', cycle: 6, hours: '4', credits: '4', type: 'O', prereqs: ['100000153N'], status: 'EN CURSO' },
  { code: '100000158N', name: 'Curso Integrador I: Sistemas - Software', cycle: 6, hours: '-', credits: '3', type: 'O', prereqs: ['100000153N'], status: 'PENDIENTE' },

  // CICLO 7
  { code: '100000ST61', name: 'Desarrollo Web Integrado', cycle: 7, hours: '3', credits: '2', type: 'O', prereqs: ['100000S158', '100000SI57', '100000SI56'], status: 'PENDIENTE' },
  { code: '100000145N', name: 'Seguridad Informática', cycle: 7, hours: '4', credits: '3', type: 'O', prereqs: ['100000141N'], status: 'PENDIENTE' },
  { code: '100000S61T', name: 'Herramientas de Desarrollo', cycle: 7, hours: '4', credits: '3', type: 'O', prereqs: ['100000SI57', '100000SI56', '100000S158'], status: 'PENDIENTE' },
  { code: '100000S169', name: 'Teoría de Sistemas', cycle: 7, hours: '3', credits: '3', type: 'O', prereqs: ['100000153N', '100000T150'], status: 'PENDIENTE' },
  { code: '100000S168', name: 'Lenguajes de Programación', cycle: 7, hours: '2', credits: '2', type: 'O', prereqs: ['100000153N'], status: 'EN CURSO' },
  { code: '100000SI67', name: 'Diseño de Productos y Servicios', cycle: 7, hours: '3', credits: '3', type: 'O', prereqs: ['100000N211'], status: 'PENDIENTE' },
  { code: '100000SI66', name: 'Liderazgo y Gestión de Equipos', cycle: 7, hours: '4', credits: '3', type: 'O', prereqs: ['100000N211'], status: 'PENDIENTE' },

  // CICLO 8
  { code: '100000S73T', name: 'Herramientas de Prototipado', cycle: 8, hours: '4', credits: '3', type: 'O', prereqs: ['100000SI67'], status: 'PENDIENTE' },
  { code: '100000S72T', name: 'Gestión del Servicio TI', cycle: 8, hours: '4', credits: '3', type: 'O', prereqs: ['100000160N'], status: 'PENDIENTE' },
  { code: '100000S71T', name: 'Negociación y Narrativa', cycle: 8, hours: '2', credits: '2', type: 'O', prereqs: ['100000N211'], status: 'PENDIENTE' },
  { code: '100000TD09', name: 'Innovación y Transformación Digital', cycle: 8, hours: '4', credits: '3', type: 'O', prereqs: ['100000160N'], status: 'PENDIENTE' },
  { code: '100000H01C', name: 'Herramientas para la Comunicación Efectiva', cycle: 8, hours: '3', credits: '3', type: 'O', prereqs: ['100000158N'], status: 'PENDIENTE' },
  { code: '100000S061', name: 'Diseño e Impl. de Arquitectura Empresarial', cycle: 8, hours: '-', credits: '3', type: 'O', prereqs: ['100000160N'], status: 'PENDIENTE' },
  { code: '100000162N', name: 'Inteligencia de Negocios', cycle: 8, hours: '-', credits: '-', type: 'O', prereqs: ['100000S61T', '100000S146'], status: 'PENDIENTE' },

  // CICLO 9
  { code: '100000S187', name: 'Interacción Hombre Máquina', cycle: 9, hours: '3', credits: '3', type: 'O', prereqs: ['100000SI67', '100000160N'], status: 'PENDIENTE' },
  { code: '100000S021', name: 'Gestión del Conocimiento', cycle: 9, hours: '3', credits: '2', type: 'O', prereqs: ['100000162N'], status: 'PENDIENTE' },
  { code: '100000S071', name: 'Planeamiento Estratégico de las TICs', cycle: 9, hours: '4', credits: '-', type: 'O', prereqs: ['100000S061'], status: 'PENDIENTE' },
  { code: '100000S186', name: 'Sistemas de Información Empresarial', cycle: 9, hours: '3', credits: '3', type: 'O', prereqs: ['100000160N', '100000N211'], status: 'PENDIENTE' },
  { code: '100000S091', name: 'Curso Integrador II: Sistemas', cycle: 9, hours: '4', credits: '3', type: 'O', prereqs: ['100000162N', '100000S061', '100000158N'], status: 'PENDIENTE' },
  { code: '100000S182', name: 'Formación para la Investigación - Sistemas', cycle: 9, hours: '-', credits: '-', type: 'O', prereqs: ['100000N02C', '100000158N', '100000A16E'], status: 'PENDIENTE' },

  // CICLO 10
  { code: '10000096SI', name: 'Herramientas de Desarrollo Prof. - TIC', cycle: 10, hours: '3', credits: '2', type: 'O', prereqs: ['100000TD09'], status: 'PENDIENTE' },
  { code: '100000S197', name: 'Servicios Cloud', cycle: 10, hours: '4', credits: '3', type: 'O', prereqs: ['100000141N'], status: 'PENDIENTE' },
  { code: '100000NI24', name: 'Ingeniería Económica', cycle: 10, hours: '3', credits: '3', type: 'O', prereqs: ['100000S186'], status: 'PENDIENTE' },
  { code: '100000N111', name: 'Formación para la Empleabilidad', cycle: 10, hours: '3', credits: '3', type: 'O', prereqs: ['100000H01C'], status: 'PENDIENTE' },
  { code: '100000N251', name: 'Ética Profesional', cycle: 10, hours: '2', credits: '2', type: 'O', prereqs: ['100000S182'], status: 'PENDIENTE' },
  { code: '100000S195', name: 'Taller de Investigación - Sistemas', cycle: 10, hours: '4', credits: '-', type: 'O', prereqs: ['100000S182'], status: 'PENDIENTE' },
  // ELECTIVOS
  { code: '100000ZZ28', name: 'Elementary Business English', cycle: 0, hours: '4', credits: '4', type: 'E', prereqs: ['100000N10I'], status: 'PENDIENTE' },
  { code: '100000I64M', name: 'Calidad de Software', cycle: 0, hours: '3', credits: '3', type: 'E', prereqs: ['100000I60N'], status: 'PENDIENTE' },
  { code: '100000RI07', name: 'Contabilidad General', cycle: 0, hours: '3', credits: '3', type: 'E', prereqs: ['100000N21I'], status: 'PENDIENTE' },
  { code: '100000CN47', name: 'Formación Profesional con Enfoque en Discapacidad e Inclusión', cycle: 0, hours: '3', credits: '3', type: 'E', prereqs: ['100000N07C'], status: 'PENDIENTE' },
];
