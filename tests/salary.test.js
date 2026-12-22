const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SALARY_JS_PATH = path.join(__dirname, "..", "js", "salary.js");
const SALARY_JS_CODE = fs.readFileSync(SALARY_JS_PATH, "utf8");

function createSalaryContext(initialElements = {}) {
    const elements = {};

    function makeEl(id, extra = {}) {
        elements[id] = {
            id,
            value: "",
            innerHTML: "",
            textContent: "",
            hidden: true,
            disabled: false,
            ...extra
        };
        return elements[id];
    }

    makeEl("salaryMonth", { value: "1750905" });
    makeEl("auxilioTransporte", { value: "249095" });
    makeEl("startDate", { value: "2026-08-01" });
    makeEl("explanation");
    makeEl("title-container");
    makeEl("form-days");
    makeEl("compensatorio");
    makeEl("compensatorioValue", { value: "0" });
    makeEl("compensatorio-error");
    makeEl("calculate-button");
    makeEl("result");
    makeEl("payslip-breakdown");

    for (const [id, extra] of Object.entries(initialElements)) {
        makeEl(id, extra);
    }

    const document = {
        getElementById(id) {
            return elements[id] || null;
        }
    };

    const ctx = {
        console,
        Date,
        Map,
        Set,
        Number,
        Math,
        Object,
        Intl,
        parseInt,
        parseFloat,
        isNaN,
        document
    };

    vm.createContext(ctx);
    vm.runInContext(SALARY_JS_CODE, ctx);

    return { ctx, elements, makeEl };
}

test("getColombianHolidays computes all 18 official holidays for 2021, 2026, and 2027", () => {
    const { ctx } = createSalaryContext();

    const expected2021 = [
        "2021-01-01", "2021-01-11", "2021-03-22", "2021-04-01", "2021-04-02", "2021-05-01",
        "2021-05-17", "2021-06-07", "2021-06-14", "2021-07-05", "2021-07-20", "2021-08-07",
        "2021-08-16", "2021-10-18", "2021-11-01", "2021-11-15", "2021-12-08", "2021-12-25"
    ];
    assert.deepEqual(Array.from(ctx.getColombianHolidays(2021)).sort(), expected2021);

    const expected2026 = [
        "2026-01-01", "2026-01-12", "2026-03-23", "2026-04-02", "2026-04-03", "2026-05-01",
        "2026-05-18", "2026-06-08", "2026-06-15", "2026-06-29", "2026-07-20", "2026-08-07",
        "2026-08-17", "2026-10-12", "2026-11-02", "2026-11-16", "2026-12-08", "2026-12-25"
    ];
    assert.deepEqual(Array.from(ctx.getColombianHolidays(2026)).sort(), expected2026);

    // Easter 2027 is March 28
    const expected2027 = [
        "2027-01-01", "2027-01-11", "2027-03-22", "2027-03-25", "2027-03-26", "2027-05-01",
        "2027-05-10", "2027-05-31", "2027-06-07", "2027-07-05", "2027-07-20", "2027-08-07",
        "2027-08-16", "2027-10-18", "2027-11-01", "2027-11-15", "2027-12-08", "2027-12-25"
    ];
    assert.deepEqual(Array.from(ctx.getColombianHolidays(2027)).sort(), expected2027);
});

test("esDomingo identifies Sundays and Colombian holidays correctly", () => {
    const { ctx } = createSalaryContext();

    assert.equal(ctx.esDomingo(new Date(2026, 7, 2)), true);  // Sunday
    assert.equal(ctx.esDomingo(new Date(2026, 7, 7)), true);  // Batalla de Boyacá (Friday)
    assert.equal(ctx.esDomingo(new Date(2026, 7, 4)), false); // Regular Tuesday
});

