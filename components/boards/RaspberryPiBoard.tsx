import React from 'react';
import { RASPBERRY_PI_PIN_INFO } from '../../data/boardData';

const getShortPiPinName = (name: string): string => {
    const baseName = name.split('(')[0].trim();
    if (baseName.startsWith('GPIO')) {
        return baseName;
    }
    if (baseName.includes('3.3V')) return '3V3';
    if (baseName.includes('5V')) return '5V';
    if (baseName.includes('GND')) return 'GND';
    if (baseName.startsWith('ID_')) return baseName.split(' ')[0];
    return baseName;
};

const getPinColor = (type: string): string => {
    switch (type) {
        case 'power-3.3v':
        case 'power-5v':
            return '#EF4444'; // Red for power
        case 'gnd':
            return '#1F2937'; // Black/Dark for ground
        case 'i2c-sda':
        case 'i2c-scl':
            return '#3B82F6'; // Blue for I2C
        case 'uart-tx':
        case 'uart-rx':
            return '#A855F7'; // Purple for UART
        case 'spi-mosi':
        case 'spi-miso':
        case 'spi-sclk':
        case 'spi-cs':
            return '#F97316'; // Orange for SPI
        case 'gpio':
            return '#10B981'; // Green for GPIO
        case 'id':
            return '#64748B'; // Slate for ID EEPROM
        default:
            return '#EAB308';
    }
};

