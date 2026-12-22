const festivosPorAnio = new Map();

function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function moveToNextMonday(date) {
    const offset = (8 - date.getDay()) % 7;
    return addDays(date, offset);
}

// Algoritmo gregoriano (Meeus/Jones/Butcher) para el Domingo de Pascua
function getEasterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

// Calcula los 18 festivos oficiales de Colombia para cualquier año (Ley 51 de 1983 - Ley Emiliani)
function getColombianHolidays(year) {
    if (festivosPorAnio.has(year)) {
        return festivosPorAnio.get(year);
    }

    const easter = getEasterSunday(year);
    const holidays = [
        // Festivos fijos
        new Date(year, 0, 1),   // Año Nuevo
        new Date(year, 4, 1),   // Día del Trabajo
        new Date(year, 6, 20),  // Día de la Independencia
        new Date(year, 7, 7),   // Batalla de Boyacá
        new Date(year, 11, 8),  // Inmaculada Concepción
        new Date(year, 11, 25), // Navidad

        // Festivos trasladables al lunes siguiente (Ley Emiliani)
        moveToNextMonday(new Date(year, 0, 6)),   // Día de los Reyes Magos
        moveToNextMonday(new Date(year, 2, 19)),  // Día de San José
        moveToNextMonday(new Date(year, 5, 29)),  // San Pedro y San Pablo
        moveToNextMonday(new Date(year, 7, 15)),  // La Asunción de la Virgen
        moveToNextMonday(new Date(year, 9, 12)),  // Día de la Raza
        moveToNextMonday(new Date(year, 10, 1)),  // Todos los Santos
        moveToNextMonday(new Date(year, 10, 11)), // Independencia de Cartagena

        // Festivos relativos a la Pascua
        addDays(easter, -3), // Jueves Santo
        addDays(easter, -2), // Viernes Santo
        addDays(easter, 43), // Ascensión del Señor (lunes siguiente)
        addDays(easter, 64), // Corpus Christi (lunes siguiente)
        addDays(easter, 71), // Sagrado Corazón de Jesús (lunes siguiente)
    ];

    const holidaySet = new Set(holidays.map(convertDate));
    festivosPorAnio.set(year, holidaySet);
    return holidaySet;
}

// Divisor mensual según reducción gradual de jornada (Ley 2101 de 2021)
function getHorasMensuales(date) {
    const dateStr = convertDate(date);
    if (dateStr >= "2026-07-15") return 210; // 42 horas/semana
    if (dateStr >= "2025-07-15") return 220; // 44 horas/semana
    if (dateStr >= "2024-07-15") return 230; // 46 horas/semana
    if (dateStr >= "2023-07-15") return 235; // 47 horas/semana
    return 240;                              // 48 horas/semana
}

// Jornada diaria ordinaria base según Ley 2101 de 2021
function getHorasOrdinariasDia(date) {
    return convertDate(date) >= "2026-07-15" ? 7 : 8;
}

// Jornada nocturna según CST Art. 160 / Ley 2466 de 2025 (desde 7:00 p. m. a partir del 25-dic-2025)
function esHoraNocturna(date) {
    const hour = date.getHours();
    const inicioNoche = convertDate(date) >= "2025-12-25" ? 19 : 21;
    return hour >= inicioNoche || hour < 6;
}

// Factores de recargo según CST / Ley 2466 de 2025 (recargo dominical gradual: 75% -> 80% -> 90% -> 100%)
function getCostHours(date) {
    const dateStr = convertDate(date);
    let recargoDominical = 0.75;
    if (dateStr >= "2027-07-01") {
        recargoDominical = 1.0;
    } else if (dateStr >= "2026-07-01") {
        recargoDominical = 0.9;
    } else if (dateStr >= "2025-07-01") {
        recargoDominical = 0.8;
    }

    return {
        'ordinaria': 1,
        'extra_diurna': 1.25,
        'recargo_nocturno': 0.35,
        'extra_nocturna': 1.75,
        'dominical_diurna': +(1 + recargoDominical).toFixed(2),
        'extra_dominical_diurna': +(1 + recargoDominical + 0.25).toFixed(2),
        'dominical_nocturna': +(1 + recargoDominical + 0.35).toFixed(2),
        'extra_dominical_nocturna': +(1 + recargoDominical + 0.75).toFixed(2)
    };
}