test("Ley 2101 de 2021 monthly hour divisor and ordinary daily hours transitions", () => {
    const { ctx } = createSalaryContext();

    assert.equal(ctx.getHorasMensuales(new Date(2023, 6, 14)), 240);
    assert.equal(ctx.getHorasMensuales(new Date(2023, 6, 15)), 235);
    assert.equal(ctx.getHorasMensuales(new Date(2024, 6, 15)), 230);
    assert.equal(ctx.getHorasMensuales(new Date(2025, 6, 15)), 220);
    assert.equal(ctx.getHorasMensuales(new Date(2026, 6, 14)), 220);
    assert.equal(ctx.getHorasMensuales(new Date(2026, 6, 15)), 210);

    assert.equal(ctx.getHorasOrdinariasDia(new Date(2026, 6, 14)), 8);
    assert.equal(ctx.getHorasOrdinariasDia(new Date(2026, 6, 15)), 7);
});

test("Ley 2466 de 2025 night shift window and Sunday/holiday surcharge schedule", () => {
    const { ctx } = createSalaryContext();

    // Night shift start moved from 21:00 to 19:00 on 2025-12-25
    assert.equal(ctx.esHoraNocturna(new Date(2025, 11, 24, 19)), false);
    assert.equal(ctx.esHoraNocturna(new Date(2025, 11, 24, 21)), true);
    assert.equal(ctx.esHoraNocturna(new Date(2025, 11, 25, 18)), false);
    assert.equal(ctx.esHoraNocturna(new Date(2025, 11, 25, 19)), true);
    assert.equal(ctx.esHoraNocturna(new Date(2026, 0, 10, 5)), true);
    assert.equal(ctx.esHoraNocturna(new Date(2026, 0, 10, 6)), false);

    // Sunday/holiday surcharge: 75% -> 80% -> 90% -> 100%
    assert.equal(ctx.getCostHours(new Date(2025, 5, 30)).dominical_diurna, 1.75);
    assert.equal(ctx.getCostHours(new Date(2025, 6, 1)).dominical_diurna, 1.8);
    assert.equal(ctx.getCostHours(new Date(2026, 6, 1)).dominical_diurna, 1.9);
    assert.equal(ctx.getCostHours(new Date(2026, 6, 1)).extra_dominical_nocturna, 2.65);
    assert.equal(ctx.getCostHours(new Date(2027, 6, 1)).dominical_diurna, 2.0);
    assert.equal(ctx.getCostHours(new Date(2027, 6, 1)).extra_dominical_nocturna, 2.75);
});

test("classifyHour classifies daytime, night, overtime, and midnight-crossing holiday shifts", () => {
    const { ctx } = createSalaryContext();

    // Post-July 15, 2026 regular Tuesday: 18:00 for 9h (7 ordinary + 2 overtime)
    const tueShift = ctx.listHours(new Date(2026, 7, 4, 18), 9);
    const classifiedTue = ctx.classifyHour(tueShift);
    assert.equal(classifiedTue[0], "ordinaria");        // 18:00
    assert.equal(classifiedTue[1], "recargo_nocturno"); // 19:00
    assert.equal(classifiedTue[6], "recargo_nocturno"); // 00:00 (7th hour)
    assert.equal(classifiedTue[7], "extra_nocturna");   // 01:00 (8th hour -> overtime)
    assert.equal(classifiedTue[8], "extra_nocturna");   // 02:00 (9th hour -> overtime)

    // Saturday Aug 1, 2026 at 20:00 for 8h -> crosses midnight into Sunday Aug 2
    const satToSun = ctx.listHours(new Date(2026, 7, 1, 20), 8);
    const classifiedSat = ctx.classifyHour(satToSun);
    assert.equal(classifiedSat[0], "recargo_nocturno");         // Sat 20:00
    assert.equal(classifiedSat[3], "recargo_nocturno");         // Sat 23:00
    assert.equal(classifiedSat[4], "dominical_nocturna");       // Sun 00:00
    assert.equal(classifiedSat[6], "dominical_nocturna");       // Sun 02:00 (7th hour)
    assert.equal(classifiedSat[7], "extra_dominical_nocturna"); // Sun 03:00 (8th hour -> overtime)
});

