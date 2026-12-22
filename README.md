# Calculadora de Salario Quincenal (Colombia)

Página web estática (HTML, CSS y JavaScript sin dependencias) que calcula el salario quincenal estimado de un trabajador en Colombia de acuerdo con el **Código Sustantivo del Trabajo (CST)**, la **Ley 2101 de 2021** y la **Ley 2466 de 2025**.

## Características

- **Festivos de Colombia dinámicos:** Calcula automáticamente los 18 festivos oficiales de cualquier año según la Ley 51 de 1983 (*Ley Emiliani*) y el cálculo astronómico del Domingo de Pascua.
- **Reglas laborales vigentes por fecha:**
  - **Reducción gradual de jornada (Ley 2101 de 2021):** Ajusta automáticamente el divisor mensual (`240` → `235` → `230` → `220` → `210` horas/mes desde el 15 de julio de 2026) y la jornada ordinaria diaria base (`8` → `7` horas).
  - **Jornada nocturna (Ley 2466 de 2025, Art. 10):** Aplica recargo nocturno desde las **7:00 p. m.** a partir del 25 de diciembre de 2025 (y desde las 9:00 p. m. para fechas anteriores).
  - **Recargo dominical y festivo gradual (Ley 2466 de 2025, Art. 14):** Aplica el incremento progresivo del recargo dominical/festivo (`75%` → `80%` desde julio 2025 → `90%` desde julio 2026 → `100%` desde julio 2027).
- **Mes comercial de 30 días:** Una quincena completa (iniciando el día 1 o el día 16) liquida siempre 15 días de salario básico y auxilio de transporte, sin distorsiones en febrero ni en meses de 31 días.
- **Desprendible de pago detallado:** Muestra el desglose de horas ordinarias, valor hora, recargos, horas extras, ajuste por horas con compensatorio, auxilio de transporte, total devengado, deducciones de salud (4%) y pensión (4%), y el neto estimado a pagar en formato COP.

## Uso

No requiere compilación ni servidor:

1. Clona o descarga el repositorio.
2. Abre [`index.html`](index.html) directamente en tu navegador.
3. Ingresa el salario básico mensual, el auxilio de transporte (valores por defecto actualizados a 2026) y la fecha de inicio de la quincena.
4. Haz clic en **Ver quincena**, ajusta las horas de inicio y horas trabajadas por día, indica si hubo horas dominicales/festivas con compensatorio y haz clic en **Calcular**.

## Estructura del proyecto

```text
.
├── index.html          # Interfaz principal de la calculadora
├── css/
│   └── style.css       # Estilos responsivos y tabla de desprendible
├── js/
│   └── salary.js       # Festivos dinámicos, clasificación de horas y cálculo de nómina
├── tests/
│   └── salary.test.js  # Pruebas unitarias (Node.js built-in test runner)
└── package.json        # Script de ejecución de pruebas (sin dependencias externas)
```

## Pruebas

Requiere Node.js 18+ (usa el ejecutor nativo `node:test`, sin instalar paquetes):

```bash
npm test
```

## Nota

El cálculo es una estimación informativa basada en las reglas generales del CST y no sustituye la liquidación oficial de nómina (no incluye conceptos adicionales como retención en la fuente, fondo de solidaridad pensional, incapacidades o bonificaciones extralegales).
