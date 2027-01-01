import {
  addDays,
  convertDate,
  convertInputDate,
  getIsoWeekKey,
  resolveSafeDate,
} from './calendar.js';
import { getLegalValuesForDate } from './legalRules.js';

export const PERIOD_TYPES = ['semanal', 'decadal', 'quincenal', 'mensual'];

export const PERIOD_META = {
  semanal: {
    key: 'semanal',
    label: 'Semanal',
    ofNoun: 'de la semana',
    inThisNoun: 'en esta semana',
    allNoun: 'toda la semana',
    choosePrompt: 'Ingresa tu salario mensual y elige la semana a liquidar.',
    startDateLabel: 'Fecha de inicio de la semana',
    prevLabel: 'Semana anterior',
    nextLabel: 'Semana siguiente',
    basicLabel: 'Salario básico semanal',
    provisionScope: 'semana',
    defaultCommercialDays: 7,
  },
  decadal: {
    key: 'decadal',
    label: '10 días',
    ofNoun: 'del periodo (10 días)',
    inThisNoun: 'en este periodo',
    allNoun: 'todo el periodo',
    choosePrompt: 'Ingresa tu salario mensual y elige el periodo de 10 días a liquidar.',
    startDateLabel: 'Fecha de inicio del periodo',
    prevLabel: 'Periodo anterior',
    nextLabel: 'Periodo siguiente',
    basicLabel: 'Salario básico (10 días)',
    provisionScope: '10 días',
    defaultCommercialDays: 10,
  },
  quincenal: {
    key: 'quincenal',
    label: 'Quincenal',
    ofNoun: 'de la quincena',
    inThisNoun: 'en esta quincena',
    allNoun: 'toda la quincena',
    choosePrompt: 'Ingresa tu salario mensual y elige la quincena a liquidar.',
    startDateLabel: 'Fecha de inicio de la quincena',
    prevLabel: 'Quincena anterior',
    nextLabel: 'Quincena siguiente',
    basicLabel: 'Salario básico quincenal',
    provisionScope: 'quincena',
    defaultCommercialDays: 15,
  },
  mensual: {
    key: 'mensual',
    label: 'Mensual',
    ofNoun: 'del mes',
    inThisNoun: 'en este mes',
    allNoun: 'todo el mes',
    choosePrompt: 'Ingresa tu salario mensual y elige el mes a liquidar.',
    startDateLabel: 'Fecha de inicio del mes',
    prevLabel: 'Mes anterior',
    nextLabel: 'Mes siguiente',
    basicLabel: 'Salario básico mensual',
    provisionScope: 'mes',
    defaultCommercialDays: 30,
  },
};

export function normalizePeriodType(periodType) {
  return Object.prototype.hasOwnProperty.call(PERIOD_META, periodType)
    ? periodType
    : 'quincenal';
}

