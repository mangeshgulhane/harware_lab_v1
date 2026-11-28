import React from 'react';
import { BREADBOARD_WIDTH, BREADBOARD_HEIGHT, BREADBOARD_PIN_INFO } from '../../data/boardData';

const Breadboard: React.FC = () => {
    // Constants for rendering, mirroring generateBreadboardPins logic
    const numRows = 30;
    const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    
    const rowSpacing = 12.7;
    const colSpacing = 12.7;

    // Horizontal
    const pinAreaWidth = (numRows - 1) * rowSpacing;
    const startX = (BREADBOARD_WIDTH - pinAreaWidth) / 2;
    
    // --- Vertical Positioning for Rendering ---
    const vMargin = 20;
    const railToBlockGap = 15;
    const pinBlockHeight = 4 * colSpacing;
    const gutterHeight = 18;

    const railTopY1 = vMargin;
    const railTopY2 = vMargin + colSpacing;
    const topBlockStartY = railTopY2 + railToBlockGap;
    const topBlockEndY = topBlockStartY + pinBlockHeight;
    const bottomBlockStartY = topBlockEndY + gutterHeight;
    const bottomBlockEndY = bottomBlockStartY + pinBlockHeight;
    const railBottomY1 = bottomBlockEndY + railToBlockGap;
    const railBottomY2 = railBottomY1 + colSpacing;
    const centerY = topBlockEndY + (gutterHeight / 2);

    return (
        <svg
            width={BREADBOARD_WIDTH}
            height={BREADBOARD_HEIGHT}
            viewBox={`0 0 ${BREADBOARD_WIDTH} ${BREADBOARD_HEIGHT}`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Solderless Breadboard"
        >
            <defs>
                {/* Main Plastic Body Texture Gradient */}
                <linearGradient id="bb-body" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="4%" stopColor="#F8FAFC" />
                    <stop offset="96%" stopColor="#F1F5F9" />
                    <stop offset="100%" stopColor="#E2E8F0" />
                </linearGradient>

                {/* Recessed Gutter Gradient */}
                <linearGradient id="bb-gutter" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94A3B8" />
                    <stop offset="25%" stopColor="#CBD5E1" />
                    <stop offset="75%" stopColor="#E2E8F0" />
                    <stop offset="100%" stopColor="#94A3B8" />
                </linearGradient>

                {/* Power Rail Separator Line Gradient */}
                <linearGradient id="bb-separator" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0" />
                    <stop offset="10%" stopColor="#CBD5E1" />
                    <stop offset="90%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
                </linearGradient>

                {/* Pin Hole Depth Gradient */}
                <radialGradient id="bb-hole-depth" cx="40%" cy="40%" r="55%">
                    <stop offset="0%" stopColor="#374151" />
                    <stop offset="60%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#0F172A" />
                </radialGradient>
            </defs>

            {/* Drop Shadow */}
            <rect x="2" y="3" width={BREADBOARD_WIDTH - 4} height={BREADBOARD_HEIGHT - 3} rx="8" fill="#000000" opacity="0.18" filter="blur(3px)" />

            {/* Main Breadboard Plastic Body */}
            <rect
                width={BREADBOARD_WIDTH}
                height={BREADBOARD_HEIGHT}
                rx="8"
                fill="url(#bb-body)"
                stroke="#CBD5E1"
                strokeWidth="1.5"
            />

            {/* Interlocking Dovetail Tabs (Side Notches of real breadboard) */}
            <g fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1">
                {/* Left Tabs */}
                <path d={`M 0 ${centerY - 25} L -3 ${centerY - 20} L -3 ${centerY - 5} L 0 0 Z`} />
                <path d={`M 0 ${centerY + 5} L -3 ${centerY + 10} L -3 ${centerY + 25} L 0 ${centerY + 30} Z`} />
                {/* Right Slots */}
                <path d={`M ${BREADBOARD_WIDTH} ${centerY - 25} L ${BREADBOARD_WIDTH - 3} ${centerY - 20} L ${BREADBOARD_WIDTH - 3} ${centerY - 5} L ${BREADBOARD_WIDTH} 0 Z`} />
                <path d={`M ${BREADBOARD_WIDTH} ${centerY + 5} L ${BREADBOARD_WIDTH - 3} ${centerY + 10} L ${BREADBOARD_WIDTH - 3} ${centerY + 25} L ${BREADBOARD_WIDTH} ${centerY + 30} Z`} />
            </g>

            {/* Beveled Inner Perimeter */}
            <rect
                x="5"
                y="5"
                width={BREADBOARD_WIDTH - 10}
                height={BREADBOARD_HEIGHT - 10}
                rx="6"
                stroke="#E2E8F0"
                strokeWidth="1.5"
                fill="none"
            />

            {/* Power Rail Separator Grooves */}
            <line x1="15" y1={topBlockStartY - 6} x2={BREADBOARD_WIDTH - 15} y2={topBlockStartY - 6} stroke="url(#bb-separator)" strokeWidth="1" />
            <line x1="15" y1={bottomBlockEndY + 6} x2={BREADBOARD_WIDTH - 15} y2={bottomBlockEndY + 6} stroke="url(#bb-separator)" strokeWidth="1" />

            {/* Center Gutter / IC Trough with Recessed Shadow */}
            <g id="bb-center-trough">
                <rect
                    x="18"
                    y={centerY - (gutterHeight / 2)}
                    width={BREADBOARD_WIDTH - 36}
                    height={gutterHeight}
                    rx="2"
                    fill="url(#bb-gutter)"
                />
                {/* Trough top inner shadow */}
                <rect
                    x="18"
                    y={centerY - (gutterHeight / 2)}
                    width={BREADBOARD_WIDTH - 36}
                    height="2.5"
                    fill="#64748B"
                    opacity="0.4"
                />
                {/* Trough center parting line */}
                <line
                    x1="22"
                    y1={centerY}
                    x2={BREADBOARD_WIDTH - 22}
                    y2={centerY}
                    stroke="#94A3B8"
                    strokeWidth="0.75"
                    strokeDasharray="4 2"
                />
                {/* Molded Model Name in trough */}
                <text
                    x={BREADBOARD_WIDTH / 2}
                    y={centerY + 2.5}
                    fill="#64748B"
                    fontFamily="sans-serif"
                    fontSize="7"
                    fontWeight="bold"
                    letterSpacing="2"
                    textAnchor="middle"
                    opacity="0.7"
                >
                    SYB-170 • 400 TIE-POINTS
                </text>
            </g>

            {/* --- POWER RAILS LINES --- */}
            {/* Top Positive (Red) & Negative (Blue) */}
            <rect x="22" y={railTopY1 - 1.2} width={BREADBOARD_WIDTH - 44} height="2.4" rx="1.2" fill="#EF4444" />
            <rect x="22" y={railTopY2 - 1.2} width={BREADBOARD_WIDTH - 44} height="2.4" rx="1.2" fill="#3B82F6" />

            {/* Bottom Negative (Blue) & Positive (Red) */}
            <rect x="22" y={railBottomY1 - 1.2} width={BREADBOARD_WIDTH - 44} height="2.4" rx="1.2" fill="#3B82F6" />
            <rect x="22" y={railBottomY2 - 1.2} width={BREADBOARD_WIDTH - 44} height="2.4" rx="1.2" fill="#EF4444" />

            {/* Power Rail Polarities (+ / -) Left Edge */}
            <text x="14" y={railTopY1 + 1} fill="#EF4444" fontSize="14" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">+</text>
            <text x="14" y={railTopY2 + 1} fill="#3B82F6" fontSize="16" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">-</text>
            <text x="14" y={railBottomY1 + 1} fill="#3B82F6" fontSize="16" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">-</text>
            <text x="14" y={railBottomY2 + 1} fill="#EF4444" fontSize="14" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">+</text>

            {/* Power Rail Polarities (+ / -) Right Edge */}
            <text x={BREADBOARD_WIDTH - 14} y={railTopY1 + 1} fill="#EF4444" fontSize="14" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">+</text>
            <text x={BREADBOARD_WIDTH - 14} y={railTopY2 + 1} fill="#3B82F6" fontSize="16" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">-</text>
            <text x={BREADBOARD_WIDTH - 14} y={railBottomY1 + 1} fill="#3B82F6" fontSize="16" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">-</text>
            <text x={BREADBOARD_WIDTH - 14} y={railBottomY2 + 1} fill="#EF4444" fontSize="14" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">+</text>

            {/* --- COLUMN AND ROW LABELS --- */}
            <g fill="#475569" fontSize="9" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                {/* Column Letters (A-E Top, F-J Bottom) - Left Side */}
                {cols.slice(0, 5).map((col, i) => (
                    <text key={`label-col-left-${col}`} x={startX - 16} y={topBlockStartY + i * colSpacing + 0.5} dominantBaseline="middle">
                        {col}
                    </text>
                ))}
                {cols.slice(5).map((col, i) => (
                    <text key={`label-col-left-${col}`} x={startX - 16} y={bottomBlockStartY + i * colSpacing + 0.5} dominantBaseline="middle">
                        {col}
                    </text>
                ))}

                {/* Column Letters (A-E Top, F-J Bottom) - Right Side */}
                {cols.slice(0, 5).map((col, i) => (
                    <text key={`label-col-right-${col}`} x={startX + pinAreaWidth + 16} y={topBlockStartY + i * colSpacing + 0.5} dominantBaseline="middle">
                        {col}
                    </text>
                ))}
                {cols.slice(5).map((col, i) => (
                    <text key={`label-col-right-${col}`} x={startX + pinAreaWidth + 16} y={bottomBlockStartY + i * colSpacing + 0.5} dominantBaseline="middle">
                        {col}
                    </text>
                ))}

                {/* Row Numbers (1, 5, 10, 15, 20, 25, 30) - Top and Bottom */}
                {Array.from({ length: numRows }, (_, i) => i + 1).map(row => {
                    if (row === 1 || row % 5 === 0) {
                        const x = startX + (row - 1) * rowSpacing;
                        return (
                            <React.Fragment key={`label-row-${row}`}>
                                <text x={x} y={topBlockStartY - 8} dominantBaseline="middle">{row}</text>
                                <text x={x} y={bottomBlockEndY + 9} dominantBaseline="middle">{row}</text>
                            </React.Fragment>
                        );
                    }
                    return null;
                })}
            </g>

            {/* --- PIN HOLES WITH REALISTIC DEPTH & SPRING CONTACT ILLUSION --- */}
            {Object.entries(BREADBOARD_PIN_INFO)
                .filter(([key]) => /^[A-J]\d+$/.test(key) || /^[+-][TB]\d+$/.test(key))
                .map(([key, coords]) => (
                    <g key={`bb-socket-${key}`}>
                        {/* Outer beveled entry square */}
                        <rect
                            x={coords.x - 3.2}
                            y={coords.y - 3.2}
                            width="6.4"
                            height="6.4"
                            rx="1"
                            fill="#E2E8F0"
                            stroke="#CBD5E1"
                            strokeWidth="0.5"
                        />
                        {/* Inner recessed socket cavity */}
                        <rect
                            x={coords.x - 2.2}
                            y={coords.y - 2.2}
                            width="4.4"
                            height="4.4"
                            rx="0.5"
                            fill="url(#bb-hole-depth)"
                        />
                        {/* Nickel/silver dual-spring leaf contact highlight */}
                        <line
                            x1={coords.x - 1.2}
                            y1={coords.y - 1}
                            x2={coords.x - 1.2}
                            y2={coords.y + 1}
                            stroke="#94A3B8"
                            strokeWidth="0.6"
                        />
                        <line
                            x1={coords.x + 1.2}
                            y1={coords.y - 1}
                            x2={coords.x + 1.2}
                            y2={coords.y + 1}
                            stroke="#94A3B8"
                            strokeWidth="0.6"
                        />
                        {/* Interactive Pin Circle (exact coordinates preserved for hit-testing & wiring) */}
                        <circle
                            cx={coords.x}
                            cy={coords.y}
                            r="2"
                            fill="#0F172A"
                            className="cursor-pointer transition-transform duration-70 hover:scale-150 hover:fill-cyan-500"
                        >
                            <title>{`Pin ${key}`}</title>
                        </circle>
                    </g>
                ))}
        </svg>
    );
};

export default Breadboard;