var sumCostHoursTotal = {
    'ordinaria': 0.0,
    'extra_diurna': 0.0,
    'recargo_nocturno': 0.0,
    'extra_nocturna': 0.0,
    'dominical_diurna': 0.0,
    'extra_dominical_diurna': 0.0,
    'dominical_nocturna': 0.0,
    'extra_dominical_nocturna': 0.0
};

function convertInputDate(date) {
    let year = date.slice(0, 4);
    let month = date.slice(5, 7) - 1;
    let day = date.slice(8, 10);

    let convertedDate = new Date(year, month, day);
    return convertedDate;
}

function convertDate(date) {
    let year = date.getFullYear();
    let month = date.getMonth() + 1;
    if (month < 10) {
        month = "0" + month;
    }
    let day = date.getDate();
    if (day < 10) {
        day = "0" + day;
    }
    return year + "-" + month + "-" + day;
}

function esDomingo(date) {
    if (date.getDay() === 0) {
        return true;
    }
    const festivos = getColombianHolidays(date.getFullYear());
    return festivos.has(convertDate(date));
}


const SMMLV_2026 = 1750905;

var quincena = [];
var lastRenderedStartDate = null;

// En nómina colombiana el mes comercial es de 30 días (15 días por quincena completa)
function getDiasQuincena(startDateObj) {
    const day = startDateObj.getDate();
    if (day <= 15) {
        return 15 - day + 1;
    }
    return Math.max(1, 30 - day + 1);
}

function formatCOP(amount) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(Math.round(amount));
}

function verQuincena(force = false) {
    var startDate = document.getElementById("startDate").value;
    if (!startDate) {
        return;
    }
    if (!force && startDate === lastRenderedStartDate) {
        return;
    }
    lastRenderedStartDate = startDate;

    quincena = [];
    document.getElementById("form-days").innerHTML = "";

    var parsedStart = convertInputDate(startDate);
    var year = parsedStart.getFullYear();
    var month = parsedStart.getMonth();
    var day = parsedStart.getDate();

    if (day <= 15) {
        for (let i = 0; i < 16; i++) {
            var newDate = new Date(year, month, day + i);
            var newDay = newDate.getDate();

            if (newDay <= 15 && newDate.getMonth() === month) {
                quincena.push(newDate);
            }
        }
    }
    else {
        for (let i = 0; i < 16; i++) {
            var newDate = new Date(year, month, day + i);
            var newMonth = newDate.getMonth();

            if (newMonth === month) {
                quincena.push(newDate);
            }
        }
    }

    document.getElementById("explanation").hidden = false;

    var titleContainer = document.getElementById("title-container");
    titleContainer.innerHTML = "<h3>Día</h3>" +
        "<h3>Hora comienzo</h3>" +
        "<h3>Horas trabajadas</h3>";
    titleContainer.hidden = false;

    var formDaysHtml = "";
    for (let i = 0; i < quincena.length; i++) {
        var finalDate = convertDate(quincena[i]);
        var defaultHours = getHorasOrdinariasDia(quincena[i]);
        var dateId = "date" + i;
        var startHourId = "startHour" + i;
        var numHoursId = "numHours" + i;
        formDaysHtml +=
            "<label hidden for='" + dateId + "'><strong>Día</strong></label><input class='form-input-date' type='date' value='" + finalDate + "' id='" + dateId + "' readonly>" +
            "<label hidden for='" + startHourId + "'><strong>Hora comienzo</strong></label><input class='form-input-startHour' type='number' value='6' min='0' max='23' id='" + startHourId + "'>" +
            "<label hidden for='" + numHoursId + "'><strong>Horas trabajadas</strong></label><input class='form-input-numHours' type='number' value='" + defaultHours + "' min='0' max='12' step='1' id='" + numHoursId + "'>";
    }
    document.getElementById("form-days").innerHTML = formDaysHtml;

    var compensatorioInput = document.getElementById("compensatorioValue");
    if (compensatorioInput) {
        compensatorioInput.value = "0";
    }
    var compensatorioError = document.getElementById("compensatorio-error");
    if (compensatorioError) {
        compensatorioError.textContent = "";
        compensatorioError.hidden = true;
    }
    var resultEl = document.getElementById("result");
    if (resultEl) {
        resultEl.innerHTML = "";
    }
    var breakdownEl = document.getElementById("payslip-breakdown");
    if (breakdownEl) {
        breakdownEl.innerHTML = "";
        breakdownEl.hidden = true;
    }

    document.getElementById("compensatorio").hidden = false;
    var calcBtn = document.getElementById("calculate-button");
    calcBtn.hidden = false;
    calcBtn.disabled = false;
}

