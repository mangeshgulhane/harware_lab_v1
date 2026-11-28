import React from 'react';
import { L298N_PIN_INFO } from '../../data/boardData';

const L298nMotorDriver: React.FC = () => (
    <svg
        width="180"
        height="130"
        viewBox="0 0 180 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="L298N Dual H-Bridge Motor Driver Module"
    >
        <defs>
            {/* Red PCB Substrate Gradient */}
            <linearGradient id="l298-pcb" x1="0" y1="0" x2="180" y2="130" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B91C1C" />
                <stop offset="50%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>

            {/* Heatsink Aluminum Gradient */}
            <linearGradient id="l298-heatsink" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="25%" stopColor="#334155" />
                <stop offset="50%" stopColor="#1E293B" />
                <stop offset="75%" stopColor="#475569" />
                <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            {/* Blue Terminal Block Gradient */}
            <linearGradient id="l298-terminal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="20%" stopColor="#1D4ED8" />
                <stop offset="80%" stopColor="#1E40AF" />
                <stop offset="100%" stopColor="#172554" />
            </linearGradient>

            {/* Terminal Screw Head Metallic Gradient */}
            <radialGradient id="l298-screw" cx="45%" cy="40%" r="55%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="40%" stopColor="#E2E8F0" />
                <stop offset="75%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#475569" />
            </radialGradient>

            {/* Gold Pin Gradient */}
            <linearGradient id="l298-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#B45309" />
            </linearGradient>

            {/* Mounting Hole Ring */}
            <radialGradient id="l298-hole-ring" cx="50%" cy="50%" r="50%">
                <stop offset="60%" stopColor="#E2E8F0" />
                <stop offset="85%" stopColor="#CA8A04" />
                <stop offset="100%" stopColor="#64748B" />
            </radialGradient>
        </defs>

        {/* Drop Shadow */}
        <rect x="2" y="3" width="176" height="125" rx="6" fill="#000000" opacity="0.3" filter="blur(3px)" />

        {/* Main Red PCB Board */}
        <rect
            width="180"
            height="130"
            rx="6"
            fill="url(#l298-pcb)"
            className="dark:fill-[#7F1D1D]"
            stroke="#DC2626"
            strokeWidth="0.75"
        />

        {/* Copper Ground Pour Perimeter Trace */}
        <rect x="4" y="4" width="172" height="122" rx="4" stroke="#FCA5A5" strokeWidth="0.75" strokeOpacity="0.4" fill="none" />

        {/* Decorative PCB Copper Power Traces */}
        <g stroke="#FECACA" strokeWidth="1.2" strokeOpacity="0.3" fill="none">
            <path d="M 20 22 L 20 38 L 45 60 L 68 60" />
            <path d="M 55 22 L 55 42 L 68 50" />
            <path d="M 90 22 L 90 35 L 75 50" />
            <path d="M 18 108 L 18 85 L 68 75" />
            <path d="M 42 108 L 42 88 L 68 80" />
            <path d="M 138 108 L 138 88 L 112 80" />
            <path d="M 162 108 L 162 85 L 112 75" />
        </g>

        {/* Corner Mounting Holes */}
        {[
            { cx: 8, cy: 38 },
            { cx: 8, cy: 92 },
            { cx: 124, cy: 38 },
            { cx: 124, cy: 92 }
        ].map((h, i) => (
            <g key={`l298-hole-${i}`}>
                <circle cx={h.cx} cy={h.cy} r="4.5" fill="url(#l298-hole-ring)" />
                <circle cx={h.cx} cy={h.cy} r="2.5" fill="#18181B" />
            </g>
        ))}

        {/* --- HEATSINK & L298 IC (Center: x=65..115, y=20..98) --- */}
        <g id="l298-heatsink-assembly">
            {/* Heatsink Base Shadow */}
            <rect x="66" y="22" width="48" height="78" rx="2" fill="#000000" opacity="0.4" />
            {/* Main Extruded Aluminum Heatsink Body */}
            <rect x="65" y="20" width="50" height="78" rx="2" fill="url(#l298-heatsink)" stroke="#0F172A" strokeWidth="1" />
            
            {/* Vertical Cooling Fins with Realistic Beveled Highlights */}
            {[72, 80, 88, 96, 104].map((finX) => (
                <g key={`fin-${finX}`}>
                    {/* Deep groove */}
                    <line x1={finX} y1="21" x2={finX} y2="97" stroke="#0B0F17" strokeWidth="2.5" />
                    {/* Fin edge highlight */}
                    <line x1={finX + 1.2} y1="21" x2={finX + 1.2} y2="97" stroke="#94A3B8" strokeWidth="0.75" strokeOpacity="0.8" />
                </g>
            ))}

            {/* L298 Multiwatt-15 Power IC Clamped to Heatsink */}
            <rect x="73" y="38" width="34" height="42" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="0.75" />
            {/* Mounting Tab with Center Screw & Washer */}
            <circle cx="90" cy="50" r="5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
            {/* Screw cross slot */}
            <line x1="87" y1="50" x2="93" y2="50" stroke="#334155" strokeWidth="1" />
            <line x1="90" y1="47" x2="90" y2="53" stroke="#334155" strokeWidth="1" />

            {/* L298 IC Body and Laser Engraving */}
            <text x="90" y="66" fontFamily="monospace" fontSize="6.5" fontWeight="bold" fill="#F8FAFC" textAnchor="middle">L298N</text>
            <text x="90" y="74" fontFamily="monospace" fontSize="4.5" fill="#94A3B8" textAnchor="middle">ST Micro</text>

            {/* Staggered Output Pins Emerging at bottom into PCB */}
            {Array.from({ length: 9 }).map((_, i) => (
                <rect key={`ic-pin-${i}`} x={72 + i * 4} y="96" width="2" height="4" fill="url(#l298-screw)" />
            ))}
        </g>

        {/* 8 Flyback Protection Diodes (1N4007) Around Heatsink */}
        <g id="l298-diodes">
            {/* Left 4 Diodes */}
            {[45, 56, 67, 78].map((y, i) => (
                <g key={`diode-l-${i}`}>
                    <line x1="48" y1={y + 3} x2="62" y2={y + 3} stroke="#94A3B8" strokeWidth="1" />
                    <rect x="50" y={y} width="10" height="6" rx="1.5" fill="#18181B" stroke="#0F172A" strokeWidth="0.5" />
                    {/* Cathode silver band */}
                    <rect x="51.5" y={y} width="2" height="6" fill="#E2E8F0" />
                </g>
            ))}
            {/* Right 4 Diodes */}
            {[45, 56, 67, 78].map((y, i) => (
                <g key={`diode-r-${i}`}>
                    <line x1="118" y1={y + 3} x2="132" y2={y + 3} stroke="#94A3B8" strokeWidth="1" />
                    <rect x="120" y={y} width="10" height="6" rx="1.5" fill="#18181B" stroke="#0F172A" strokeWidth="0.5" />
                    {/* Cathode silver band */}
                    <rect x="126.5" y={y} width="2" height="6" fill="#E2E8F0" />
                </g>
            ))}
        </g>

        {/* 78M05 On-board 5V Voltage Regulator (Bottom center) */}
        <g id="l298-7805">
            <rect x="80" y="103" width="20" height="15" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="0.5" />
            <rect x="83" y="101" width="14" height="3" rx="0.5" fill="url(#l298-screw)" />
            <text x="90" y="113" fontFamily="monospace" fontSize="4.5" fill="#E2E8F0" textAnchor="middle">78M05</text>
        </g>

        {/* 2 Cylindrical Electrolytic Capacitors */}
        <g id="l298-capacitors">
            {/* Power cap near top terminal */}
            <circle cx="38" cy="22" r="7" fill="#1E293B" stroke="#0F172A" strokeWidth="0.5" />
            <circle cx="38" cy="22" r="5.5" fill="url(#l298-screw)" />
            {/* Cross vent */}
            <line x1="38" y1="18" x2="38" y2="26" stroke="#94A3B8" strokeWidth="0.75" />
            <line x1="34" y1="22" x2="42" y2="22" stroke="#94A3B8" strokeWidth="0.75" />

            {/* Logic 5V filter cap */}
            <circle cx="106" cy="22" r="6" fill="#1E293B" stroke="#0F172A" strokeWidth="0.5" />
            <circle cx="106" cy="22" r="4.5" fill="url(#l298-screw)" />
        </g>

        {/* 5V Enable & Motor Enable Jumpers */}
        <g id="l298-jumpers">
            {/* 5V EN Jumper */}
            <rect x="108" y="105" width="8" height="12" rx="1.5" fill="#1E293B" stroke="#EAB308" strokeWidth="0.5" />
            <text x="112" y="123" fontFamily="monospace" fontSize="4" fill="#FEF08A" textAnchor="middle">5V-EN</text>
            {/* Power LED Indicator */}
            <rect x="30" y="38" width="4" height="6" rx="0.8" fill="#EF4444" stroke="#B91C1C" strokeWidth="0.4" />
            <text x="32" y="49" fontFamily="monospace" fontSize="4" fill="#FCA5A5" textAnchor="middle">PWR</text>
        </g>

        {/* --- TOP SCREW TERMINAL BLOCK (12V, GND, 5V) --- */}
        <g id="l298-terminal-top">
            {/* 3-Position Blue Screw Terminal Housing */}
            <rect x="8" y="2" width="94" height="20" rx="3" fill="url(#l298-terminal)" stroke="#1E40AF" strokeWidth="1" />
            {/* Terminal Dividers */}
            <line x1="39" y1="2" x2="39" y2="22" stroke="#172554" strokeWidth="1" />
            <line x1="72" y1="2" x2="72" y2="22" stroke="#172554" strokeWidth="1" />

            {/* Screw Terminals (12V: x=20, GND: x=55, 5V: x=90) */}
            {[
                { name: '12V', x: 20, y: 8, color: '#EF4444' },
                { name: 'GND', x: 55, y: 8, color: '#1F2937' },
                { name: '5V', x: 90, y: 8, color: '#F59E0B' }
            ].map(t => (
                <g key={`top-term-${t.name}`}>
                    {/* Metal Screw Head with slotted drive */}
                    <circle cx={t.x} cy={t.y + 4} r="5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
                    <line x1={t.x - 3.5} y1={t.y + 4} x2={t.x + 3.5} y2={t.y + 4} stroke="#334155" strokeWidth="1.2" />
                    <line x1={t.x} y1={t.y + 0.5} x2={t.x} y2={t.y + 7.5} stroke="#334155" strokeWidth="1.2" />
                    {/* Wire Contact Target at (x, y) */}
                    <circle
                        cx={t.x}
                        cy={t.y}
                        r="4"
                        fill={t.color}
                        stroke="#FFFFFF"
                        strokeWidth="0.75"
                        className="cursor-pointer hover:scale-125 transition-transform"
                    >
                        <title>{`Terminal ${t.name}`}</title>
                    </circle>
                    <text x={t.x} y="29" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#F8FAFC" textAnchor="middle">
                        {t.name}
                    </text>
                </g>
            ))}
        </g>

        {/* --- BOTTOM SCREW TERMINALS (MOT B / OUT3-OUT4 & MOT A / OUT1-OUT2) --- */}
        <g id="l298-terminals-bottom">
            {/* MOT B Terminal (Left: OUT3 x=18, OUT4 x=42) */}
            <rect x="8" y="108" width="48" height="20" rx="3" fill="url(#l298-terminal)" stroke="#1E40AF" strokeWidth="1" />
            <line x1="32" y1="108" x2="32" y2="128" stroke="#172554" strokeWidth="1" />
            {/* Screw Heads */}
            <circle cx="18" cy="115" r="4.5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
            <line x1="15" y1="115" x2="21" y2="115" stroke="#334155" strokeWidth="1" />
            <circle cx="42" cy="115" r="4.5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
            <line x1="39" y1="115" x2="45" y2="115" stroke="#334155" strokeWidth="1" />

            {/* MOT B Pins at y=122 */}
            <circle cx="18" cy="122" r="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.75" className="cursor-pointer hover:scale-125 transition-transform">
                <title>OUT3 (Motor B)</title>
            </circle>
            <circle cx="42" cy="122" r="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.75" className="cursor-pointer hover:scale-125 transition-transform">
                <title>OUT4 (Motor B)</title>
            </circle>
            <text x="30" y="103" fontFamily="monospace" fontSize="7.5" fontWeight="bold" fill="#F8FAFC" textAnchor="middle">MOT B</text>

            {/* MOT A Terminal (Right: OUT1 x=138, OUT2 x=162) */}
            <rect x="128" y="108" width="48" height="20" rx="3" fill="url(#l298-terminal)" stroke="#1E40AF" strokeWidth="1" />
            <line x1="152" y1="108" x2="152" y2="128" stroke="#172554" strokeWidth="1" />
            {/* Screw Heads */}
            <circle cx="138" cy="115" r="4.5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
            <line x1="135" y1="115" x2="141" y2="115" stroke="#334155" strokeWidth="1" />
            <circle cx="162" cy="115" r="4.5" fill="url(#l298-screw)" stroke="#475569" strokeWidth="0.5" />
            <line x1="159" y1="115" x2="165" y2="115" stroke="#334155" strokeWidth="1" />

            {/* MOT A Pins at y=122 */}
            <circle cx="138" cy="122" r="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.75" className="cursor-pointer hover:scale-125 transition-transform">
                <title>OUT1 (Motor A)</title>
            </circle>
            <circle cx="162" cy="122" r="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.75" className="cursor-pointer hover:scale-125 transition-transform">
                <title>OUT2 (Motor A)</title>
            </circle>
            <text x="152" y="103" fontFamily="monospace" fontSize="7.5" fontWeight="bold" fill="#F8FAFC" textAnchor="middle">MOT A</text>
        </g>

        {/* --- RIGHT PIN HEADER (ENA, IN1, IN2, IN3, IN4, ENB) --- */}
        <g id="l298-control-header">
            {/* Black Plastic Header Strip Base */}
            <rect x="165" y="30" width="12" height="92" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

            {Object.entries(L298N_PIN_INFO)
                .filter(([key]) => ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].includes(key))
                .map(([key, val]) => (
                    <g key={key}>
                        {/* Square Header Socket Recess */}
                        <rect
                            x={val.x - 5}
                            y={val.y - 4}
                            width="9"
                            height="8"
                            rx="1"
                            fill="#0B0F17"
                            stroke="#374151"
                            strokeWidth="0.5"
                        />
                        {/* Gold Header Contact Pin */}
                        <rect
                            x={val.x - 3}
                            y={val.y - 2.5}
                            width="6"
                            height="5"
                            rx="0.5"
                            fill="url(#l298-gold)"
                            stroke="#B45309"
                            strokeWidth="0.5"
                            className="cursor-pointer hover:scale-125 transition-transform"
                        >
                            <title>{`Pin ${key}`}</title>
                        </rect>
                        {/* Pin Label */}
                        <text
                            x={val.x - 8}
                            y={val.y + 3}
                            fontFamily="monospace"
                            fontSize="7.5"
                            fontWeight="bold"
                            className="fill-gray-900 dark:fill-gray-100"
                            textAnchor="end"
                        >
                            {key}
                        </text>
                    </g>
                ))}
        </g>
    </svg>
);

export default L298nMotorDriver;
