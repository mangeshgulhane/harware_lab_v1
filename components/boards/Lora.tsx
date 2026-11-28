import React from 'react';
import { LORA_PIN_INFO } from '../../data/boardData';

const getLoraPinColor = (pin: string): string => {
    if (pin === 'VIN') return '#EF4444'; // Red
    if (pin === 'GND') return '#1F2937'; // Black
    if (pin === 'RST') return '#F59E0B'; // Amber
    if (['MISO', 'MOSI', 'SCK', 'CS'].includes(pin)) return '#F97316'; // Orange for SPI
    return '#10B981'; // Green for DIO
};

export const LoraModule: React.FC = () => (
    <svg
        width="180"
        height="220"
        viewBox="0 0 180 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="LoRa RFM9x Breakout Module"
    >
        <defs>
            {/* PCB Gradient */}
            <linearGradient id="lora-pcb" x1="0" y1="0" x2="180" y2="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1E40AF" />
                <stop offset="50%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>

            {/* Brass SMA Connector */}
            <linearGradient id="lora-gold-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="30%" stopColor="#EAB308" />
                <stop offset="70%" stopColor="#CA8A04" />
                <stop offset="100%" stopColor="#854D0E" />
            </linearGradient>

            {/* RF Shield Can Gradient */}
            <linearGradient id="lora-shield" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="25%" stopColor="#E2E8F0" />
                <stop offset="60%" stopColor="#CBD5E1" />
                <stop offset="90%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            {/* Gold Pin Gradient */}
            <linearGradient id="lora-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#B45309" />
            </linearGradient>

            {/* Mounting Hole Annular Ring */}
            <radialGradient id="lora-mount-ring" cx="50%" cy="50%" r="50%">
                <stop offset="60%" stopColor="#CBD5E1" />
                <stop offset="85%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#64748B" />
            </radialGradient>
        </defs>

        {/* Drop Shadow */}
        <rect x="2" y="3" width="176" height="214" rx="6" fill="#000000" opacity="0.3" filter="blur(3px)" />

        {/* Main Board Substrate */}
        <rect
            width="180"
            height="220"
            rx="6"
            fill="url(#lora-pcb)"
            className="dark:fill-[#1e3a8a]"
            stroke="#2563EB"
            strokeWidth="0.75"
        />

        {/* Outer Ground Plane Trace */}
        <rect x="4" y="4" width="172" height="212" rx="4" stroke="#93C5FD" strokeWidth="0.75" strokeOpacity="0.4" fill="none" />

        {/* Mounting Holes */}
        {[
            { cx: 32, cy: 30 },
            { cx: 148, cy: 30 },
            { cx: 32, cy: 200 },
            { cx: 148, cy: 200 }
        ].map((h, i) => (
            <g key={`lora-hole-${i}`}>
                <circle cx={h.cx} cy={h.cy} r="4.5" fill="url(#lora-mount-ring)" />
                <circle cx={h.cx} cy={h.cy} r="2.5" fill="#0B131B" />
            </g>
        ))}

        {/* Decorative Copper RF & Signal Traces */}
        <g stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.3" fill="none">
            <path d="M 90 38 L 90 60" strokeWidth="2" stroke="#FDE047" strokeOpacity="0.8" />
            <path d="M 20 50 L 38 50 L 50 65" />
            <path d="M 20 70 L 38 70 L 45 80" />
            <path d="M 160 50 L 142 50 L 130 65" />
            <path d="M 160 70 L 142 70 L 135 80" />
            <path d="M 160 90 L 142 90 L 138 95" />
            <path d="M 160 110 L 142 110" />
            {/* Vias */}
            <circle cx="85" cy="52" r="1" fill="#CA8A04" />
            <circle cx="95" cy="52" r="1" fill="#CA8A04" />
            <circle cx="85" cy="45" r="1" fill="#CA8A04" />
            <circle cx="95" cy="45" r="1" fill="#CA8A04" />
        </g>

        {/* --- SMA ANTENNA CONNECTOR (Top Center: x=75..105, y=4..36) --- */}
        <g id="lora-sma-connector">
            {/* SMA Edge Mounting Footprint Gold Pads */}
            <rect x="74" y="24" width="8" height="14" rx="1" fill="url(#lora-gold-metal)" />
            <rect x="98" y="24" width="8" height="14" rx="1" fill="url(#lora-gold-metal)" />
            {/* Center Signal Launch Pad */}
            <rect x="88" y="28" width="4" height="10" rx="0.5" fill="url(#lora-gold)" />

            {/* Threaded Brass SMA Barrel */}
            <rect x="78" y="4" width="24" height="24" rx="2" fill="url(#lora-gold-metal)" stroke="#854D0E" strokeWidth="0.75" />
            {/* Knurled Thread Ridges */}
            {[8, 12, 16, 20].map(ty => (
                <line key={`thread-${ty}`} x1="78" y1={ty} x2="102" y2={ty} stroke="#FEF08A" strokeWidth="0.75" strokeOpacity="0.7" />
            ))}
            {/* Hexagonal Nut Flange */}
            <path d="M 76 22 L 82 20 L 98 20 L 104 22 L 102 26 L 78 26 Z" fill="url(#lora-gold-metal)" stroke="#713F12" strokeWidth="0.5" />

            {/* Inner Coax Receptacle */}
            <circle cx="90" cy="15" r="7" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.5" />
            {/* White PTFE/Teflon Dielectric Insulator */}
            <circle cx="90" cy="15" r="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.5" />
            {/* Gold Center Pin Receptacle */}
            <circle cx="90" cy="15" r="2" fill="#854D0E" />
            <circle cx="90" cy="15" r="1.2" fill="url(#lora-gold)" />

            {/* Miniature u.FL / IPEX Coax Connector as alternate */}
            <rect x="110" y="38" width="10" height="10" rx="1" fill="url(#lora-gold-metal)" stroke="#854D0E" strokeWidth="0.5" />
            <circle cx="115" cy="43" r="3" fill="#F8FAFC" />
            <circle cx="115" cy="43" r="1.2" fill="url(#lora-gold)" />
            <text x="115" y="35" fontFamily="monospace" fontSize="4.5" fill="#93C5FD" textAnchor="middle">u.FL</text>
            <text x="90" y="35" fontFamily="monospace" fontSize="5" fontWeight="bold" fill="#FEF08A" textAnchor="middle">ANT</text>
        </g>

        {/* --- RFM9x LORA MODULE (The Silver Can Shield: x=38..142, y=60..152) --- */}
        <g id="lora-rfm9x-can">
            {/* Shadow under metal shield */}
            <rect x="40" y="62" width="100" height="92" rx="3" fill="#000000" opacity="0.4" />
            {/* Stamped Silver Shield Casing */}
            <rect x="38" y="60" width="104" height="92" rx="3" fill="url(#lora-shield)" stroke="#475569" strokeWidth="1" />
            
            {/* Beveled Stamping Edge Rim */}
            <rect x="42" y="64" width="96" height="84" rx="2" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.8" />
            
            {/* Edge Solder Lugs (Castellations anchoring shield to PCB) */}
            {[68, 82, 96, 110, 124, 138].map(sy => (
                <g key={`shield-solder-${sy}`}>
                    <rect x="36" y={sy} width="3" height="6" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.5" />
                    <rect x="141" y={sy} width="3" height="6" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.5" />
                </g>
            ))}

            {/* HopeRF Logo & Module Silkscreen Markings */}
            <g id="lora-markings">
                {/* HopeRF stylised emblem */}
                <circle cx="90" cy="80" r="8" fill="none" stroke="#1E293B" strokeWidth="1.2" opacity="0.6" />
                <path d="M 86 80 L 94 80 M 90 76 L 90 84" stroke="#1E293B" strokeWidth="1.2" opacity="0.6" />
                <text x="90" y="96" fontFamily="sans-serif" fontSize="13" fontWeight="900" fill="#0F172A" textAnchor="middle" letterSpacing="1">
                    HopeRF
                </text>
                <text x="90" y="112" fontFamily="monospace" fontSize="14" fontWeight="bold" fill="#1E293B" textAnchor="middle">
                    RFM95W
                </text>
                <text x="90" y="126" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#334155" textAnchor="middle">
                    868 / 915 MHz LoRa™
                </text>
                <text x="90" y="137" fontFamily="monospace" fontSize="6" fill="#475569" textAnchor="middle">
                    SX1276 • +20dBm
                </text>
            </g>
        </g>

        {/* --- ONBOARD ACTIVE COMPONENTS --- */}

        {/* 32.000 MHz TCXO Crystal Oscillator (x=68, y=165) */}
        <g id="lora-crystal">
            <rect x="68" y="162" width="44" height="22" rx="2" fill="url(#lora-shield)" stroke="#475569" strokeWidth="0.75" />
            <circle cx="72" cy="166" r="1" fill="#94A3B8" />
            <text x="90" y="176" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#1E293B" textAnchor="middle">32.000</text>
        </g>

        {/* 3.3V LDO Voltage Regulator (AP2112K SOT-23-5) */}
        <g id="lora-ldo">
            <rect x="42" y="172" width="16" height="12" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="0.5" />
            <text x="50" y="181" fontFamily="monospace" fontSize="4.5" fill="#94A3B8" textAnchor="middle">3V3</text>
        </g>

        {/* 74HC4050 Logic Level Shifter */}
        <g id="lora-level-shifter">
            <rect x="122" y="168" width="16" height="22" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="0.5" />
            <text x="130" y="181" fontFamily="monospace" fontSize="4.5" fill="#94A3B8" textAnchor="middle">4050</text>
        </g>

        {/* Status & RX/TX LEDs */}
        <g id="lora-leds">
            <rect x="44" y="194" width="5" height="7" rx="1" fill="#EF4444" stroke="#B91C1C" strokeWidth="0.4" />
            <text x="52" y="200" fontFamily="monospace" fontSize="5" fill="#FCA5A5">PWR</text>
            <rect x="122" y="194" width="5" height="7" rx="1" fill="#22C55E" stroke="#15803D" strokeWidth="0.4" />
            <text x="130" y="200" fontFamily="monospace" fontSize="5" fill="#86EFAC">ACT</text>
        </g>

        {/* Module Title Silkscreen */}
        <text x="90" y="208" fontFamily="sans-serif" fontSize="8" fontWeight="bold" fill="#E0F2FE" textAnchor="middle" letterSpacing="0.5">
            LoRa RFM9x BREAKOUT
        </text>

        {/* --- PIN HEADERS (LEFT & RIGHT) --- */}

        {/* Left Pin Header Shroud (x=0 to 16, y=38 to 182) */}
        <rect x="0" y="38" width="16" height="144" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />
        
        {/* Right Pin Header Shroud (x=164 to 180, y=38 to 162) */}
        <rect x="164" y="38" width="16" height="124" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

        {/* Pin labels and interactive contact pads (Exact coordinates & title preserved) */}
        {Object.entries(LORA_PIN_INFO).map(([key, val]) => {
            const pinColor = getLoraPinColor(key);
            return (
                <g key={`lora-pin-${key}`}>
                    {/* Header socket recess */}
                    <rect
                        x={val.x - 5.5}
                        y={val.y - 5.5}
                        width="11"
                        height="11"
                        rx="1.5"
                        fill="#0B0F17"
                        stroke="#374151"
                        strokeWidth="0.5"
                    />
                    {/* Color-coded socket rim */}
                    <rect
                        x={val.x - 4.5}
                        y={val.y - 4.5}
                        width="9"
                        height="9"
                        rx="1"
                        fill="none"
                        stroke={pinColor}
                        strokeWidth="0.75"
                    />
                    {/* Gold pin square */}
                    <rect
                        x={val.x - 4}
                        y={val.y - 4}
                        width="8"
                        height="8"
                        rx="1"
                        fill="url(#lora-gold)"
                        stroke="#B45309"
                        strokeWidth="0.5"
                        className="cursor-pointer hover:scale-125 transition-transform"
                    >
                        <title>{key}</title>
                    </rect>
                    {/* Center pin reflection */}
                    <circle cx={val.x} cy={val.y} r="1" fill="#FEF08A" pointerEvents="none" />

                    {/* Silkscreen Pin Name Text */}
                    <text
                        x={val.x < 90 ? val.x + 13 : val.x - 13}
                        y={val.y + 3.5}
                        fontFamily="monospace"
                        fontSize="9"
                        fontWeight="bold"
                        className="fill-gray-900 dark:fill-gray-100"
                        textAnchor={val.x < 90 ? 'start' : 'end'}
                    >
                        {key}
                    </text>
                </g>
            );
        })}
    </svg>
);

export default LoraModule;
