import React from 'react';
import { ARDUINO_PIN_INFO } from '../../data/boardData';

const getShortArduinoPinName = (name: string): string => {
    if (name.startsWith('D')) return name.substring(1);
    if (name.startsWith('GND')) return 'GND';
    if (name === '3.3V') return '3V3';
    return name;
};

const getArduinoPinColor = (name: string, type: string): string => {
    if (name === '5V' || name === '3.3V' || name === 'VIN') return '#EF4444'; // Red for power
    if (name.startsWith('GND')) return '#1F2937'; // Black/dark for ground
    if (name.startsWith('A')) return '#3B82F6'; // Blue for analog
    if (name === 'AREF') return '#64748B'; // Slate for AREF
    if (['D3', 'D5', 'D6', 'D9', 'D10', 'D11'].includes(name)) return '#059669'; // Emerald for PWM
    return '#10B981'; // Green for digital
};

const ArduinoBoard: React.FC = () => (
    <svg viewBox="0 0 512 336" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Arduino R3 board schematic">
        <defs>
            {/* Arduino Teal PCB Gradient */}
            <linearGradient id="uno-pcb" x1="0" y1="0" x2="512" y2="336" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#00838F" />
                <stop offset="40%" stopColor="#00979C" />
                <stop offset="80%" stopColor="#00667F" />
                <stop offset="100%" stopColor="#005366" />
            </linearGradient>

            {/* Metal casing gradient */}
            <linearGradient id="uno-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F3F4F6" />
                <stop offset="35%" stopColor="#E5E7EB" />
                <stop offset="70%" stopColor="#9CA3AF" />
                <stop offset="100%" stopColor="#6B7280" />
            </linearGradient>
            <linearGradient id="uno-metal-dark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#374151" />
                <stop offset="100%" stopColor="#111827" />
            </linearGradient>

            {/* Gold contact gradient */}
            <linearGradient id="uno-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="60%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#B45309" />
            </linearGradient>

            {/* IC Chip Package */}
            <linearGradient id="uno-chip" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2D3748" />
                <stop offset="100%" stopColor="#111827" />
            </linearGradient>

            {/* Crystal Can Oscillator */}
            <linearGradient id="uno-crystal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F9FAFB" />
                <stop offset="50%" stopColor="#D1D5DB" />
                <stop offset="100%" stopColor="#9CA3AF" />
            </linearGradient>

            {/* Mounting Hole Annular Ring */}
            <radialGradient id="uno-mount-ring" cx="50%" cy="50%" r="50%">
                <stop offset="55%" stopColor="#CBD5E1" />
                <stop offset="75%" stopColor="#CA8A04" />
                <stop offset="90%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#94A3B8" />
            </radialGradient>
        </defs>

        {/* Board Shadow */}
        <rect x="4" y="6" width="504" height="326" rx="12" fill="#000000" opacity="0.3" filter="blur(4px)" />

        {/* Main PCB Substrate */}
        <rect width="512" height="336" rx="12" fill="url(#uno-pcb)" className="dark:fill-[#00838F]" />

        {/* Board Outer Border & Copper Pour Lines */}
        <rect x="8" y="8" width="496" height="320" rx="9" stroke="#4DD0E1" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
        <rect x="12" y="12" width="488" height="312" rx="7" stroke="#00667F" strokeWidth="0.75" strokeOpacity="0.6" fill="none" />

        {/* Realistic PCB Decorative Copper Traces */}
        <g stroke="#80DEEA" strokeWidth="1" strokeOpacity="0.35" fill="none">
            {/* Tracks from USB chip to MCU */}
            <path d="M 140 100 L 175 100 L 195 125 L 220 125" />
            <path d="M 140 110 L 170 110 L 190 135 L 220 135" />
            {/* Tracks from MCU to Top Headers */}
            <path d="M 280 140 L 280 90 L 268 60 L 268 45" />
            <path d="M 296 140 L 296 85 L 284 60 L 284 45" />
            <path d="M 312 140 L 312 80 L 300 60 L 300 45" />
            <path d="M 328 140 L 328 80 L 332 60 L 332 45" />
            <path d="M 344 140 L 355 90 L 380 65 L 380 45" />
            <path d="M 352 145 L 370 100 L 396 65 L 396 45" />
            {/* Tracks from MCU to Bottom Headers */}
            <path d="M 270 185 L 270 230 L 282 265 L 282 290" />
            <path d="M 286 185 L 286 235 L 298 265 L 298 290" />
            <path d="M 302 185 L 302 240 L 314 265 L 314 290" />
            <path d="M 318 185 L 318 245 L 330 265 L 330 290" />
            <path d="M 334 185 L 334 250 L 346 265 L 346 290" />
            <path d="M 350 185 L 350 255 L 362 265 L 362 290" />
            {/* Vias */}
            <circle cx="175" cy="100" r="1.5" fill="#CA8A04" />
            <circle cx="170" cy="110" r="1.5" fill="#CA8A04" />
            <circle cx="280" cy="90" r="1.5" fill="#CA8A04" />
            <circle cx="296" cy="85" r="1.5" fill="#CA8A04" />
            <circle cx="355" cy="90" r="1.5" fill="#CA8A04" />
        </g>

        {/* 4 Mounting Holes */}
        {[
            { cx: 72, cy: 92 },
            { cx: 72, cy: 260 },
            { cx: 450, cy: 75 },
            { cx: 375, cy: 265 }
        ].map((h, i) => (
            <g key={`uno-hole-${i}`}>
                <circle cx={h.cx} cy={h.cy} r="8.5" fill="url(#uno-mount-ring)" />
                <circle cx={h.cx} cy={h.cy} r="4.5" fill="#0B131B" stroke="#475569" strokeWidth="0.75" />
            </g>
        ))}

        {/* --- USB TYPE-B CONNECTOR (Left, x=15 to 80, y=105 to 175) --- */}
        <g id="uno-usb-b">
            {/* Metal casing with shadow and bevels */}
            <rect x="15" y="105" width="70" height="72" rx="3" fill="url(#uno-metal)" stroke="#4B5563" strokeWidth="1" />
            {/* Chamfered front bevel tabs */}
            <rect x="18" y="110" width="64" height="62" rx="2" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.7" />
            {/* Connector mouth cavity */}
            <rect x="22" y="117" width="56" height="48" rx="2" fill="url(#uno-metal-dark)" />
            {/* Inner beveled throat */}
            <path d="M 28 123 L 72 123 L 68 157 L 32 157 Z" fill="#1F2937" stroke="#374151" strokeWidth="0.5" />
            {/* 4 Gold Contact Pins inside USB */}
            <line x1="42" y1="130" x2="42" y2="150" stroke="url(#uno-gold)" strokeWidth="2" strokeLinecap="round" />
            <line x1="47" y1="130" x2="47" y2="150" stroke="url(#uno-gold)" strokeWidth="2" strokeLinecap="round" />
            <line x1="53" y1="130" x2="53" y2="150" stroke="url(#uno-gold)" strokeWidth="2" strokeLinecap="round" />
            <line x1="58" y1="130" x2="58" y2="150" stroke="url(#uno-gold)" strokeWidth="2" strokeLinecap="round" />
            {/* Polyfuse (gold-plated PTC fuse near USB) */}
            <rect x="88" y="128" width="16" height="22" rx="2" fill="#CA8A04" stroke="#A16207" strokeWidth="0.5" />
            <rect x="91" y="131" width="10" height="16" fill="#EAB308" />
            <text x="50" y="98" fontFamily="sans-serif" fontSize="8" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">USB</text>
        </g>

        {/* --- DC BARREL POWER JACK (Left bottom, x=15 to 80, y=205 to 265) --- */}
        <g id="uno-dc-jack">
            {/* Black molded housing */}
            <rect x="15" y="200" width="70" height="66" rx="3" fill="#1F2937" stroke="#111827" strokeWidth="1.2" />
            <rect x="18" y="204" width="64" height="58" rx="2" fill="#111827" />
            {/* Center metal barrel hole */}
            <circle cx="50" cy="233" r="16" fill="url(#uno-metal-dark)" stroke="#374151" strokeWidth="1" />
            {/* Center brass pin (2.1mm) */}
            <circle cx="50" cy="233" r="5" fill="url(#uno-gold)" stroke="#78350F" strokeWidth="0.5" />
            <text x="50" y="280" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">7-12V POWER</text>
        </g>

        {/* AMS1117 5.0V Voltage Regulator (Near Power Jack) */}
        <g id="uno-regulator">
            {/* Large copper thermal pad */}
            <rect x="104" y="238" width="28" height="26" rx="2" fill="#CA8A04" opacity="0.6" />
            {/* SOT-223 body */}
            <rect x="106" y="242" width="24" height="18" rx="1.5" fill="url(#uno-chip)" stroke="#111827" strokeWidth="0.5" />
            {/* Top thermal tab */}
            <rect x="110" y="237" width="16" height="5" rx="0.5" fill="url(#uno-metal)" />
            {/* 3 bottom pins */}
            <rect x="108" y="260" width="3" height="5" fill="url(#uno-metal)" />
            <rect x="116.5" y="260" width="3" height="5" fill="url(#uno-metal)" />
            <rect x="125" y="260" width="3" height="5" fill="url(#uno-metal)" />
            <text x="118" y="254" fontFamily="monospace" fontSize="4.5" fill="#94A3B8" textAnchor="middle">5.0V</text>
        </g>

        {/* 2 Cylindrical Aluminum Capacitors */}
        <g id="uno-caps">
            <circle cx="106" cy="188" r="11" fill="url(#uno-metal)" stroke="#6B7280" strokeWidth="0.75" />
            <circle cx="106" cy="188" r="9" fill="#E5E7EB" />
            <path d="M 106 179 L 106 197 M 97 188 L 115 188" stroke="#9CA3AF" strokeWidth="0.75" />
            <circle cx="146" cy="242" r="11" fill="url(#uno-metal)" stroke="#6B7280" strokeWidth="0.75" />
            <circle cx="146" cy="242" r="9" fill="#E5E7EB" />
            <path d="M 146 233 L 146 251 M 137 242 L 155 242" stroke="#9CA3AF" strokeWidth="0.75" />
        </g>

        {/* Reset Button (Top left, x=65, y=36) */}
        <g id="uno-reset-btn">
            <rect x="62" y="32" width="22" height="22" rx="3" fill="#D1D5DB" stroke="#9CA3AF" strokeWidth="0.75" />
            <rect x="64" y="34" width="18" height="18" rx="2" fill="#E5E7EB" />
            {/* Actuator button */}
            <circle cx="73" cy="43" r="6" fill="#DC2626" stroke="#991B1B" strokeWidth="0.5" />
            <text x="73" y="62" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">RESET</text>
        </g>

        {/* ATmega16U2 USB Interface Chip (Square QFP-32) */}
        <g id="uno-16u2">
            <rect x="122" y="88" width="30" height="30" rx="2" fill="url(#uno-chip)" stroke="#111827" strokeWidth="0.5" />
            {/* QFP Pins on 4 sides */}
            {[0, 1, 2, 3, 4].map(p => (
                <g key={`16u2-pin-${p}`}>
                    <rect x={126 + p * 5} y="85" width="2" height="3" fill="url(#uno-metal)" />
                    <rect x={126 + p * 5} y="118" width="2" height="3" fill="url(#uno-metal)" />
                    <rect x="119" y={92 + p * 5} width="3" height="2" fill="url(#uno-metal)" />
                    <rect x="152" y={92 + p * 5} width="3" height="2" fill="url(#uno-metal)" />
                </g>
            ))}
            <circle cx="126" cy="92" r="1.2" fill="#E5E7EB" />
            <text x="137" y="104" fontFamily="monospace" fontSize="4.5" fill="#E0F2FE" textAnchor="middle">MEGA</text>
            <text x="137" y="111" fontFamily="monospace" fontSize="4.5" fill="#E0F2FE" textAnchor="middle">16U2</text>
        </g>

        {/* 16MHz Crystal for 16U2 */}
        <rect x="116" y="125" width="8" height="12" rx="1.5" fill="url(#uno-crystal)" stroke="#6B7280" strokeWidth="0.5" />

        {/* 16.000 MHz Crystal for ATmega328P (HC-49/S metal can) */}
        <g id="uno-crystal-mcu">
            <rect x="190" y="202" width="34" height="14" rx="7" fill="url(#uno-crystal)" stroke="#6B7280" strokeWidth="0.75" />
            <text x="207" y="212" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#374151" textAnchor="middle">16.000</text>
        </g>

        {/* Status LEDs (ON, L, TX, RX) */}
        <g id="uno-status-leds">
            {/* ON LED (Green) */}
            <rect x="408" y="156" width="6" height="8" rx="1" fill="#22C55E" stroke="#15803D" strokeWidth="0.5" />
            <text x="411" y="172" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#F1F5F9" textAnchor="middle">ON</text>

            {/* L LED (Amber/Yellow - Pin 13) */}
            <rect x="268" y="82" width="6" height="8" rx="1" fill="#EAB308" stroke="#CA8A04" strokeWidth="0.5" />
            <text x="271" y="78" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#FDE047" textAnchor="middle">L</text>

            {/* TX & RX LEDs */}
            <rect x="172" y="82" width="6" height="8" rx="1" fill="#EAB308" stroke="#CA8A04" strokeWidth="0.5" />
            <text x="166" y="88" fontFamily="monospace" fontSize="5" fontWeight="bold" fill="#FDE047" textAnchor="end">TX</text>
            <rect x="172" y="96" width="6" height="8" rx="1" fill="#EAB308" stroke="#CA8A04" strokeWidth="0.5" />
            <text x="166" y="102" fontFamily="monospace" fontSize="5" fontWeight="bold" fill="#FDE047" textAnchor="end">RX</text>
        </g>

        {/* Main ICSP 6-pin Header (2x3 male gold pins, right) */}
        <g id="uno-icsp">
            <rect x="420" y="186" width="16" height="24" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="0.75" />
            {[0, 1].map(col => [0, 1, 2].map(row => (
                <circle key={`icsp-${col}-${row}`} cx={425 + col * 6} cy={192 + row * 6} r="1.8" fill="url(#uno-gold)" stroke="#92400E" strokeWidth="0.4" />
            )))}
            <text x="428" y="218" fontFamily="monospace" fontSize="5" fill="#E0F2FE" textAnchor="middle">ICSP</text>
        </g>

        {/* --- MAIN MCU: ATmega328P DIP-28 IN SOCKET (x=215, y=135) --- */}
        <g id="uno-atmega328p">
            {/* Socket Base */}
            <rect x="210" y="132" width="154" height="52" rx="3" fill="#111827" stroke="#000000" strokeWidth="1" />
            {/* Left notch on socket */}
            <path d="M 210 152 A 6 6 0 0 1 210 164 Z" fill="#000000" />

            {/* DIP-28 Dual-In-Line Silver Contact Legs */}
            {Array.from({ length: 14 }).map((_, i) => (
                <g key={`dip-pins-${i}`}>
                    {/* Top pins */}
                    <rect x={220 + i * 10} y="128" width="4" height="6" rx="0.5" fill="url(#uno-metal)" />
                    {/* Bottom pins */}
                    <rect x={220 + i * 10} y="182" width="4" height="6" rx="0.5" fill="url(#uno-metal)" />
                </g>
            ))}

            {/* DIP-28 Molded Epoxy Body */}
            <rect x="216" y="136" width="142" height="44" rx="3" fill="url(#uno-chip)" stroke="#1F2937" strokeWidth="0.75" />
            {/* Body orientation notch */}
            <path d="M 216 153 A 5 5 0 0 1 216 163 Z" fill="#111827" />
            {/* Pin 1 dot */}
            <circle cx="225" cy="144" r="1.5" fill="#6B7280" />

            {/* Laser Engraved Microchip Markings */}
            <text x="288" y="154" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="#E2E8F0" textAnchor="middle" letterSpacing="1">ATMEGA328P-PU</text>
            <text x="288" y="165" fontFamily="monospace" fontSize="7" fill="#94A3B8" textAnchor="middle">ATMEL 2345</text>
        </g>

        {/* Genuine Arduino Silkscreen Brand & Infinity Logo */}
        <g id="uno-silkscreen" fill="#FFFFFF" opacity="0.95">
            {/* Infinity logo: ( ~ ) ( + - ) */}
            <g transform="translate(180, 52)">
                <circle cx="12" cy="12" r="10" stroke="#FFFFFF" strokeWidth="2" fill="none" />
                <circle cx="28" cy="12" r="10" stroke="#FFFFFF" strokeWidth="2" fill="none" />
                <text x="12" y="15" fontFamily="sans-serif" fontSize="10" fontWeight="bold" textAnchor="middle">~</text>
                <text x="28" y="14" fontFamily="sans-serif" fontSize="10" fontWeight="bold" textAnchor="middle">+</text>
            </g>
            <text x="235" y="72" fontFamily="sans-serif" fontSize="18" fontWeight="900" letterSpacing="1.5">ARDUINO</text>
            <text x="330" y="72" fontFamily="sans-serif" fontSize="15" fontWeight="300" letterSpacing="1">UNO</text>
            
            {/* Header section silkscreen guides */}
            <text x="360" y="24" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">DIGITAL (PWM ~)</text>
            <text x="218" y="282" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">POWER</text>
            <text x="322" y="282" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#E0F2FE" textAnchor="middle">ANALOG IN</text>
            <text x="475" y="325" className="fill-cyan-300 dark:fill-[#4DD0E1]" fontFamily="monospace" fontSize="11" fontWeight="bold" textAnchor="end">Arduino Uno R3</text>
        </g>

        {/* --- TOP HEADER BLOCK (AREF, GND, D13-D0) --- */}
        <g id="uno-top-headers">
            {/* Shrouded female header plastic strips */}
            {/* 10-pin block: AREF to D8 (x=230 to 356) */}
            <rect x="230" y="28" width="126" height="20" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />
            {/* 8-pin block: D7 to D0 (x=374 to 500) */}
            <rect x="374" y="28" width="126" height="20" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

            {/* Pins filtered by coords.y < 100 */}
            {ARDUINO_PIN_INFO.filter(pin => pin.coords.y < 100).map((pin) => {
                const pinColor = getArduinoPinColor(pin.name, pin.type);
                const isPWM = ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'].includes(pin.name);
                return (
                    <g key={`pin-group-${pin.name}`}>
                        {/* Square female header socket well */}
                        <rect
                            x={pin.coords.x - 5.5}
                            y={pin.coords.y - 5.5}
                            width="11"
                            height="11"
                            rx="1.5"
                            fill="#0B0F17"
                            stroke="#374151"
                            strokeWidth="0.5"
                        />
                        {/* Color-coded socket rim */}
                        <rect
                            x={pin.coords.x - 4.5}
                            y={pin.coords.y - 4.5}
                            width="9"
                            height="9"
                            rx="1"
                            fill="none"
                            stroke={pinColor}
                            strokeWidth="0.75"
                        />
                        {/* Interactive pin square with title */}
                        <rect
                            x={pin.coords.x - 3}
                            y={pin.coords.y - 3}
                            width="6"
                            height="6"
                            rx="0.5"
                            fill="url(#uno-gold)"
                            stroke="#92400E"
                            strokeWidth="0.5"
                            className="transition-transform duration-100 hover:scale-125 cursor-pointer"
                        >
                            <title>{pin.description}</title>
                        </rect>
                        {/* Tiny center socket contact point */}
                        <circle cx={pin.coords.x} cy={pin.coords.y} r="1" fill="#000000" pointerEvents="none" />

                        {/* Pin label text */}
                        <text
                            x={pin.coords.x}
                            y={pin.coords.y - 12}
                            fontFamily="monospace"
                            fontSize="8"
                            fontWeight="bold"
                            className="fill-gray-900 dark:fill-gray-100"
                            textAnchor="middle"
                        >
                            {isPWM ? `~${getShortArduinoPinName(pin.name)}` : getShortArduinoPinName(pin.name)}
                        </text>
                    </g>
                );
            })}
        </g>

        {/* --- BOTTOM HEADER BLOCK (POWER & ANALOG) --- */}
        <g id="uno-bottom-headers">
            {/* 8-pin Power block: VIN to 3.3V (x=180 to 258) */}
            <rect x="180" y="288" width="78" height="20" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />
            {/* 6-pin Analog block: A5 to A0 (x=276 to 370) */}
            <rect x="276" y="288" width="94" height="20" rx="2" fill="#111827" stroke="#1F2937" strokeWidth="1" />

            {/* Pins filtered by coords.y > 100 */}
            {ARDUINO_PIN_INFO.filter(pin => pin.coords.y > 100).map((pin) => {
                const pinColor = getArduinoPinColor(pin.name, pin.type);
                return (
                    <g key={`pin-group-${pin.name}`}>
                        {/* Square female header socket well */}
                        <rect
                            x={pin.coords.x - 5.5}
                            y={pin.coords.y - 5.5}
                            width="11"
                            height="11"
                            rx="1.5"
                            fill="#0B0F17"
                            stroke="#374151"
                            strokeWidth="0.5"
                        />
                        {/* Color-coded socket rim */}
                        <rect
                            x={pin.coords.x - 4.5}
                            y={pin.coords.y - 4.5}
                            width="9"
                            height="9"
                            rx="1"
                            fill="none"
                            stroke={pinColor}
                            strokeWidth="0.75"
                        />
                        {/* Interactive pin square with title */}
                        <rect
                            x={pin.coords.x - 3}
                            y={pin.coords.y - 3}
                            width="6"
                            height="6"
                            rx="0.5"
                            fill="url(#uno-gold)"
                            stroke="#92400E"
                            strokeWidth="0.5"
                            className="transition-transform duration-100 hover:scale-125 cursor-pointer"
                        >
                            <title>{pin.description}</title>
                        </rect>
                        {/* Tiny center socket contact point */}
                        <circle cx={pin.coords.x} cy={pin.coords.y} r="1" fill="#000000" pointerEvents="none" />

                        {/* Pin label text */}
                        <text
                            x={pin.coords.x}
                            y={pin.coords.y + 17}
                            fontFamily="monospace"
                            fontSize="8"
                            fontWeight="bold"
                            className="fill-gray-900 dark:fill-gray-100"
                            textAnchor="middle"
                        >
                            {getShortArduinoPinName(pin.name)}
                        </text>
                    </g>
                );
            })}
        </g>
    </svg>
);

export default ArduinoBoard;