test("getDiasQuincena enforces 30-day commercial payroll month", () => {
    const { ctx } = createSalaryContext();

    assert.equal(ctx.getDiasQuincena(new Date(2026, 0, 1)), 15);  // Jan 1..15
    assert.equal(ctx.getDiasQuincena(new Date(2026, 0, 16)), 15); // Jan 16..31 (31-day month)
    assert.equal(ctx.getDiasQuincena(new Date(2026, 1, 16)), 15); // Feb 16..28 (28-day month)
    assert.equal(ctx.getDiasQuincena(new Date(2026, 1, 20)), 11); // Mid-quincena
    assert.equal(ctx.getDiasQuincena(new Date(2026, 0, 31)), 1);  // 31st edge case
    assert.equal(ctx.getDiasQuincena(new Date(2026, 2, 10)), 6);  // Mar 10..15
});

test("calcularSalario computes exact base quincena, deductions, and renders payslip breakdown", () => {
    const { ctx, elements, makeEl } = createSalaryContext({
        salaryMonth: { value: "1750905" },
        auxilioTransporte: { value: "249095" },
        startDate: { value: "2026-02-16" }
    });

    ctx.verQuincena();
    assert.equal(elements["title-container"].hidden, false);
    assert.equal(ctx.quincena.length, 13);

    // Ordinary daytime hours only on non-Sundays, 0 hours on Sundays
    for (let i = 0; i < ctx.quincena.length; i++) {
        const d = ctx.quincena[i];
        makeEl("date" + i, { value: ctx.convertDate(d) });
        makeEl("startHour" + i, { value: "6" });
        makeEl("numHours" + i, { value: ctx.esDomingo(d) ? "0" : "8" });
    }

    const [domHours] = ctx.calcularSalario();
    assert.equal(domHours, 0);

    const expectedNet = Math.round((1750905 / 2) * 0.92 + (249095 / 2));
    assert.ok(elements["result"].innerHTML.includes(ctx.formatCOP(expectedNet)));
    assert.equal(elements["payslip-breakdown"].hidden, false);
    assert.ok(elements["payslip-breakdown"].innerHTML.includes("Total devengado (Bruto)"));
    assert.ok(elements["payslip-breakdown"].innerHTML.includes("Salud"));
    assert.ok(elements["payslip-breakdown"].innerHTML.includes("Pensión"));
    assert.ok(elements["payslip-breakdown"].innerHTML.includes("Neto a pagar estimado"));
});

test("verQuincena does not wipe form when date is unchanged and validates compensatorio", () => {
    const { ctx, elements, makeEl } = createSalaryContext({
        startDate: { value: "2026-08-01" }
    });

    ctx.verQuincena();
    for (let i = 0; i < ctx.quincena.length; i++) {
        const d = ctx.quincena[i];
        makeEl("date" + i, { value: ctx.convertDate(d) });
        makeEl("startHour" + i, { value: "6" });
        makeEl("numHours" + i, { value: ctx.esDomingo(d) ? "7" : "7" });
    }

    // Repeated call without force preserves DOM
    elements["form-days"].innerHTML = "PRESERVED";
    ctx.verQuincena();
    assert.equal(elements["form-days"].innerHTML, "PRESERVED");

    // Excessive compensatorio disables button and hides breakdown
    elements["compensatorioValue"].value = "999";
    ctx.calcularSalario();
    assert.equal(elements["calculate-button"].disabled, true);
    assert.equal(elements["compensatorio-error"].hidden, false);
    assert.equal(elements["payslip-breakdown"].hidden, true);

    // Negative compensatorio disables button
    elements["compensatorioValue"].value = "-2";
    ctx.verificarCompensatorio();
    assert.equal(elements["calculate-button"].disabled, true);

    // Valid compensatorio re-enables button and renders breakdown
    elements["compensatorioValue"].value = "2";
    ctx.calcularSalario();
    assert.equal(elements["calculate-button"].disabled, false);
    assert.equal(elements["compensatorio-error"].hidden, true);
    assert.equal(elements["payslip-breakdown"].hidden, false);
    assert.ok(elements["payslip-breakdown"].innerHTML.includes("Ajuste horas con compensatorio"));
});
