import type React from 'react';

const QFP_PIN_OFFSETS = [-28, -20, -12, -4, 4, 12, 20, 28];

const TOP_LEFT_VIAS: ReadonlyArray<{ cx: number; cy: number; accent?: boolean }> = [
  { cx: 196, cy: 52, accent: true },
  { cx: 232, cy: 84 },
  { cx: 244, cy: 132, accent: true },
  { cx: 174, cy: 196 },
  { cx: 92, cy: 218, accent: true },
  { cx: 48, cy: 186 },
  { cx: 268, cy: 36 },
  { cx: 214, cy: 162 },
];

const TOP_RIGHT_VIAS: ReadonlyArray<{ cx: number; cy: number; accent?: boolean }> = [
  { cx: 146, cy: 184, accent: true },
  { cx: 186, cy: 204 },
  { cx: 214, cy: 224, accent: true },
  { cx: 88, cy: 138 },
  { cx: 112, cy: 62, accent: true },
  { cx: 294, cy: 210 },
];

const BOTTOM_LEFT_VIAS: ReadonlyArray<{ cx: number; cy: number; accent?: boolean }> = [
  { cx: 148, cy: 74, accent: true },
  { cx: 192, cy: 118 },
  { cx: 238, cy: 164, accent: true },
  { cx: 274, cy: 204 },
  { cx: 94, cy: 96 },
  { cx: 214, cy: 222, accent: true },
];

const BOTTOM_RIGHT_VIAS: ReadonlyArray<{ cx: number; cy: number; accent?: boolean }> = [
  { cx: 108, cy: 216, accent: true },
  { cx: 148, cy: 168 },
  { cx: 194, cy: 118, accent: true },
  { cx: 236, cy: 84 },
  { cx: 292, cy: 76 },
  { cx: 168, cy: 228, accent: true },
];

const GROUND_STITCH_VIAS: ReadonlyArray<{ cx: number; cy: number }> = [
  { cx: 64, cy: 248 },
  { cx: 84, cy: 248 },
  { cx: 104, cy: 248 },
  { cx: 124, cy: 248 },
  { cx: 144, cy: 248 },
];

const SolderVia: React.FC<{ cx: number; cy: number; accent?: boolean }> = ({ cx, cy, accent }) => (
  <g>
    <circle
      cx={cx}
      cy={cy}
      r={4.2}
      className={
        accent
          ? 'fill-cyan-500/15 dark:fill-cyan-400/15 stroke-cyan-600/45 dark:stroke-cyan-400/55'
          : 'fill-amber-500/10 dark:fill-indigo-400/15 stroke-slate-500/40 dark:stroke-indigo-400/45'
      }
      strokeWidth={1.3}
    />
    <circle cx={cx} cy={cy} r={1.6} className="fill-white dark:fill-gray-900" />
  </g>
);