// crea un objeto con la lista de las houras, empezando con 0
function listHours(startHourDate, numHours) {
    var listHours = {};
    var year = startHourDate.getFullYear();
    var month = startHourDate.getMonth();
    var day = startHourDate.getDate();
    var hour = startHourDate.getHours();

    for (let i = 0; i < numHours; i++) {
        var hours = new Date(year, month, day, hour + i);
        listHours[i] = hours;
    }

    return listHours;
}


// Clasifica las horas de acuerdo con el el comienzo de la hora
function classifyHour(hourDatelist) {
    var listTipoHora = {};
    for (const [key, value] of Object.entries(hourDatelist)) {
        var domingo = esDomingo(value);
        var horaNoche = esHoraNocturna(value);
        var horasOrdinariasDia = getHorasOrdinariasDia(value);
        var horaTipo;

        if (Number(key) < horasOrdinariasDia) {
            if (horaNoche == false && domingo == false) {
                horaTipo = 'ordinaria';
            }
            if (horaNoche == true && domingo == false) {
                horaTipo = 'recargo_nocturno';
            }
            if (horaNoche == false && domingo == true) {
                horaTipo = 'dominical_diurna';
            }
            if (horaNoche == true && domingo == true) {
                horaTipo = 'dominical_nocturna';
            }
        }
        else {
            if (horaNoche == false && domingo == false) {
                horaTipo = 'extra_diurna';
            }
            if (horaNoche == true && domingo == false) {
                horaTipo = 'extra_nocturna';
            }
            if (horaNoche == false && domingo == true) {
                horaTipo = 'extra_dominical_diurna';
            }
            if (horaNoche == true && domingo == true) {
                horaTipo = 'extra_dominical_nocturna';
            }
        }
        listTipoHora[key] = horaTipo;
    }
    return listTipoHora;
}


const HOUR_CATEGORY_LABELS = {
    'recargo_nocturno': 'Recargo nocturno',
    'extra_diurna': 'Hora extra diurna',
    'extra_nocturna': 'Hora extra nocturna',
    'dominical_diurna': 'Dominical / festivo diurno',
    'extra_dominical_diurna': 'Extra dominical / festivo diurno',
    'dominical_nocturna': 'Dominical / festivo nocturno',
    'extra_dominical_nocturna': 'Extra dominical / festivo nocturno'
};

function calcularHorasQuincena(salaryMonth) {
    var sumTotalTipoHora = {
        'ordinaria': 0,
        'extra_diurna': 0,
        'recargo_nocturno': 0,
        'extra_nocturna': 0,
        'dominical_diurna': 0,
        'extra_dominical_diurna': 0,
        'dominical_nocturna': 0,
        'extra_dominical_nocturna': 0
    };

    var pagoPorTipoHora = {
        'recargo_nocturno': 0,
        'extra_diurna': 0,
        'extra_nocturna': 0,
        'dominical_diurna': 0,
        'extra_dominical_diurna': 0,
        'dominical_nocturna': 0,
        'extra_dominical_nocturna': 0
    };

    for (const key of Object.keys(sumCostHoursTotal)) {
        sumCostHoursTotal[key] = 0.0;
    }

    var pagoHoras = 0;

    for (let i = 0; i < quincena.length; i++) {
        var startDate = document.getElementById("date" + i).value;
        var parsedStartHour = parseInt(document.getElementById("startHour" + i).value, 10);
        var startHour = Number.isNaN(parsedStartHour) ? 6 : Math.min(23, Math.max(0, parsedStartHour));
        var parsedNumHours = parseInt(document.getElementById("numHours" + i).value, 10);
        var numHours = Number.isNaN(parsedNumHours) ? 0 : Math.max(0, parsedNumHours);

        var parsedDate = convertInputDate(startDate);
        var start = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate(), startHour);

        var hourDateList = listHours(start, numHours);
        var classifiedHour = classifyHour(hourDateList);

        for (const [key, value] of Object.entries(classifiedHour)) {
            sumTotalTipoHora[value] += 1;
            if (value !== 'ordinaria') {
                var hourDate = hourDateList[key];
                var factor = getCostHours(hourDate)[value];
                var hourRate = salaryMonth / getHorasMensuales(hourDate);
                var amount = hourRate * factor;
                sumCostHoursTotal[value] += factor;
                pagoPorTipoHora[value] += amount;
                pagoHoras += amount;
            }
        }
    }

    var totalHorasDominicales = sumTotalTipoHora['dominical_diurna'] + sumTotalTipoHora['dominical_nocturna'];
    return { sumTotalTipoHora, pagoPorTipoHora, pagoHoras, totalHorasDominicales };
}