const RaspberryPiBoard: React.FC = () => (
    <svg viewBox="0 0 512 324" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Raspberry Pi 4 B Board schematic">
        <defs>
            {/* PCB substrate gradients */}
            <linearGradient id="rpi-pcb" x1="0" y1="0" x2="512" y2="324" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1B5E20" />
                <stop offset="50%" stopColor="#1E6B27" />
                <stop offset="100%" stopColor="#144A18" />
            </linearGradient>
            <linearGradient id="rpi-pcb-dark" x1="0" y1="0" x2="512" y2="324" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#164e1c" />
                <stop offset="50%" stopColor="#1c5d23" />
                <stop offset="100%" stopColor="#113d16" />
            </linearGradient>

            {/* Metal casing gradients */}
            <linearGradient id="rpi-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E5E7EB" />
                <stop offset="25%" stopColor="#D1D5DB" />
                <stop offset="50%" stopColor="#9CA3AF" />
                <stop offset="75%" stopColor="#E5E7EB" />
                <stop offset="100%" stopColor="#6B7280" />
            </linearGradient>
            <linearGradient id="rpi-metal-dark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#374151" />
                <stop offset="100%" stopColor="#111827" />
            </linearGradient>

            {/* USB 3.0 Blue Interior */}
            <linearGradient id="rpi-usb3-blue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>

            {/* Gold pin gradients */}
            <linearGradient id="rpi-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#CA8A04" />
            </linearGradient>

            {/* SoC aluminum heatspreader */}
            <linearGradient id="rpi-soc-lid" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F3F4F6" />
                <stop offset="30%" stopColor="#E5E7EB" />
                <stop offset="70%" stopColor="#9CA3AF" />
                <stop offset="100%" stopColor="#6B7280" />
            </linearGradient>

            {/* IC chip epoxy */}
            <linearGradient id="rpi-ic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2D3748" />
                <stop offset="100%" stopColor="#1A202C" />
            </linearGradient>

            {/* Mounting Hole Annular Ring */}
            <radialGradient id="rpi-mount-ring" cx="50%" cy="50%" r="50%">
                <stop offset="60%" stopColor="#CBD5E1" />
                <stop offset="75%" stopColor="#94A3B8" />
                <stop offset="85%" stopColor="#CA8A04" />
                <stop offset="100%" stopColor="#64748B" />
            </radialGradient>
        </defs>

        {/* Drop shadow underneath PCB */}
        <rect x="3" y="5" width="506" height="316" rx="14" fill="#000000" opacity="0.3" filter="blur(4px)" />

        {/* Main PCB Substrate */}
        <rect width="512" height="324" rx="14" fill="url(#rpi-pcb)" className="dark:fill-[#1b5e20]" />
        
        {/* Outer copper ground pour edge line */}
        <rect x="8" y="8" width="496" height="308" rx="10" stroke="#22C55E" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
        <rect x="12" y="12" width="488" height="300" rx="8" stroke="#15803D" strokeWidth="0.75" strokeOpacity="0.5" fill="none" />

        {/* PCB Copper Traces (Decorative Realistic 45-degree bus tracks) */}
        <g stroke="#22C55E" strokeWidth="1" strokeOpacity="0.25" fill="none">
            <path d="M 120 70 L 160 70 L 180 90 L 180 120" />
            <path d="M 120 85 L 155 85 L 175 105 L 175 120" />
            <path d="M 120 175 L 150 175 L 180 155 L 180 140" />
            <path d="M 120 190 L 155 190 L 185 160 L 185 140" />
            {/* Memory bus between SoC and RAM */}
            <path d="M 255 130 L 275 130" strokeWidth="1.5" />
            <path d="M 255 140 L 275 140" strokeWidth="1.5" />
            <path d="M 255 150 L 275 150" strokeWidth="1.5" />
            <path d="M 255 160 L 275 160" strokeWidth="1.5" />
            <path d="M 255 170 L 275 170" strokeWidth="1.5" />
            {/* GPIO bus tracks */}
            <path d="M 255 135 L 320 135 L 350 100 L 415 100" />
            <path d="M 255 145 L 315 145 L 345 110 L 415 110" />
            <path d="M 255 155 L 310 155 L 340 120 L 415 120" />
            <path d="M 240 195 L 240 230 L 340 230 L 360 210 L 415 210" />
            <path d="M 230 195 L 230 240 L 345 240 L 365 220 L 415 220" />
            {/* Vias scattered along tracks */}
            <circle cx="160" cy="70" r="1.5" fill="#CA8A04" />
            <circle cx="155" cy="85" r="1.5" fill="#CA8A04" />
            <circle cx="350" cy="100" r="1.5" fill="#CA8A04" />
            <circle cx="345" cy="110" r="1.5" fill="#CA8A04" />
            <circle cx="340" cy="120" r="1.5" fill="#CA8A04" />
            <circle cx="360" cy="210" r="1.5" fill="#CA8A04" />
            <circle cx="365" cy="220" r="1.5" fill="#CA8A04" />
        </g>

        {/* 4 Mounting Holes (Standard RPi Corner Positions) */}
        {[
            { cx: 28, cy: 28 },
            { cx: 28, cy: 296 },
            { cx: 370, cy: 28 },
            { cx: 370, cy: 296 }
        ].map((hole, idx) => (
            <g key={`rpi-hole-${idx}`}>
                <circle cx={hole.cx} cy={hole.cy} r="9" fill="url(#rpi-mount-ring)" />
                <circle cx={hole.cx} cy={hole.cy} r="5" fill="#0F172A" stroke="#475569" strokeWidth="0.75" />
                {/* 8 tiny annular via dots around mounting hole */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
                    const rad = (angle * Math.PI) / 180;
                    return (
                        <circle
                            key={`via-${idx}-${angle}`}
                            cx={hole.cx + Math.cos(rad) * 7.5}
                            cy={hole.cy + Math.sin(rad) * 7.5}
                            r="0.8"
                            fill="#FCD34D"
                        />
                    );
                })}
            </g>
        ))}

        {/* --- CONNECTORS AT EDGES --- */}

        {/* USB-C Power In (Bottom, ~x=105) */}
        <g id="rpi-usb-c">
            <rect x="95" y="312" width="46" height="15" rx="3" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="0.75" />
            <rect x="100" y="316" width="36" height="8" rx="2" fill="url(#rpi-metal-dark)" />
            <rect x="108" y="318" width="20" height="3" rx="1" fill="#D1D5DB" />
            <text x="118" y="306" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" textAnchor="middle">PWR IN</text>
        </g>

        {/* Micro-HDMI 0 & 1 (Bottom, ~x=165 and x=220) */}
        <g id="rpi-hdmi0">
            <rect x="156" y="314" width="28" height="13" rx="2" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="0.75" />
            <rect x="160" y="317" width="20" height="7" rx="1" fill="url(#rpi-metal-dark)" />
            <text x="170" y="306" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" textAnchor="middle">HDMI0</text>
        </g>
        <g id="rpi-hdmi1">
            <rect x="210" y="314" width="28" height="13" rx="2" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="0.75" />
            <rect x="214" y="317" width="20" height="7" rx="1" fill="url(#rpi-metal-dark)" />
            <text x="224" y="306" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" textAnchor="middle">HDMI1</text>
        </g>

        {/* 3.5mm AV Audio Jack (Bottom, ~x=268) */}
        <g id="rpi-audio">
            <rect x="264" y="296" width="26" height="30" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            <circle cx="277" cy="324" r="5" fill="url(#rpi-metal)" />
            <circle cx="277" cy="324" r="2.5" fill="#0F172A" />
            <text x="277" y="290" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" textAnchor="middle">AUDIO</text>
        </g>

        {/* DSI Display FFC Connector (Left middle) */}
        <g id="rpi-dsi">
            <rect x="75" y="240" width="12" height="52" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.75" />
            <rect x="73" y="244" width="5" height="44" rx="1" fill="#1E293B" />
            <text x="94" y="268" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" transform="rotate(-90, 94, 268)" textAnchor="middle">DISPLAY</text>
        </g>

        {/* CSI Camera FFC Connector (Center right) */}
        <g id="rpi-csi">
            <rect x="306" y="200" width="12" height="52" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.75" />
            <rect x="315" y="204" width="5" height="44" rx="1" fill="#1E293B" />
            <text x="325" y="228" fontFamily="sans-serif" fontSize="6" fontWeight="bold" fill="#E2E8F0" transform="rotate(90, 325, 228)" textAnchor="middle">CAMERA</text>
        </g>

        {/* --- LEFT EDGE PORTS (Ethernet, USB 3.0, USB 2.0) --- */}

        {/* USB 2.0 Dual Port (Top-left, x=22, y=48) */}
        <g id="rpi-usb2">
            {/* Metal casing with shadow and bevels */}
            <rect x="20" y="46" width="90" height="54" rx="3" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="1" />
            {/* Top port slot */}
            <rect x="24" y="52" width="36" height="42" rx="2" fill="url(#rpi-metal-dark)" stroke="#374151" strokeWidth="0.5" />
            {/* Black plastic spacer tongue (USB 2.0 is black) */}
            <rect x="28" y="60" width="28" height="12" rx="1" fill="#111827" />
            <rect x="30" y="70" width="24" height="2" fill="url(#rpi-gold)" />
            {/* Bottom port slot */}
            <rect x="68" y="52" width="36" height="42" rx="2" fill="url(#rpi-metal-dark)" stroke="#374151" strokeWidth="0.5" />
            <rect x="72" y="60" width="28" height="12" rx="1" fill="#111827" />
            <rect x="74" y="70" width="24" height="2" fill="url(#rpi-gold)" />
            {/* Metal spring tabs */}
            <line x1="22" y1="73" x2="110" y2="73" stroke="#6B7280" strokeWidth="1" />
            <text x="65" y="42" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#F1F5F9" textAnchor="middle">USB 2.0</text>
        </g>

        {/* USB 3.0 Dual Port (Middle-left, x=22, y=108) */}
        <g id="rpi-usb3">
            <rect x="20" y="106" width="90" height="54" rx="3" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="1" />
            {/* Top port slot */}
            <rect x="24" y="112" width="36" height="42" rx="2" fill="url(#rpi-metal-dark)" stroke="#374151" strokeWidth="0.5" />
            {/* Blue plastic spacer tongue (USB 3.0 is iconic blue) */}
            <rect x="28" y="120" width="28" height="12" rx="1" fill="url(#rpi-usb3-blue)" />
            <rect x="30" y="130" width="24" height="2" fill="url(#rpi-gold)" />
            {/* Bottom port slot */}
            <rect x="68" y="112" width="36" height="42" rx="2" fill="url(#rpi-metal-dark)" stroke="#374151" strokeWidth="0.5" />
            <rect x="72" y="120" width="28" height="12" rx="1" fill="url(#rpi-usb3-blue)" />
            <rect x="74" y="130" width="24" height="2" fill="url(#rpi-gold)" />
            {/* Metal spring tabs */}
            <line x1="22" y1="133" x2="110" y2="133" stroke="#6B7280" strokeWidth="1" />
            <text x="65" y="102" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#93C5FD" textAnchor="middle">USB 3.0</text>
        </g>

        {/* Gigabit Ethernet Port (Bottom-left, x=20, y=168) */}
        <g id="rpi-ethernet">
            <rect x="20" y="168" width="90" height="62" rx="3" fill="url(#rpi-metal)" stroke="#4B5563" strokeWidth="1" />
            <rect x="25" y="176" width="80" height="46" rx="2" fill="url(#rpi-metal-dark)" />
            {/* RJ45 interior wire pins */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <line key={`eth-pin-${i}`} x1={38 + i * 7} y1="190" x2={38 + i * 7} y2="216" stroke="url(#rpi-gold)" strokeWidth="1.5" strokeLinecap="round" />
            ))}
            {/* Status LEDs on RJ45 Jack */}
            <rect x="28" y="178" width="8" height="5" rx="1" fill="#22C55E" />
            <rect x="91" y="178" width="8" height="5" rx="1" fill="#EAB308" />
            <text x="65" y="164" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#F1F5F9" textAnchor="middle">ETHERNET</text>
        </g>

        {/* --- CHIPS & INTEGRATED CIRCUITS --- */}

        {/* WiFi / Bluetooth RF Metal Shield Can (Top left, x=138, y=28) */}
        <g id="rpi-rf-shield">
            <rect x="138" y="26" width="52" height="42" rx="3" fill="url(#rpi-metal)" stroke="#6B7280" strokeWidth="0.75" />
            <rect x="142" y="30" width="44" height="34" rx="2" fill="none" stroke="#9CA3AF" strokeWidth="0.5" strokeDasharray="3 2" />
            {/* Raspberry logo silhouette impression */}
            <circle cx="164" cy="45" r="7" fill="#6B7280" opacity="0.4" />
            <text x="164" y="55" fontFamily="monospace" fontSize="5" fontWeight="bold" fill="#374151" textAnchor="middle">FCC ID</text>
        </g>

        {/* VL805 USB 3.0 Controller Chip (x=120, y=78) */}
        <g id="rpi-vl805">
            <rect x="120" y="76" width="30" height="30" rx="2" fill="url(#rpi-ic)" stroke="#111827" strokeWidth="0.5" />
            <circle cx="124" cy="80" r="1" fill="#9CA3AF" />
            <text x="135" y="93" fontFamily="monospace" fontSize="5" fill="#94A3B8" textAnchor="middle">VL805</text>
        </g>

        {/* Ethernet PHY BCM54213PE Chip (x=120, y=178) */}
        <g id="rpi-bcm54213">
            <rect x="120" y="174" width="28" height="28" rx="2" fill="url(#rpi-ic)" stroke="#111827" strokeWidth="0.5" />
            <circle cx="124" cy="178" r="1" fill="#9CA3AF" />
            <text x="134" y="190" fontFamily="monospace" fontSize="5" fill="#94A3B8" textAnchor="middle">BCM</text>
        </g>

        {/* PMIC Power Management Chip (x=115, y=242) */}
        <g id="rpi-pmic">
            <rect x="115" y="238" width="32" height="32" rx="2" fill="url(#rpi-ic)" stroke="#111827" strokeWidth="0.5" />
            <text x="131" y="256" fontFamily="monospace" fontSize="5" fill="#94A3B8" textAnchor="middle">PMIC</text>
            {/* Nearby inductors & capacitors */}
            <rect x="152" y="238" width="14" height="12" rx="2" fill="#334155" stroke="#64748B" strokeWidth="0.5" />
            <rect x="152" y="254" width="14" height="12" rx="2" fill="#334155" stroke="#64748B" strokeWidth="0.5" />
        </g>

        {/* Central SoC: Broadcom BCM2711 with Aluminum Heatspreader (x=175, y=115) */}
        <g id="rpi-soc">
            {/* Subtle shadow */}
            <rect x="177" y="117" width="86" height="86" rx="4" fill="#000000" opacity="0.4" />
            {/* Outer ceramic/silicon carrier package */}
            <rect x="175" y="115" width="86" height="86" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            {/* Metallic aluminum heat spreader lid */}
            <rect x="179" y="119" width="78" height="78" rx="3" fill="url(#rpi-soc-lid)" stroke="#9CA3AF" strokeWidth="0.75" />
            {/* Bevel highlight */}
            <rect x="181" y="121" width="74" height="74" rx="2" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.6" />
            {/* Pin 1 golden corner index */}
            <circle cx="186" cy="126" r="2" fill="url(#rpi-gold)" />
            {/* Laser marked text */}
            <text x="218" y="145" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#374151" textAnchor="middle" letterSpacing="0.5">BROADCOM</text>
            <text x="218" y="157" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="#1F2937" textAnchor="middle">BCM2711</text>
            <text x="218" y="169" fontFamily="monospace" fontSize="6" fill="#4B5563" textAnchor="middle">ARM Cortex-A72</text>
            <text x="218" y="179" fontFamily="monospace" fontSize="5" fill="#6B7280" textAnchor="middle">2408 B0</text>
        </g>

        {/* RAM Chip: LPDDR4 BGA Package (x=272, y=122) */}
        <g id="rpi-ram">
            <rect x="272" y="122" width="56" height="66" rx="3" fill="url(#rpi-ic)" stroke="#111827" strokeWidth="0.75" />
            <circle cx="277" cy="127" r="1.5" fill="#E2E8F0" />
            <text x="300" y="150" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#E2E8F0" textAnchor="middle">SEC 034</text>
            <text x="300" y="162" fontFamily="monospace" fontSize="6" fill="#94A3B8" textAnchor="middle">LPDDR4</text>
            <text x="300" y="172" fontFamily="monospace" fontSize="5" fill="#64748B" textAnchor="middle">4GB / 8GB</text>
        </g>

        {/* Small Surface Mount Capacitors & Resistors (SMD 0402 / 0603) */}
        {[
            { x: 195, y: 92, w: 6, h: 3, c: '#A16207' },
            { x: 205, y: 92, w: 6, h: 3, c: '#A16207' },
            { x: 215, y: 92, w: 6, h: 3, c: '#A16207' },
            { x: 195, y: 210, w: 6, h: 3, c: '#A16207' },
            { x: 205, y: 210, w: 6, h: 3, c: '#A16207' },
            { x: 215, y: 210, w: 6, h: 3, c: '#A16207' },
            { x: 245, y: 210, w: 8, h: 4, c: '#334155' },
            { x: 257, y: 210, w: 8, h: 4, c: '#334155' },
            { x: 275, y: 95, w: 7, h: 4, c: '#334155' },
            { x: 285, y: 95, w: 7, h: 4, c: '#A16207' },
        ].map((smd, idx) => (
            <g key={`smd-${idx}`}>
                <rect x={smd.x} y={smd.y} width={smd.w} height={smd.h} rx="0.5" fill={smd.c} />
                <rect x={smd.x} y={smd.y} width="1.5" height={smd.h} fill="#E2E8F0" />
                <rect x={smd.x + smd.w - 1.5} y={smd.y} width="1.5" height={smd.h} fill="#E2E8F0" />
            </g>
        ))}

        {/* Silkscreen Board Labels and Branding */}
        <g id="rpi-silkscreen" fill="#F8FAFC" opacity="0.9">
            <text x="350" y="270" fontFamily="sans-serif" fontSize="13" fontWeight="bold">Raspberry Pi 4 Model B</text>
            <text x="350" y="284" fontFamily="sans-serif" fontSize="8" fill="#E2E8F0" opacity="0.8">Raspberry Pi (Trading) Ltd. 2018</text>
            <text x="430" y="24" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="#FCD34D" textAnchor="end">Pin 1 ►</text>
            <text x="450" y="24" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="#FCD34D" textAnchor="start">Pin 2</text>
            <text x="440" y="246" fontFamily="monospace" fontSize="7" fill="#E2E8F0" textAnchor="middle">40-PIN GPIO</text>
        </g>

        {/* --- 40-PIN GPIO HEADER (x: 420..460, y: 25..237) --- */}
        <g id="rpi-gpio-header">
            {/* Header Base Plastic Housing with 3D bevel and socket wells */}
            <rect x="420" y="25" width="40" height="212" rx="3" fill="#111827" stroke="#1F2937" strokeWidth="1" />
            <rect x="422" y="27" width="36" height="208" rx="2" fill="#1F2937" />

            {/* Individual socket wells for all 40 pins */}
            {RASPBERRY_PI_PIN_INFO.map((pin) => {
                const pinColor = getPinColor(pin.type);
                return (
                    <g key={`pin-socket-${pin.num}`}>
                        {/* Square socket recess in black plastic */}
                        <rect
                            x={pin.x - 5.5}
                            y={pin.y - 4.5}
                            width="11"
                            height="9"
                            rx="1.5"
                            fill="#0B0F17"
                            stroke="#374151"
                            strokeWidth="0.5"
                        />
                        {/* Color-coded indicator ring around pin */}
                        <circle
                            cx={pin.x}
                            cy={pin.y}
                            r="4.2"
                            fill="none"
                            stroke={pinColor}
                            strokeWidth="1"
                            strokeOpacity="0.85"
                        />
                    </g>
                );
            })}

            {/* Pins and Labels - exact coordinates & titles preserved */}
            {RASPBERRY_PI_PIN_INFO.map((pin) => (
                <g key={`pin-group-${pin.num}`}>
                    {/* Gold-plated through-hole pin contact point */}
                    <circle
                        cx={pin.x}
                        cy={pin.y}
                        r="3"
                        fill="url(#rpi-gold)"
                        stroke="#B45309"
                        strokeWidth="0.5"
                        className="transition-transform duration-100 hover:scale-125"
                    >
                        <title>{`Pin ${pin.num}: ${pin.name}`}</title>
                    </circle>
                    {/* Tiny center contact reflection dot */}
                    <circle cx={pin.x - 0.75} cy={pin.y - 0.75} r="0.75" fill="#FEF08A" pointerEvents="none" />
                    
                    {/* Pin label text */}
                    <text
                        x={pin.num % 2 !== 0 ? pin.x - 8 : pin.x + 8}
                        y={pin.y + 2.5}
                        fontFamily="monospace"
                        fontSize="6"
                        fontWeight="600"
                        className="fill-gray-900 dark:fill-gray-100"
                        textAnchor={pin.num % 2 !== 0 ? "end" : "start"}
                    >
                        {getShortPiPinName(pin.name)}
                    </text>
                </g>
            ))}
        </g>
    </svg>
);

export default RaspberryPiBoard;
