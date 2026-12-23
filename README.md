# Calculadora de Salario Quincenal (Colombia)

Aplicación web construida con **React, Vite y Tailwind CSS** que calcula en tiempo real el salario quincenal estimado de un trabajador en Colombia de acuerdo con el **Código Sustantivo del Trabajo (CST)**, la **Ley 2101 de 2021** y la **Ley 2466 de 2025**.

## Características

- **Festivos de Colombia dinámicos con nombre:** Calcula automáticamente los 18 festivos oficiales de cualquier año según la Ley 51 de 1983 (*Ley Emiliani*) y el Domingo de Pascua, resaltando cada festivo y domingo en el calendario.
- **Reglas laborales vigentes por fecha:**
  - **Reducción gradual de jornada (Ley 2101 de 2021):** Ajusta automáticamente el divisor mensual (`240` → `235` → `230` → `220` → `210` horas/mes desde el 15 de julio de 2026) y la jornada ordinaria diaria (`7` h/día en semana L–S de 6 días o `8` h/día en semana L–V de 5 días).
  - **Jornada nocturna (Ley 2466 de 2025, Art. 10):** Aplica recargo nocturno desde las **7:00 p. m.** a partir del 25 de diciembre de 2025 (y desde las 9:00 p. m. para fechas anteriores).
  - **Recargo dominical y festivo gradual (Ley 2466 de 2025, Art. 14):** Aplica el incremento progresivo (`75%` → `80%` desde julio 2025 → `90%` desde julio 2026 → `100%` desde julio 2027).
- **Turnos rápidos y horario en bloques de 30 min:** Incluye presets de *Oficina (L–V, 08:00–17:00 con 1 h de almuerzo)*, *Mañana*, *Tarde* y *Noche*, opciones para descansar domingos/festivos y sábados, y edición día por día con hora de inicio, hora de fin (con soporte de cruce de medianoche `+1d`) y pausa de almuerzo no remunerada (CST Art. 167).
- **Desprendible de pago en tiempo real:** Muestra salario básico (mes comercial de 30 días / 15 días por quincena), recargos, horas extras, ajuste por compensatorio, auxilio de transporte, salud (4%), pensión (4%), neto estimado en COP, copia de resumen en texto plano e impresión/PDF.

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
│   └── deploy.yml                # CI (pruebas) y despliegue a GitHub Pages
├── index.html                    # Punto de entrada con metadatos SEO
├── src/
│   ├── lib/
│   │   └── payroll.js            # Motor puro de cálculo de nómina y festivos
│   ├── components/
│   │   ├── SalaryConfig.jsx      # Salario, auxilio, quincena y reglas vigentes
│   │   ├── ShiftPresets.jsx      # Presets de turno rápido
│   │   ├── DayScheduleTable.jsx  # Horario diario con insignias de festivos
│   │   └── PayslipCard.jsx       # Desprendible en vivo, copiar e imprimir
│   ├── App.jsx
│   ├── index.css                 # Tailwind CSS v4 + estilos de impresión
│   └── main.jsx
├── tests/
│   └── salary.test.js            # Pruebas unitarias (node:test)
└── vite.config.js
```

## Nota

El cálculo es una estimación informativa basada en las reglas generales del CST y no sustituye la liquidación oficial de nómina (no incluye retención en la fuente, fondo de solidaridad pensional, incapacidades ni bonificaciones extralegales).

## Licencia

MIT — ver [`LICENSE`](LICENSE).