function renderPayslipBreakdown(data) {
    var container = document.getElementById("payslip-breakdown");
    if (!container) {
        return;
    }

    var rows = [];
    rows.push("<tr class='section-row'><td colspan='3'>Devengado</td></tr>");
    rows.push(
        "<tr><td>Salario básico quincenal</td><td class='num'>" +
        data.diasQuincena + " días</td><td class='num'>" +
        formatCOP(data.pagoDias) + "</td></tr>"
    );

    for (const [key, label] of Object.entries(HOUR_CATEGORY_LABELS)) {
        var count = data.sumTotalTipoHora[key];
        if (count > 0) {
            rows.push(
                "<tr><td>" + label + "</td><td class='num'>" +
                count + " h</td><td class='num'>" +
                formatCOP(data.pagoPorTipoHora[key]) + "</td></tr>"
            );
        }
    }

    if (data.compensatorio > 0) {
        rows.push(
            "<tr class='deduction-row'><td>Ajuste horas con compensatorio</td><td class='num'>-" +
            data.compensatorio + " h</td><td class='num'>-" +
            formatCOP(data.valorHorasCompensatorio) + "</td></tr>"
        );
    }

    if (data.pagoDiasTransporte > 0) {
        rows.push(
            "<tr><td>Auxilio de transporte</td><td class='num'>" +
            data.diasQuincena + " días</td><td class='num'>" +
            formatCOP(data.pagoDiasTransporte) + "</td></tr>"
        );
    }

    rows.push(
        "<tr class='subtotal-row'><td colspan='2'>Total devengado (Bruto)</td><td class='num'>" +
        formatCOP(data.totalDevengado) + "</td></tr>"
    );

    rows.push("<tr class='section-row'><td colspan='3'>Deducciones (sobre base salarial de " + formatCOP(data.baseSalarial) + ")</td></tr>");
    rows.push(
        "<tr class='deduction-row'><td>Salud</td><td class='num'>4%</td><td class='num'>-" +
        formatCOP(data.salud) + "</td></tr>"
    );
    rows.push(
        "<tr class='deduction-row'><td>Pensión</td><td class='num'>4%</td><td class='num'>-" +
        formatCOP(data.pension) + "</td></tr>"
    );
    rows.push(
        "<tr class='subtotal-row deduction-row'><td colspan='2'>Total deducciones</td><td class='num'>-" +
        formatCOP(data.totalDeducciones) + "</td></tr>"
    );

    rows.push(
        "<tr class='net-row'><td colspan='2'>Neto a pagar estimado</td><td class='num'>" +
        formatCOP(data.salarioTotal) + "</td></tr>"
    );

    var metaHtml =
        "<p class='payslip-meta'>Horas ordinarias diurnas registradas: <strong>" +
        data.sumTotalTipoHora['ordinaria'] + " h</strong> · Valor hora ordinaria: <strong>" +
        formatCOP(data.salaryHour) + "</strong> (divisor: " + data.horasMensuales + " h/mes)</p>";

    container.innerHTML =
        metaHtml +
        "<table class='payslip-table'>" +
        "<thead><tr><th>Concepto</th><th class='num'>Cantidad</th><th class='num'>Valor</th></tr></thead>" +
        "<tbody>" + rows.join("") + "</tbody>" +
        "</table>";
    container.hidden = false;
}


