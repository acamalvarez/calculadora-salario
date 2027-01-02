/**
 * @fileoverview Shared JSDoc typedefs for core payroll and optimizer domain objects.
 * Supports editor/type diagnostics under `jsconfig.json` (`checkJs: true`) with zero runtime cost.
 */

/**
 * @typedef {'semanal' | 'decadal' | 'quincenal' | 'mensual'} PeriodType
 */

/**
 * @typedef {'daily' | 'totals'} InputMode
 */

/**
 * @typedef {'tiempo_completo' | 'por_dias'} ContractType
 */

/**
 * @typedef {'standard' | 'cotizante51' | 'contributivo' | 'none'} SocialSecurityScheme
 */

/**
 * @typedef {Object} PartTimeBracket
 * @property {number} days
 * @property {number} weeks
 * @property {number} fraction
 * @property {number} ibc
 * @property {string} label
 */

/**
 * @typedef {Object} MonthlyPilaBreakdown
 * @property {number} ibc
 * @property {number} arlIbc
 * @property {number} salud
 * @property {number} pension
 * @property {number} fsp
 * @property {number} totalDeducciones
 * @property {number} saludRate
 * @property {number} fspRate
 * @property {boolean} ibcCapped
 * @property {boolean} ibcFlooredToSmmlv
 */

/**
 * @typedef {Object} ManualHours
 * @property {number} recargo_nocturno
 * @property {number} extra_diurna
 * @property {number} extra_nocturna
 * @property {number} dominical_diurna
 * @property {number} extra_dominical_diurna
 * @property {number} dominical_nocturna
 * @property {number} extra_dominical_nocturna
 */

/**
 * @typedef {Object} DayEntry
 * @property {string} date - ISO date string (YYYY-MM-DD).
 * @property {number} dayOfWeek - 0 (Sunday) to 6 (Saturday).
 * @property {boolean} isSunday
 * @property {boolean} isSaturday
 * @property {boolean} isMandatoryRestDay - True for the agreed CST Art. 179 rest day.
 * @property {string | null} holidayName - Official Colombian holiday name, if any.
 * @property {boolean} isRestDay - Mandatory rest day or official national holiday.
 * @property {boolean} worked
 * @property {number} startHour - Half-hour increment in [0, 23.5].
 * @property {number} endHour - Half-hour increment in [0, 23.5].
 * @property {number} lunchHours - Unpaid break hours (CST Art. 167).
 * @property {number} numHours - Net worked hours after unpaid lunch.
 */

/**
 * @typedef {Object} Novedades
 * @property {number} ausenciaNoRemunerada
 * @property {number} incapacidadEps
 * @property {number} incapacidadArl
 * @property {number} vacaciones
 */

/**
 * @typedef {Object} HoursByType
 * @property {number} ordinaria
 * @property {number} extra_diurna
 * @property {number} recargo_nocturno
 * @property {number} extra_nocturna
 * @property {number} dominical_diurna
 * @property {number} extra_dominical_diurna
 * @property {number} dominical_nocturna
 * @property {number} extra_dominical_nocturna
 */