function formatYearMonthPrefix(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Estrategias por frecuencia de pago (mes comercial colombiano de 30 días)
export const PERIOD_STRATEGIES = {
  semanal: {
    snapStart(d) {
      return getIsoWeekKey(d);
    },
    getCommercialDays() {
      return 7;
    },
    buildDates(startDateObj) {
      const year = startDateObj.getFullYear();
      const month = startDateObj.getMonth();
      const day = startDateObj.getDate();
      const dates = [];
      for (let i = 0; i < 7; i++) {
        dates.push(new Date(year, month, day + i));
      }
      return dates;
    },
    stepDate(base, direction) {
      return convertDate(addDays(base, direction >= 0 ? 7 : -7));
    },
  },
  decadal: {
    snapStart(d) {
      const dayNum = d.getDate();
      const cut = dayNum <= 10 ? '01' : dayNum <= 20 ? '11' : '21';
      return `${formatYearMonthPrefix(d)}-${cut}`;
    },
    getCommercialDays(startDateObj) {
      const day = startDateObj.getDate();
      if (day <= 10) return 10 - day + 1;
      if (day <= 20) return 20 - day + 1;
      return Math.max(1, 30 - day + 1);
    },
    buildDates(startDateObj) {
      const year = startDateObj.getFullYear();
      const month = startDateObj.getMonth();
      const day = startDateObj.getDate();
      const upperBound = day <= 10 ? 10 : day <= 20 ? 20 : 31;
      const dates = [];
      for (let i = 0; i < 12; i++) {
        const candidate = new Date(year, month, day + i);
        if (candidate.getMonth() === month && candidate.getDate() <= upperBound) {
          dates.push(candidate);
        }
      }
      return dates;
    },
    stepDate(base, direction) {
      const year = base.getFullYear();
      const month = base.getMonth();
      const day = base.getDate();
      if (direction >= 0) {
        if (day <= 10) return convertDate(new Date(year, month, 11));
        if (day <= 20) return convertDate(new Date(year, month, 21));
        return convertDate(new Date(year, month + 1, 1));
      }
      if (day <= 10) return convertDate(new Date(year, month - 1, 21));
      if (day <= 20) return convertDate(new Date(year, month, 1));
      return convertDate(new Date(year, month, 11));
    },
  },
  quincenal: {
    snapStart(d) {
      const cut = d.getDate() < 16 ? '01' : '16';
      return `${formatYearMonthPrefix(d)}-${cut}`;
    },
    getCommercialDays(startDateObj) {
      const day = startDateObj.getDate();
      if (day <= 15) {
        return 15 - day + 1;
      }
      return Math.max(1, 30 - day + 1);
    },
    buildDates(startDateObj) {
      const year = startDateObj.getFullYear();
      const month = startDateObj.getMonth();
      const day = startDateObj.getDate();
      const dates = [];
      if (day <= 15) {
        for (let i = 0; i < 16; i++) {
          const candidate = new Date(year, month, day + i);
          if (candidate.getDate() <= 15 && candidate.getMonth() === month) {
            dates.push(candidate);
          }
        }
      } else {
        for (let i = 0; i < 16; i++) {
          const candidate = new Date(year, month, day + i);
          if (candidate.getMonth() === month) {
            dates.push(candidate);
          }
        }
      }
      return dates;
    },
    stepDate(base, direction) {
      const year = base.getFullYear();
      const month = base.getMonth();
      const isFirstHalf = base.getDate() <= 15;
      if (direction >= 0) {
        return convertDate(isFirstHalf ? new Date(year, month, 16) : new Date(year, month + 1, 1));
      }
      return convertDate(isFirstHalf ? new Date(year, month - 1, 16) : new Date(year, month, 1));
    },
  },
  mensual: {
    snapStart(d) {
      return `${formatYearMonthPrefix(d)}-01`;
    },
    getCommercialDays(startDateObj) {
      return Math.max(1, 30 - startDateObj.getDate() + 1);
    },
    buildDates(startDateObj) {
      const year = startDateObj.getFullYear();
      const month = startDateObj.getMonth();
      const day = startDateObj.getDate();
      const dates = [];
      for (let i = 0; i < 31; i++) {
        const candidate = new Date(year, month, day + i);
        if (candidate.getMonth() === month) {
          dates.push(candidate);
        }
      }
      return dates;
    },
    stepDate(base, direction) {
      const year = base.getFullYear();
      const month = base.getMonth();
      return convertDate(new Date(year, direction >= 0 ? month + 1 : month - 1, 1));
    },
  },
};

export function snapDateToPeriodStart(dateOrStr, periodType = 'quincenal') {
  return PERIOD_STRATEGIES[normalizePeriodType(periodType)].snapStart(resolveSafeDate(dateOrStr));
}

export function getInitialPeriodDate(today = new Date(), periodType = 'quincenal') {
  return snapDateToPeriodStart(today, periodType);
}

export function getInitialQuincenaDate(today = new Date()) {
  return getInitialPeriodDate(today, 'quincenal');
}

// En nómina colombiana el mes comercial es de 30 días (7 semanal, 10 decadal, 15 quincenal, 30 mensual)
export function getDiasPeriodo(startDateObj, periodType = 'quincenal') {
  return PERIOD_STRATEGIES[normalizePeriodType(periodType)].getCommercialDays(startDateObj);
}

export function getDiasQuincena(startDateObj) {
  return getDiasPeriodo(startDateObj, 'quincenal');
}

export function buildPeriodDates(startDateStr, periodType = 'quincenal') {
  if (!startDateStr) return [];
  return PERIOD_STRATEGIES[normalizePeriodType(periodType)].buildDates(
    convertInputDate(startDateStr)
  );
}

export function buildQuincenaDates(startDateStr) {
  return buildPeriodDates(startDateStr, 'quincenal');
}

export function getAdjacentPeriodDate(startDateStr, direction = 1, periodType = 'quincenal') {
  const base = startDateStr ? convertInputDate(startDateStr) : new Date();
  return PERIOD_STRATEGIES[normalizePeriodType(periodType)].stepDate(base, direction);
}

export function getAdjacentQuincenaDate(startDateStr, direction = 1) {
  return getAdjacentPeriodDate(startDateStr, direction, 'quincenal');
}

export function getPeriodEndDate(startDateStr, periodType = 'quincenal') {
  const dates = buildPeriodDates(startDateStr, periodType);
  return dates.length > 0 ? dates[dates.length - 1] : resolveSafeDate(startDateStr);
}

export function getLegalValuesForPeriod(startDateStr, periodType = 'quincenal') {
  return getLegalValuesForDate(getPeriodEndDate(startDateStr, periodType));
}
