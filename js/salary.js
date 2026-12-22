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


var quincena = [];

function verQuincena() {
    quincena = [];
    document.getElementById("form-days").innerHTML = "";
    var startDate = document.getElementById("startDate").value;

    var year = parseInt(startDate.slice(0, 4));
    var month = parseInt(startDate.slice(5, 7) -1);
    var day = parseInt(startDate.slice(8, 10));

    if (day <= 15) {
        for (i=0; i<16; i++) {
            var newDate = new Date(year, month, day + i);
            var newDay = newDate.getDate();
    
            if (newDay <= 15) {
                quincena[i] = newDate;
            }
        }
        }
    else {
        for (i=0; i<16; i++) {
        var newDate = new Date(year, month, day + i);
        var newMonth = newDate.getMonth();

        if (newMonth == month) {
            quincena[i] = newDate;
        }
    }
    }

    document.getElementById("explanation").hidden = false;

    document.getElementById("title-container").innerHTML = "<h3>Día</h3>"+ 
                                                        "<h3>Hora comienzo</h3>"+
                                                        "<h3>Horas trabajadas</h3>"


    for (let i = 0; i < quincena.length; i++) {
        var finalDate = convertDate(quincena[i]);
        var defaultHours = getHorasOrdinariasDia(quincena[i]);
        var dateId = "date" + i;
        var startHourId = "startHour" + i;
        var numHoursId = "numHours" + i;
        document.getElementById("form-days").innerHTML += 
        "<label hidden><strong>Día</strong></label><input class='form-input-date' type='date' value=" + finalDate + " id=" + dateId + " readonly>" + 
        "<label hidden><strong>Hora comienzo</strong></label><input class='form-input-startHour' type='number' value=6 min='0' max='23' id=" + startHourId + ">" +
        "<label hidden><strong>Horas trabajadas</strong></label><input class='form-input-numHours' type='number' value=" + defaultHours + " min='0' max='12' step='1' id=" + numHoursId + ">";
    }

    document.getElementById("compensatorio").hidden = false;
    document.getElementById("calculate-button").hidden = false;

}

// crea un objeto con la lista de las houras, empezando con 0
function listHours(startHourDate, numHours) {
    var listHours = {}
    var year = startHourDate.getFullYear();
    var month = startHourDate.getMonth();
    var day = startHourDate.getDate();
    var hour = startHourDate.getHours();

    for (let i=0; i<numHours; i++) {
        var hours = new Date(year, month, day, hour+i);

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


function calcularSalario() {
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

    for (const key of Object.keys(sumCostHoursTotal)) {
        sumCostHoursTotal[key] = 0.0;
    }

    var salaryMonth = parseFloat(document.getElementById("salaryMonth").value);
    var auxilioTransporteMonth = parseFloat(document.getElementById("auxilioTransporte").value);

    var pagoHoras = 0;

    for (let i = 0; i < quincena.length; i++) {
        var startHourId = "startHour" + i;
        var dateId = "date" + i;
        var numHoursId = "numHours" + i;

        var startDate = document.getElementById(dateId).value;
        var startHour = parseInt(document.getElementById(startHourId).value);
        var numHours = parseInt(document.getElementById(numHoursId).value);

        var year = startDate.slice(0, 4);
        var month = startDate.slice(5, 7) - 1;
        var day = startDate.slice(8, 10);

        var start = new Date(year, month, day, startHour);

        var hourDateList = listHours(start, numHours);
        var classifiedHour = classifyHour(hourDateList);

        for (const [key, value] of Object.entries(classifiedHour)) {
            sumTotalTipoHora[value] += 1;
            if (value !== 'ordinaria') {
                var hourDate = hourDateList[key];
                var factor = getCostHours(hourDate)[value];
                var hourRate = salaryMonth / getHorasMensuales(hourDate);
                sumCostHoursTotal[value] += factor;
                pagoHoras += hourRate * factor;
            }
        }

    }

    var totalHorasDominicales = sumTotalTipoHora['dominical_diurna'] + sumTotalTipoHora['dominical_nocturna'];

    // var auxilioTransporteQuincena = auxilioTransporteMonth / 2;
    var auxilioTransporteDia = auxilioTransporteMonth / 30;
    // var auxilioTransporteHora = auxilioTransporteMonth / 240;

    var referenceDate = quincena.length > 0 ? quincena[0] : new Date();
    var salaryDay = salaryMonth / 30;
    var salaryHour = salaryMonth / getHorasMensuales(referenceDate);

    // var salud = salaryQuincena * 0.04;
    // var pension = salaryQuincena * 0.04;
    // var saludPension = salud + pension;

    var pagoDias = salaryDay * quincena.length;
    var pagoDiasTransporte = auxilioTransporteDia * quincena.length;

    var compensatorio = document.getElementById("compensatorioValue").value;
    var valorHorasCompensatorio = compensatorio * salaryHour;

    var salarioTotal = (pagoHoras + pagoDias - valorHorasCompensatorio) * 0.92 + pagoDiasTransporte;

    var message = "Su salario será de aproximadamente " + salarioTotal.toFixed(0);

    if (isNaN(salarioTotal) == true) {
       document.getElementById("result").innerHTML = "Su salario será de aproximadamente " + "<strong>0</strong>.";
    }
    else {
       document.getElementById("result").innerHTML = "Su salario será de aproximadamente <strong>" + salarioTotal.toFixed(0) + "</strong>.";
    }

    return [totalHorasDominicales, message];

}

function verificarCompensatorio() {
    let calculoSalario = calcularSalario();
    let compensatorio = document.getElementById("compensatorioValue").value;

    if (compensatorio > calculoSalario[0]) {
        alert("El número de horas con compensatorio no debe ser mayor al número de horas dominicales.");
        document.getElementById("calculate-button").hidden = true;
    }
    else {
        document.getElementById("calculate-button").hidden = false;
    }

}

function alertMessage() {
    let calculoSalario = calcularSalario();
    let message = calculoSalario[1];
    alert(message);
}