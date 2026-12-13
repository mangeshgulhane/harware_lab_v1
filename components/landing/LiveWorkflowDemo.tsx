import { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';

type DemoStepId = 0 | 1 | 2 | 3;
type PersonaId = 'student' | 'teacher' | 'hobbyist';

interface PersonaScenario {
  id: PersonaId;
  tabLabel: string;
  roleBadge: string;
  prompt: string;
  aiNote: string;
  language: 'Python' | 'C++';
  components: { name: string; pin: string; colorClass: string }[];
  codeLines: string[];
  simLabel: string;
  simMetricLabel: string;
  simMetricValue: string;
  simStatusText: string;
  serialLog: string[];
  flashTarget: string;
  flashSize: string;
}

const STEPS: { id: DemoStepId; shortLabel: string; title: string; caption: string }[] = [
  {
    id: 0,
    shortLabel: '1. Describe Idea',
    title: 'Describe your circuit in plain English',
    caption: 'AI selects compatible pins, resistors, and power rails automatically.',
  },
  {
    id: 1,
    shortLabel: '2. AI Wires Circuit',
    title: 'Instant breadboard & pinout wiring',
    caption: 'Animated signal traces validate GPIO, GND, and VCC before you power on.',
  },
  {
    id: 2,
    shortLabel: '3. Live Simulation',
    title: 'Test LEDs, sensors & code in real time',
    caption: 'Watch live output states, sensor readings, and serial logs without hardware.',
  },
  {
    id: 3,
    shortLabel: '4. 1-Click USB Flash',
    title: 'Cloud compile & burn straight over USB',
    caption: 'Zero local toolchains—compile in the cloud and flash via Web Serial.',
  },
];

const SCENARIOS: Record<PersonaId, PersonaScenario> = {
  student: {
    id: 'student',
    tabLabel: 'Student: Motion Alarm',
    roleBadge: 'Student Lab',
    prompt: 'Build a dorm room motion alarm that flashes a red LED and sounds a buzzer.',
    aiNote: 'Matched 3.3V digital trigger + current-limiting resistor',
    language: 'Python',
    components: [
      { name: 'MCU Controller', pin: '3.3V / GND', colorClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30' },
      { name: 'PIR Motion Sensor', pin: 'GPIO 14', colorClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
      { name: 'Alert LED + Resistor', pin: 'GPIO 12', colorClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' },
      { name: 'Piezo Buzzer', pin: 'GPIO 15', colorClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
    ],
    codeLines: [
      'from machine import Pin',
      'pir = Pin(14, Pin.IN)',
      'led = Pin(12, Pin.OUT)',
      'buzzer = Pin(15, Pin.OUT)',
      'if pir.value() == 1:',
      '    led.on(); buzzer.on()',
    ],
    simLabel: 'Motion Detected',
    simMetricLabel: 'PIR Sensor',
    simMetricValue: 'TRIGGERED',
    simStatusText: 'Alert LED pulsing • Buzzer 2.4 kHz',
    serialLog: ['[SIM] Boot complete (GPIO ready)', '[PIR] Rising edge on GPIO 14', '[OUT] Alert LED: HIGH | Buzzer: ON'],
    flashTarget: 'USB Serial Port (115200 baud)',
    flashSize: '18.4 KB bytecode verified',
  },
  teacher: {
    id: 'teacher',
    tabLabel: 'Teacher: Lab Quiz Demo',
    roleBadge: 'Classroom Demo',
    prompt: 'Create a 2-button classroom quiz buzzer that locks in the fastest student.',
    aiNote: 'Configured internal pull-up inputs & debounce guard',
    language: 'C++',
    components: [
      { name: 'MCU Controller', pin: '5V / GND', colorClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30' },
      { name: 'Team A / B Buttons', pin: 'D2 / D3', colorClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
      { name: 'Winner Status LED', pin: 'D8', colorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
      { name: 'Mini OLED Readout', pin: 'I2C SDA/SCL', colorClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
    ],
    codeLines: [
      'void loop() {',
      '  if (digitalRead(D2) == LOW) {',
      '    lockWinner("Team A");',
      '    digitalWrite(LED_PIN, HIGH);',
      '  }',
      '}',
    ],
    simLabel: 'Team A Locked In',
    simMetricLabel: 'Response Time',
    simMetricValue: '142 ms',
    simStatusText: 'Winner LED active • Input latched',
    serialLog: ['[QUIZ] Round #4 armed', '[BTN] D2 pressed at 142 ms', '[OLED] Displayed: TEAM A FIRST!'],
    flashTarget: 'USB CDC Port (Auto-Reset)',
    flashSize: '4.2 KB firmware image',
  },
  hobbyist: {
    id: 'hobbyist',
    tabLabel: 'Hobbyist: Wi-Fi Temp Monitor',
    roleBadge: 'Maker Build',
    prompt: 'Log greenhouse temperature over Wi-Fi and blink green when inside 20–26°C.',
    aiNote: 'Added I2C bus pull-ups & non-blocking telemetry loop',
    language: 'C++',
    components: [
      { name: 'Wi-Fi MCU Header', pin: '3.3V / GND', colorClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30' },
      { name: 'Temp & Humidity', pin: 'I2C GPIO 21/22', colorClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
      { name: 'Status RGB LED', pin: 'GPIO 5', colorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
      { name: 'Telemetry Stream', pin: 'HTTPS / JSON', colorClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' },
    ],
    codeLines: [
      'float tempC = sensor.readTemperature();',
      'if (tempC >= 20.0 && tempC <= 26.0) {',
      '  setLedColor(0, 220, 160);',
      '}',
      'publishTelemetry("greenhouse", tempC);',
    ],
    simLabel: 'Optimal Climate',
    simMetricLabel: 'Live Temp',
    simMetricValue: '24.6 °C',
    simStatusText: 'Status LED green • Wi-Fi telemetry OK',
    serialLog: ['[I2C] Sensor calibrated (0x76)', '[TEMP] 24.6 C | RH 54%', '[NET] POST /telemetry -> 200 OK'],
    flashTarget: 'Web Serial Bootloader',
    flashSize: '268 KB binary flashed',
  },
};

const STEP_DURATION_MS = 3500;

export const LiveWorkflowDemo: FC = () => {
  const [persona, setPersona] = useState<PersonaId>('student');
  const [step, setStep] = useState<DemoStepId>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [ledOn, setLedOn] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      setPrefersReducedMotion(mediaQuery.matches);
      if (mediaQuery.matches) {
        setIsPlaying(false);
      }
    };
    syncPreference();
    mediaQuery.addEventListener('change', syncPreference);
    return () => mediaQuery.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setStep((prev) => ((prev + 1) % 4) as DemoStepId);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion || step !== 2) {
      setLedOn(true);
      return;
    }
    const blinkTimer = window.setInterval(() => {
      setLedOn((prev) => !prev);
    }, 650);
    return () => window.clearInterval(blinkTimer);
  }, [step, prefersReducedMotion]);

  const scenario = SCENARIOS[persona];

  const visibleCodeCount = useMemo(() => {
    if (step === 0) return 2;
    if (step === 1) return 4;
    return scenario.codeLines.length;
  }, [step, scenario.codeLines.length]);

  const flashProgress = step === 3 ? 100 : step === 2 ? 42 : step === 1 ? 15 : 0;

  const handleSelectPersona = (nextPersona: PersonaId) => {
    setPersona(nextPersona);
    setStep(0);
  };

  const handleSelectStep = (nextStep: DemoStepId) => {
    setStep(nextStep);
  };

  return (
    <div
      className="relative rounded-2xl border border-gray-200 dark:border-gray-700/80 bg-white/95 dark:bg-gray-900/95 shadow-2xl shadow-cyan-950/10 dark:shadow-cyan-500/10 overflow-hidden"
      aria-label="Interactive hardware lab workflow preview"
    >
      <style>{`
        @keyframes demoWireTrace {
          from { stroke-dashoffset: 240; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes demoSignalPulse {
          0%, 100% { opacity: 0.45; transform: scale(0.92); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        .demo-wire-animate {
          stroke-dasharray: 240;
          stroke-dashoffset: 240;
          animation: demoWireTrace 1.1s ease-out forwards;
        }
        .demo-signal-dot {
          transform-box: fill-box;
          transform-origin: center;
          animation: demoSignalPulse 1.3s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .demo-wire-animate {
            stroke-dashoffset: 0 !important;
            animation: none !important;
          }
          .demo-signal-dot {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top Window Chrome + Persona Switcher */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 ml-1">
            Interactive Workbench Preview
          </span>
          <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-full bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300">
            {scenario.roleBadge}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:border-cyan-500 transition-colors"
        >
          {isPlaying && !prefersReducedMotion ? (
            <>
              <svg className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
              </svg>
              <span>Pause</span>
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Play Demo</span>
            </>
          )}
        </button>
      </div>

      {/* Persona Tabs */}
      <div className="px-4 pt-3 pb-2 border-b border-gray-200/80 dark:border-gray-800 flex flex-wrap gap-1.5 bg-white dark:bg-gray-900">
        {(Object.keys(SCENARIOS) as PersonaId[]).map((key) => {
          const item = SCENARIOS[key];
          const active = persona === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectPersona(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      {/* 4-Step Progress Bar */}
      <div className="px-4 py-2.5 bg-gray-50/70 dark:bg-gray-800/40 border-b border-gray-200 dark:border-gray-800">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {STEPS.map((s) => {
            const active = step === s.id;
            const passed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStep(s.id)}
                className={`text-left px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                  active
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200 shadow-sm'
                    : passed
                    ? 'border-emerald-300/70 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <span className="block truncate">{s.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Body */}
      <div className="p-4 space-y-3.5">
        {/* Prompt Bar + AI Picker Badge */}
        <div
          className={`rounded-xl border p-3 transition-colors ${
            step === 0
              ? 'border-cyan-400 dark:border-cyan-500/70 bg-cyan-50/50 dark:bg-cyan-950/30'
              : 'border-gray-200 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
              AI Prompt
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
              AI Component Picker: {scenario.components.length} parts
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-100 leading-relaxed">
            &ldquo;{scenario.prompt}&rdquo;
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {scenario.components.map((comp) => (
              <span
                key={comp.name}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${comp.colorClass}`}
              >
                <span>{comp.name}</span>
                <span className="opacity-75 font-mono text-[10px]">({comp.pin})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Conceptual Virtual Breadboard SVG + Streaming Code / Sim Split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Conceptual MCU & Sensor Breadboard Schematic */}
          <div className="md:col-span-7 rounded-xl border border-gray-200 dark:border-gray-700/80 bg-slate-50 dark:bg-gray-950/90 p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Virtual Breadboard Schematic
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  step >= 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    step >= 2 ? 'bg-emerald-500 animate-pulse motion-reduce:animate-none' : step === 1 ? 'bg-cyan-500' : 'bg-gray-400'
                  }`}
                />
                {step === 0 ? 'Planning pins...' : step === 1 ? 'Wiring traces' : step === 2 ? scenario.simLabel : 'Pinout verified'}
              </span>
            </div>

            <svg
              viewBox="0 0 360 175"
              className="w-full h-40 sm:h-44 select-none"
              role="img"
              aria-label="Conceptual microcontroller and sensor breadboard schematic with animated signal wires"
            >
              <defs>
                <pattern id="demo-breadboard-dots" width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="3" cy="3" r="1.1" className="fill-gray-300 dark:fill-gray-700" />
                </pattern>
                <radialGradient id="demo-led-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={persona === 'student' ? '#fb7185' : '#34d399'} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={persona === 'student' ? '#fb7185' : '#34d399'} stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Breadboard Base */}
              <rect x="6" y="6" width="348" height="163" rx="12" fill="url(#demo-breadboard-dots)" className="stroke-gray-200 dark:stroke-gray-800" strokeWidth="1.5" />
              <line x1="18" y1="22" x2="342" y2="22" stroke="#ef4444" strokeOpacity="0.35" strokeWidth="2" />
              <line x1="18" y1="154" x2="342" y2="154" stroke="#3b82f6" strokeOpacity="0.35" strokeWidth="2" />

              {/* Conceptual Microcontroller Module (Left) */}
              <g>
                <rect x="24" y="42" width="102" height="92" rx="8" className="fill-slate-800 dark:fill-slate-900 stroke-cyan-500/70" strokeWidth="1.6" />
                <rect x="44" y="58" width="46" height="36" rx="4" className="fill-slate-700 stroke-slate-500" strokeWidth="1" />
                <text x="67" y="79" textAnchor="middle" className="fill-cyan-300 text-[9px] font-bold" fontFamily="monospace">
                  MCU
                </text>
                <text x="75" y="110" textAnchor="middle" className="fill-slate-300 text-[8px]" fontFamily="sans-serif">
                  GPIO Header
                </text>
                {/* USB Port */}
                <rect x="16" y="75" width="12" height="24" rx="2" className="fill-gray-400 dark:fill-gray-500" />
                {/* Header Pins */}
                <circle cx="118" cy="56" r="3.5" className="fill-amber-400" />
                <circle cx="118" cy="84" r="3.5" className="fill-cyan-400" />
                <circle cx="118" cy="112" r="3.5" className="fill-indigo-400" />
                <text x="108" y="59" textAnchor="end" className="fill-slate-300 text-[7px]" fontFamily="monospace">VCC</text>
                <text x="108" y="87" textAnchor="end" className="fill-slate-300 text-[7px]" fontFamily="monospace">IO1</text>
                <text x="108" y="115" textAnchor="end" className="fill-slate-300 text-[7px]" fontFamily="monospace">IO2</text>
              </g>

              {/* Conceptual Sensor Block (Top Right) */}
              <g>
                <rect x="236" y="34" width="100" height="48" rx="8" className="fill-indigo-950/90 stroke-indigo-400/80" strokeWidth="1.5" />
                <circle cx="256" cy="58" r="10" className="fill-indigo-500/30 stroke-indigo-300" strokeWidth="1.2" />
                <circle cx="256" cy="58" r="4" className={step >= 2 ? 'fill-cyan-300' : 'fill-indigo-300/60'} />
                <text x="298" y="54" textAnchor="middle" className="fill-white text-[9px] font-bold">
                  Smart Sensor
                </text>
                <text x="298" y="67" textAnchor="middle" className="fill-indigo-200 text-[7.5px]" fontFamily="monospace">
                  {scenario.simMetricValue}
                </text>
              </g>

              {/* Conceptual Output Actuator / LED Block (Bottom Right) */}
              <g>
                <rect x="236" y="96" width="100" height="48" rx="8" className="fill-slate-800 dark:fill-slate-900 stroke-emerald-400/70" strokeWidth="1.5" />
                {step >= 2 && ledOn && (
                  <circle cx="258" cy="120" r="18" fill="url(#demo-led-glow)" />
                )}
                <circle
                  cx="258"
                  cy="120"
                  r="7.5"
                  fill={
                    step >= 2 && ledOn
                      ? persona === 'student'
                        ? '#f43f5e'
                        : '#10b981'
                      : '#475569'
                  }
                  className="stroke-white/60"
                  strokeWidth="1.2"
                />
                <text x="298" y="116" textAnchor="middle" className="fill-white text-[9px] font-bold">
                  Status Output
                </text>
                <text x="298" y="129" textAnchor="middle" className="fill-emerald-300 text-[7.5px]" fontFamily="monospace">
                  {step >= 2 ? (ledOn ? 'ACTIVE' : 'PULSE') : 'STANDBY'}
                </text>
              </g>

              {/* Animated SVG Signal Wires */}
              {step >= 1 && (
                <g fill="none" strokeLinecap="round" strokeWidth="2.6">
                  <path
                    key={`wire-vcc-${persona}-${step === 1 ? 'draw' : 'steady'}`}
                    d="M 121 56 C 175 56, 175 48, 236 48"
                    stroke="#f59e0b"
                    className={step === 1 ? 'demo-wire-animate' : ''}
                  />
                  <path
                    key={`wire-sig1-${persona}-${step === 1 ? 'draw' : 'steady'}`}
                    d="M 121 84 C 178 84, 178 66, 236 66"
                    stroke="#06b6d4"
                    className={step === 1 ? 'demo-wire-animate' : ''}
                  />
                  <path
                    key={`wire-sig2-${persona}-${step === 1 ? 'draw' : 'steady'}`}
                    d="M 121 112 C 180 112, 180 120, 236 120"
                    stroke="#818cf8"
                    className={step === 1 ? 'demo-wire-animate' : ''}
                  />
                </g>
              )}

              {/* Signal Flow Dots Traveling Along Traces */}
              {step >= 2 && (
                <g>
                  {prefersReducedMotion ? (
                    <>
                      <circle cx="178" cy="52" r="3.5" fill="#fbbf24" />
                      <circle cx="178" cy="75" r="3.8" fill="#22d3ee" />
                      <circle cx="182" cy="116" r="3.8" fill="#a5b4fc" />
                    </>
                  ) : (
                    <>
                      <circle r="3.5" fill="#fbbf24" className="demo-signal-dot">
                        <animateMotion dur="1.6s" repeatCount="indefinite" path="M 121 56 C 175 56, 175 48, 236 48" />
                      </circle>
                      <circle r="3.8" fill="#22d3ee" className="demo-signal-dot">
                        <animateMotion dur="1.3s" repeatCount="indefinite" path="M 121 84 C 178 84, 178 66, 236 66" />
                      </circle>
                      <circle r="3.8" fill="#a5b4fc" className="demo-signal-dot">
                        <animateMotion dur="1.45s" repeatCount="indefinite" path="M 121 112 C 180 112, 180 120, 236 120" />
                      </circle>
                    </>
                  )}
                </g>
              )}
            </svg>

            {/* Bottom AI validation note */}
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-900/80 border border-gray-200 dark:border-gray-800 rounded-lg px-2.5 py-1.5">
              <span className="truncate">{scenario.aiNote}</span>
              <span className="ml-2 shrink-0 font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                0 conflicts
              </span>
            </div>
          </div>

          {/* Code + Live Simulation + USB Flash Panel */}
          <div className="md:col-span-5 flex flex-col gap-3">
            {/* Streaming Code Snippet */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-700/80 bg-gray-900 text-gray-100 p-3 flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                  Generated {scenario.language}
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  {step >= 2 ? 'Ready' : 'Streaming...'}
                </span>
              </div>
              <pre className="text-[11px] leading-relaxed font-mono text-gray-200 overflow-x-auto">
                {scenario.codeLines.slice(0, visibleCodeCount).map((line, idx) => (
                  <div key={idx} className="flex gap-2">
                    <span className="text-gray-600 select-none w-3 text-right">{idx + 1}</span>
                    <span className={idx === visibleCodeCount - 1 && step < 2 ? 'text-cyan-300' : ''}>
                      {line}
                    </span>
                  </div>
                ))}
              </pre>
            </div>

            {/* Live Sensor Gauge / Serial State */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/70 p-2.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-gray-700 dark:text-gray-200">
                  {scenario.simMetricLabel}
                </span>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {step >= 2 ? scenario.simMetricValue : 'Standby'}
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 truncate">
                {step >= 2 ? scenario.simStatusText : STEPS[step].caption}
              </p>
              {step === 2 && (
                <div className="mt-1.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded px-2 py-1 truncate">
                  {scenario.serialLog[2]}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 1-Click Cloud Compile & USB Flash Progress Bar */}
        <div
          className={`rounded-xl border p-3 transition-all ${
            step === 3
              ? 'border-emerald-400 dark:border-emerald-500/70 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                  step === 3
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">
                  1-Click Cloud Compile &amp; USB Flash
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {step === 3 ? `${scenario.flashTarget} • ${scenario.flashSize}` : STEPS[step].title}
                </p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                step === 3
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
              }`}
            >
              {step === 3 ? 'Flashed to USB!' : `${flashProgress}% Ready`}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${
                step === 3
                  ? 'bg-gradient-to-r from-cyan-500 to-emerald-500'
                  : 'bg-gradient-to-r from-cyan-500 to-indigo-500'
              }`}
              style={{ width: `${flashProgress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveWorkflowDemo;
