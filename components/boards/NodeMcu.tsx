import React from 'react';
import { NODEMCU_PIN_INFO } from '../../data/boardData';

const getNodeMcuPinColor = (pin: string): string => {
    const base = pin.split('_')[0];
    if (base === '3V3' || base === 'VIN') return '#EF4444'; // Red for power
    if (base === 'GND') return '#1F2937'; // Black for GND
    if (base === 'A0') return '#3B82F6'; // Blue for Analog
    if (base === 'EN' || base === 'RST') return '#F59E0B'; // Amber for EN/RST
    if (base === 'TX' || base === 'RX') return '#A855F7'; // Purple for UART
    if (base === 'SD') return '#F97316'; // Orange for SD SPI
    return '#10B981'; // Green for Digital GPIO (D0-D8)
};

export const NodeMcu: React.FC = () => (
    <svg
        width="128"
        height="256"
        viewBox="0 0 256 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="NodeMCU ESP8266 Dev Board"
    >
        <defs>
            {/* Matte Black PCB Gradient */}
            <linearGradient id="nodemcu-pcb" x1="0" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#27272A" />
                <stop offset="40%" stopColor="#18181B" />
                <stop offset="100%" stopColor="#09090B" />
            </linearGradient>

            {/* Micro USB Metal Casing */}
            <linearGradient id="nodemcu-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F4F4F5" />
                <stop offset="30%" stopColor="#E4E4E7" />
                <stop offset="70%" stopColor="#A1A1AA" />
                <stop offset="100%" stopColor="#71717A" />
            </linearGradient>

            {/* ESP-12 Metal Shield Can */}
            <linearGradient id="nodemcu-shield" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FAFAFA" />
                <stop offset="25%" stopColor="#E4E4E7" />
                <stop offset="65%" stopColor="#CBD5E1" />
                <stop offset="90%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            {/* Gold Antenna & Pin Gradient */}
            <linearGradient id="nodemcu-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#B45309" />
            </linearGradient>

            {/* IC Chip Gradient */}
            <linearGradient id="nodemcu-chip" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3F3F46" />
                <stop offset="100%" stopColor="#18181B" />
            </linearGradient>

            {/* Mounting Hole Annular Ring */}
            <radialGradient id="nodemcu-mount-ring" cx="50%" cy="50%" r="50%">
                <stop offset="60%" stopColor="#CBD5E1" />
                <stop offset="85%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#71717A" />
            </radialGradient>
        </defs>

        {/* Drop Shadow */}
        <rect x="3" y="4" width="250" height="504" rx="10" fill="#000000" opacity="0.35" filter="blur(4px)" />

        {/* Main Board Substrate */}
        <rect
            width="256"
            height="512"
            rx="10"
            fill="url(#nodemcu-pcb)"
            className="dark:fill-[#09090b]"
            stroke="#3F3F46"
            strokeWidth="1"
        />

        {/* Outer Ground Plane Trace Border */}
        <rect x="6" y="6" width="244" height="500" rx="8" stroke="#52525B" strokeWidth="0.75" strokeOpacity="0.5" fill="none" />

        {/* 4 Mounting Holes */}
        {[
            { cx: 18, cy: 26 },
            { cx: 238, cy: 26 },
            { cx: 18, cy: 494 },
            { cx: 238, cy: 494 }
        ].map((h, i) => (
            <g key={`nodemcu-hole-${i}`}>
                <circle cx={h.cx} cy={h.cy} r="6" fill="url(#nodemcu-mount-ring)" />
                <circle cx={h.cx} cy={h.cy} r="3" fill="#09090B" />
            </g>
        ))}

        {/* Decorative PCB Copper Traces */}
        <g stroke="#71717A" strokeWidth="0.8" strokeOpacity="0.4" fill="none">
            <path d="M 128 50 L 128 70" />
            <path d="M 115 50 L 115 65 L 120 70" />
            <path d="M 141 50 L 141 65 L 136 70" />
            <path d="M 128 110 L 128 120" />
            <path d="M 128 142 L 128 160" />
            {/* Header feed traces */}
            <path d="M 28 90 L 45 90" />
            <path d="M 28 118 L 45 118" />
            <path d="M 28 146 L 45 146" />
            <path d="M 228 90 L 210 90" />
            <path d="M 228 118 L 210 118" />
            <path d="M 228 146 L 210 146" />
        </g>

        {/* --- MICRO-USB PORT (Top Center: x=88..168, y=10..46) --- */}
        <g id="nodemcu-usb">
            {/* Silver metal shield housing */}
            <rect x="88" y="10" width="80" height="38" rx="3" fill="url(#nodemcu-metal)" stroke="#52525B" strokeWidth="1" />
            {/* Bevel highlight */}
            <rect x="91" y="13" width="74" height="32" rx="2" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.6" />
            {/* Indented latch tabs */}
            <rect x="112" y="15" width="8" height="6" rx="1" fill="#71717A" />
            <rect x="136" y="15" width="8" height="6" rx="1" fill="#71717A" />
            {/* Trapezoidal Connector Mouth */}
            <path d="M 98 44 L 158 44 L 152 48 L 104 48 Z" fill="#27272A" />
            {/* Micro USB contact pins */}
            <line x1="118" y1="36" x2="118" y2="44" stroke="url(#nodemcu-gold)" strokeWidth="1.5" />
            <line x1="123" y1="36" x2="123" y2="44" stroke="url(#nodemcu-gold)" strokeWidth="1.5" />
            <line x1="128" y1="36" x2="128" y2="44" stroke="url(#nodemcu-gold)" strokeWidth="1.5" />
            <line x1="133" y1="36" x2="133" y2="44" stroke="url(#nodemcu-gold)" strokeWidth="1.5" />
            <line x1="138" y1="36" x2="138" y2="44" stroke="url(#nodemcu-gold)" strokeWidth="1.5" />
            <text x="128" y="28" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#3F3F46" textAnchor="middle">USB</text>
        </g>

        {/* Tactile Buttons (RST left, FLASH right) */}
        <g id="nodemcu-buttons">
            {/* RST Button */}
            <rect x="44" y="38" width="22" height="24" rx="2" fill="#D4D4D8" stroke="#71717A" strokeWidth="0.75" />
            <rect x="47" y="41" width="16" height="18" rx="1.5" fill="#E4E4E7" />
            <circle cx="55" cy="50" r="5" fill="#71717A" stroke="#3F3F46" strokeWidth="0.5" />
            <text x="55" y="70" fontFamily="monospace" fontSize="6.5" fontWeight="bold" fill="#E4E4E7" textAnchor="middle">RST</text>

            {/* FLASH Button */}
            <rect x="190" y="38" width="22" height="24" rx="2" fill="#D4D4D8" stroke="#71717A" strokeWidth="0.75" />
            <rect x="193" y="41" width="16" height="18" rx="1.5" fill="#E4E4E7" />
            <circle cx="201" cy="50" r="5" fill="#71717A" stroke="#3F3F46" strokeWidth="0.5" />
            <text x="201" y="70" fontFamily="monospace" fontSize="6.5" fontWeight="bold" fill="#E4E4E7" textAnchor="middle">FLASH</text>
        </g>

        {/* CP2102 / CH340G USB-to-UART Bridge IC (x=108, y=70) */}
        <g id="nodemcu-uart-ic">
            <rect x="108" y="68" width="40" height="38" rx="2" fill="url(#nodemcu-chip)" stroke="#09090B" strokeWidth="0.75" />
            {/* Gull-wing silver solder pins */}
            {[0, 1, 2, 3, 4].map(p => (
                <g key={`uart-pin-${p}`}>
                    <rect x="104" y={72 + p * 6} width="4" height="2" fill="url(#nodemcu-metal)" />
                    <rect x="148" y={72 + p * 6} width="4" height="2" fill="url(#nodemcu-metal)" />
                </g>
            ))}
            <circle cx="114" cy="74" r="1.5" fill="#A1A1AA" />
            <text x="128" y="86" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#F4F4F5" textAnchor="middle">CP2102</text>
            <text x="128" y="96" fontFamily="monospace" fontSize="4.5" fill="#A1A1AA" textAnchor="middle">SILABS</text>
        </g>

        {/* AMS1117-3.3 Voltage Regulator (x=112, y=118) */}
        <g id="nodemcu-regulator">
            {/* SOT-223 Body */}
            <rect x="114" y="120" width="28" height="20" rx="1.5" fill="url(#nodemcu-chip)" stroke="#09090B" strokeWidth="0.5" />
            {/* Top Thermal Tab */}
            <rect x="119" y="115" width="18" height="5" rx="0.5" fill="url(#nodemcu-metal)" />
            {/* 3 Bottom Output Pins */}
            <rect x="117" y="140" width="3" height="4" fill="url(#nodemcu-metal)" />
            <rect x="126.5" y="140" width="3" height="4" fill="url(#nodemcu-metal)" />
            <rect x="136" y="140" width="3" height="4" fill="url(#nodemcu-metal)" />
            <text x="128" y="133" fontFamily="monospace" fontSize="5" fill="#E4E4E7" textAnchor="middle">3.3V</text>
        </g>

        {/* --- ESP-12E / ESP8266 MODULE (x=38..218, y=162..450) --- */}
        <g id="nodemcu-esp12-assembly">
            {/* Module Base Board (Dark Blue / Black PCB Substrate) */}
            <rect x="40" y="162" width="176" height="280" rx="4" fill="#0F172A" stroke="#1E293B" strokeWidth="1" />

            {/* --- GOLD MEANDER LINE PCB ANTENNA (Top section: y=166..230) --- */}
            <g id="nodemcu-antenna">
                <rect x="44" y="166" width="168" height="66" rx="2" fill="#020617" />
                {/* Serpentine Inverted-F Gold Traces */}
                <path
                    d="M 52 224 L 52 174 L 204 174 L 204 186 L 68 186 L 68 198 L 204 198 L 204 210 L 68 210 L 68 222 L 100 222 L 100 226 L 140 226"
                    stroke="url(#nodemcu-gold)"
                    strokeWidth="3.2"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    fill="none"
                />
                <circle cx="52" cy="226" r="2.5" fill="url(#nodemcu-gold)" />
                <circle cx="100" cy="226" r="2" fill="url(#nodemcu-gold)" />
            </g>

            {/* --- METAL RF SHIELDING CAN (y=236..438) --- */}
            <g id="nodemcu-shield-can">
                {/* Shield Drop Shadow */}
                <rect x="43" y="238" width="170" height="200" rx="4" fill="#000000" opacity="0.4" />
                {/* Stamped Aluminum RF Shield */}
                <rect x="42" y="236" width="172" height="200" rx="4" fill="url(#nodemcu-shield)" stroke="#475569" strokeWidth="1" />
                {/* Beveled Edge Highlight */}
                <rect x="45" y="239" width="166" height="194" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.7" />

                {/* AI-THINKER Logo (Hexagonal / Circular Symbol) */}
                <circle cx="128" cy="275" r="14" fill="none" stroke="#1E293B" strokeWidth="1.8" opacity="0.8" />
                <polygon points="128,266 136,271 136,279 128,284 120,279 120,271" fill="#1E293B" opacity="0.8" />

                {/* Laser Marked Engravings on Metal Shield */}
                <text x="128" y="302" fontFamily="sans-serif" fontSize="13" fontWeight="900" fill="#0F172A" textAnchor="middle" letterSpacing="1">
                    AI-THINKER
                </text>
                <text x="128" y="324" fontFamily="monospace" fontSize="16" fontWeight="bold" fill="#09090B" textAnchor="middle">
                    ESP8266MOD
                </text>
                <text x="128" y="342" fontFamily="sans-serif" fontSize="9" fontWeight="bold" fill="#334155" textAnchor="middle">
                    ISM 2.4GHz • PA +25dBm
                </text>
                <text x="128" y="358" fontFamily="sans-serif" fontSize="8" fill="#475569" textAnchor="middle">
                    802.11 b/g/n Wi-Fi
                </text>
                <text x="128" y="378" fontFamily="monospace" fontSize="8" fill="#475569" textAnchor="middle">
                    FCC ID: 2AHMR-ESP12S
                </text>
                <text x="128" y="394" fontFamily="monospace" fontSize="8" fill="#475569" textAnchor="middle">
                    CE • RoHS • Wi-Fi CERTIFIED
                </text>
            </g>

            {/* Edge Solder Castellations (Pads attaching ESP-12 to NodeMCU carrier) */}
            {[245, 268, 291, 314, 337, 360, 383, 406, 428].map(cy => (
                <g key={`esp-castell-${cy}`}>
                    {/* Left castellation notch & solder pad */}
                    <rect x="36" y={cy - 5} width="8" height="10" rx="1.5" fill="url(#nodemcu-gold)" stroke="#854D0E" strokeWidth="0.5" />
                    <circle cx="36" cy={cy} r="3" fill="#09090B" />
                    {/* Right castellation notch & solder pad */}
                    <rect x="212" y={cy - 5} width="8" height="10" rx="1.5" fill="url(#nodemcu-gold)" stroke="#854D0E" strokeWidth="0.5" />
                    <circle cx="220" cy={cy} r="3" fill="#09090B" />
                </g>
            ))}

            {/* Blue Activity LED on ESP-12 */}
            <rect x="52" y="246" width="6" height="8" rx="1" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="0.5" />
            <text x="62" y="253" fontFamily="monospace" fontSize="5" fill="#93C5FD">LED</text>
        </g>

        {/* Silkscreen Brand & Version Text */}
        <text x="128" y="475" fontFamily="sans-serif" fontSize="12" fontWeight="bold" fill="#F4F4F5" textAnchor="middle" letterSpacing="1">
            NodeMCU v2
        </text>
        <text x="128" y="490" fontFamily="sans-serif" fontSize="7" fill="#A1A1AA" textAnchor="middle">
            ESP8266 DevKit
        </text>

        {/* --- PIN HEADERS (LEFT & RIGHT) --- */}

        {/* Left Header Base Shroud (x=8 to 28, y=75 to 495) */}
        <rect x="8" y="75" width="20" height="420" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

        {/* Right Header Base Shroud (x=228 to 248, y=75 to 495) */}
        <rect x="228" y="75" width="20" height="420" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

        {/* Pin labels and interactive contact holes (Exact coordinates preserved) */}
        {Object.entries(NODEMCU_PIN_INFO).map(([key, val]) => {
            const pinColor = getNodeMcuPinColor(key);
            const isLeft = val.x < 128;
            return (
                <g key={`nodemcu-pin-${key}`}>
                    {/* Socket Recess in Black Header Base */}
                    <rect
                        x={val.x - 7}
                        y={val.y - 7}
                        width="14"
                        height="14"
                        rx="2"
                        fill="#09090B"
                        stroke="#27272A"
                        strokeWidth="0.5"
                    />
                    {/* Color-Coded Function Rim */}
                    <rect
                        x={val.x - 5.5}
                        y={val.y - 5.5}
                        width="11"
                        height="11"
                        rx="1.5"
                        fill="none"
                        stroke={pinColor}
                        strokeWidth="0.8"
                    />
                    {/* Gold Contact Pin Pad */}
                    <rect
                        x={val.x - 4}
                        y={val.y - 4}
                        width="8"
                        height="8"
                        rx="1"
                        fill="url(#nodemcu-gold)"
                        stroke="#B45309"
                        strokeWidth="0.5"
                        className="cursor-pointer hover:scale-125 transition-transform"
                    >
                        <title>{key}</title>
                    </rect>
                    {/* Tiny Center Contact Hole */}
                    <circle cx={val.x} cy={val.y} r="1.5" fill="#09090B" pointerEvents="none" />

                    {/* Silkscreen Pin Name Text */}
                    <text
                        x={isLeft ? val.x + 13 : val.x - 13}
                        y={val.y + 4.5}
                        fontFamily="monospace"
                        fontSize="13"
                        fontWeight="bold"
                        className="fill-gray-100 dark:fill-gray-200"
                        textAnchor={isLeft ? 'start' : 'end'}
                    >
                        {key.split('_')[0]}
                    </text>
                </g>
            );
        })}
    </svg>
);

export default NodeMcu;