function calcularSalario() {
    var parsedSalary = parseFloat(document.getElementById("salaryMonth").value);
    var salaryMonth = Number.isNaN(parsedSalary) || parsedSalary < 0 ? 0 : parsedSalary;
    var parsedAuxilio = parseFloat(document.getElementById("auxilioTransporte").value);
    var auxilioTransporteMonth = Number.isNaN(parsedAuxilio) || parsedAuxilio < 0 ? 0 : parsedAuxilio;

    var { sumTotalTipoHora, pagoPorTipoHora, pagoHoras, totalHorasDominicales } = calcularHorasQuincena(salaryMonth);

    var referenceDate = quincena.length > 0 ? quincena[0] : new Date();
    var diasQuincena = quincena.length > 0 ? getDiasQuincena(referenceDate) : 0;
    var horasMensuales = getHorasMensuales(referenceDate);

    var auxilioTransporteDia = auxilioTransporteMonth / 30;
    var salaryDay = salaryMonth / 30;
    var salaryHour = salaryMonth / horasMensuales;

    var pagoDias = salaryDay * diasQuincena;
    var pagoDiasTransporte = auxilioTransporteDia * diasQuincena;

    var parsedCompensatorio = parseFloat(document.getElementById("compensatorioValue").value);
    var compensatorio = Number.isNaN(parsedCompensatorio) ? 0 : parsedCompensatorio;

    if (!validarCompensatorio(compensatorio, totalHorasDominicales)) {
        var breakdownEl = document.getElementById("payslip-breakdown");
        if (breakdownEl) {
            breakdownEl.hidden = true;
        }
        return [totalHorasDominicales, ""];
    }

    var valorHorasCompensatorio = compensatorio * salaryHour;
    var baseSalarial = pagoHoras + pagoDias - valorHorasCompensatorio;
    var totalDevengado = baseSalarial + pagoDiasTransporte;
    var salud = baseSalarial * 0.04;
    var pension = baseSalarial * 0.04;
    var totalDeducciones = salud + pension;
    var salarioTotal = baseSalarial - totalDeducciones + pagoDiasTransporte;

    var formattedTotal = Number.isNaN(salarioTotal) ? formatCOP(0) : formatCOP(salarioTotal);
    var message = "Su salario será de aproximadamente " + formattedTotal;

    var auxilioNote = "";
    if (auxilioTransporteMonth > 0 && salaryMonth > 2 * SMMLV_2026) {
        auxilioNote = "<br><small>Nota: El auxilio de transporte legal solo aplica para salarios hasta 2 SMMLV.</small>";
    }

    document.getElementById("result").innerHTML =
        "Su salario será de aproximadamente <strong>" + formattedTotal + "</strong>." + auxilioNote;

    renderPayslipBreakdown({
        sumTotalTipoHora,
        pagoPorTipoHora,
        diasQuincena,
        horasMensuales,
        salaryHour,
        pagoDias,
        pagoDiasTransporte,
        compensatorio,
        valorHorasCompensatorio,
        baseSalarial,
        totalDevengado,
        salud,
        pension,
        totalDeducciones,
        salarioTotal
    });

    return [totalHorasDominicales, message];
}

function validarCompensatorio(compensatorio, totalHorasDominicales) {
    var errorEl = document.getElementById("compensatorio-error");
    var calcBtn = document.getElementById("calculate-button");

    if (compensatorio < 0) {
        if (errorEl) {
            errorEl.textContent = "El número de horas con compensatorio no puede ser negativo.";
            errorEl.hidden = false;
        }
        if (calcBtn) {
            calcBtn.disabled = true;
        }
        return false;
    }

    if (compensatorio > totalHorasDominicales) {
        if (errorEl) {
            errorEl.textContent = "El número de horas con compensatorio (" + compensatorio + ") no debe ser mayor al número de horas dominicales/festivas (" + totalHorasDominicales + ").";
            errorEl.hidden = false;
        }
        if (calcBtn) {
            calcBtn.disabled = true;
        }
        return false;
    }

    if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
    }
    if (calcBtn) {
        calcBtn.disabled = false;
    }
    return true;
}

function verificarCompensatorio() {
    var parsedSalary = parseFloat(document.getElementById("salaryMonth").value);
    var salaryMonth = Number.isNaN(parsedSalary) || parsedSalary < 0 ? 0 : parsedSalary;
    var { totalHorasDominicales } = calcularHorasQuincena(salaryMonth);
    var parsedCompensatorio = parseFloat(document.getElementById("compensatorioValue").value);
    var compensatorio = Number.isNaN(parsedCompensatorio) ? 0 : parsedCompensatorio;

    validarCompensatorio(compensatorio, totalHorasDominicales);
}