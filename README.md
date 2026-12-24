# Calculadora de Salario (Colombia)

[![Demo en vivo](https://img.shields.io/badge/Demo_en_vivo-GitHub_Pages-0369a1?style=flat-square)](https://acamalvarez.github.io/calculadora-salario/)
[![CI & Deploy](https://github.com/acamalvarez/calculadora-salario/actions/workflows/deploy.yml/badge.svg)](https://github.com/acamalvarez/calculadora-salario/actions/workflows/deploy.yml)
[![Licencia MIT](https://img.shields.io/badge/Licencia-MIT-slate?style=flat-square)](LICENSE)

Aplicación web **100% privada** (corre completamente en tu navegador, sin servidores ni registro) construida con **React, Vite y Tailwind CSS** que calcula en tiempo real el salario **semanal (7 días), decadal (10 días), quincenal (15 días) o mensual (30 días)** estimado de un trabajador en Colombia (`2015–2027`) de acuerdo con el **Código Sustantivo del Trabajo (CST)**, la **Ley 2101 de 2021**, la **Ley 2466 de 2025** y la **Ley 2578 de 2026**.

**👉 Probar en vivo:** https://acamalvarez.github.io/calculadora-salario/

![Vista previa de la Calculadora de Salario](public/og-image.png)

## Características

- **Frecuencias de pago adaptativas sin saturar la interfaz (CST Art. 134):** Soporta liquidación **semanal** (7 días comerciales, incluye descanso dominical remunerado Art. 172), **decadal / 10 días** (3 cortes comerciales `1–10`, `11–20` y `21–fin`), **quincenal** (`1–15` y `16–fin`) y **mensual** (`30` días comerciales, agrupando los 28–31 días calendario en semanas desplegables).
- **Festivos de Colombia dinámicos con nombre:** Calcula automáticamente los festivos oficiales de cualquier año según la Ley 51 de 1983 (*Ley Emiliani*), el Domingo de Pascua y la **Ley 2578 de 2026** (19 festivos desde 2026, incluyendo el Día de la Virgen de Chiquinquirá), resaltando cada festivo y domingo en el calendario.
- **Reglas laborales vigentes por fecha:**
  - **SMMLV y auxilio de transporte por año (`2015–2027`):** Ajusta automáticamente los valores legales y el tope de 2 SMMLV según el año del periodo seleccionado.
  - **Reducción gradual de jornada (Ley 2101 de 2021):** Ajusta automáticamente el divisor mensual (`240` → `235` → `230` → `220` → `210` horas/mes desde el 15 de julio de 2026), el límite semanal (`48` → `42` h/sem), la jornada ordinaria diaria (`7` h/día L–S, `8` h/día L–V o jornada flexible L–V hasta `9` h/día) y alerta si se superan los topes legales de horas extras (`2` h/día o `12` h/sem, Ley 50 de 1990 Art. 22).
  - **Jornada nocturna histórica y vigente (Ley 789/2002, Ley 1846/2017 y Ley 2466/2025):** Aplica recargo nocturno desde las **10:00 p. m.** (hasta el 17 de julio de 2017), desde las **9:00 p. m.** (18 de julio de 2017 a 24 de diciembre de 2025) y desde las **7:00 p. m.** a partir del 25 de diciembre de 2025.
  - **Recargo dominical y festivo gradual (Ley 2466 de 2025, Art. 14):** Aplica el incremento progresivo (`75%` → `80%` desde julio 2025 → `90%` desde julio 2026 → `100%` desde julio 2027) y soporta ajuste por compensatorio habitual (CST Art. 181) u ocasional (CST Art. 180).
  - **Aportes a salud progresivos desde 2027 (Ley de Rescate Económico, Arts. 23 y 25):** A partir de enero de 2027 aplica la escala progresiva del trabajador (`4%` hasta 3 SMMLV, `4,5%` >3–4, `5,5%` >4–10, `6%` >10–20 y `6,5%` >20–25 SMMLV sobre todo el IBC) y la nueva exoneración patronal del Art. 114-1 E.T. (exonerado hasta `3 SMMLV`; sobre el exceso, tarifas marginales de `15%` salud, `3%` SENA y `5%` ICBF).
- **Turnos rápidos y horario en bloques de 30 min:** Incluye presets de *Oficina (L–V, 08:00–17:00 con 1 h de almuerzo)*, *Mañana*, *Tarde*, *Noche* y *Rotativo 2×2×2 (12 h)*, opciones inmediatas para descansar domingos/festivos y sábados (con horas extras automáticas si se labora un sábado en jornada L–V), badges de recargos por día, copia de horario a todos los días laborados y pausa de almuerzo no remunerada (CST Art. 167).
- **Novedades del periodo y persistencia:** Soporta ausencias no remuneradas, incapacidades EPS (66,67% con piso de 1 SMMLV) y ARL (100%) y vacaciones (ajustando automáticamente el auxilio de transporte), guardado automático en `localStorage` y enlaces compartibles.
- **Desprendible en tiempo real, prestaciones y costo empresa:** Muestra salario básico proporcional al mes comercial de 30 días (`7`, `10`, `15` o `30` días), recargos, horas extras, ajuste por compensatorio, auxilio de transporte, salud (`4%` hasta 2026; `4%–6,5%` desde 2027), pensión (`4%`), Fondo de Solidaridad Pensional progresivo (`≥ 4 SMMLV`, `1%–2%`), tope IBC de `25 SMMLV`, panel desplegable de provisiones de prestaciones sociales y costo total empleador (ARL Riesgo I–V y exoneración Art. 114-1 E.T.), copia en texto plano, barra móvil fija e impresión/PDF con detalle de turnos.
- **Optimizador de turnos (*What-If*):** Pestaña dedicada para comparar dos patrones de turno lado a lado durante un mes calendario completo (`6×8` vs `6×7`, `5×8`, `L–V flexible 42 h`, `14:00–21:00` vs `12:00–19:00`, descanso obligatorio pactado entre semana según **CST Art. 179 Par. 1**, rotativo `2×2×2` o tu horario actual), mostrando la diferencia exacta de costo empresa por empleado, equipo (`× N`) y proyección anual, el impacto en el neto del trabajador, alertas de umbrales legales (incluyendo el salto marginal 2027 en `3 SMMLV`), barras visuales de composición y aplicación en un clic a la calculadora.

## Desarrollo local

Requiere Node.js 18+:

```bash
npm install
npm run dev
```

### Comandos disponibles

- `npm run dev` — Inicia el servidor de desarrollo con Vite.
- `npm run build` — Genera el bundle de producción en `dist/`.
- `npm run preview` — Previsualiza el build de producción localmente.
- `npm test` — Ejecuta las pruebas unitarias del motor de nómina con `node:test`.

## Despliegue en GitHub Pages

El repositorio incluye un flujo de **GitHub Actions** ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) que ejecuta las pruebas unitarias en cada PR y despliega automáticamente la aplicación en **GitHub Pages** al hacer merge a `main`.

Para activarlo en tu repositorio:
1. Ve a **Settings → Pages**.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. Al fusionar cambios en `main`, la app quedará publicada en `https://acamalvarez.github.io/calculadora-salario/`.

## Estructura del proyecto

```text
.
├── .github/workflows/
│   └── deploy.yml                    # CI (pruebas) y despliegue a GitHub Pages
├── index.html                        # Punto de entrada con metadatos SEO
├── jsconfig.json                     # Verificación de tipos JS/JSDoc
├── src/
│   ├── lib/
│   │   ├── payroll.js                # Motor puro de nómina, festivos, prestaciones y costo empresa
│   │   ├── optimizer.js              # Simulador mensual y comparador de turnos What-If
│   │   └── storage.js                # Persistencia localStorage y enlaces compartibles
│   ├── components/
│   │   ├── SalaryConfig.jsx          # Salario en COP formateado, SMMLV, quincena y reglas vigentes
│   │   ├── ShiftPresets.jsx          # Presets de turno rápido (incluye 2×2×2)
│   │   ├── DayScheduleTable.jsx      # Horario diario memoizado, badges de recargos y novedades
│   │   ├── PayslipCard.jsx           # Desprendible en vivo, copiar, compartir e imprimir
│   │   ├── BenefitsAndCostCard.jsx   # Provisión de prestaciones sociales y costo empleador
│   │   └── ShiftOptimizer.jsx        # Interfaz comparativa What-If de costos de turno
│   ├── App.jsx
│   ├── index.css                     # Tailwind CSS v4 + estilos de pestañas, impresión y disclosure
│   └── main.jsx
├── tests/
│   ├── salary.test.js                # Pruebas unitarias de nómina (node:test)
│   └── optimizer.test.js             # Pruebas unitarias del optimizador What-If (node:test)
└── vite.config.js
```

## Nota

El cálculo es una estimación informativa basada en las reglas generales del CST (incluye salud, pensión, fondo de solidaridad pensional, novedades y provisiones) y no sustituye la liquidación oficial de nómina (no incluye retención en la fuente ni bonificaciones extralegales).

## Licencia

MIT — ver [`LICENSE`](LICENSE).