/**
 * @typedef {Object} PayrollResult
 * @property {PeriodType} periodType
 * @property {InputMode} inputMode
 * @property {ContractType} contractType
 * @property {number} dailySalary
 * @property {number} minDailyLegal
 * @property {boolean} belowMinDailyWage
 * @property {number} workedDaysInPeriod
 * @property {number} ordinaryWorkedDaysInPeriod
 * @property {boolean} includeProportionalSundayRest
 * @property {number} pagoDescansoDominical
 * @property {boolean} hasSubsidizedOrBeneficiaryHealth
 * @property {number} monthlyWorkedDays
 * @property {number} monthlyWorkedDaysProjected
 * @property {boolean} monthlyWorkedDaysIsOverride
 * @property {number} monthlySalaryEquivalent
 * @property {SocialSecurityScheme} socialSecurityScheme
 * @property {'earns_smmlv_or_more' | 'no_subsidized_health' | 'full_month_days' | null} contributivoReason
 * @property {number} periodPilaRatio
 * @property {PartTimeBracket | null} partTimeBracket
 * @property {MonthlyPilaBreakdown | null} monthlyPila
 * @property {HoursByType} sumTotalTipoHora
 * @property {Record<string, number>} pagoPorTipoHora
 * @property {Record<string, { hoursByType: HoursByType, extraPay: number }>} dayBreakdowns
 * @property {number} pagoHoras
 * @property {number} totalHorasDominicales
 * @property {number} diasPeriodo
 * @property {number} diasQuincena
 * @property {number} diasBasicoOrdinario
 * @property {number} diasTransporte
 * @property {number} diasCotizados
 * @property {number} horasMensuales
 * @property {number} horasSemanales
 * @property {number} ordinaryHoursPerDay
 * @property {number} workWeekDays
 * @property {boolean} flexibleSchedule
 * @property {number} mandatoryRestDayOfWeek
 * @property {number} salaryDay
 * @property {number} salaryHour
 * @property {number} pagoDias
 * @property {number} pagoIncapEps
 * @property {number} pagoIncapArl
 * @property {number} pagoVacaciones
 * @property {number} pagoDiasTransporte
 * @property {Novedades} novedades
 * @property {string | null} novedadesError
 * @property {number} compensatorio
 * @property {'habitual' | 'ocasional'} compensatorioMode
 * @property {number} valorHorasCompensatorio
 * @property {string | null} compensatorioError
 * @property {number} baseSalarial
 * @property {number} ibc
 * @property {boolean} ibcFloored
 * @property {boolean} ibcCapped
 * @property {number} monthlyEquivalentIbc
 * @property {number} totalDevengado
 * @property {number} saludRate
 * @property {number} salud
 * @property {number} pension
 * @property {number} fspRate
 * @property {number} fsp
 * @property {number} totalDeducciones
 * @property {number} salarioTotal
 * @property {number} smmlv
 * @property {number} auxilioTransporteLegal
 * @property {number} legalValuesYear
 * @property {number} requestedYear
 * @property {boolean} legalValuesClamped
 * @property {boolean} is2027HealthReform
 * @property {boolean} belowMinMonthlyWage
 * @property {boolean} crossesYearBoundary
 * @property {boolean} exceedsTwoSmmlv
 * @property {boolean} forceExtralegalAuxilio
 * @property {boolean} auxilioAutoDropped
 * @property {Array<{ date: string, hours: number }>} overtimeDailyExceeded
 * @property {Array<{ weekStart: string, hours: number }>} overtimeWeeklyExceeded
 * @property {{ hours: number, limit: number } | null} overtimePeriodExceeded
 * @property {boolean} hasOvertimeCapWarning
 * @property {boolean} hasMidPeriodRuleChange
 * @property {number} recargoDominicalPercent
 * @property {number} nightStartHour
 */

/**
 * @typedef {Object} ScenarioConfig
 * @property {string} patternId
 * @property {string} label
 * @property {string} shortLabel
 * @property {number} startHour
 * @property {number} endHour
 * @property {number | null} fridayEndHour
 * @property {number} lunchHours
 * @property {boolean} skipRestDays
 * @property {boolean} skipHolidays
 * @property {boolean} skipSaturdays
 * @property {boolean} flexibleSchedule
 * @property {number} mandatoryRestDayOfWeek
 * @property {number | null} offDayOfWeek
 * @property {boolean} isRotational
 */

/**
 * @typedef {Object} SimulationResult
 * @property {string} yearMonth
 * @property {string} startDate
 * @property {string} endDate
 * @property {string} patternId
 * @property {string} label
 * @property {string} shortLabel
 * @property {string} scheduleSummary
 * @property {boolean} projectedFromPeriod
 * @property {number} headcount
 * @property {DayEntry[]} days
 * @property {PayrollResult} payroll
 * @property {Object} employer
 * @property {number} totalWorkedDays
 * @property {number} totalWorkedHours
 * @property {number} ordinaryHours
 * @property {number} overtimeHours
 * @property {number} surchargeHours
 * @property {number} nightHours
 * @property {number} sundayHolidayHours
 * @property {number} employerCostPerEmployee
 * @property {number} employerCostTeam
 * @property {number} employerCostAnnual
 * @property {number} effectiveHourlyCost
 * @property {number} employeeNetPay
 * @property {number} employeeGrossPay
 * @property {number} basicAndTransport
 * @property {number} surchargesAndOvertime
 * @property {number} benefitsAndContributions
 * @property {number} saludRate
 * @property {number} fspRate
 * @property {'full' | 'marginal_2027' | 'none' | 'cotizante51'} exonerationMode
 * @property {number} employerExcessIbc
 * @property {boolean} is2027HealthReform
 * @property {boolean} hasOvertimeCapWarning
 * @property {number} overtimeDailyExceededCount
 * @property {number} overtimeWeeklyExceededCount
 * @property {number} mandatoryRestDayOfWeek
 * @property {number} workWeekDays
 * @property {boolean} flexibleSchedule
 */

export {};