const CircuitBackground: React.FC = () => {
  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Subtle corner ambient washes — keeps center crisp for text */}
      <div className="absolute -top-28 -left-28 w-[28rem] h-[28rem] rounded-full bg-cyan-400/10 dark:bg-cyan-500/[0.08] blur-3xl" />
      <div className="absolute -bottom-32 -right-28 w-[30rem] h-[30rem] rounded-full bg-indigo-400/10 dark:bg-indigo-500/[0.08] blur-3xl" />
      <div className="hidden md:block absolute top-1/4 -right-24 w-72 h-72 rounded-full bg-sky-400/[0.07] dark:bg-cyan-400/[0.04] blur-3xl" />

      {/* Full-viewport PCB breadboard & silkscreen grid with soft center fade */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pcb-breadboard-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              className="stroke-slate-300/45 dark:stroke-slate-700/35"
              strokeWidth="0.75"
            />
            <path
              d="M 24 0 L 24 48 M 0 24 L 48 24"
              fill="none"
              className="stroke-slate-200/50 dark:stroke-slate-800/45"
              strokeWidth="0.5"
              strokeDasharray="2 4"
            />
            <circle
              cx="0"
              cy="0"
              r="1.15"
              className="fill-slate-400/40 dark:fill-cyan-500/25"
            />
            <circle
              cx="24"
              cy="24"
              r="1"
              className="fill-cyan-600/20 dark:fill-indigo-400/25"
            />
          </pattern>

          <radialGradient id="pcb-center-fade" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="white" stopOpacity="0.18" />
            <stop offset="52%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0.95" />
          </radialGradient>

          <mask id="pcb-grid-mask">
            <rect width="100%" height="100%" fill="url(#pcb-center-fade)" />
          </mask>
        </defs>

        <rect width="100%" height="100%" fill="url(#pcb-breadboard-grid)" mask="url(#pcb-grid-mask)" />
      </svg>

      {/* Top-Left Motif: QFP Microcontroller Package + 45° Copper/Cyan Traces */}
      <svg
        viewBox="0 0 360 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -top-2 -left-2 w-[260px] h-[202px] sm:w-[340px] sm:h-[264px] lg:w-[400px] lg:h-[310px] opacity-75 dark:opacity-85"
      >
        {/* 45-degree routed PCB traces */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.4"
        >
          <path d="M 136 86 L 162 60 L 196 52" />
          <path d="M 136 94 L 188 94 L 214 68 L 268 36" />
          <path d="M 136 102 L 198 102 L 232 84" />
          <path d="M 136 118 L 204 118 L 222 132 L 244 132" />
          <path d="M 136 126 L 184 126 L 214 162" />
          <path d="M 88 148 L 88 184 L 48 186" />
          <path d="M 96 148 L 96 202 L 92 218" />
          <path d="M 112 148 L 112 178 L 130 196 L 174 196" />
          <path d="M 80 62 L 80 28 L 106 8" />
          <path d="M 96 62 L 96 22 L 132 22 L 154 0" />
          <path d="M 52 94 L 24 94 L 6 76" />
          <path d="M 52 110 L 18 110 L 0 128" />
        </g>

        {/* Secondary indigo bus lines */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/30"
          strokeWidth="1.2"
        >
          <path d="M 136 110 L 214 110 L 248 76 L 310 76" />
          <path d="M 104 148 L 104 226 L 128 250 L 188 250" />
          <path d="M 52 126 L 28 126 L 10 144 L 10 218" />
        </g>

        {/* Animated signal flow overlays (dash sum = 24 to match keyframes) */}
        <path
          d="M 136 110 L 214 110 L 248 76 L 310 76"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
          strokeDasharray="6 18"
          className="stroke-cyan-500/65 dark:stroke-cyan-300/70 animate-signal-flow motion-reduce:animate-none"
        />
        <path
          d="M 104 148 L 104 226 L 128 250 L 188 250"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          strokeDasharray="4 20"
          className="stroke-indigo-500/55 dark:stroke-indigo-300/65 animate-signal-flow motion-reduce:animate-none"
        />

        {/* QFP Microcontroller IC Package centered at (94, 105) */}
        <g transform="translate(94, 105)">
          {/* Package silkscreen courtyard */}
          <rect
            x="-44"
            y="-44"
            width="88"
            height="88"
            rx="4"
            className="stroke-slate-400/25 dark:stroke-cyan-400/20"
            strokeWidth="0.9"
            strokeDasharray="3 3"
          />

          {/* Gull-wing IC pin pads (Top, Bottom, Left, Right) */}
          {QFP_PIN_OFFSETS.map((offset) => (
            <g key={`qfp-pins-${offset}`}>
              <rect
                x={offset - 2}
                y={-41}
                width={4}
                height={10}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/30 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
              <rect
                x={offset - 2}
                y={31}
                width={4}
                height={10}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/30 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
              <rect
                x={-41}
                y={offset - 2}
                width={10}
                height={4}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/30 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
              <rect
                x={31}
                y={offset - 2}
                width={10}
                height={4}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/30 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
            </g>
          ))}

          {/* IC Body with chamfered Pin-1 corner */}
          <path
            d="M -25 -31 H 27 A 4 4 0 0 1 31 -27 V 27 A 4 4 0 0 1 27 31 H -27 A 4 4 0 0 1 -31 27 V -25 Z"
            className="fill-slate-100/75 dark:fill-gray-800/80 stroke-slate-500/45 dark:stroke-cyan-400/45"
            strokeWidth="1.4"
          />
          <rect
            x="-21"
            y="-21"
            width="42"
            height="42"
            rx="2"
            className="stroke-slate-400/35 dark:stroke-indigo-400/30"
            strokeWidth="0.9"
          />
          {/* Pin 1 orientation dot */}
          <circle cx="-21" cy="-21" r="2.2" className="fill-cyan-600/60 dark:fill-cyan-300/70" />
          <text
            x="0"
            y="-2"
            textAnchor="middle"
            className="fill-slate-500/65 dark:fill-cyan-300/60 text-[8px] font-mono tracking-wider"
          >
            MCU-32
          </text>
          <text
            x="0"
            y="9"
            textAnchor="middle"
            className="fill-slate-400/60 dark:fill-indigo-300/50 text-[6px] font-mono"
          >
            QFP-32
          </text>
        </g>

        {/* Solder vias & pulsing indicator */}
        {TOP_LEFT_VIAS.map((via, idx) => (
          <SolderVia key={`tl-via-${idx}`} cx={via.cx} cy={via.cy} accent={via.accent} />
        ))}
        <circle
          cx="196"
          cy="52"
          r="6"
          className="fill-cyan-500/25 dark:fill-cyan-400/30 origin-center [transform-box:fill-box] animate-led-pulse motion-reduce:animate-none"
        />
      </svg>

      {/* Top-Right Motif: Ultrasonic HC-SR04 Sensor + SMD Resistor & Capacitor Footprints */}
      <svg
        viewBox="0 0 360 270"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -top-2 -right-2 w-[250px] h-[188px] sm:w-[330px] sm:h-[248px] lg:w-[390px] lg:h-[292px] opacity-75 dark:opacity-85"
      >
        {/* Routed 45-degree sensor traces */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.4"
        >
          <path d="M 214 148 L 214 190 L 186 204" />
          <path d="M 226 148 L 226 178 L 214 190 L 214 224" />
          <path d="M 238 148 L 238 182 L 266 210 L 294 210" />
          <path d="M 250 148 L 250 170 L 284 170 L 318 136 L 352 136" />
          <path d="M 164 98 L 116 98 L 88 138" />
          <path d="M 164 62 L 112 62" />
        </g>

        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/30"
          strokeWidth="1.2"
        >
          <path d="M 226 148 L 226 172 L 172 172 L 146 184" />
          <path d="M 112 62 L 80 62 L 56 38 L 16 38" />
        </g>

        {/* Animated signal flow on ECHO & TRIG lines */}
        <path
          d="M 226 148 L 226 172 L 172 172 L 146 184"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          strokeDasharray="6 18"
          className="stroke-cyan-500/60 dark:stroke-cyan-300/70 animate-signal-flow motion-reduce:animate-none"
        />
        <path
          d="M 250 148 L 250 170 L 284 170 L 318 136 L 352 136"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          strokeDasharray="4 20"
          className="stroke-indigo-500/50 dark:stroke-indigo-300/60 animate-signal-flow motion-reduce:animate-none"
        />

        {/* HC-SR04 Ultrasonic Sensor PCB */}
        <g transform="translate(164, 42)">
          <rect
            x="0"
            y="0"
            width="164"
            height="86"
            rx="6"
            className="fill-slate-100/70 dark:fill-gray-800/75 stroke-slate-500/40 dark:stroke-cyan-400/40"
            strokeWidth="1.4"
          />
          {/* Corner mounting holes */}
          {[
            [9, 9],
            [155, 9],
            [9, 77],
            [155, 77],
          ].map(([hx, hy], idx) => (
            <circle
              key={`hcsr-hole-${idx}`}
              cx={hx}
              cy={hy}
              r="3.2"
              className="fill-white dark:fill-gray-900 stroke-amber-600/35 dark:stroke-cyan-400/35"
              strokeWidth="1.1"
            />
          ))}

          {/* Twin Ultrasonic Transducers (T & R) */}
          {[38, 126].map((tx, idx) => (
            <g key={`transducer-${idx}`} transform={`translate(${tx}, 43)`}>
              <circle
                cx="0"
                cy="0"
                r="27"
                className="fill-slate-200/60 dark:fill-gray-900/70 stroke-slate-500/45 dark:stroke-cyan-400/45"
                strokeWidth="1.4"
              />
              <circle
                cx="0"
                cy="0"
                r="21"
                className="stroke-slate-400/40 dark:stroke-cyan-300/30"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <circle
                cx="0"
                cy="0"
                r="13"
                className="stroke-slate-400/35 dark:stroke-indigo-300/35"
                strokeWidth="0.9"
              />
              <circle cx="0" cy="0" r="4" className="fill-cyan-600/30 dark:fill-cyan-400/35" />
            </g>
          ))}

          {/* Central 4.000 MHz Crystal Footprint */}
          <rect
            x="72"
            y="14"
            width="20"
            height="11"
            rx="5"
            className="fill-slate-200/70 dark:fill-gray-700/70 stroke-slate-500/45 dark:stroke-indigo-300/45"
            strokeWidth="1"
          />
          <text
            x="82"
            y="50"
            textAnchor="middle"
            className="fill-slate-500/65 dark:fill-cyan-300/60 text-[7px] font-mono"
          >
            HC-SR04
          </text>

          {/* 4-pin Header (VCC TRIG ECHO GND) */}
          {[50, 62, 74, 86].map((px, idx) => (
            <g key={`hcsr-pin-${idx}`}>
              {idx === 0 ? (
                <rect
                  x={px - 3.6}
                  y={96.4}
                  width={7.2}
                  height={7.2}
                  rx={1}
                  className="fill-amber-500/20 dark:fill-cyan-400/20 stroke-cyan-600/50 dark:stroke-cyan-300/60"
                  strokeWidth={1.1}
                />
              ) : (
                <circle
                  cx={px}
                  cy={100}
                  r={3.5}
                  className="fill-amber-500/15 dark:fill-cyan-400/15 stroke-slate-500/45 dark:stroke-cyan-400/45"
                  strokeWidth={1.1}
                />
              )}
              <line
                x1={px}
                y1={86}
                x2={px}
                y2={96.5}
                className="stroke-slate-500/40 dark:stroke-cyan-400/40"
                strokeWidth={1.2}
              />
              <circle cx={px} cy={100} r={1.2} className="fill-white dark:fill-gray-900" />
            </g>
          ))}
        </g>

        {/* SMD Resistor (R1) & Capacitor (C1) Footprints */}
        <g transform="translate(86, 174)">
          <rect
            x="0"
            y="0"
            width="28"
            height="12"
            rx="2"
            className="stroke-slate-400/35 dark:stroke-indigo-400/35"
            strokeWidth="0.9"
          />
          <rect x="2" y="2" width="6" height="8" rx="1" className="fill-amber-600/25 dark:fill-cyan-400/30" />
          <rect x="20" y="2" width="6" height="8" rx="1" className="fill-amber-600/25 dark:fill-cyan-400/30" />
          <text x="14" y="-3" textAnchor="middle" className="fill-slate-400/65 dark:fill-slate-400/55 text-[6px] font-mono">
            R1 220Ω
          </text>
        </g>

        {/* Ultrasonic ping halo on left transducer */}
        <circle
          cx="202"
          cy="85"
          r="31"
          className="stroke-cyan-500/30 dark:stroke-cyan-400/35 origin-center [transform-box:fill-box] animate-led-pulse motion-reduce:animate-none"
          strokeWidth="1"
          strokeDasharray="5 5"
        />

        {TOP_RIGHT_VIAS.map((via, idx) => (
          <SolderVia key={`tr-via-${idx}`} cx={via.cx} cy={via.cy} accent={via.accent} />
        ))}
      </svg>

      {/* Bottom-Left Motif: GPIO Pin Header + Axial Resistor + Polarized Capacitor + SMD LED */}
      <svg
        viewBox="0 0 360 270"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-2 -left-2 w-[250px] h-[188px] sm:w-[330px] sm:h-[248px] lg:w-[390px] lg:h-[292px] opacity-75 dark:opacity-85"
      >
        {/* 45-degree routed traces */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.4"
        >
          <path d="M 48 164 L 48 118 L 72 96 L 94 96" />
          <path d="M 64 164 L 64 128 L 118 74 L 148 74" />
          <path d="M 80 164 L 80 144 L 106 118 L 192 118" />
          <path d="M 96 164 L 154 164 L 180 190 L 214 222" />
          <path d="M 112 164 L 238 164" />
          <path d="M 128 164 L 128 204 L 274 204" />
        </g>

        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/30"
          strokeWidth="1.2"
        >
          <path d="M 192 118 L 228 118 L 258 148 L 258 184" />
          <path d="M 24 198 L 24 242 L 154 242" />
        </g>

        {/* Animated signal flow along GPIO trace */}
        <path
          d="M 64 164 L 64 128 L 118 74 L 148 74"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          strokeDasharray="6 18"
          className="stroke-cyan-500/60 dark:stroke-cyan-300/70 animate-signal-flow motion-reduce:animate-none"
        />

        {/* 1x6 GPIO Pin Header Footprint */}
        <g transform="translate(36, 154)">
          <rect
            x="0"
            y="0"
            width="104"
            height="22"
            rx="3"
            className="fill-slate-100/70 dark:fill-gray-800/70 stroke-slate-500/40 dark:stroke-cyan-400/40"
            strokeWidth="1.2"
          />
          {[12, 28, 44, 60, 76, 92].map((px, idx) => (
            <g key={`gpio-hdr-${idx}`}>
              {idx === 0 ? (
                <rect
                  x={px - 4.5}
                  y={6.5}
                  width={9}
                  height={9}
                  rx={1.5}
                  className="fill-amber-500/20 dark:fill-cyan-400/20 stroke-cyan-600/50 dark:stroke-cyan-300/60"
                  strokeWidth={1.1}
                />
              ) : (
                <circle
                  cx={px}
                  cy={11}
                  r={4.2}
                  className="fill-amber-500/15 dark:fill-indigo-400/15 stroke-slate-500/45 dark:stroke-cyan-400/40"
                  strokeWidth={1.1}
                />
              )}
              <circle cx={px} cy={11} r={1.5} className="fill-white dark:fill-gray-900" />
            </g>
          ))}
          <text x="52" y="33" textAnchor="middle" className="fill-slate-500/60 dark:fill-cyan-300/55 text-[7px] font-mono">
            GPIO_HDR_6P
          </text>
        </g>

        {/* Axial Resistor Footprint */}
        <g transform="translate(154, 156)">
          <circle cx="0" cy="8" r="3.5" className="fill-amber-600/20 dark:fill-cyan-400/20 stroke-slate-500/45 dark:stroke-cyan-400/45" strokeWidth="1.1" />
          <line x1="3.5" y1="8" x2="12" y2="8" className="stroke-slate-500/45 dark:stroke-cyan-400/45" strokeWidth="1.2" />
          <rect
            x="12"
            y="2"
            width="28"
            height="12"
            rx="3"
            className="fill-slate-100/75 dark:fill-gray-800/75 stroke-slate-500/45 dark:stroke-indigo-300/45"
            strokeWidth="1.1"
          />
          <line x1="18" y1="2.5" x2="18" y2="13.5" className="stroke-rose-500/45 dark:stroke-rose-400/45" strokeWidth="1.8" />
          <line x1="24" y1="2.5" x2="24" y2="13.5" className="stroke-amber-500/45 dark:stroke-amber-400/45" strokeWidth="1.8" />
          <line x1="32" y1="2.5" x2="32" y2="13.5" className="stroke-cyan-500/45 dark:stroke-cyan-400/45" strokeWidth="1.8" />
          <line x1="40" y1="8" x2="49" y2="8" className="stroke-slate-500/45 dark:stroke-cyan-400/45" strokeWidth="1.2" />
          <circle cx="52.5" cy="8" r="3.5" className="fill-amber-600/20 dark:fill-cyan-400/20 stroke-slate-500/45 dark:stroke-cyan-400/45" strokeWidth="1.1" />
          <text x="26" y="-3" textAnchor="middle" className="fill-slate-400/65 dark:fill-slate-400/55 text-[6px] font-mono">
            R2 330Ω
          </text>
        </g>

        {/* Polarized Capacitor Footprint */}
        <g transform="translate(154, 212)">
          <circle
            cx="14"
            cy="14"
            r="12"
            className="fill-slate-100/70 dark:fill-gray-800/70 stroke-slate-500/40 dark:stroke-indigo-400/40"
            strokeWidth="1.2"
          />
          <path d="M 14 2 A 12 12 0 0 1 26 14 L 14 14 Z" className="fill-indigo-500/15 dark:fill-indigo-400/20" />
          <text x="2" y="7" className="fill-cyan-600/65 dark:fill-cyan-300/65 text-[8px] font-mono font-bold">
            +
          </text>
          <text x="14" y="34" textAnchor="middle" className="fill-slate-400/65 dark:fill-slate-400/55 text-[6px] font-mono">
            C2 100µF
          </text>
        </g>

        {/* SMD Status LED (D1) with pulse */}
        <g transform="translate(184, 108)">
          <rect
            x="0"
            y="0"
            width="24"
            height="14"
            rx="2"
            className="stroke-slate-400/40 dark:stroke-cyan-400/35"
            strokeWidth="0.9"
          />
          <rect x="2" y="2" width="5" height="10" rx="1" className="fill-amber-600/30 dark:fill-cyan-400/30" />
          <rect x="17" y="2" width="5" height="10" rx="1" className="fill-amber-600/30 dark:fill-cyan-400/30" />
          <circle
            cx="12"
            cy="7"
            r="4.5"
            className="fill-cyan-500/40 dark:fill-cyan-400/50 origin-center [transform-box:fill-box] animate-led-pulse motion-reduce:animate-none"
          />
          <text x="12" y="-4" textAnchor="middle" className="fill-slate-400/65 dark:fill-cyan-300/55 text-[6px] font-mono">
            LED1
          </text>
        </g>

        {BOTTOM_LEFT_VIAS.map((via, idx) => (
          <SolderVia key={`bl-via-${idx}`} cx={via.cx} cy={via.cy} accent={via.accent} />
        ))}
      </svg>

      {/* Bottom-Right Motif: SOIC-8 Driver IC + Differential Pair Routing + Via Stitching */}
      <svg
        viewBox="0 0 360 270"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-2 -right-2 w-[260px] h-[195px] sm:w-[340px] sm:h-[255px] lg:w-[400px] lg:h-[300px] opacity-75 dark:opacity-85"
      >
        {/* Differential & bus 45-degree traces */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.4"
        >
          <path d="M 226 146 L 196 146 L 168 174 L 148 168" />
          <path d="M 226 158 L 200 158 L 154 204 L 108 216" />
          <path d="M 226 170 L 206 170 L 168 208 L 168 228" />
          <path d="M 226 182 L 194 182 L 194 240" />
          <path d="M 294 146 L 326 146 L 352 120" />
          <path d="M 294 158 L 334 158 L 358 182" />
          <path d="M 250 132 L 250 100 L 236 84" />
          <path d="M 272 132 L 272 96 L 292 76" />
        </g>

        {/* Differential pair trace (SDA / SCL) */}
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/30"
          strokeWidth="1.2"
        >
          <path d="M 194 118 L 218 94 L 218 44 L 244 18" />
          <path d="M 202 124 L 226 100 L 226 48 L 252 22" />
        </g>

        {/* Animated signal flow along differential pair & return line */}
        <path
          d="M 194 118 L 218 94 L 218 44 L 244 18"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          strokeDasharray="8 16"
          className="stroke-cyan-500/60 dark:stroke-cyan-300/70 animate-signal-flow motion-reduce:animate-none"
        />
        <path
          d="M 226 158 L 200 158 L 154 204 L 108 216"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          strokeDasharray="4 20"
          className="stroke-indigo-500/55 dark:stroke-indigo-300/60 animate-signal-flow motion-reduce:animate-none"
        />

        {/* SOIC-8 IC Package */}
        <g transform="translate(232, 134)">
          {[-12, 0, 12, 24].map((py, idx) => (
            <g key={`soic-pin-${idx}`}>
              <rect
                x={-8}
                y={py + 9}
                width={8}
                height={5}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/35 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
              <rect
                x={56}
                y={py + 9}
                width={8}
                height={5}
                rx={1}
                className="fill-amber-600/25 dark:fill-cyan-400/35 stroke-slate-500/35 dark:stroke-cyan-300/40"
                strokeWidth={0.6}
              />
            </g>
          ))}
          <rect
            x="0"
            y="0"
            width="56"
            height="60"
            rx="4"
            className="fill-slate-100/75 dark:fill-gray-800/80 stroke-slate-500/45 dark:stroke-cyan-400/45"
            strokeWidth="1.4"
          />
          <circle cx="9" cy="10" r="2.2" className="fill-cyan-600/60 dark:fill-cyan-300/70" />
          <text x="28" y="30" textAnchor="middle" className="fill-slate-500/65 dark:fill-cyan-300/60 text-[7px] font-mono">
            U2
          </text>
          <text x="28" y="40" textAnchor="middle" className="fill-slate-400/60 dark:fill-indigo-300/50 text-[5.5px] font-mono">
            I2C_DRV
          </text>
        </g>

        {/* Ground via stitching along bottom PCB edge */}
        {GROUND_STITCH_VIAS.map((via, idx) => (
          <SolderVia key={`gnd-via-${idx}`} cx={via.cx} cy={via.cy} />
        ))}

        {BOTTOM_RIGHT_VIAS.map((via, idx) => (
          <SolderVia key={`br-via-${idx}`} cx={via.cx} cy={via.cy} accent={via.accent} />
        ))}

        <circle
          cx="108"
          cy="216"
          r="5.5"
          className="fill-indigo-500/25 dark:fill-cyan-400/30 origin-center [transform-box:fill-box] animate-led-pulse motion-reduce:animate-none"
        />
      </svg>

      {/* Subtle side gutter bus traces on wide viewports */}
      <svg
        viewBox="0 0 64 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hidden xl:block absolute left-2 top-1/2 -translate-y-1/2 w-14 h-[380px] opacity-55 dark:opacity-70"
      >
        <path
          d="M 16 12 V 140 L 28 152 V 256 L 16 268 V 388"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.2"
        />
        <path
          d="M 24 24 V 134 L 36 146 V 262 L 24 274 V 376"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/25"
          strokeWidth="1.1"
        />
        <SolderVia cx={28} cy={196} accent />
      </svg>

      <svg
        viewBox="0 0 64 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hidden xl:block absolute right-2 top-1/2 -translate-y-1/2 w-14 h-[380px] opacity-55 dark:opacity-70"
      >
        <path
          d="M 48 12 V 136 L 36 148 V 252 L 48 264 V 388"
          className="stroke-slate-400/35 dark:stroke-cyan-500/25"
          strokeWidth="1.2"
        />
        <path
          d="M 40 24 V 130 L 28 142 V 258 L 40 270 V 376"
          className="stroke-indigo-500/25 dark:stroke-indigo-400/25"
          strokeWidth="1.1"
        />
        <SolderVia cx={36} cy={204} accent />
      </svg>
    </div>
  );
};

export default CircuitBackground;
