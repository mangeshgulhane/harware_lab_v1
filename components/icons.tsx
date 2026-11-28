import React, { FC, SVGProps } from 'react';

export const LedIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="led-lead" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#CFD8DC" />
        <stop offset="50%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <radialGradient id="led-bulb" cx="38%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#FF8A80" />
        <stop offset="35%" stopColor="#FF1744" />
        <stop offset="75%" stopColor="#D50000" />
        <stop offset="100%" stopColor="#880E4F" />
      </radialGradient>
      <linearGradient id="led-flange" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FF5252" />
        <stop offset="100%" stopColor="#B71C1C" />
      </linearGradient>
    </defs>
    {/* Wire Leads: Anode (longer, left) and Cathode (shorter, right) */}
    <rect x="9.5" y="15" width="1.3" height="7.5" rx="0.3" fill="url(#led-lead)" />
    <rect x="13.2" y="15" width="1.3" height="6.2" rx="0.3" fill="url(#led-lead)" />
    {/* Base Flange Rim (with flat notch on right cathode side) */}
    <path d="M7 14.5c0-.6.5-1 1-1h7c.6 0 1 .4 1 1v1.2H7V14.5z" fill="url(#led-flange)" />
    {/* Internal Leadframe (Anvil & Post) visible through translucent epoxy */}
    <path d="M10 13.5v-3.8h1.2l1.6-1.5v5.3" stroke="#FFCDD2" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" fill="none" />
    <path d="M13.8 13.5v-2.2l-1 1" stroke="#FFCDD2" strokeWidth="0.6" strokeLinecap="round" opacity="0.5" fill="none" />
    {/* Main 5mm Epoxy Dome Lens */}
    <path d="M7.5 14.5V8a4.5 4.5 0 0 1 9 0v6.5a0.5 0.5 0 0 1-.5.5h-8a0.5 0.5 0 0 1-.5-.5z" fill="url(#led-bulb)" />
    {/* Specular Gloss Reflection Curve */}
    <path d="M9.2 4.8A3.3 3.3 0 0 1 12 3.5c.8 0 1.5.3 2 .7-.6-.4-1.3-.6-2-.6a3.2 3.2 0 0 0-2.8 1.2z" fill="#FFFFFF" opacity="0.8" />
    <ellipse cx="9.6" cy="7" rx="0.9" ry="1.8" transform="rotate(-25 9.6 7)" fill="#FFFFFF" opacity="0.5" />
  </svg>
);

export const ButtonIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="btn-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <linearGradient id="btn-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#424242" />
        <stop offset="100%" stopColor="#212121" />
      </linearGradient>
      <radialGradient id="btn-cap" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#42A5F5" />
        <stop offset="50%" stopColor="#1E88E5" />
        <stop offset="90%" stopColor="#1565C0" />
        <stop offset="100%" stopColor="#0D47A1" />
      </radialGradient>
    </defs>
    {/* 4 Metal Terminal Leads */}
    <rect x="1" y="6.5" width="3.5" height="1.8" rx="0.4" fill="url(#btn-metal)" />
    <rect x="1" y="15.7" width="3.5" height="1.8" rx="0.4" fill="url(#btn-metal)" />
    <rect x="19.5" y="6.5" width="3.5" height="1.8" rx="0.4" fill="url(#btn-metal)" />
    <rect x="19.5" y="15.7" width="3.5" height="1.8" rx="0.4" fill="url(#btn-metal)" />
    {/* Black Molded Base */}
    <rect x="3.5" y="4" width="17" height="16" rx="2" fill="url(#btn-body)" stroke="#1a1a1a" strokeWidth="0.5" />
    {/* Metallic Top Dome Retainer Plate */}
    <rect x="4.8" y="5.2" width="14.4" height="13.6" rx="1.5" fill="url(#btn-metal)" stroke="#607D8B" strokeWidth="0.4" />
    {/* 4 Corner Rivets / Dimples */}
    <circle cx="6.5" cy="6.8" r="0.7" fill="#546E7A" />
    <circle cx="17.5" cy="6.8" r="0.7" fill="#546E7A" />
    <circle cx="6.5" cy="17.2" r="0.7" fill="#546E7A" />
    <circle cx="17.5" cy="17.2" r="0.7" fill="#546E7A" />
    {/* Button Well Ring */}
    <circle cx="12" cy="12" r="4.8" fill="#263238" stroke="#37474F" strokeWidth="0.4" />
    {/* Round Colored Actuator Cap */}
    <circle cx="12" cy="12" r="4" fill="url(#btn-cap)" stroke="#0D47A1" strokeWidth="0.4" />
    {/* Gloss Highlight on Button */}
    <ellipse cx="10.8" cy="10.5" rx="1.4" ry="0.9" transform="rotate(-30 10.8 10.5)" fill="#FFFFFF" opacity="0.6" />
  </svg>
);

export const UltrasonicSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="us-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <radialGradient id="us-cyl" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#CFD8DC" />
        <stop offset="85%" stopColor="#78909C" />
        <stop offset="100%" stopColor="#455A64" />
      </radialGradient>
      <radialGradient id="us-mesh" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#37474F" />
        <stop offset="70%" stopColor="#212121" />
        <stop offset="100%" stopColor="#101010" />
      </radialGradient>
      <linearGradient id="us-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="us-osc" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
    </defs>
    {/* Pins */}
    <rect x="7.6" y="17" width="1.4" height="4.5" rx="0.3" fill="url(#us-pin)" />
    <rect x="10.3" y="17" width="1.4" height="4.5" rx="0.3" fill="url(#us-pin)" />
    <rect x="13" y="17" width="1.4" height="4.5" rx="0.3" fill="url(#us-pin)" />
    <rect x="15.7" y="17" width="1.4" height="4.5" rx="0.3" fill="url(#us-pin)" />
    {/* PCB */}
    <rect x="1.5" y="6" width="21" height="12" rx="1.5" fill="url(#us-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    <rect x="2.5" y="7" width="19" height="10" rx="1" fill="none" stroke="#64B5F6" strokeWidth="0.4" strokeOpacity="0.5" />
    {/* Corner Mounting Holes */}
    <circle cx="3.2" cy="7.7" r="0.8" fill="#1A237E" stroke="#90CAF9" strokeWidth="0.3" />
    <circle cx="20.8" cy="7.7" r="0.8" fill="#1A237E" stroke="#90CAF9" strokeWidth="0.3" />
    <circle cx="3.2" cy="16.3" r="0.8" fill="#1A237E" stroke="#90CAF9" strokeWidth="0.3" />
    <circle cx="20.8" cy="16.3" r="0.8" fill="#1A237E" stroke="#90CAF9" strokeWidth="0.3" />
    {/* Crystal Oscillator in center */}
    <rect x="11.1" y="9.2" width="1.8" height="4.2" rx="0.7" fill="url(#us-osc)" stroke="#546E7A" strokeWidth="0.3" />
    {/* Pin Pads on PCB */}
    <circle cx="8.3" cy="16.5" r="0.8" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="11" cy="16.5" r="0.8" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="13.7" cy="16.5" r="0.8" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="16.4" cy="16.5" r="0.8" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    {/* Left Transducer (T) */}
    <circle cx="6.5" cy="11.5" r="4.2" fill="url(#us-cyl)" stroke="#455A64" strokeWidth="0.4" />
    <circle cx="6.5" cy="11.5" r="3.3" fill="url(#us-mesh)" />
    <circle cx="6.5" cy="11.5" r="2.2" fill="none" stroke="#546E7A" strokeWidth="0.3" strokeDasharray="0.6 0.6" />
    <circle cx="6.5" cy="11.5" r="0.8" fill="#B0BEC5" stroke="#ECEFF1" strokeWidth="0.2" />
    {/* Right Transducer (R) */}
    <circle cx="17.5" cy="11.5" r="4.2" fill="url(#us-cyl)" stroke="#455A64" strokeWidth="0.4" />
    <circle cx="17.5" cy="11.5" r="3.3" fill="url(#us-mesh)" />
    <circle cx="17.5" cy="11.5" r="2.2" fill="none" stroke="#546E7A" strokeWidth="0.3" strokeDasharray="0.6 0.6" />
    <circle cx="17.5" cy="11.5" r="0.8" fill="#B0BEC5" stroke="#ECEFF1" strokeWidth="0.2" />
  </svg>
);

export const TempSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="dht-body" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#40C4FF" />
        <stop offset="30%" stopColor="#00B0FF" />
        <stop offset="100%" stopColor="#0277BD" />
      </linearGradient>
      <linearGradient id="dht-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <linearGradient id="dht-vent" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#01579B" />
        <stop offset="100%" stopColor="#0288D1" />
      </linearGradient>
    </defs>
    {/* Pins */}
    <rect x="7.3" y="17" width="1.4" height="5" rx="0.3" fill="url(#dht-pin)" />
    <rect x="11.3" y="17" width="1.4" height="5" rx="0.3" fill="url(#dht-pin)" />
    <rect x="15.3" y="17" width="1.4" height="5" rx="0.3" fill="url(#dht-pin)" />
    {/* Main Blue Body */}
    <rect x="4.5" y="2.5" width="15" height="15" rx="2" fill="url(#dht-body)" stroke="#0277BD" strokeWidth="0.5" />
    {/* Top molded notch / hanger tab */}
    <path d="M9.5 2.5V1.8C9.5 1.4 9.9 1 10.3 1h3.4c0.4 0 0.8 0.4 0.8 0.8v0.7" fill="#00B0FF" stroke="#0277BD" strokeWidth="0.4" />
    <circle cx="12" cy="1.9" r="0.5" fill="#01579B" />
    {/* Recessed Grill Area */}
    <rect x="6.5" y="4.5" width="11" height="10" rx="1" fill="#0288D1" fillOpacity="0.4" stroke="#01579B" strokeWidth="0.3" />
    {/* DHT11 Grid Vents (3 rows of 4 slots) */}
    {/* Row 1 */}
    <rect x="7.3" y="5.3" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="9.8" y="5.3" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="12.4" y="5.3" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="14.9" y="5.3" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    {/* Row 2 */}
    <rect x="7.3" y="8.1" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="9.8" y="8.1" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="12.4" y="8.1" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="14.9" y="8.1" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    {/* Row 3 */}
    <rect x="7.3" y="10.9" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="9.8" y="10.9" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="12.4" y="10.9" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    <rect x="14.9" y="10.9" width="1.8" height="1.8" rx="0.3" fill="url(#dht-vent)" stroke="#013b68" strokeWidth="0.2" />
    {/* Bottom label ridge */}
    <rect x="6.5" y="15.2" width="11" height="1.2" rx="0.3" fill="#01579B" fillOpacity="0.3" />
  </svg>
);

export const PressureSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="bmp-pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1B5E20" />
        <stop offset="60%" stopColor="#2E7D32" />
        <stop offset="100%" stopColor="#1B5E20" />
      </linearGradient>
      <linearGradient id="bmp-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="35%" stopColor="#CFD8DC" />
        <stop offset="70%" stopColor="#90A4AE" />
        <stop offset="100%" stopColor="#607D8B" />
      </linearGradient>
      <linearGradient id="bmp-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* Pins extending down */}
    <rect x="5.5" y="17" width="1.4" height="5" rx="0.3" fill="url(#bmp-gold)" />
    <rect x="9.5" y="17" width="1.4" height="5" rx="0.3" fill="url(#bmp-gold)" />
    <rect x="13.5" y="17" width="1.4" height="5" rx="0.3" fill="url(#bmp-gold)" />
    <rect x="17.5" y="17" width="1.4" height="5" rx="0.3" fill="url(#bmp-gold)" />
    {/* PCB Base */}
    <rect x="3.5" y="2.5" width="17" height="16" rx="1.5" fill="url(#bmp-pcb)" stroke="#0D3813" strokeWidth="0.5" />
    {/* Silkscreen outline */}
    <rect x="4.5" y="3.5" width="15" height="14" rx="1" fill="none" stroke="#A5D6A7" strokeWidth="0.3" strokeOpacity="0.6" />
    {/* Mounting hole */}
    <circle cx="6" cy="5" r="1" fill="#0D3813" stroke="#FFB300" strokeWidth="0.3" />
    {/* Gold Traces */}
    <path d="M6 14.5 V10 H8.5 M10 14.5 V11 M14 14.5 V11 M18 14.5 V8 H15.5" stroke="#FFC107" strokeWidth="0.4" strokeOpacity="0.7" fill="none" />
    {/* BMP280 Metal Can IC */}
    <rect x="8.5" y="7.5" width="7" height="5.5" rx="0.6" fill="url(#bmp-metal)" stroke="#455A64" strokeWidth="0.3" />
    {/* Sensor Vent Hole (Characteristic BMP280 vent) */}
    <circle cx="10.2" cy="9" r="0.65" fill="#1A1A1A" stroke="#546E7A" strokeWidth="0.2" />
    <text x="12" y="11.8" fill="#37474F" fontSize="1.8" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">280</text>
    {/* SMT Passives */}
    <rect x="16.5" y="6" width="1.5" height="2.5" rx="0.3" fill="#3E2723" stroke="#90A4AE" strokeWidth="0.3" />
    <rect x="16.5" y="9.5" width="1.5" height="2.5" rx="0.3" fill="#212121" stroke="#90A4AE" strokeWidth="0.3" />
    {/* Gold Through-Hole Pads */}
    <circle cx="6.2" cy="16" r="1.1" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="6.2" cy="16" r="0.5" fill="#1B5E20" />
    <circle cx="10.2" cy="16" r="1.1" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="10.2" cy="16" r="0.5" fill="#1B5E20" />
    <circle cx="14.2" cy="16" r="1.1" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="14.2" cy="16" r="0.5" fill="#1B5E20" />
    <circle cx="18.2" cy="16" r="1.1" fill="#FFB300" stroke="#FFE082" strokeWidth="0.3" />
    <circle cx="18.2" cy="16" r="0.5" fill="#1B5E20" />
  </svg>
);

export const PirSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="pir-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2E7D32" />
        <stop offset="100%" stopColor="#1B5E20" />
      </linearGradient>
      <radialGradient id="pir-dome" cx="40%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="45%" stopColor="#F5F5F5" />
        <stop offset="75%" stopColor="#E0E0E0" />
        <stop offset="100%" stopColor="#BDBDBD" />
      </radialGradient>
      <linearGradient id="pir-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="pir-pot" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFB74D" />
        <stop offset="100%" stopColor="#E65100" />
      </linearGradient>
    </defs>
    {/* Pins */}
    <rect x="8.3" y="17.5" width="1.4" height="4.5" rx="0.3" fill="url(#pir-gold)" />
    <rect x="11.3" y="17.5" width="1.4" height="4.5" rx="0.3" fill="url(#pir-gold)" />
    <rect x="14.3" y="17.5" width="1.4" height="4.5" rx="0.3" fill="url(#pir-gold)" />
    {/* PCB Base */}
    <rect x="2" y="4.5" width="20" height="14" rx="1.5" fill="url(#pir-pcb)" stroke="#0D3813" strokeWidth="0.5" />
    {/* Corner mounting holes */}
    <circle cx="3.5" cy="6" r="0.8" fill="#0D3813" stroke="#81C784" strokeWidth="0.2" />
    <circle cx="20.5" cy="6" r="0.8" fill="#0D3813" stroke="#81C784" strokeWidth="0.2" />
    {/* Two Adjustment Pots on Left */}
    <rect x="3" y="8" width="2.6" height="2.6" rx="0.4" fill="url(#pir-pot)" stroke="#BF360C" strokeWidth="0.3" />
    <circle cx="4.3" cy="9.3" r="0.9" fill="#CFD8DC" />
    <path d="M3.7 9.3h1.2M4.3 8.7v1.2" stroke="#546E7A" strokeWidth="0.3" />
    <rect x="3" y="12" width="2.6" height="2.6" rx="0.4" fill="url(#pir-pot)" stroke="#BF360C" strokeWidth="0.3" />
    <circle cx="4.3" cy="13.3" r="0.9" fill="#CFD8DC" />
    <path d="M3.7 13.3h1.2M4.3 12.7v1.2" stroke="#546E7A" strokeWidth="0.3" />
    {/* Jumper pins on Right */}
    <rect x="18.5" y="8" width="2.2" height="3.5" rx="0.4" fill="#212121" />
    <rect x="18.8" y="8.5" width="1.6" height="1.8" rx="0.3" fill="#FFC107" />
    {/* Fresnel Dome Lens */}
    <circle cx="12.5" cy="11.5" r="5.8" fill="url(#pir-dome)" stroke="#9E9E9E" strokeWidth="0.4" />
    {/* Fresnel Rings / Facets */}
    <circle cx="12.5" cy="11.5" r="4.3" fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.7" strokeDasharray="1.5 0.8" />
    <circle cx="12.5" cy="11.5" r="2.8" fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.8" strokeDasharray="1.2 0.7" />
    <circle cx="12.5" cy="11.5" r="1.3" fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.9" />
    {/* Radial facet lines */}
    <path d="M12.5 5.7v11.6M6.7 11.5h11.6M8.4 7.4l8.2 8.2M8.4 15.6l8.2-8.2" stroke="#B0BEC5" strokeWidth="0.3" strokeOpacity="0.5" />
  </svg>
);

export const ServoIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="srv-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#29B6F6" />
        <stop offset="50%" stopColor="#0288D1" />
        <stop offset="100%" stopColor="#01579B" />
      </linearGradient>
      <linearGradient id="srv-horn" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#CFD8DC" />
      </linearGradient>
      <linearGradient id="srv-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 3-Wire Servo Cable at bottom: Brown, Red, Orange */}
    <path d="M5 18v3.5" stroke="#5D4037" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M6.5 18v3.5" stroke="#E53935" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M8 18v3.5" stroke="#FB8C00" strokeWidth="1.2" strokeLinecap="round" />
    {/* 3-Pin Black Connector Housing */}
    <rect x="4.2" y="20.5" width="4.6" height="2" rx="0.4" fill="#212121" stroke="#424242" strokeWidth="0.3" />
    {/* Side Mounting Flanges / Ears */}
    <rect x="1.5" y="10" width="21" height="3" rx="0.5" fill="#0277BD" />
    <circle cx="2.8" cy="11.5" r="0.9" fill="#E0E0E0" stroke="url(#srv-brass)" strokeWidth="0.4" />
    <circle cx="21.2" cy="11.5" r="0.9" fill="#E0E0E0" stroke="url(#srv-brass)" strokeWidth="0.4" />
    {/* Main Translucent Blue SG90 Case */}
    <rect x="4.5" y="7.5" width="15" height="11" rx="1.5" fill="url(#srv-body)" stroke="#01579B" strokeWidth="0.5" />
    {/* Tower Gear Housing Step */}
    <rect x="9" y="5.5" width="7" height="2.5" rx="0.8" fill="#0288D1" stroke="#01579B" strokeWidth="0.4" />
    {/* SG90 Label Tag */}
    <rect x="6.5" y="13.2" width="11" height="3.8" rx="0.5" fill="#FFEB3B" />
    <text x="12" y="16" fontFamily="sans-serif" fontSize="2.4" fontWeight="bold" fill="#0D47A1" textAnchor="middle">SG90</text>
    {/* Spline Output Shaft Gear */}
    <circle cx="12.5" cy="4.8" r="2.2" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="0.4" />
    {/* Nylon White Servo Horn Arm */}
    <path d="M6.5 4.8a2.5 2.5 0 0 1 12 0 2.5 2.5 0 0 1-12 0z" fill="url(#srv-horn)" stroke="#90A4AE" strokeWidth="0.3" />
    {/* Horn Linkage Holes */}
    <circle cx="8" cy="4.8" r="0.5" fill="#78909C" />
    <circle cx="17" cy="4.8" r="0.5" fill="#78909C" />
    {/* Center Brass Screw */}
    <circle cx="12.5" cy="4.8" r="1.1" fill="url(#srv-brass)" stroke="#C79100" strokeWidth="0.3" />
    <path d="M11.8 4.8h1.4M12.5 4.1v1.4" stroke="#5D4037" strokeWidth="0.4" strokeLinecap="round" />
  </svg>
);

export const LcdIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="lcd-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1565C0" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="lcd-screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#81C784" />
        <stop offset="30%" stopColor="#A5D6A7" />
        <stop offset="100%" stopColor="#66BB6A" />
      </linearGradient>
      <linearGradient id="lcd-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 4 I2C Pins at Bottom (GND, VCC, SDA, SCL) */}
    <rect x="8" y="20.5" width="1.2" height="2.5" rx="0.3" fill="url(#lcd-pin)" />
    <rect x="10.5" y="20.5" width="1.2" height="2.5" rx="0.3" fill="url(#lcd-pin)" />
    <rect x="13" y="20.5" width="1.2" height="2.5" rx="0.3" fill="url(#lcd-pin)" />
    <rect x="15.5" y="20.5" width="1.2" height="2.5" rx="0.3" fill="url(#lcd-pin)" />
    {/* Blue PCB Substrate */}
    <rect x="1.5" y="3.5" width="21" height="17.5" rx="1.5" fill="url(#lcd-pcb)" stroke="#0A3880" strokeWidth="0.5" />
    {/* 4 Corner Mounting Holes with Gold Pad Rings */}
    <circle cx="3" cy="5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="21" cy="5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="3" cy="19.5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="21" cy="19.5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    {/* 16-Pin Header Strip at Top */}
    <rect x="4" y="4" width="16" height="1.2" fill="#212121" />
    {Array.from({ length: 16 }).map((_, i) => (
      <circle key={i} cx={4.5 + i} cy={4.6} r="0.3" fill="#FFB300" />
    ))}
    {/* Black Metal Display Bezel Frame with Stamped Tabs */}
    <rect x="3" y="6.5" width="18" height="12" rx="1" fill="#212121" stroke="#424242" strokeWidth="0.4" />
    <rect x="3.5" y="7" width="17" height="11" rx="0.6" fill="#1b1b1b" />
    {/* Yellow-Green STN LCD Screen Glass */}
    <rect x="4.2" y="7.6" width="15.6" height="9.8" rx="0.4" fill="url(#lcd-screen)" stroke="#388E3C" strokeWidth="0.3" />
    {/* 16x2 Character Matrix Grid (2 rows of 8 visible dot matrix blocks) */}
    <g fill="#1B5E20" opacity="0.65">
      {/* Row 1 characters */}
      <rect x="5" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="6.8" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="8.6" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="10.4" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="12.2" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="14" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="15.8" y="8.8" width="1.2" height="2.8" rx="0.2" />
      <rect x="17.6" y="8.8" width="1.2" height="2.8" rx="0.2" />
      {/* Row 2 characters */}
      <rect x="5" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="6.8" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="8.6" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="10.4" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="12.2" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="14" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="15.8" y="12.6" width="1.2" height="2.8" rx="0.2" />
      <rect x="17.6" y="12.6" width="1.2" height="2.8" rx="0.2" />
    </g>
    {/* Glass Specular Reflection Highlight */}
    <path d="M4.5 8h15l-3 4H4.5z" fill="#FFFFFF" opacity="0.18" />
  </svg>
);

export const PotentiometerIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="pot-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="50%" stopColor="#1565C0" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <radialGradient id="pot-knob" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#EEEEEE" />
        <stop offset="90%" stopColor="#BDBDBD" />
        <stop offset="100%" stopColor="#9E9E9E" />
      </radialGradient>
      <linearGradient id="pot-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
    </defs>
    {/* 3 Terminal Pins at Bottom */}
    <rect x="6.3" y="16.5" width="1.4" height="5.5" rx="0.3" fill="url(#pot-pin)" />
    <rect x="11.3" y="16.5" width="1.4" height="5.5" rx="0.3" fill="url(#pot-pin)" />
    <rect x="16.3" y="16.5" width="1.4" height="5.5" rx="0.3" fill="url(#pot-pin)" />
    {/* Blue Rectangular Body */}
    <rect x="4" y="4" width="16" height="13" rx="1.8" fill="url(#pot-body)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Bevel highlights on body */}
    <rect x="4.8" y="4.8" width="14.4" height="11.4" rx="1.2" fill="none" stroke="#42A5F5" strokeWidth="0.4" strokeOpacity="0.6" />
    {/* Graduation dots around knob */}
    <circle cx="8" cy="7" r="0.4" fill="#90CAF9" />
    <circle cx="12" cy="5.4" r="0.4" fill="#90CAF9" />
    <circle cx="16" cy="7" r="0.4" fill="#90CAF9" />
    <circle cx="7.2" cy="11" r="0.4" fill="#90CAF9" />
    <circle cx="16.8" cy="11" r="0.4" fill="#90CAF9" />
    {/* Rotary Knob Well / Ring */}
    <circle cx="12" cy="10.5" r="4.8" fill="#0D47A1" stroke="#0A3880" strokeWidth="0.3" />
    {/* White / Silver Rotary Dial Knob */}
    <circle cx="12" cy="10.5" r="4.2" fill="url(#pot-knob)" stroke="#757575" strokeWidth="0.3" />
    {/* Screwdriver Slot / Pointer */}
    <circle cx="12" cy="10.5" r="2.5" fill="#E0E0E0" stroke="#BDBDBD" strokeWidth="0.2" />
    <path d="M10 10.5h4M12 8.5v4" stroke="#424242" strokeWidth="0.9" strokeLinecap="round" />
    {/* Pointer indicator notch */}
    <path d="M12 6.8v1.2" stroke="#D32F2F" strokeWidth="0.8" strokeLinecap="round" />
  </svg>
);

export const BuzzerIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <radialGradient id="buz-body" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#424242" />
        <stop offset="40%" stopColor="#2e2e2e" />
        <stop offset="85%" stopColor="#1a1a1a" />
        <stop offset="100%" stopColor="#0d0d0d" />
      </radialGradient>
      <radialGradient id="buz-cavity" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0a0a0a" />
        <stop offset="70%" stopColor="#171717" />
        <stop offset="100%" stopColor="#262626" />
      </radialGradient>
      <linearGradient id="buz-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="buz-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
    </defs>
    {/* 2 Solder Lead Pins at bottom */}
    <rect x="8.5" y="17.5" width="1.4" height="4.5" rx="0.3" fill="url(#buz-pin)" />
    <rect x="14" y="17.5" width="1.4" height="4.5" rx="0.3" fill="url(#buz-pin)" />
    {/* Main Cylindrical Matte Black Body */}
    <circle cx="12" cy="11.5" r="9" fill="url(#buz-body)" stroke="#111111" strokeWidth="0.5" />
    {/* Outer Chamfer Rim */}
    <circle cx="12" cy="11.5" r="7.8" fill="none" stroke="#616161" strokeWidth="0.5" strokeOpacity="0.4" />
    {/* Center Acoustic Sound Hole */}
    <circle cx="12" cy="11.5" r="3.2" fill="url(#buz-cavity)" stroke="#0d0d0d" strokeWidth="0.4" />
    {/* Piezo Ceramic Brass Diaphragm Visible Inside Hole */}
    <circle cx="12" cy="11.5" r="1.8" fill="url(#buz-brass)" stroke="#C79100" strokeWidth="0.2" />
    <circle cx="12" cy="11.5" r="0.8" fill="#424242" opacity="0.6" />
    {/* Polarity Silkscreen Plus (+) Mark */}
    <path d="M6 7.5h2M7 6.5v2" stroke="#E0E0E0" strokeWidth="0.7" strokeLinecap="round" />
    {/* Subtle Surface Gloss Arc */}
    <path d="M7 6.5A7 7 0 0 1 17 6.5" fill="none" stroke="#FFFFFF" strokeWidth="0.6" strokeLinecap="round" strokeOpacity="0.25" />
  </svg>
);

export const RgbLedIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="rgb-lead" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <radialGradient id="rgb-dome" cx="38%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="30%" stopColor="#ECEFF1" stopOpacity="0.8" />
        <stop offset="70%" stopColor="#B0BEC5" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#78909C" stopOpacity="0.5" />
      </radialGradient>
      <linearGradient id="rgb-flange" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
    </defs>
    {/* 4 Leads: Red (left), Common Cathode (longest), Green, Blue (right) */}
    <rect x="7.5" y="14" width="1.1" height="7.5" rx="0.3" fill="url(#rgb-lead)" />
    <rect x="10.2" y="14" width="1.1" height="9" rx="0.3" fill="url(#rgb-lead)" />
    <rect x="12.8" y="14" width="1.1" height="8.2" rx="0.3" fill="url(#rgb-lead)" />
    <rect x="15.4" y="14" width="1.1" height="7.5" rx="0.3" fill="url(#rgb-lead)" />
    {/* Bottom Flange Rim with Flat Notch */}
    <path d="M6 13.8c0-.5.4-.8.8-.8h10.4c.5 0 .8.3.8.8v1.2H6V13.8z" fill="url(#rgb-flange)" />
    {/* Internal Leadframe Structure & 3 LED Micro-dies */}
    <g opacity="0.85">
      {/* Posts */}
      <path d="M8 13.5v-4l1.2-1.5M10.8 13.5v-5M13.3 13.5v-4.5M16 13.5v-4" stroke="#90A4AE" strokeWidth="0.5" strokeLinecap="round" fill="none" />
      {/* Red Die */}
      <circle cx="9.2" cy="8.2" r="1" fill="#FF1744" />
      <circle cx="9.2" cy="8.2" r="1.5" fill="#FF5252" opacity="0.35" />
      {/* Green Die */}
      <circle cx="12" cy="7.2" r="1" fill="#00E676" />
      <circle cx="12" cy="7.2" r="1.5" fill="#69F0AE" opacity="0.35" />
      {/* Blue Die */}
      <circle cx="14.8" cy="8.2" r="1" fill="#2979FF" />
      <circle cx="14.8" cy="8.2" r="1.5" fill="#448AFF" opacity="0.35" />
    </g>
    {/* Translucent Frosted Glass Dome */}
    <path d="M6.5 13.8V7.5a5.5 5.5 0 0 1 11 0v6.3a0.5 0.5 0 0 1-.5.5h-10a0.5 0.5 0 0 1-.5-.5z" fill="url(#rgb-dome)" stroke="#B0BEC5" strokeWidth="0.4" />
    {/* Specular Curved Highlight */}
    <path d="M8.2 4.2A4.2 4.2 0 0 1 12 2.8c1 0 1.8.3 2.5.8-.7-.5-1.5-.7-2.5-.7a4 4 0 0 0-3.8 1.3z" fill="#FFFFFF" opacity="0.85" />
    <ellipse cx="8.5" cy="6.5" rx="0.9" ry="1.8" transform="rotate(-25 8.5 6.5)" fill="#FFFFFF" opacity="0.5" />
  </svg>
);

export const PhotoresistorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="ldr-disc" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFA726" />
        <stop offset="60%" stopColor="#F57C00" />
        <stop offset="100%" stopColor="#E65100" />
      </linearGradient>
      <linearGradient id="ldr-lead" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <radialGradient id="ldr-ceramic" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#FFF3E0" />
        <stop offset="85%" stopColor="#FFE0B2" />
        <stop offset="100%" stopColor="#FFCC80" />
      </radialGradient>
    </defs>
    {/* Wire leads extending down */}
    <path d="M9.5 15.5V22.5" stroke="url(#ldr-lead)" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M14.5 15.5V22.5" stroke="url(#ldr-lead)" strokeWidth="1.4" strokeLinecap="round" />
    {/* Solder joints under disc */}
    <circle cx="9.5" cy="15.8" r="0.9" fill="#90A4AE" />
    <circle cx="14.5" cy="15.8" r="0.9" fill="#90A4AE" />
    {/* Ceramic Base Disc */}
    <circle cx="12" cy="9.5" r="7.2" fill="url(#ldr-ceramic)" stroke="#BCAAA4" strokeWidth="0.5" />
    {/* Active Photosensitive Area */}
    <circle cx="12" cy="9.5" r="6.2" fill="url(#ldr-disc)" stroke="#BF360C" strokeWidth="0.3" />
    {/* Wavy Interdigitated Electrodes (Silver CdS serpentines) */}
    <path
      d="M7.8 8h3.2a1 1 0 0 1 1 1v0a1 1 0 0 1-1 1H8a1 1 0 0 0-1 1v0a1 1 0 0 0 1 1h4a1 1 0 0 1 1 1v0a1 1 0 0 1-1 1H9
         M16.2 11h-3.2a1 1 0 0 1-1-1v0a1 1 0 0 1 1-1H16a1 1 0 0 0 1-1v0a1 1 0 0 0-1-1h-4a1 1 0 0 1-1-1v0a1 1 0 0 1 1-1h2"
      fill="none"
      stroke="#ECEFF1"
      strokeWidth="0.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Glossy Clear Epoxy Reflection */}
    <path
      d="M8 5.8a5.5 5.5 0 0 1 7.2 0.5c-1.5 0.8-3.8 0.8-6.2-0.2"
      fill="#FFFFFF"
      fillOpacity="0.45"
    />
  </svg>
);

export const RelayIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="rly-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="rly-cube" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0288D1" />
        <stop offset="25%" stopColor="#0277BD" />
        <stop offset="100%" stopColor="#01579B" />
      </linearGradient>
      <linearGradient id="rly-term" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#43A047" />
        <stop offset="100%" stopColor="#2E7D32" />
      </linearGradient>
      <linearGradient id="rly-screw" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <linearGradient id="rly-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 3 Control Header Pins at Bottom (VCC, GND, IN) */}
    <rect x="3.5" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#rly-pin)" />
    <rect x="6" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#rly-pin)" />
    <rect x="8.5" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#rly-pin)" />
    {/* Blue PCB Breakout Substrate */}
    <rect x="1.5" y="2.5" width="21" height="17.5" rx="1.5" fill="url(#rly-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="3" cy="4" r="0.7" fill="#0A3880" stroke="#64B5F6" strokeWidth="0.3" />
    <circle cx="3" cy="18.5" r="0.7" fill="#0A3880" stroke="#64B5F6" strokeWidth="0.3" />
    {/* Songle 5V Blue Relay Cube */}
    <rect x="2.5" y="5.5" width="12" height="11.5" rx="1" fill="url(#rly-cube)" stroke="#01426A" strokeWidth="0.4" />
    {/* Relay Cube Top Chamfer Highlight */}
    <rect x="3" y="6" width="11" height="1.2" rx="0.3" fill="#29B6F6" opacity="0.6" />
    {/* Silkscreen Relay Stamp Text */}
    <text x="8.5" y="9.8" fontFamily="sans-serif" fontSize="2" fontWeight="bold" fill="#FFFFFF" textAnchor="middle" opacity="0.9">SONGLE</text>
    <text x="8.5" y="12.2" fontFamily="sans-serif" fontSize="1.4" fill="#B3E5FC" textAnchor="middle">5VDC</text>
    <path d="M4.5 14h8" stroke="#81D4FA" strokeWidth="0.3" strokeDasharray="0.8 0.5" />
    <text x="8.5" y="15.5" fontFamily="sans-serif" fontSize="1.2" fill="#E1F5FE" textAnchor="middle">10A 250VAC</text>
    {/* Green Screw Terminal Block on Right (NO, COM, NC) */}
    <rect x="16" y="4" width="6" height="14.5" rx="1" fill="url(#rly-term)" stroke="#1B5E20" strokeWidth="0.4" />
    {/* Terminal 1 (NO) */}
    <rect x="16.5" y="4.8" width="5" height="3.8" rx="0.5" fill="#2E7D32" />
    <circle cx="19" cy="6.7" r="1.3" fill="url(#rly-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M17.9 6.7h2.2" stroke="#37474F" strokeWidth="0.4" />
    {/* Terminal 2 (COM) */}
    <rect x="16.5" y="9.3" width="5" height="3.8" rx="0.5" fill="#2E7D32" />
    <circle cx="19" cy="11.2" r="1.3" fill="url(#rly-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M17.9 11.2h2.2" stroke="#37474F" strokeWidth="0.4" />
    {/* Terminal 3 (NC) */}
    <rect x="16.5" y="13.8" width="5" height="3.8" rx="0.5" fill="#2E7D32" />
    <circle cx="19" cy="15.7" r="1.3" fill="url(#rly-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M17.9 15.7h2.2" stroke="#37474F" strokeWidth="0.4" />
    {/* Status LEDs on PCB */}
    <rect x="11.5" y="18" width="1" height="0.6" rx="0.2" fill="#FF1744" />
    <rect x="13.5" y="18" width="1" height="0.6" rx="0.2" fill="#00E676" />
  </svg>
);

export const TwoChannelRelayIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 32 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="rly2-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C62828" />
        <stop offset="50%" stopColor="#B71C1C" />
        <stop offset="100%" stopColor="#8E0000" />
      </linearGradient>
      <linearGradient id="rly2-cube" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0288D1" />
        <stop offset="30%" stopColor="#0277BD" />
        <stop offset="100%" stopColor="#01579B" />
      </linearGradient>
      <linearGradient id="rly2-term" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#43A047" />
        <stop offset="100%" stopColor="#2E7D32" />
      </linearGradient>
      <linearGradient id="rly2-screw" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <linearGradient id="rly2-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 4 Control Pins at Bottom (VCC, GND, IN1, IN2) */}
    <rect x="21" y="20.5" width="1.2" height="3" rx="0.3" fill="url(#rly2-pin)" />
    <rect x="23.5" y="20.5" width="1.2" height="3" rx="0.3" fill="url(#rly2-pin)" />
    <rect x="26" y="20.5" width="1.2" height="3" rx="0.3" fill="url(#rly2-pin)" />
    <rect x="28.5" y="20.5" width="1.2" height="3" rx="0.3" fill="url(#rly2-pin)" />
    {/* Red Double Relay PCB Base */}
    <rect x="1" y="2" width="30" height="19.5" rx="1.5" fill="url(#rly2-pcb)" stroke="#5f0909" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="2.5" cy="3.5" r="0.8" fill="#5f0909" stroke="#E57373" strokeWidth="0.3" />
    <circle cx="2.5" cy="20" r="0.8" fill="#5f0909" stroke="#E57373" strokeWidth="0.3" />
    {/* Relay 1 Screw Terminals at Top (3 screw ports) */}
    <rect x="4" y="0.5" width="10" height="4.5" rx="0.8" fill="url(#rly2-term)" stroke="#1B5E20" strokeWidth="0.3" />
    <circle cx="5.6" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M4.8 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    <circle cx="9" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M8.2 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    <circle cx="12.4" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M11.6 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    {/* Relay 2 Screw Terminals at Top (3 screw ports) */}
    <rect x="18" y="0.5" width="10" height="4.5" rx="0.8" fill="url(#rly2-term)" stroke="#1B5E20" strokeWidth="0.3" />
    <circle cx="19.6" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M18.8 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    <circle cx="23" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M22.2 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    <circle cx="26.4" cy="2.8" r="1.1" fill="url(#rly2-screw)" stroke="#546E7A" strokeWidth="0.2" />
    <path d="M25.6 2.8h1.6" stroke="#37474F" strokeWidth="0.4" />
    {/* Blue Songle Relay Cube 1 */}
    <rect x="3" y="6" width="12" height="14" rx="1" fill="url(#rly2-cube)" stroke="#01426A" strokeWidth="0.4" />
    <rect x="3.5" y="6.4" width="11" height="1" rx="0.2" fill="#29B6F6" opacity="0.6" />
    <text x="9" y="10" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">SONGLE</text>
    <text x="9" y="12.5" fontFamily="sans-serif" fontSize="1.4" fill="#B3E5FC" textAnchor="middle">5VDC</text>
    <text x="9" y="15" fontFamily="sans-serif" fontSize="1.2" fill="#E1F5FE" textAnchor="middle">10A 250V</text>
    {/* Blue Songle Relay Cube 2 */}
    <rect x="17" y="6" width="12" height="14" rx="1" fill="url(#rly2-cube)" stroke="#01426A" strokeWidth="0.4" />
    <rect x="17.5" y="6.4" width="11" height="1" rx="0.2" fill="#29B6F6" opacity="0.6" />
    <text x="23" y="10" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">SONGLE</text>
    <text x="23" y="12.5" fontFamily="sans-serif" fontSize="1.4" fill="#B3E5FC" textAnchor="middle">5VDC</text>
    <text x="23" y="15" fontFamily="sans-serif" fontSize="1.2" fill="#E1F5FE" textAnchor="middle">10A 250V</text>
    {/* Dual Optocouplers & Status Indicator LEDs */}
    <rect x="14.5" y="21" width="1" height="0.6" rx="0.2" fill="#00E676" />
    <rect x="16.5" y="21" width="1" height="0.6" rx="0.2" fill="#00E676" />
  </svg>
);

export const JoystickIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="joy-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2c3437" />
        <stop offset="50%" stopColor="#1e2224" />
        <stop offset="100%" stopColor="#121516" />
      </linearGradient>
      <radialGradient id="joy-cap" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#616161" />
        <stop offset="50%" stopColor="#303030" />
        <stop offset="90%" stopColor="#1a1a1a" />
        <stop offset="100%" stopColor="#0d0d0d" />
      </radialGradient>
      <radialGradient id="joy-inner" cx="45%" cy="45%" r="55%">
        <stop offset="0%" stopColor="#424242" />
        <stop offset="70%" stopColor="#212121" />
        <stop offset="100%" stopColor="#121212" />
      </radialGradient>
      <linearGradient id="joy-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 5 Gold Pins at Bottom */}
    <rect x="5.8" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#joy-pin)" />
    <rect x="8.6" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#joy-pin)" />
    <rect x="11.4" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#joy-pin)" />
    <rect x="14.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#joy-pin)" />
    <rect x="17" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#joy-pin)" />
    {/* PCB Base (Dark Matte with Red Accents) */}
    <rect x="2.5" y="2" width="19" height="16.5" rx="1.8" fill="url(#joy-pcb)" stroke="#D32F2F" strokeWidth="0.6" />
    {/* Mounting Holes */}
    <circle cx="4.2" cy="3.8" r="0.9" fill="#121516" stroke="#9E9E9E" strokeWidth="0.2" />
    <circle cx="19.8" cy="3.8" r="0.9" fill="#121516" stroke="#9E9E9E" strokeWidth="0.2" />
    {/* Gimbal potentiometers visible on side/top */}
    <rect x="3.5" y="7.5" width="1.8" height="4.5" rx="0.4" fill="#388E3C" stroke="#1B5E20" strokeWidth="0.2" />
    <rect x="10.2" y="2.5" width="4.5" height="1.8" rx="0.4" fill="#388E3C" stroke="#1B5E20" strokeWidth="0.2" />
    {/* Metal Gimbal Plate under stick */}
    <rect x="7" y="5" width="10" height="9.5" rx="1" fill="#78909C" stroke="#546E7A" strokeWidth="0.3" />
    {/* Joystick Thumbstick Cap Outer Rim */}
    <circle cx="12" cy="9.8" r="5.8" fill="url(#joy-cap)" stroke="#1a1a1a" strokeWidth="0.4" />
    {/* Grip textured concentric ring */}
    <circle cx="12" cy="9.8" r="4.8" fill="none" stroke="#424242" strokeWidth="0.5" strokeDasharray="1.2 0.8" />
    {/* Concave center cup */}
    <circle cx="12" cy="9.8" r="3.8" fill="url(#joy-inner)" stroke="#262626" strokeWidth="0.3" />
    {/* Center subtle rubber nub */}
    <circle cx="12" cy="9.8" r="1.5" fill="#303030" />
    {/* Subtle gloss highlight */}
    <path d="M9.8 7.2a4 4 0 0 1 3.5-0.6" fill="none" stroke="#FFFFFF" strokeWidth="0.6" strokeLinecap="round" strokeOpacity="0.35" />
    {/* Pin Pads */}
    <circle cx="6.4" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="9.2" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="12" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="14.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="17.6" cy="17" r="0.7" fill="#FFB300" />
  </svg>
);

export const BreadboardIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="bb-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#F5F5F5" />
        <stop offset="100%" stopColor="#E0E0E0" />
      </linearGradient>
    </defs>
    {/* Breadboard Molded Body with Side Interlocking Tabs */}
    <rect x="2" y="2" width="20" height="20" rx="1.5" fill="url(#bb-body)" stroke="#BDBDBD" strokeWidth="0.5" />
    <rect x="1.2" y="10" width="1" height="4" rx="0.3" fill="#EEEEEE" stroke="#BDBDBD" strokeWidth="0.3" />
    <rect x="21.8" y="10" width="1" height="4" rx="0.3" fill="#EEEEEE" stroke="#BDBDBD" strokeWidth="0.3" />
    {/* Red Power Rail Line (+) at top and bottom */}
    <line x1="3.5" y1="4.5" x2="20.5" y2="4.5" stroke="#E53935" strokeWidth="0.6" strokeLinecap="round" />
    <line x1="3.5" y1="19.5" x2="20.5" y2="19.5" stroke="#E53935" strokeWidth="0.6" strokeLinecap="round" />
    {/* Blue Ground Rail Line (-) at top and bottom */}
    <line x1="3.5" y1="6" x2="20.5" y2="6" stroke="#1E88E5" strokeWidth="0.6" strokeLinecap="round" />
    <line x1="3.5" y1="18" x2="20.5" y2="18" stroke="#1E88E5" strokeWidth="0.6" strokeLinecap="round" />
    {/* Center IC Gutter Trough */}
    <rect x="3" y="11.2" width="18" height="1.6" fill="#D6D6D6" stroke="#BDBDBD" strokeWidth="0.2" />
    {/* Pin Holes Grid with Recessed Shadows */}
    <g fill="#424242">
      {/* Top Section Pin Columns */}
      <circle cx="5" cy="8" r="0.6" /><circle cx="7.8" cy="8" r="0.6" /><circle cx="10.6" cy="8" r="0.6" /><circle cx="13.4" cy="8" r="0.6" /><circle cx="16.2" cy="8" r="0.6" /><circle cx="19" cy="8" r="0.6" />
      <circle cx="5" cy="9.8" r="0.6" /><circle cx="7.8" cy="9.8" r="0.6" /><circle cx="10.6" cy="9.8" r="0.6" /><circle cx="13.4" cy="9.8" r="0.6" /><circle cx="16.2" cy="9.8" r="0.6" /><circle cx="19" cy="9.8" r="0.6" />
      {/* Bottom Section Pin Columns */}
      <circle cx="5" cy="14.2" r="0.6" /><circle cx="7.8" cy="14.2" r="0.6" /><circle cx="10.6" cy="14.2" r="0.6" /><circle cx="13.4" cy="14.2" r="0.6" /><circle cx="16.2" cy="14.2" r="0.6" /><circle cx="19" cy="14.2" r="0.6" />
      <circle cx="5" cy="16" r="0.6" /><circle cx="7.8" cy="16" r="0.6" /><circle cx="10.6" cy="16" r="0.6" /><circle cx="13.4" cy="16" r="0.6" /><circle cx="16.2" cy="16" r="0.6" /><circle cx="19" cy="16" r="0.6" />
    </g>
  </svg>
);

export const PowerSupplyIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="ps-chassis" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#37474F" />
        <stop offset="60%" stopColor="#263238" />
        <stop offset="100%" stopColor="#1a2226" />
      </linearGradient>
      <radialGradient id="ps-redpost" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FF5252" />
        <stop offset="60%" stopColor="#D50000" />
        <stop offset="100%" stopColor="#880E4F" />
      </radialGradient>
      <radialGradient id="ps-blkpost" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#616161" />
        <stop offset="60%" stopColor="#212121" />
        <stop offset="100%" stopColor="#0d0d0d" />
      </radialGradient>
    </defs>
    {/* Heavy-Duty Metal Instrument Chassis */}
    <rect x="2" y="3" width="20" height="18" rx="2" fill="url(#ps-chassis)" stroke="#1a2226" strokeWidth="0.6" />
    {/* Bevel highlight */}
    <rect x="3" y="4" width="18" height="16" rx="1.5" fill="none" stroke="#546E7A" strokeWidth="0.4" strokeOpacity="0.5" />
    {/* Digital 7-Segment LED Meter Screen */}
    <rect x="4.5" y="5.5" width="15" height="6.5" rx="1" fill="#0d0d0d" stroke="#37474F" strokeWidth="0.4" />
    {/* Glowing Red Digital Readout: "5.00V" */}
    <text x="12" y="10.5" fontFamily="monospace" fontSize="4.2" fontWeight="bold" fill="#00E5FF" textAnchor="middle" letterSpacing="0.4">5.0V</text>
    {/* Status Indicator LED */}
    <circle cx="6" cy="15.5" r="0.9" fill="#00E676" stroke="#69F0AE" strokeWidth="0.3" />
    {/* Positive Binding Post (+ VCC Red Knurled Terminal) */}
    <circle cx="10.8" cy="15.5" r="2.2" fill="url(#ps-redpost)" stroke="#5f0909" strokeWidth="0.3" />
    <circle cx="10.8" cy="15.5" r="0.9" fill="#FFE082" stroke="#FF8F00" strokeWidth="0.2" />
    <path d="M10.8 14.2v2.6M9.5 15.5h2.6" stroke="#FFFFFF" strokeWidth="0.4" strokeLinecap="round" />
    {/* Negative Binding Post (- GND Black Knurled Terminal) */}
    <circle cx="16.5" cy="15.5" r="2.2" fill="url(#ps-blkpost)" stroke="#0d0d0d" strokeWidth="0.3" />
    <circle cx="16.5" cy="15.5" r="0.9" fill="#CFD8DC" stroke="#78909C" strokeWidth="0.2" />
    <path d="M15.5 15.5h2" stroke="#FFFFFF" strokeWidth="0.4" strokeLinecap="round" />
  </svg>
);

export const DcMotorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="dcm-steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#90A4AE" />
        <stop offset="25%" stopColor="#ECEFF1" />
        <stop offset="60%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <linearGradient id="dcm-shaft" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#78909C" />
        <stop offset="50%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#546E7A" />
      </linearGradient>
      <linearGradient id="dcm-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* Steel Output Motor Shaft at Top with Flat Notch */}
    <rect x="11.2" y="1" width="1.6" height="5" rx="0.3" fill="url(#dcm-shaft)" stroke="#546E7A" strokeWidth="0.3" />
    {/* Front Bearing Boss Collar */}
    <rect x="9.5" y="5.2" width="5" height="1.8" rx="0.5" fill="url(#dcm-brass)" stroke="#C79100" strokeWidth="0.3" />
    {/* Cylindrical Zinc-Plated Stamped Steel Can (Round body with flattened sides) */}
    <rect x="5.5" y="6.8" width="13" height="13.2" rx="3.5" fill="url(#dcm-steel)" stroke="#546E7A" strokeWidth="0.5" />
    {/* Flat Side Cutout Indent Lines */}
    <line x1="8" y1="7.2" x2="8" y2="19.5" stroke="#90A4AE" strokeWidth="0.4" strokeDasharray="1.5 1" />
    <line x1="16" y1="7.2" x2="16" y2="19.5" stroke="#90A4AE" strokeWidth="0.4" strokeDasharray="1.5 1" />
    {/* Rear End-Cap Step Plate */}
    <rect x="7" y="19.5" width="10" height="2" rx="0.6" fill="#424242" stroke="#212121" strokeWidth="0.3" />
    {/* Brass Solder Lug Terminals (+ & -) */}
    <rect x="7.8" y="21" width="1.6" height="2.2" rx="0.3" fill="url(#dcm-brass)" />
    <circle cx="8.6" cy="22.2" r="0.4" fill="#3E2723" />
    <rect x="14.6" y="21" width="1.6" height="2.2" rx="0.3" fill="url(#dcm-brass)" />
    <circle cx="15.4" cy="22.2" r="0.4" fill="#3E2723" />
    {/* Red dot near positive terminal */}
    <circle cx="8.6" cy="18.5" r="0.6" fill="#FF1744" />
  </svg>
);

export const MotorDriverIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="md-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C62828" />
        <stop offset="100%" stopColor="#8E0000" />
      </linearGradient>
      <linearGradient id="md-heat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#424242" />
        <stop offset="50%" stopColor="#212121" />
        <stop offset="100%" stopColor="#121212" />
      </linearGradient>
      <linearGradient id="md-term" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="md-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* Red PCB Substrate */}
    <rect x="2" y="2" width="20" height="20" rx="1.5" fill="url(#md-pcb)" stroke="#5f0909" strokeWidth="0.5" />
    {/* Corner Mounting Holes */}
    <circle cx="3.8" cy="3.8" r="0.8" fill="#5f0909" stroke="#E57373" strokeWidth="0.3" />
    <circle cx="20.2" cy="3.8" r="0.8" fill="#5f0909" stroke="#E57373" strokeWidth="0.3" />
    <circle cx="3.8" cy="20.2" r="0.8" fill="#5f0909" stroke="#E57373" strokeWidth="0.3" />
    {/* Blue Power Screw Terminal at Bottom */}
    <rect x="5.5" y="16.5" width="8" height="4.5" rx="0.8" fill="url(#md-term)" stroke="#0A3880" strokeWidth="0.3" />
    <circle cx="7.2" cy="18.5" r="0.9" fill="#CFD8DC" /><path d="M6.5 18.5h1.4" stroke="#424242" strokeWidth="0.3" />
    <circle cx="9.5" cy="18.5" r="0.9" fill="#CFD8DC" /><path d="M8.8 18.5h1.4" stroke="#424242" strokeWidth="0.3" />
    <circle cx="11.8" cy="18.5" r="0.9" fill="#CFD8DC" /><path d="M11.1 18.5h1.4" stroke="#424242" strokeWidth="0.3" />
    {/* Multi-Fin Black Aluminum Heatsink in Center */}
    <rect x="6.5" y="4" width="11" height="11.5" rx="0.8" fill="url(#md-heat)" stroke="#1a1a1a" strokeWidth="0.4" />
    {/* Extruded Heatsink Fins */}
    <line x1="8.5" y1="4.5" x2="8.5" y2="15" stroke="#757575" strokeWidth="0.8" />
    <line x1="10.5" y1="4.5" x2="10.5" y2="15" stroke="#757575" strokeWidth="0.8" />
    <line x1="12" y1="4.5" x2="12" y2="15" stroke="#757575" strokeWidth="0.8" />
    <line x1="13.5" y1="4.5" x2="13.5" y2="15" stroke="#757575" strokeWidth="0.8" />
    <line x1="15.5" y1="4.5" x2="15.5" y2="15" stroke="#757575" strokeWidth="0.8" />
    {/* Heatsink Mounting Screw in Center */}
    <circle cx="12" cy="10" r="1.2" fill="#CFD8DC" stroke="#78909C" strokeWidth="0.2" />
    <path d="M11.2 10h1.6M12 9.2v1.6" stroke="#424242" strokeWidth="0.3" />
    {/* Control Header Pins at Right */}
    <rect x="18.5" y="9" width="1.4" height="1.4" fill="url(#md-pin)" />
    <rect x="18.5" y="11" width="1.4" height="1.4" fill="url(#md-pin)" />
    <rect x="18.5" y="13" width="1.4" height="1.4" fill="url(#md-pin)" />
    <rect x="18.5" y="15" width="1.4" height="1.4" fill="url(#md-pin)" />
    <rect x="18.5" y="17" width="1.4" height="1.4" fill="url(#md-pin)" />
    <rect x="18.5" y="19" width="1.4" height="1.4" fill="url(#md-pin)" />
  </svg>
);

export const StepperMotorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <radialGradient id="stp-steel" cx="38%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#ECEFF1" />
        <stop offset="75%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </radialGradient>
      <linearGradient id="stp-blue" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#29B6F6" />
        <stop offset="60%" stopColor="#0288D1" />
        <stop offset="100%" stopColor="#01579B" />
      </linearGradient>
      <linearGradient id="stp-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* Teardrop Side Mounting Ear Flanges */}
    <path d="M2.5 12c0-2 2-3.5 4.5-3.5v7C4.5 15.5 2.5 14 2.5 12z" fill="#B0BEC5" stroke="#78909C" strokeWidth="0.4" />
    <circle cx="4.2" cy="12" r="1.1" fill="#FFFFFF" stroke="#78909C" strokeWidth="0.3" />
    <path d="M21.5 12c0-2-2-3.5-4.5-3.5v7c2.5 0 4.5-1.5 4.5-3.5z" fill="#B0BEC5" stroke="#78909C" strokeWidth="0.4" />
    <circle cx="19.8" cy="12" r="1.1" fill="#FFFFFF" stroke="#78909C" strokeWidth="0.3" />
    {/* Stamped Cylindrical Metal Gearbox Body */}
    <circle cx="12" cy="12" r="7.5" fill="url(#stp-steel)" stroke="#78909C" strokeWidth="0.5" />
    {/* Blue Plastic Rear Wiring Cover Cap */}
    <path d="M7 6.8c1.5-1 3.2-1.5 5-1.5s3.5.5 5 1.5v4H7v-4z" fill="url(#stp-blue)" stroke="#01579B" strokeWidth="0.3" />
    {/* Concentric Step Rings on Face */}
    <circle cx="12" cy="12" r="5" fill="#CFD8DC" stroke="#B0BEC5" strokeWidth="0.3" />
    {/* Center Flatted Brass D-Shaft Output */}
    <circle cx="12" cy="12" r="2.4" fill="url(#stp-brass)" stroke="#C79100" strokeWidth="0.3" />
    {/* Flat Notch on Shaft */}
    <path d="M10.2 10.8h3.6" stroke="#5D4037" strokeWidth="0.8" strokeLinecap="round" />
    {/* 5-Color Wire Harness Outlet at Top */}
    <g strokeWidth="0.9" strokeLinecap="round">
      <path d="M9.6 5.5V1" stroke="#2196F3" />
      <path d="M10.8 5.5V1" stroke="#E91E63" />
      <path d="M12 5.5V1" stroke="#FFEB3B" />
      <path d="M13.2 5.5V1" stroke="#FF9800" />
      <path d="M14.4 5.5V1" stroke="#F44336" />
    </g>
  </svg>
);

export const KeypadIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="kp-overlay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#37474F" />
        <stop offset="100%" stopColor="#212121" />
      </linearGradient>
      <linearGradient id="kp-key" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#616161" />
        <stop offset="100%" stopColor="#424242" />
      </linearGradient>
      <linearGradient id="kp-funckey" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#E53935" />
        <stop offset="100%" stopColor="#C62828" />
      </linearGradient>
    </defs>
    {/* Flexible Flat Ribbon Cable at Bottom */}
    <rect x="7" y="21" width="10" height="2.5" fill="#546E7A" />
    <line x1="8" y1="21.5" x2="8" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="9.3" y1="21.5" x2="9.3" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="10.6" y1="21.5" x2="10.6" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="12" y1="21.5" x2="12" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="13.3" y1="21.5" x2="13.3" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="14.6" y1="21.5" x2="14.6" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    <line x1="16" y1="21.5" x2="16" y2="23.5" stroke="#FFE082" strokeWidth="0.4" />
    {/* Matte Polyester Membrane Keypad Pad */}
    <rect x="2.5" y="1.5" width="19" height="19.5" rx="1.5" fill="url(#kp-overlay)" stroke="#1a1a1a" strokeWidth="0.6" />
    {/* White Silkscreen Outer Border */}
    <rect x="3.5" y="2.5" width="17" height="17.5" rx="1" fill="none" stroke="#78909C" strokeWidth="0.3" strokeOpacity="0.6" />
    {/* 4x4 Tactile Key Buttons */}
    {/* Row 1: 1, 2, 3, A */}
    <rect x="4.5" y="3.5" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="6" y="5.7" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">1</text>
    <rect x="8.3" y="3.5" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="9.8" y="5.7" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">2</text>
    <rect x="12.1" y="3.5" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="13.6" y="5.7" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">3</text>
    <rect x="15.9" y="3.5" width="3" height="3" rx="0.6" fill="url(#kp-funckey)" stroke="#8E0000" strokeWidth="0.3" />
    <text x="17.4" y="5.7" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">A</text>
    {/* Row 2: 4, 5, 6, B */}
    <rect x="4.5" y="7.3" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="6" y="9.5" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">4</text>
    <rect x="8.3" y="7.3" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="9.8" y="9.5" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">5</text>
    <rect x="12.1" y="7.3" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="13.6" y="9.5" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">6</text>
    <rect x="15.9" y="7.3" width="3" height="3" rx="0.6" fill="url(#kp-funckey)" stroke="#8E0000" strokeWidth="0.3" />
    <text x="17.4" y="9.5" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">B</text>
    {/* Row 3: 7, 8, 9, C */}
    <rect x="4.5" y="11.1" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="6" y="13.3" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">7</text>
    <rect x="8.3" y="11.1" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="9.8" y="13.3" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">8</text>
    <rect x="12.1" y="11.1" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="13.6" y="13.3" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">9</text>
    <rect x="15.9" y="11.1" width="3" height="3" rx="0.6" fill="url(#kp-funckey)" stroke="#8E0000" strokeWidth="0.3" />
    <text x="17.4" y="13.3" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">C</text>
    {/* Row 4: *, 0, #, D */}
    <rect x="4.5" y="14.9" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="6" y="17.1" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">*</text>
    <rect x="8.3" y="14.9" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="9.8" y="17.1" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">0</text>
    <rect x="12.1" y="14.9" width="3" height="3" rx="0.6" fill="url(#kp-key)" stroke="#212121" strokeWidth="0.3" />
    <text x="13.6" y="17.1" fontFamily="sans-serif" fontSize="1.8" fill="#FFFFFF" textAnchor="middle">#</text>
    <rect x="15.9" y="14.9" width="3" height="3" rx="0.6" fill="url(#kp-funckey)" stroke="#8E0000" strokeWidth="0.3" />
    <text x="17.4" y="17.1" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">D</text>
  </svg>
);

export const SevenSegmentIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="seg-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2e2e2e" />
        <stop offset="100%" stopColor="#141414" />
      </linearGradient>
      <radialGradient id="seg-lit" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FF5252" />
        <stop offset="70%" stopColor="#FF1744" />
        <stop offset="100%" stopColor="#D50000" />
      </radialGradient>
    </defs>
    {/* Through-Hole Pins on Top & Bottom */}
    <g fill="#90A4AE">
      <rect x="6" y="0.8" width="1" height="2" rx="0.2" />
      <rect x="9" y="0.8" width="1" height="2" rx="0.2" />
      <rect x="12" y="0.8" width="1" height="2" rx="0.2" />
      <rect x="15" y="0.8" width="1" height="2" rx="0.2" />
      <rect x="18" y="0.8" width="1" height="2" rx="0.2" />
      <rect x="6" y="21.2" width="1" height="2" rx="0.2" />
      <rect x="9" y="21.2" width="1" height="2" rx="0.2" />
      <rect x="12" y="21.2" width="1" height="2" rx="0.2" />
      <rect x="15" y="21.2" width="1" height="2" rx="0.2" />
      <rect x="18" y="21.2" width="1" height="2" rx="0.2" />
    </g>
    {/* Dark Matte Epoxy Component Body */}
    <rect x="4.5" y="2.5" width="15" height="19" rx="1.5" fill="url(#seg-body)" stroke="#0d0d0d" strokeWidth="0.6" />
    {/* Bevel Rim */}
    <rect x="5.2" y="3.2" width="13.6" height="17.6" rx="1" fill="none" stroke="#424242" strokeWidth="0.3" />
    {/* 7 Segments (Displaying Glowing Red "8.") */}
    <g fill="url(#seg-lit)" stroke="#B71C1C" strokeWidth="0.2">
      {/* Top Segment A */}
      <polygon points="8.5,4.8 14.5,4.8 13.5,6.2 9.5,6.2" />
      {/* Top-Left Segment F */}
      <polygon points="7.8,5.4 9.1,6.5 8.7,10.5 7.4,11.2" />
      {/* Top-Right Segment B */}
      <polygon points="15.2,5.4 15.6,11.2 14.3,10.5 13.9,6.5" />
      {/* Middle Segment G */}
      <polygon points="8.6,11.5 9.4,10.9 13.6,10.9 14.4,11.5 13.6,12.1 9.4,12.1" />
      {/* Bottom-Left Segment E */}
      <polygon points="7.4,12.2 8.7,12.9 8.3,16.9 7,17.8" />
      {/* Bottom-Right Segment C */}
      <polygon points="15.6,12.2 16,17.8 14.7,16.9 14.3,12.9" />
      {/* Bottom Segment D */}
      <polygon points="8.1,17.8 14.9,17.8 13.9,16.5 9.1,16.5" />
      {/* Decimal Point (DP) */}
      <circle cx="16.5" cy="18" r="0.9" />
    </g>
  </svg>
);

export const DotMatrixIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="dm-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2c2c2c" />
        <stop offset="100%" stopColor="#141414" />
      </linearGradient>
      <radialGradient id="dm-lit" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FF8A80" />
        <stop offset="40%" stopColor="#FF1744" />
        <stop offset="100%" stopColor="#B71C1C" />
      </radialGradient>
      <linearGradient id="dm-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 5 SPI Header Pins at Bottom (VCC, GND, DIN, CS, CLK) */}
    <rect x="6" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#dm-pin)" />
    <rect x="8.8" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#dm-pin)" />
    <rect x="11.6" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#dm-pin)" />
    <rect x="14.4" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#dm-pin)" />
    <rect x="17.2" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#dm-pin)" />
    {/* Dark Module Package Housing */}
    <rect x="2" y="1" width="20" height="20" rx="1.5" fill="url(#dm-body)" stroke="#0a0a0a" strokeWidth="0.6" />
    {/* 8x8 Matrix of 64 Glowing Red Diffused LED Dots (Heart pattern illuminated) */}
    <g>
      {Array.from({ length: 8 }).map((_, r) =>
        Array.from({ length: 8 }).map((_, c) => {
          const cx = 4.2 + c * 2.22;
          const cy = 3.2 + r * 2.22;
          // Heart pattern: rows 1-6
          const isHeart =
            (r === 1 && (c === 2 || c === 3 || c === 5 || c === 6)) ||
            (r === 2 && c >= 1 && c <= 7) ||
            (r === 3 && c >= 1 && c <= 7) ||
            (r === 4 && c >= 2 && c <= 6) ||
            (r === 5 && c >= 3 && c <= 5) ||
            (r === 6 && c === 4);
          return (
            <circle
              key={`${r}-${c}`}
              cx={cx}
              cy={cy}
              r="0.8"
              fill={isHeart ? 'url(#dm-lit)' : '#333333'}
              stroke={isHeart ? '#FF5252' : '#222222'}
              strokeWidth="0.2"
            />
          );
        })
      )}
    </g>
  </svg>
);

export const SoilMoistureIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="soil-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1B5E20" />
        <stop offset="50%" stopColor="#2E7D32" />
        <stop offset="100%" stopColor="#1B5E20" />
      </linearGradient>
      <linearGradient id="soil-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="40%" stopColor="#FFC107" />
        <stop offset="70%" stopColor="#FFA000" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="soil-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
    </defs>
    {/* Top Header Connector Pins */}
    <rect x="10.2" y="0.8" width="1.2" height="2" rx="0.3" fill="url(#soil-pin)" />
    <rect x="12.6" y="0.8" width="1.2" height="2" rx="0.3" fill="url(#soil-pin)" />
    {/* Black plastic header block */}
    <rect x="9.5" y="2.2" width="5" height="1.8" rx="0.3" fill="#212121" stroke="#424242" strokeWidth="0.2" />
    {/* Probe PCB Body: Top block & 2 prongs */}
    <path
      d="M5.5 3.5h13a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-0.5v13.5a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5V8h-2v13.5A1.5 1.5 0 0 1 9.5 23h-2A1.5 1.5 0 0 1 6 21.5V8H5.5a1 1 0 0 1-1-1v-2.5a1 1 0 0 1 1-1z"
      fill="url(#soil-pcb)"
      stroke="#0D3813"
      strokeWidth="0.4"
    />
    {/* Left Electrode (Gold exposed strip) */}
    <rect x="6.8" y="7.5" width="2.4" height="14" rx="1" fill="url(#soil-gold)" stroke="#FF8F00" strokeWidth="0.3" />
    {/* Right Electrode (Gold exposed strip) */}
    <rect x="14.8" y="7.5" width="2.4" height="14" rx="1" fill="url(#soil-gold)" stroke="#FF8F00" strokeWidth="0.3" />
    {/* Silkscreen lines / measurement notches */}
    <line x1="6.5" y1="11" x2="9.5" y2="11" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    <line x1="6.5" y1="15" x2="9.5" y2="15" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    <line x1="6.5" y1="19" x2="9.5" y2="19" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    <line x1="14.5" y1="11" x2="17.5" y2="11" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    <line x1="14.5" y1="15" x2="17.5" y2="15" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    <line x1="14.5" y1="19" x2="17.5" y2="19" stroke="#C8E6C9" strokeWidth="0.3" strokeOpacity="0.8" />
    {/* Silkscreen text / trace at top */}
    <path d="M7 5.5h10" stroke="#A5D6A7" strokeWidth="0.4" strokeOpacity="0.6" />
    <circle cx="7" cy="4.5" r="0.6" fill="#0D3813" stroke="#81C784" strokeWidth="0.2" />
    <circle cx="17" cy="4.5" r="0.6" fill="#0D3813" stroke="#81C784" strokeWidth="0.2" />
  </svg>
);

export const SoundSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="snd-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <radialGradient id="snd-mic" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#CFD8DC" />
        <stop offset="85%" stopColor="#90A4AE" />
        <stop offset="100%" stopColor="#546E7A" />
      </radialGradient>
      <linearGradient id="snd-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="snd-trim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1976D2" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
    </defs>
    {/* 4 Gold Pins at Bottom */}
    <rect x="5.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#snd-pin)" />
    <rect x="8.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#snd-pin)" />
    <rect x="11.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#snd-pin)" />
    <rect x="14.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#snd-pin)" />
    {/* Blue PCB Base */}
    <rect x="2" y="3.5" width="20" height="14" rx="1.5" fill="url(#snd-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    <rect x="2.8" y="4.3" width="18.4" height="12.4" rx="1" fill="none" stroke="#64B5F6" strokeWidth="0.3" strokeOpacity="0.5" />
    {/* Electret Microphone Capsule */}
    <circle cx="6.5" cy="10.5" r="3.8" fill="url(#snd-mic)" stroke="#455A64" strokeWidth="0.4" />
    <circle cx="6.5" cy="10.5" r="2.8" fill="#ECEFF1" stroke="#90A4AE" strokeWidth="0.2" />
    <circle cx="6.5" cy="10.5" r="1.2" fill="#212121" />
    {/* Multiturn Trimmer Potentiometer (3296 style) */}
    <rect x="12" y="5.2" width="6" height="4.5" rx="0.5" fill="url(#snd-trim)" stroke="#0D47A1" strokeWidth="0.3" />
    {/* Brass Adjustment Screw */}
    <circle cx="16.5" cy="7.4" r="1.1" fill="#FFD54F" stroke="#FFA000" strokeWidth="0.2" />
    <path d="M15.7 7.4h1.6" stroke="#5D4037" strokeWidth="0.4" />
    {/* LM393 Comparator IC */}
    <rect x="12" y="11" width="5.5" height="3.2" rx="0.3" fill="#212121" stroke="#37474F" strokeWidth="0.2" />
    <circle cx="12.6" cy="11.6" r="0.3" fill="#757575" />
    {/* Tiny Indicator LEDs */}
    <rect x="18.5" y="7" width="1.2" height="1.8" rx="0.2" fill="#F44336" />
    <rect x="18.5" y="10.5" width="1.2" height="1.8" rx="0.2" fill="#4CAF50" />
    {/* Pin Pads */}
    <circle cx="6.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="9.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="12.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="15.4" cy="16.5" r="0.7" fill="#FFB300" />
  </svg>
);

export const OledDisplayIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="oled-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="oled-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="oled-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1a1a1a" />
        <stop offset="100%" stopColor="#080808" />
      </linearGradient>
    </defs>
    {/* 4 Header Pins at Top (GND, VCC, SCL, SDA) */}
    <rect x="7" y="0.8" width="1.2" height="2.2" rx="0.3" fill="url(#oled-pin)" />
    <rect x="9.7" y="0.8" width="1.2" height="2.2" rx="0.3" fill="url(#oled-pin)" />
    <rect x="12.4" y="0.8" width="1.2" height="2.2" rx="0.3" fill="url(#oled-pin)" />
    <rect x="15.1" y="0.8" width="1.2" height="2.2" rx="0.3" fill="url(#oled-pin)" />
    {/* Blue PCB Substrate */}
    <rect x="2" y="2.2" width="20" height="20" rx="1.5" fill="url(#oled-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Corner Mounting Holes with Gold Rings */}
    <circle cx="3.8" cy="4" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="20.2" cy="4" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="3.8" cy="20.5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    <circle cx="20.2" cy="20.5" r="0.8" fill="#0D47A1" stroke="#FFC107" strokeWidth="0.3" />
    {/* Pin Silkscreen Label Area */}
    <rect x="6.2" y="3" width="11" height="1.6" rx="0.3" fill="#212121" />
    {/* Ultra-Thin Black Glass OLED Screen Panel */}
    <rect x="3.5" y="5.8" width="17" height="13.5" rx="0.8" fill="url(#oled-glass)" stroke="#263238" strokeWidth="0.4" />
    {/* Yellow Header Row in OLED Display */}
    <rect x="4.8" y="7" width="14.4" height="2" rx="0.3" fill="#FFEB3B" opacity="0.9" />
    <text x="12" y="8.5" fontFamily="monospace" fontSize="1.4" fontWeight="bold" fill="#000000" textAnchor="middle">SSD1306 128x64</text>
    {/* Glowing Cyan Blue OLED Pixels / Graphical Waveform */}
    <path
      d="M5 14.5h2l1.2-3.5 1.5 6 1.3-4.5 1.5 2.5 1-1.5 1.2 2h3.5"
      fill="none"
      stroke="#00E5FF"
      strokeWidth="0.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="13" r="0.8" fill="#00E5FF" />
    {/* Glass Corner Glare Highlight */}
    <path d="M4 6.2l7-0.4L4 12z" fill="#FFFFFF" opacity="0.08" />
  </svg>
);

export const TftTouchscreenIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="tft-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C62828" />
        <stop offset="100%" stopColor="#8E0000" />
      </linearGradient>
      <linearGradient id="tft-bezel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <linearGradient id="tft-screen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1a237e" />
        <stop offset="60%" stopColor="#0d47a1" />
        <stop offset="100%" stopColor="#01579b" />
      </linearGradient>
      <linearGradient id="tft-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 8 SPI Control Header Pins at Bottom */}
    {Array.from({ length: 8 }).map((_, i) => (
      <rect key={i} x={3.6 + i * 2.1} y="20.8" width="1.2" height="2.5" rx="0.3" fill="url(#tft-pin)" />
    ))}
    {/* Red PCB Backplane */}
    <rect x="1.5" y="1.5" width="21" height="19.5" rx="1.5" fill="url(#tft-pcb)" stroke="#5f0909" strokeWidth="0.5" />
    {/* Silver Metal Bezel Frame */}
    <rect x="2.5" y="2.5" width="19" height="16.5" rx="1" fill="url(#tft-bezel)" stroke="#78909C" strokeWidth="0.3" />
    {/* Full Color Active TFT LCD Screen Glass */}
    <rect x="3.5" y="3.5" width="17" height="14.5" rx="0.5" fill="url(#tft-screen)" />
    {/* GUI Elements on Screen: Top Status Bar */}
    <rect x="4.2" y="4.2" width="15.6" height="2" rx="0.3" fill="#1565C0" />
    <circle cx="5.2" cy="5.2" r="0.5" fill="#00E676" />
    <text x="12" y="5.7" fontFamily="sans-serif" fontSize="1.3" fill="#FFFFFF" textAnchor="middle">TOUCH GUI</text>
    {/* Circular Color Gauge Widget */}
    <circle cx="8.5" cy="10.5" r="3" fill="#0a192f" stroke="#00E5FF" strokeWidth="0.8" strokeDasharray="14 5" />
    <text x="8.5" y="11.2" fontFamily="sans-serif" fontSize="1.8" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">75%</text>
    {/* Interactive Button Widgets on Right */}
    <rect x="13.2" y="7.5" width="6" height="2.4" rx="0.8" fill="#4CAF50" />
    <text x="16.2" y="9.2" fontFamily="sans-serif" fontSize="1.4" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">START</text>
    <rect x="13.2" y="11" width="6" height="2.4" rx="0.8" fill="#FF5252" />
    <text x="16.2" y="12.7" fontFamily="sans-serif" fontSize="1.4" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">STOP</text>
    {/* Screen Specular Reflection Line */}
    <path d="M4 3.5l8 0-6 14.5H4z" fill="#FFFFFF" opacity="0.12" />
  </svg>
);

export const AccelerometerIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="acc-pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1E3A8A" />
        <stop offset="50%" stopColor="#1D4ED8" />
        <stop offset="100%" stopColor="#172554" />
      </linearGradient>
      <linearGradient id="acc-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 8 Header Pins at Bottom */}
    <rect x="3.4" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="5.5" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="7.6" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="9.7" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="11.8" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="13.9" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="16" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    <rect x="18.1" y="17.5" width="1" height="4.5" rx="0.2" fill="url(#acc-pin)" />
    {/* PCB Base */}
    <rect x="2.5" y="2" width="19" height="16.5" rx="1.5" fill="url(#acc-pcb)" stroke="#172554" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="4.2" cy="4" r="0.9" fill="#172554" stroke="#93C5FD" strokeWidth="0.2" />
    <circle cx="19.8" cy="4" r="0.9" fill="#172554" stroke="#93C5FD" strokeWidth="0.2" />
    {/* MPU-6050 QFN Chip */}
    <rect x="9" y="5" width="6" height="6" rx="0.5" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    <circle cx="9.8" cy="5.8" r="0.35" fill="#FFD54F" />
    <text x="12" y="8.5" fill="#90A4AE" fontSize="1.8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">MPU</text>
    {/* 3-Axis Silk Overlay: X Arrow */}
    <path d="M16 8h2m-0.6-0.6l0.6 0.6-0.6 0.6" stroke="#EF4444" strokeWidth="0.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <text x="19.5" y="8.5" fill="#EF4444" fontSize="1.6" fontFamily="sans-serif" fontWeight="bold">X</text>
    {/* Y Arrow */}
    <path d="M12 2.8v1.6m-0.6-1l0.6-0.6 0.6 0.6" stroke="#22C55E" strokeWidth="0.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <text x="13.2" y="3.6" fill="#22C55E" fontSize="1.6" fontFamily="sans-serif" fontWeight="bold">Y</text>
    {/* Z Indicator (Dot inside circle) */}
    <circle cx="7" cy="8" r="1.2" fill="none" stroke="#38BDF8" strokeWidth="0.3" />
    <circle cx="7" cy="8" r="0.4" fill="#38BDF8" />
    <text x="5.5" y="8.5" fill="#38BDF8" fontSize="1.6" fontFamily="sans-serif" fontWeight="bold">Z</text>
    {/* Voltage Regulator & Passives */}
    <rect x="8.5" y="12.5" width="3" height="1.8" rx="0.2" fill="#334155" />
    <rect x="13" y="12.5" width="1.5" height="1.8" rx="0.2" fill="#D97706" />
    {/* 8 Pin Pads */}
    {[3.9, 6, 8.1, 10.2, 12.3, 14.4, 16.5, 18.6].map((x, i) => (
      <circle key={i} cx={x} cy="17" r="0.6" fill="#FFB300" />
    ))}
  </svg>
);

export const ColorSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="col-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#263238" />
        <stop offset="100%" stopColor="#10171a" />
      </linearGradient>
      <linearGradient id="col-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="col-rgb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#EF5350" />
        <stop offset="50%" stopColor="#66BB6A" />
        <stop offset="100%" stopColor="#42A5F5" />
      </linearGradient>
    </defs>
    {/* Header Pins at Bottom */}
    <rect x="5.4" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#col-pin)" />
    <rect x="8.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#col-pin)" />
    <rect x="11" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#col-pin)" />
    <rect x="13.8" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#col-pin)" />
    <rect x="16.6" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#col-pin)" />
    {/* Black PCB */}
    <rect x="3" y="2" width="18" height="16.5" rx="1.5" fill="url(#col-pcb)" stroke="#37474F" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="4.8" cy="4" r="0.9" fill="#10171a" stroke="#CFD8DC" strokeWidth="0.2" />
    <circle cx="19.2" cy="4" r="0.9" fill="#10171a" stroke="#CFD8DC" strokeWidth="0.2" />
    {/* Optical Sensor Aperture / Shield Ring */}
    <circle cx="12" cy="7.8" r="4.2" fill="#1A1A1A" stroke="#78909C" strokeWidth="0.4" />
    {/* TCS34725 Chip in center */}
    <rect x="10" y="5.8" width="4" height="4" rx="0.4" fill="#0D0D0D" stroke="#455A64" strokeWidth="0.2" />
    {/* RGB IR Optical Filter Window */}
    <rect x="10.8" y="6.6" width="2.4" height="2.4" rx="0.3" fill="url(#col-rgb)" />
    <path d="M10.8 7.8h2.4M12 6.6v2.4" stroke="#000000" strokeWidth="0.2" />
    {/* Ultra-Bright Illumination LED */}
    <rect x="10" y="12.5" width="4" height="2.8" rx="0.4" fill="#ECEFF1" stroke="#90A4AE" strokeWidth="0.3" />
    <circle cx="12" cy="13.9" r="0.9" fill="#FFEB3B" stroke="#FBC02D" strokeWidth="0.2" />
    {/* Silkscreen text */}
    <text x="5.5" y="10" fill="#90A4AE" fontSize="1.8" fontFamily="sans-serif">RGB</text>
    {/* Pin Pads */}
    <circle cx="6" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="8.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="11.6" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="14.4" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="17.2" cy="17" r="0.7" fill="#FFB300" />
  </svg>
);

export const GasSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="gas-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="gas-mesh" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#78909C" />
        <stop offset="30%" stopColor="#CFD8DC" />
        <stop offset="70%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#546E7A" />
      </linearGradient>
      <linearGradient id="gas-collar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#90A4AE" />
        <stop offset="100%" stopColor="#455A64" />
      </linearGradient>
      <linearGradient id="gas-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 4 Gold Pins at Bottom */}
    <rect x="5.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#gas-pin)" />
    <rect x="9.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#gas-pin)" />
    <rect x="13.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#gas-pin)" />
    <rect x="17.8" y="17" width="1.3" height="5" rx="0.3" fill="url(#gas-pin)" />
    {/* Blue PCB Base */}
    <rect x="2" y="7" width="20" height="11" rx="1.5" fill="url(#gas-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="3.8" cy="8.8" r="0.8" fill="#0D47A1" stroke="#90CAF9" strokeWidth="0.2" />
    <circle cx="20.2" cy="8.8" r="0.8" fill="#0D47A1" stroke="#90CAF9" strokeWidth="0.2" />
    {/* MQ Sensor Cylindrical Wire Mesh Cap */}
    {/* Lower Collar / Ring */}
    <rect x="5.5" y="11" width="13" height="3.5" rx="0.5" fill="url(#gas-collar)" stroke="#37474F" strokeWidth="0.3" />
    {/* Stainless Mesh Cylinder */}
    <rect x="6" y="4" width="12" height="7.5" rx="0.5" fill="url(#gas-mesh)" stroke="#455A64" strokeWidth="0.3" />
    {/* Internal Heater Glow */}
    <circle cx="12" cy="7.5" r="2" fill="#FF5722" fillOpacity="0.35" />
    {/* Wire Mesh Grid Crosshatch Lines */}
    <g stroke="#37474F" strokeWidth="0.3" strokeOpacity="0.6">
      <line x1="6.5" y1="5" x2="17.5" y2="5" />
      <line x1="6.5" y1="6.5" x2="17.5" y2="6.5" />
      <line x1="6.5" y1="8" x2="17.5" y2="8" />
      <line x1="6.5" y1="9.5" x2="17.5" y2="9.5" />
      <line x1="6.5" y1="11" x2="17.5" y2="11" />
      <line x1="8" y1="4" x2="8" y2="11.5" />
      <line x1="10" y1="4" x2="10" y2="11.5" />
      <line x1="12" y1="4" x2="12" y2="11.5" />
      <line x1="14" y1="4" x2="14" y2="11.5" />
      <line x1="16" y1="4" x2="16" y2="11.5" />
    </g>
    {/* Top Stainless Steel Bezel Ring */}
    <ellipse cx="12" cy="4" rx="6" ry="1.8" fill="#CFD8DC" stroke="#78909C" strokeWidth="0.3" />
    <ellipse cx="12" cy="4" rx="4.8" ry="1.2" fill="#455A64" />
    {/* Pin Pads */}
    <circle cx="6.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="10.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="14.4" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="18.4" cy="16.5" r="0.7" fill="#FFB300" />
  </svg>
);

export const RotaryEncoderIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="enc-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="enc-shaft" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#B0BEC5" />
        <stop offset="35%" stopColor="#ECEFF1" />
        <stop offset="70%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <linearGradient id="enc-case" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#CFD8DC" />
        <stop offset="50%" stopColor="#90A4AE" />
        <stop offset="100%" stopColor="#607D8B" />
      </linearGradient>
      <linearGradient id="enc-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 5 Gold Header Pins at Bottom */}
    <rect x="5" y="17" width="1.2" height="5" rx="0.3" fill="url(#enc-pin)" />
    <rect x="8" y="17" width="1.2" height="5" rx="0.3" fill="url(#enc-pin)" />
    <rect x="11" y="17" width="1.2" height="5" rx="0.3" fill="url(#enc-pin)" />
    <rect x="14" y="17" width="1.2" height="5" rx="0.3" fill="url(#enc-pin)" />
    <rect x="17" y="17" width="1.2" height="5" rx="0.3" fill="url(#enc-pin)" />
    {/* Blue PCB Base */}
    <rect x="3" y="6" width="18" height="12" rx="1.5" fill="url(#enc-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* SMD Pullup Resistors */}
    <rect x="4" y="8" width="1.5" height="2" rx="0.2" fill="#212121" stroke="#90A4AE" strokeWidth="0.2" />
    <rect x="4" y="11" width="1.5" height="2" rx="0.2" fill="#212121" stroke="#90A4AE" strokeWidth="0.2" />
    <rect x="18.5" y="8" width="1.5" height="2" rx="0.2" fill="#212121" stroke="#90A4AE" strokeWidth="0.2" />
    {/* Metal Encoder Housing Box */}
    <rect x="6.5" y="6.5" width="11" height="9.5" rx="1" fill="url(#enc-case)" stroke="#455A64" strokeWidth="0.4" />
    {/* Housing Crimp Tabs / Rivets */}
    <rect x="7" y="7" width="1" height="1" fill="#455A64" />
    <rect x="16" y="7" width="1" height="1" fill="#455A64" />
    <rect x="7" y="14.5" width="1" height="1" fill="#455A64" />
    <rect x="16" y="14.5" width="1" height="1" fill="#455A64" />
    {/* Threaded Bushing Collar */}
    <rect x="9.2" y="4" width="5.6" height="3" rx="0.5" fill="#B0BEC5" stroke="#78909C" strokeWidth="0.3" />
    <line x1="9.5" y1="5.2" x2="14.5" y2="5.2" stroke="#546E7A" strokeWidth="0.3" />
    {/* Metal D-Shaft */}
    <rect x="10.2" y="1.2" width="3.6" height="4.5" rx="0.4" fill="url(#enc-shaft)" stroke="#546E7A" strokeWidth="0.3" />
    {/* D-Cut Flat Side */}
    <rect x="12.6" y="1.2" width="1.2" height="4.5" rx="0.2" fill="#78909C" stroke="#455A64" strokeWidth="0.2" />
    {/* Pin Pads on PCB */}
    <circle cx="5.6" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="8.6" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="11.6" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="14.6" cy="16.5" r="0.7" fill="#FFB300" />
    <circle cx="17.6" cy="16.5" r="0.7" fill="#FFB300" />
  </svg>
);

export const RfidReaderIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="rfid-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="60%" stopColor="#1565C0" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="rfid-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="rfid-xtal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
    </defs>
    {/* Blue PCB Base */}
    <rect x="2" y="1.5" width="20" height="21" rx="1.5" fill="url(#rfid-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Corner Mounting Holes */}
    <circle cx="3.8" cy="3.3" r="0.8" fill="#0D47A1" stroke="#90CAF9" strokeWidth="0.2" />
    <circle cx="20.2" cy="3.3" r="0.8" fill="#0D47A1" stroke="#90CAF9" strokeWidth="0.2" />
    {/* Concentric Spiral Antenna Traces (Copper/Gold loops) */}
    <rect x="4.5" y="3" width="15" height="9" rx="1" fill="none" stroke="#FFC107" strokeWidth="0.6" strokeOpacity="0.85" />
    <rect x="5.7" y="4.2" width="12.6" height="6.6" rx="0.7" fill="none" stroke="#FFC107" strokeWidth="0.6" strokeOpacity="0.85" />
    <rect x="6.9" y="5.4" width="10.2" height="4.2" rx="0.5" fill="none" stroke="#FFC107" strokeWidth="0.6" strokeOpacity="0.85" />
    {/* RFID Silk Logo inside antenna */}
    <path d="M10.8 7.5a1.8 1.8 0 0 1 2.4 0m-3.4-0.8a3 3 0 0 1 4.4 0" fill="none" stroke="#FFFFFF" strokeWidth="0.4" strokeLinecap="round" />
    <circle cx="12" cy="7.7" r="0.4" fill="#FFFFFF" />
    {/* MFRC522 IC Chip */}
    <rect x="10" y="13.2" width="4.5" height="4.5" rx="0.4" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    <circle cx="10.7" cy="13.9" r="0.3" fill="#B0BEC5" />
    <text x="12.2" y="15.8" fill="#B0BEC5" fontSize="1.3" fontFamily="monospace" textAnchor="middle">RC522</text>
    {/* Quartz Crystal (13.56 MHz) */}
    <rect x="5.8" y="13.8" width="2.4" height="3.2" rx="0.6" fill="url(#rfid-xtal)" stroke="#546E7A" strokeWidth="0.2" />
    {/* 8-Pin Header Strip at Bottom */}
    <rect x="3.5" y="19.2" width="17" height="2.2" rx="0.3" fill="#212121" />
    {[5, 7, 9, 11, 13, 15, 17, 19].map((x, i) => (
      <rect key={i} x={x - 0.4} y="19.6" width="0.8" height="1.4" rx="0.2" fill="url(#rfid-gold)" />
    ))}
  </svg>
);

export const LedStripIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="strip-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2c2c2c" />
        <stop offset="100%" stopColor="#141414" />
      </linearGradient>
      <radialGradient id="smd-red" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#FF8A80" />
        <stop offset="50%" stopColor="#FF1744" />
        <stop offset="100%" stopColor="#B71C1C" />
      </radialGradient>
      <radialGradient id="smd-grn" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#B9F6CA" />
        <stop offset="50%" stopColor="#00E676" />
        <stop offset="100%" stopColor="#007E33" />
      </radialGradient>
      <radialGradient id="smd-blu" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#82B1FF" />
        <stop offset="50%" stopColor="#2979FF" />
        <stop offset="100%" stopColor="#0D47A1" />
      </radialGradient>
    </defs>
    {/* Black Flexible LED Strip Substrate */}
    <rect x="0.5" y="7.5" width="23" height="9" rx="1" fill="url(#strip-pcb)" stroke="#0a0a0a" strokeWidth="0.5" />
    {/* Copper Solder Pads on Left & Right Ends */}
    <g fill="#FFA000">
      <rect x="1" y="8.5" width="1.5" height="1.6" rx="0.3" />
      <rect x="1" y="11.2" width="1.5" height="1.6" rx="0.3" />
      <rect x="1" y="13.9" width="1.5" height="1.6" rx="0.3" />
      <rect x="21.5" y="8.5" width="1.5" height="1.6" rx="0.3" />
      <rect x="21.5" y="11.2" width="1.5" height="1.6" rx="0.3" />
      <rect x="21.5" y="13.9" width="1.5" height="1.6" rx="0.3" />
    </g>
    {/* 3 WS2812B 5050 SMD LEDs */}
    {/* LED 1 (Red) */}
    <rect x="3.8" y="9" width="4.8" height="6" rx="0.6" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="0.3" />
    <circle cx="6.2" cy="12" r="2.1" fill="url(#smd-red)" />
    <circle cx="6.2" cy="12" r="0.6" fill="#FFFFFF" opacity="0.6" />
    {/* LED 2 (Green) */}
    <rect x="9.6" y="9" width="4.8" height="6" rx="0.6" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="0.3" />
    <circle cx="12" cy="12" r="2.1" fill="url(#smd-grn)" />
    <circle cx="12" cy="12" r="0.6" fill="#FFFFFF" opacity="0.6" />
    {/* LED 3 (Blue) */}
    <rect x="15.4" y="9" width="4.8" height="6" rx="0.6" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="0.3" />
    <circle cx="17.8" cy="12" r="2.1" fill="url(#smd-blu)" />
    <circle cx="17.8" cy="12" r="0.6" fill="#FFFFFF" opacity="0.6" />
    {/* Copper trace line & Arrow indicator */}
    <path d="M14.6 12h0.6" stroke="#FFA000" strokeWidth="0.5" />
    <path d="M8.8 12h0.6" stroke="#FFA000" strokeWidth="0.5" />
  </svg>
);

export const BluetoothModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="bt-base" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1565C0" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="bt-daughter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1976D2" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="bt-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 6 Header Pins at Bottom (STATE, RXD, TXD, GND, VCC, EN) */}
    {Array.from({ length: 6 }).map((_, i) => (
      <rect key={i} x={5.2 + i * 2.4} y="20.8" width="1.2" height="2.5" rx="0.3" fill="url(#bt-pin)" />
    ))}
    {/* Blue Carrier PCB Base */}
    <rect x="3.5" y="1.5" width="17" height="19.5" rx="1.5" fill="url(#bt-base)" stroke="#0A3880" strokeWidth="0.5" />
    {/* Blue Core Daughterboard */}
    <rect x="4.5" y="2.5" width="15" height="17" rx="1" fill="url(#bt-daughter)" stroke="#1565C0" strokeWidth="0.4" />
    {/* Gold Serpentine 2.4GHz PCB Trace Antenna at Top */}
    <path
      d="M6 3.5h12v1.2h-3v1.2h3v1.2h-12v-1.2h8v-1.2h-8z"
      fill="#FFC107"
      stroke="#FFA000"
      strokeWidth="0.2"
    />
    {/* BC417 Main Bluetooth IC Chip */}
    <rect x="8" y="10" width="8" height="6.5" rx="0.6" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    {/* White Bluetooth Silk Logo on Chip */}
    <path
      d="M12 11.2v4.1l1.5-1.1-2.2-1.9 2.2-1.9L12 11.2zm0 0l-1.2.9m1.2 2.3l-1.2-.9"
      fill="none"
      stroke="#00E5FF"
      strokeWidth="0.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Pairing Status LED (Glowing Red) */}
    <circle cx="16.5" cy="18" r="0.7" fill="#FF1744" stroke="#FF8A80" strokeWidth="0.2" />
    {/* Key Button */}
    <rect x="6" y="17.2" width="2" height="1.5" rx="0.3" fill="#EEEEEE" stroke="#9E9E9E" strokeWidth="0.2" />
  </svg>
);

export const GpsModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="gps-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="gps-patch" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#D7CCC8" />
        <stop offset="50%" stopColor="#BCAAA4" />
        <stop offset="100%" stopColor="#A1887F" />
      </linearGradient>
      <linearGradient id="gps-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 4 Header Pins at Bottom (VCC, RX, TX, GND) */}
    <rect x="8" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#gps-pin)" />
    <rect x="10.5" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#gps-pin)" />
    <rect x="13" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#gps-pin)" />
    <rect x="15.5" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#gps-pin)" />
    {/* Blue Carrier PCB */}
    <rect x="2" y="2" width="20" height="19.5" rx="1.5" fill="url(#gps-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Corner Mounting Holes */}
    <circle cx="3.8" cy="3.8" r="0.8" fill="#0D47A1" stroke="#64B5F6" strokeWidth="0.3" />
    <circle cx="20.2" cy="3.8" r="0.8" fill="#0D47A1" stroke="#64B5F6" strokeWidth="0.3" />
    {/* Prominent Square Ceramic GPS Patch Antenna (NEO-6M style) */}
    <rect x="4.5" y="3.5" width="15" height="13.5" rx="1.2" fill="url(#gps-patch)" stroke="#8D6E63" strokeWidth="0.4" />
    {/* Metallized Silver Top Layer of Antenna */}
    <rect x="5.5" y="4.5" width="13" height="11.5" rx="0.8" fill="#ECEFF1" stroke="#CFD8DC" strokeWidth="0.3" />
    {/* Center RF Solder Feed Dot */}
    <circle cx="12" cy="10.2" r="1.1" fill="#78909C" stroke="#455A64" strokeWidth="0.3" />
    <circle cx="12" cy="10.2" r="0.5" fill="#FFE082" />
    {/* Rechargeable Backup Coin Battery at Bottom */}
    <circle cx="5.8" cy="18.8" r="1.6" fill="#CFD8DC" stroke="#78909C" strokeWidth="0.3" />
    {/* PPS Fix Indicator LED (Glowing Green) */}
    <circle cx="18.5" cy="18.8" r="0.8" fill="#00E676" stroke="#69F0AE" strokeWidth="0.2" />
  </svg>
);

export const SdCardModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="sd-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="sd-socket" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#ECEFF1" />
        <stop offset="80%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <linearGradient id="sd-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 6 SPI Header Pins at Bottom */}
    {Array.from({ length: 6 }).map((_, i) => (
      <rect key={i} x={5.2 + i * 2.5} y="20.8" width="1.2" height="2.5" rx="0.3" fill="url(#sd-pin)" />
    ))}
    {/* Blue PCB Breakout */}
    <rect x="3" y="1.5" width="18" height="19.5" rx="1.5" fill="url(#sd-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Mounting Holes */}
    <circle cx="4.8" cy="3.5" r="0.8" fill="#0D47A1" stroke="#64B5F6" strokeWidth="0.3" />
    <circle cx="19.2" cy="3.5" r="0.8" fill="#0D47A1" stroke="#64B5F6" strokeWidth="0.3" />
    {/* Shiny Stamped Stainless Steel Micro SD Socket Frame */}
    <rect x="5.5" y="5" width="13" height="13.5" rx="1" fill="url(#sd-socket)" stroke="#78909C" strokeWidth="0.4" />
    {/* Card Slot Opening at Top */}
    <rect x="6.8" y="4" width="10.4" height="2.5" rx="0.4" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    {/* Micro SD Card Partially Inserted */}
    <path d="M7.2 2.5h8.2a0.8 0.8 0 0 1 .8.8V7H7.2V3.3a0.8 0.8 0 0 1 .8-.8z" fill="#37474F" stroke="#212121" strokeWidth="0.3" />
    {/* Red Brand Stripe on Micro SD Card */}
    <rect x="7.2" y="4.2" width="9.6" height="1" fill="#E53935" />
    <text x="12" y="3.8" fontFamily="sans-serif" fontSize="1.3" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">16GB</text>
    {/* Metal Spring Retention Clips & Ground Tabs on Socket */}
    <rect x="5.8" y="9" width="1" height="2" rx="0.2" fill="#78909C" />
    <rect x="17.2" y="9" width="1" height="2" rx="0.2" fill="#78909C" />
    <circle cx="12" cy="14" r="1.5" fill="#B0BEC5" stroke="#78909C" strokeWidth="0.2" />
  </svg>
);

export const RtcModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="rtc-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <radialGradient id="rtc-coin" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="45%" stopColor="#ECEFF1" />
        <stop offset="85%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </radialGradient>
      <linearGradient id="rtc-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 4 Header Pins at Bottom (VCC, GND, SDA, SCL) */}
    <rect x="7" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#rtc-pin)" />
    <rect x="10" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#rtc-pin)" />
    <rect x="13" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#rtc-pin)" />
    <rect x="16" y="21" width="1.2" height="2.5" rx="0.3" fill="url(#rtc-pin)" />
    {/* Blue PCB Substrate */}
    <rect x="2.5" y="1.5" width="19" height="20" rx="1.5" fill="url(#rtc-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* DS3231 High-Precision RTC SOIC IC Chip */}
    <rect x="4" y="3.5" width="7.5" height="11" rx="0.6" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    <circle cx="5" cy="4.5" r="0.4" fill="#90A4AE" />
    <text x="7.7" y="9.5" fontFamily="monospace" fontSize="1.8" fill="#B0BEC5" textAnchor="middle" transform="rotate(-90 7.7 9.5)">DS3231</text>
    {/* Shiny CR2032 Lithium Coin Cell Battery in Round Holder */}
    <circle cx="16" cy="9.5" r="4.8" fill="#1b1b1b" stroke="#37474F" strokeWidth="0.4" />
    <circle cx="16" cy="9.5" r="4.2" fill="url(#rtc-coin)" stroke="#78909C" strokeWidth="0.3" />
    {/* Battery "+" Text and Engraving */}
    <text x="16" y="8" fontFamily="sans-serif" fontSize="2.2" fontWeight="bold" fill="#546E7A" textAnchor="middle">+</text>
    <text x="16" y="11.5" fontFamily="sans-serif" fontSize="1.3" fill="#78909C" textAnchor="middle">CR2032</text>
    {/* Metal Battery Retaining Clip Arm */}
    <path d="M12.2 9.5h2.2M17.6 9.5h2.2" stroke="#546E7A" strokeWidth="0.6" strokeLinecap="round" />
    {/* AT24C32 EEPROM IC */}
    <rect x="4" y="16" width="5.5" height="3" rx="0.4" fill="#212121" stroke="#37474F" strokeWidth="0.2" />
  </svg>
);

export const FingerprintSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="fp-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#CFD8DC" />
      </linearGradient>
      <linearGradient id="fp-window" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0D47A1" />
        <stop offset="50%" stopColor="#01579B" />
        <stop offset="100%" stopColor="#004D40" />
      </linearGradient>
      <linearGradient id="fp-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* Pins at Bottom */}
    <rect x="7" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#fp-pin)" />
    <rect x="9" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#fp-pin)" />
    <rect x="11" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#fp-pin)" />
    <rect x="13" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#fp-pin)" />
    <rect x="15" y="19" width="1.2" height="3.5" rx="0.3" fill="url(#fp-pin)" />
    {/* White / Industrial Module Housing */}
    <rect x="4" y="2" width="16" height="18" rx="2" fill="url(#fp-body)" stroke="#90A4AE" strokeWidth="0.6" />
    {/* Bevel Rim */}
    <rect x="5.2" y="3.2" width="13.6" height="15.6" rx="1.5" fill="none" stroke="#FFFFFF" strokeWidth="0.4" />
    {/* Recessed Optical Scanner Prism Window */}
    <rect x="6.5" y="4" width="11" height="12" rx="1.5" fill="url(#fp-window)" stroke="#0277BD" strokeWidth="0.5" />
    {/* Glowing Blue Optical Bezel / Ring */}
    <ellipse cx="12" cy="9.8" rx="4.5" ry="5" fill="none" stroke="#00E5FF" strokeWidth="0.4" strokeOpacity="0.6" />
    {/* Realistic Fingerprint Ridge Arches (Glowing Cyan) */}
    <path
      d="M12 6.5a3 3.5 0 0 1 3 3.5c0 2-1.5 3-3 4
         M10 8a2.2 2.8 0 0 1 3.8 1.5c0 1.5-0.8 2.5-1.8 3.5
         M12 9.5a1 1.5 0 0 1 1 1.5c0 1-0.8 1.8-1 2.2
         M9.2 10.5a3.5 4 0 0 0 0.8 2.5"
      fill="none"
      stroke="#00E5FF"
      strokeWidth="0.7"
      strokeLinecap="round"
      strokeOpacity="0.9"
    />
    {/* Status Indicator LED */}
    <circle cx="12" cy="17.5" r="0.8" fill="#4CAF50" stroke="#81C784" strokeWidth="0.2" />
  </svg>
);

export const EInkDisplayIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="eink-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E88E5" />
        <stop offset="100%" stopColor="#0D47A1" />
      </linearGradient>
      <linearGradient id="eink-fpc" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFA000" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="eink-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 8 SPI Header Pins at Bottom */}
    {Array.from({ length: 8 }).map((_, i) => (
      <rect key={i} x={3.6 + i * 2.1} y="20.8" width="1.2" height="2.5" rx="0.3" fill="url(#eink-pin)" />
    ))}
    {/* Blue PCB Carrier */}
    <rect x="2" y="1.5" width="20" height="19.5" rx="1.5" fill="url(#eink-pcb)" stroke="#0D47A1" strokeWidth="0.5" />
    {/* Thin Flexible Orange/Gold FPC Ribbon at Top */}
    <rect x="7" y="1.8" width="10" height="2.2" rx="0.4" fill="url(#eink-fpc)" stroke="#E65100" strokeWidth="0.2" />
    {/* E-Paper Glass Panel (Thin White/Beige Frame) */}
    <rect x="3.5" y="3.5" width="17" height="15.5" rx="0.8" fill="#FFFFFF" stroke="#B0BEC5" strokeWidth="0.4" />
    {/* Active E-Ink Paper-White Display Surface */}
    <rect x="4.2" y="4.2" width="15.6" height="14.1" rx="0.5" fill="#FAFAFA" />
    {/* Electrophoretic Black Pixel Graphics: Sun/Cloud Icon */}
    <circle cx="8" cy="8" r="2" fill="none" stroke="#212121" strokeWidth="0.8" />
    <path d="M8 5v-1M8 12v-1M5 8H4M12 8h-1M6 6L5.2 5.2M10 10l-.8-.8M6 10l-.8.8M10 6l-.8.8" stroke="#212121" strokeWidth="0.6" strokeLinecap="round" />
    {/* Cloud overlay */}
    <path d="M8.5 9.5a1.8 1.8 0 0 1 3.2-.8 2 2 0 0 1 2.8 1.8H8.5z" fill="#212121" />
    {/* Crisp Typography on E-Paper */}
    <text x="15.2" y="8" fontFamily="sans-serif" fontSize="2.8" fontWeight="bold" fill="#212121" textAnchor="middle">24°</text>
    <line x1="5.2" y1="12" x2="18.8" y2="12" stroke="#212121" strokeWidth="0.5" />
    {/* Bar chart / telemetry on lower half */}
    <rect x="6" y="15" width="1.6" height="2.5" fill="#212121" />
    <rect x="8.8" y="14" width="1.6" height="3.5" fill="#212121" />
    <rect x="11.6" y="13" width="1.6" height="4.5" fill="#212121" />
    <rect x="14.4" y="14.5" width="1.6" height="3" fill="#212121" />
    <rect x="17.2" y="13.5" width="1.6" height="4" fill="#212121" />
  </svg>
);

export const IrReceiverIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="irr-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2E7D32" />
        <stop offset="100%" stopColor="#1B5E20" />
      </linearGradient>
      <linearGradient id="irr-mesh" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
      <radialGradient id="irr-lens" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#424242" />
        <stop offset="60%" stopColor="#212121" />
        <stop offset="100%" stopColor="#0d0d0d" />
      </radialGradient>
      <linearGradient id="irr-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 3 Header Pins at Bottom (OUT, GND, VCC) */}
    <rect x="6.5" y="19.5" width="1.3" height="3.5" rx="0.3" fill="url(#irr-pin)" />
    <rect x="11.35" y="19.5" width="1.3" height="3.5" rx="0.3" fill="url(#irr-pin)" />
    <rect x="16.2" y="19.5" width="1.3" height="3.5" rx="0.3" fill="url(#irr-pin)" />
    {/* Green PCB Breakout */}
    <rect x="3.5" y="9.5" width="17" height="10.5" rx="1.5" fill="url(#irr-pcb)" stroke="#1B5E20" strokeWidth="0.5" />
    {/* Status Indicator SMD LED */}
    <rect x="5" y="11.5" width="1.4" height="2" rx="0.3" fill="#FF1744" stroke="#D50000" strokeWidth="0.2" />
    {/* Pin Pads */}
    <circle cx="7.15" cy="18" r="0.7" fill="#FFB300" />
    <circle cx="12" cy="18" r="0.7" fill="#FFB300" />
    <circle cx="16.85" cy="18" r="0.7" fill="#FFB300" />
    {/* TSOP1738 Metal Mesh Shielding Box with Round Lens Aperture */}
    <rect x="7" y="3" width="10" height="9" rx="1.2" fill="url(#irr-mesh)" stroke="#546E7A" strokeWidth="0.4" />
    {/* Stamped Perforated Faraday Cage Mesh Lines */}
    <line x1="8.5" y1="3.5" x2="8.5" y2="11.5" stroke="#78909C" strokeWidth="0.3" />
    <line x1="15.5" y1="3.5" x2="15.5" y2="11.5" stroke="#78909C" strokeWidth="0.3" />
    {/* Convex Black Optical Infrared Photodiode Dome */}
    <circle cx="12" cy="7.5" r="3.2" fill="url(#irr-lens)" stroke="#1a1a1a" strokeWidth="0.3" />
    {/* Specular Glint Highlight on Dome */}
    <ellipse cx="10.8" cy="6.2" rx="0.9" ry="0.6" transform="rotate(-30 10.8 6.2)" fill="#FFFFFF" opacity="0.6" />
    {/* Lead Connections from TSOP package to PCB */}
    <rect x="8.5" y="11.8" width="1" height="2.2" rx="0.2" fill="#B0BEC5" />
    <rect x="11.5" y="11.8" width="1" height="2.2" rx="0.2" fill="#B0BEC5" />
    <rect x="14.5" y="11.8" width="1" height="2.2" rx="0.2" fill="#B0BEC5" />
  </svg>
);

export const IrEmitterIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="ire-lead" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#CFD8DC" />
        <stop offset="50%" stopColor="#ECEFF1" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <radialGradient id="ire-bulb" cx="38%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#E1BEE7" />
        <stop offset="35%" stopColor="#BA68C8" />
        <stop offset="75%" stopColor="#6A1B9A" />
        <stop offset="100%" stopColor="#4A148C" />
      </radialGradient>
      <linearGradient id="ire-flange" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#AB47BC" />
        <stop offset="100%" stopColor="#4A148C" />
      </linearGradient>
    </defs>
    {/* Concentric Invisible / Infrared Wireless Radiating Waves */}
    <path d="M5.5 5A8 8 0 0 1 18.5 5" fill="none" stroke="#E040FB" strokeWidth="0.8" strokeDasharray="1.5 1.5" strokeLinecap="round" opacity="0.85" />
    <path d="M7 7a5.8 5.8 0 0 1 10 0" fill="none" stroke="#EA80FC" strokeWidth="0.8" strokeDasharray="1.2 1.2" strokeLinecap="round" opacity="0.9" />
    {/* Longer Anode and Shorter Cathode Silver Leads */}
    <rect x="9.5" y="15" width="1.3" height="7.5" rx="0.3" fill="url(#ire-lead)" />
    <rect x="13.2" y="15" width="1.3" height="6.2" rx="0.3" fill="url(#ire-lead)" />
    {/* Base Flange with Flat Notch on Cathode Side */}
    <path d="M7 14.5c0-.6.5-1 1-1h7c.6 0 1 .4 1 1v1.2H7V14.5z" fill="url(#ire-flange)" />
    {/* Internal Leadframe (Reflector Cup & Wire Bond) */}
    <path d="M10 13.5v-3.8h1.2l1.6-1.5v5.3" stroke="#F3E5F5" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" fill="none" />
    {/* 5mm Deep Violet / Translucent Infrared Epoxy Dome */}
    <path d="M7.5 14.5V8a4.5 4.5 0 0 1 9 0v6.5a0.5 0.5 0 0 1-.5.5h-8a0.5 0.5 0 0 1-.5-.5z" fill="url(#ire-bulb)" />
    {/* Specular Gloss Reflection Curve */}
    <path d="M9.2 4.8A3.3 3.3 0 0 1 12 3.5c.8 0 1.5.3 2 .7-.6-.4-1.3-.6-2-.6a3.2 3.2 0 0 0-2.8 1.2z" fill="#FFFFFF" opacity="0.8" />
    <ellipse cx="9.6" cy="7" rx="0.9" ry="1.8" transform="rotate(-25 9.6 7)" fill="#FFFFFF" opacity="0.5" />
  </svg>
);

export const HeartRateSensorIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="hr-pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4A148C" />
        <stop offset="60%" stopColor="#6A1B9A" />
        <stop offset="100%" stopColor="#311B92" />
      </linearGradient>
      <linearGradient id="hr-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#37474F" />
        <stop offset="100%" stopColor="#1A1A1A" />
      </linearGradient>
      <linearGradient id="hr-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 5 Header Pins at Bottom */}
    <rect x="5.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#hr-pin)" />
    <rect x="8.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#hr-pin)" />
    <rect x="11.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#hr-pin)" />
    <rect x="14.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#hr-pin)" />
    <rect x="17.2" y="17.5" width="1.2" height="4.5" rx="0.3" fill="url(#hr-pin)" />
    {/* Purple PCB Base */}
    <rect x="3" y="2.5" width="18" height="16" rx="1.8" fill="url(#hr-pcb)" stroke="#1A0033" strokeWidth="0.5" />
    {/* Mounting Holes with Gold Rings */}
    <circle cx="5" cy="4.5" r="0.9" fill="#1A0033" stroke="#FFD54F" strokeWidth="0.3" />
    <circle cx="19" cy="4.5" r="0.9" fill="#1A0033" stroke="#FFD54F" strokeWidth="0.3" />
    {/* MAX30102 Sensor Housing */}
    <rect x="7.5" y="5.5" width="9" height="7" rx="0.8" fill="#1A1A1A" stroke="#424242" strokeWidth="0.4" />
    {/* Clear Sensor Glass Window */}
    <rect x="8.5" y="6.5" width="7" height="5" rx="0.5" fill="url(#hr-glass)" stroke="#616161" strokeWidth="0.3" />
    {/* Red Optical Emitter LED (Glowing Red) */}
    <circle cx="10.2" cy="9" r="1.2" fill="#E53935" />
    <circle cx="10.2" cy="9" r="0.5" fill="#FFCDD2" />
    {/* IR / Photodetector Window (Dark Ruby) */}
    <circle cx="13.8" cy="9" r="1.2" fill="#880E4F" />
    <circle cx="13.8" cy="9" r="0.5" fill="#C2185B" />
    {/* Heart symbol silkscreen mark */}
    <path
      d="M12 14.5c-0.8-1-2.2-0.6-2.2 0.8 0 1.2 2.2 2.2 2.2 2.2s2.2-1 2.2-2.2c0-1.4-1.4-1.8-2.2-0.8z"
      fill="#F48FB1"
      fillOpacity="0.75"
    />
    {/* Pin Pads on PCB */}
    <circle cx="5.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="8.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="11.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="14.8" cy="17" r="0.7" fill="#FFB300" />
    <circle cx="17.8" cy="17" r="0.7" fill="#FFB300" />
  </svg>
);

export const FsrIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="fsr-tail" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" stopOpacity="0.8" />
        <stop offset="50%" stopColor="#CFD8DC" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#B0BEC5" stopOpacity="0.8" />
      </linearGradient>
      <radialGradient id="fsr-disc" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#37474F" />
        <stop offset="70%" stopColor="#212121" />
        <stop offset="100%" stopColor="#121212" />
      </radialGradient>
      <linearGradient id="fsr-pin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ECEFF1" />
        <stop offset="50%" stopColor="#B0BEC5" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
    </defs>
    {/* Flexible Tail Connector Ribbon */}
    <rect x="10.2" y="14.5" width="3.6" height="6.5" rx="0.5" fill="url(#fsr-tail)" stroke="#90A4AE" strokeWidth="0.3" />
    {/* Silver Conductive Traces inside Tail */}
    <line x1="11.2" y1="14.5" x2="11.2" y2="21" stroke="#546E7A" strokeWidth="0.6" strokeLinecap="round" />
    <line x1="12.8" y1="14.5" x2="12.8" y2="21" stroke="#546E7A" strokeWidth="0.6" strokeLinecap="round" />
    {/* Crimped Connector Solder Tabs at Bottom */}
    <rect x="10.6" y="21" width="1.2" height="2.5" rx="0.2" fill="url(#fsr-pin)" stroke="#546E7A" strokeWidth="0.2" />
    <rect x="12.2" y="21" width="1.2" height="2.5" rx="0.2" fill="url(#fsr-pin)" stroke="#546E7A" strokeWidth="0.2" />
    {/* Outer Polymer Rim */}
    <circle cx="12" cy="8.5" r="7.2" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="0.5" />
    {/* Inner Black Active Area */}
    <circle cx="12" cy="8.5" r="6.2" fill="url(#fsr-disc)" stroke="#455A64" strokeWidth="0.3" />
    {/* Silver Interdigitated Finger Grid */}
    <path
      d="M8 6h5a1 1 0 0 1 1 1v0a1 1 0 0 1-1 1H8.5
         M16 7.5h-5a1 1 0 0 0-1 1v0a1 1 0 0 0 1 1h5
         M8 9.5h5a1 1 0 0 1 1 1v0a1 1 0 0 1-1 1H8.5
         M16 11h-5a1 1 0 0 0-1 1v0a1 1 0 0 0 1 1h4"
      fill="none"
      stroke="#B0BEC5"
      strokeWidth="0.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeOpacity="0.8"
    />
    {/* Tail transition junction */}
    <path d="M10.2 14.5 C10.2 13 10.8 12.5 12 12.5 C13.2 12.5 13.8 13 13.8 14.5 Z" fill="url(#fsr-tail)" />
  </svg>
);

export const LoraModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    {/* Main board */}
    <rect x="4" y="2" width="16" height="20" rx="1" fill="#4A90E2"/>
    
    {/* Pin Headers (plastic part) */}
    <rect x="3" y="6" width="2" height="15" rx=".5" fill="#212121"/>
    <rect x="19" y="6" width="2" height="15" rx=".5" fill="#212121"/>
    
    {/* Left Pins */}
    <rect x="3" y="7" width="2" height="1.5" fill="#FFC107"/>
    <rect x="3" y="9.5" width="2" height="1.5" fill="#FFC107"/>
    <rect x="3" y="12" width="2" height="1.5" fill="#FFC107"/>
    <rect x="3" y="14.5" width="2" height="1.5" fill="#FFC107"/>
    <rect x="3" y="17" width="2" height="1.5" fill="#FFC107"/>
    <rect x="3" y="19.5" width="2" height="1.5" fill="#FFC107"/>

    {/* Right Pins */}
    <rect x="19" y="7" width="2" height="1.5" fill="#FFC107"/>
    <rect x="19" y="9.5" width="2" height="1.5" fill="#FFC107"/>
    <rect x="19" y="12" width="2" height="1.5" fill="#FFC107"/>
    <rect x="19" y="14.5" width="2" height="1.5" fill="#FFC107"/>
    <rect x="19" y="17" width="2" height="1.5" fill="#FFC107"/>
    <rect x="19" y="19.5" width="2" height="1.5" fill="#FFC107"/>
    
    {/* RFM9x chip module (the silver can) */}
    <rect x="7" y="7" width="10" height="9" rx="1" fill="#BDBDBD"/>
    <rect x="7.5" y="7.5" width="9" height="8" rx="0.5" stroke="#757575" strokeWidth="0.5" fill="none"/>
    
    {/* Antenna Connector (SMA style) */}
    <rect x="11" y="3" width="2" height="3" rx=".5" fill="#FFC107"/>
    <path d="M12 6 V 7" stroke="#FFF" strokeWidth="0.5"/>
    
    {/* Crystal Oscillator */}
    <rect x="8" y="17" width="4" height="2" rx=".5" fill="#E0E0E0"/>
  </svg>
);

export const NfcModuleIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="nfc-pcb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C62828" />
        <stop offset="100%" stopColor="#8E0000" />
      </linearGradient>
      <linearGradient id="nfc-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
    </defs>
    {/* 8 SPI/I2C Pins at Bottom */}
    {Array.from({ length: 8 }).map((_, i) => (
      <rect key={i} x={3.6 + i * 2.1} y="20.8" width="1.2" height="2.5" rx="0.3" fill="url(#nfc-gold)" />
    ))}
    {/* Red Carrier PCB */}
    <rect x="2" y="1.5" width="20" height="19.5" rx="1.5" fill="url(#nfc-pcb)" stroke="#5f0909" strokeWidth="0.5" />
    {/* Corner Mounting Holes */}
    <circle cx="3.8" cy="3.5" r="0.8" fill="#5f0909" stroke="#EF9A9A" strokeWidth="0.3" />
    <circle cx="20.2" cy="3.5" r="0.8" fill="#5f0909" stroke="#EF9A9A" strokeWidth="0.3" />
    {/* Concentric Rectangular Gold / Copper NFC Antenna Coil Traces */}
    <rect x="4.5" y="3" width="15" height="10" rx="1.2" fill="none" stroke="#FFC107" strokeWidth="0.5" strokeOpacity="0.85" />
    <rect x="5.5" y="4" width="13" height="8" rx="0.9" fill="none" stroke="#FFC107" strokeWidth="0.5" strokeOpacity="0.85" />
    <rect x="6.5" y="5" width="11" height="6" rx="0.7" fill="none" stroke="#FFC107" strokeWidth="0.5" strokeOpacity="0.85" />
    <rect x="7.5" y="6" width="9" height="4" rx="0.5" fill="none" stroke="#FFC107" strokeWidth="0.5" strokeOpacity="0.85" />
    {/* NFC Waves Center Silk Logo */}
    <path d="M11 7.2a1.5 1.5 0 0 1 2 0m-3-0.8a2.5 2.5 0 0 1 4 0" fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeLinecap="round" />
    <circle cx="12" cy="8.5" r="0.4" fill="#FFFFFF" />
    {/* PN532 Controller IC Chip */}
    <rect x="9.5" y="14" width="5" height="4.5" rx="0.5" fill="#212121" stroke="#37474F" strokeWidth="0.3" />
    <text x="12" y="16.7" fill="#B0BEC5" fontSize="1.3" fontFamily="monospace" textAnchor="middle">PN532</text>
    {/* DIP Mode Select Switches on Left */}
    <rect x="4" y="14" width="3.5" height="4.5" rx="0.5" fill="#1565C0" stroke="#0D47A1" strokeWidth="0.3" />
    <rect x="4.5" y="14.8" width="1.2" height="1.2" fill="#FFFFFF" />
    <rect x="5.8" y="16.5" width="1.2" height="1.2" fill="#FFFFFF" />
    {/* 3.3V LDO Regulator on Right */}
    <rect x="16.5" y="14.5" width="3.5" height="3" rx="0.4" fill="#212121" stroke="#37474F" strokeWidth="0.2" />
  </svg>
);

export const NodeMcuIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 256 512" xmlns="http://www.w3.org/2000/svg" {...props}>
    <defs>
      <linearGradient id="nm-pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1E1E1E" />
        <stop offset="50%" stopColor="#141414" />
        <stop offset="100%" stopColor="#0A0A0A" />
      </linearGradient>
      <linearGradient id="nm-can" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FAFAFA" />
        <stop offset="30%" stopColor="#ECEFF1" />
        <stop offset="70%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#90A4AE" />
      </linearGradient>
      <linearGradient id="nm-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="50%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#FF8F00" />
      </linearGradient>
      <linearGradient id="nm-usb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="50%" stopColor="#CFD8DC" />
        <stop offset="100%" stopColor="#78909C" />
      </linearGradient>
    </defs>
    {/* Matte Black Board Base */}
    <rect width="256" height="512" rx="16" fill="url(#nm-pcb)" stroke="#333333" strokeWidth="2" />
    {/* Corner Gold Mounting Holes with Annular Ring Vias */}
    <circle cx="24" cy="24" r="10" fill="#000000" stroke="url(#nm-gold)" strokeWidth="3" />
    <circle cx="232" cy="24" r="10" fill="#000000" stroke="url(#nm-gold)" strokeWidth="3" />
    <circle cx="24" cy="488" r="10" fill="#000000" stroke="url(#nm-gold)" strokeWidth="3" />
    <circle cx="232" cy="488" r="10" fill="#000000" stroke="url(#nm-gold)" strokeWidth="3" />
    {/* Micro-USB Connector at Bottom */}
    <rect x="88" y="470" width="80" height="42" rx="4" fill="url(#nm-usb)" stroke="#546E7A" strokeWidth="1.5" />
    <rect x="100" y="482" width="56" height="22" rx="2" fill="#212121" />
    <rect x="108" y="492" width="40" height="4" fill="#B0BEC5" />
    {/* ESP-12E Module Substrate (Dark Blue / Black PCB) */}
    <rect x="40" y="32" width="176" height="230" rx="6" fill="#0D47A1" stroke="#1565C0" strokeWidth="1.5" />
    {/* Serpentine Meander Inverted-F Gold PCB Antenna at Top of Module */}
    <path
      d="M52 44h152v20h-24v12h24v12H52v-12h110v-12H52z"
      fill="url(#nm-gold)"
      stroke="#FF8F00"
      strokeWidth="0.8"
    />
    {/* Stamped RF Shielding Silver Metal Can with Laser Engravings */}
    <rect x="48" y="96" width="160" height="156" rx="4" fill="url(#nm-can)" stroke="#78909C" strokeWidth="1.5" />
    {/* Shield Can Center Emboss / Marking */}
    <text x="128" y="145" fontFamily="sans-serif" fontSize="20" fontWeight="bold" fill="#263238" textAnchor="middle">AI-Thinker</text>
    <text x="128" y="175" fontFamily="monospace" fontSize="22" fontWeight="bold" fill="#263238" textAnchor="middle">ESP8266</text>
    <text x="128" y="200" fontFamily="sans-serif" fontSize="13" fill="#455A64" textAnchor="middle">ISM 2.4GHz</text>
    <text x="128" y="222" fontFamily="sans-serif" fontSize="11" fill="#546E7A" textAnchor="middle">FCC ID: 2ADUIESP-12</text>
    {/* Castellated Edge Solder Vias around ESP module */}
    {Array.from({ length: 8 }).map((_, i) => (
      <g key={i}>
        <circle cx={48} cy={108 + i * 18} r={4.5} fill="url(#nm-gold)" />
        <circle cx={208} cy={108 + i * 18} r={4.5} fill="url(#nm-gold)" />
      </g>
    ))}
    {/* RST and FLASH Pushbuttons */}
    <rect x="48" y="440" width="28" height="22" rx="3" fill="#424242" stroke="#212121" strokeWidth="1" />
    <circle cx="62" cy="451" r="6" fill="#B0BEC5" />
    <text x="62" y="432" fontFamily="monospace" fontSize="11" fill="#FFFFFF" textAnchor="middle">RST</text>
    <rect x="180" y="440" width="28" height="22" rx="3" fill="#424242" stroke="#212121" strokeWidth="1" />
    <circle cx="194" cy="451" r="6" fill="#B0BEC5" />
    <text x="194" y="432" fontFamily="monospace" fontSize="11" fill="#FFFFFF" textAnchor="middle">FLASH</text>
    {/* CP2102 USB-to-UART Bridge IC */}
    <rect x="96" y="380" width="64" height="64" rx="4" fill="#212121" stroke="#37474F" strokeWidth="1" />
    <circle cx="106" cy="390" r="3" fill="#90A4AE" />
    <text x="128" y="416" fontFamily="monospace" fontSize="13" fill="#CFD8DC" textAnchor="middle">CP2102</text>
    {/* AMS1117 3.3V Voltage Regulator */}
    <rect x="100" y="295" width="56" height="42" rx="3" fill="#212121" stroke="#37474F" strokeWidth="1" />
    <rect x="108" y="283" width="40" height="12" fill="#B0BEC5" />
    {/* Left Pin Header Strip (15 pins) */}
    <rect x="10" y="60" width="20" height="410" rx="3" fill="#212121" stroke="#37474F" strokeWidth="1" />
    {Array.from({ length: 15 }).map((_, i) => (
      <g key={i}>
        <rect x="13" y={75 + i * 26} width="14" height="14" rx="2" fill="#000000" />
        <circle cx="20" cy={82 + i * 26} r="4.5" fill="url(#nm-gold)" />
      </g>
    ))}
    {/* Right Pin Header Strip (15 pins) */}
    <rect x="226" y="60" width="20" height="410" rx="3" fill="#212121" stroke="#37474F" strokeWidth="1" />
    {Array.from({ length: 15 }).map((_, i) => (
      <g key={i}>
        <rect x="229" y={75 + i * 26} width="14" height="14" rx="2" fill="#000000" />
        <circle cx="236" cy={82 + i * 26} r="4.5" fill="url(#nm-gold)" />
      </g>
    ))}
  </svg>
);

// A generic IC icon for the sidebar
const GenericIcIcon: React.FC<{ label: string } & SVGProps<SVGSVGElement>> = ({ label, ...props }) => (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
        <rect x="5" y="3" width="14" height="18" rx="1.5" fill="#424242"/>
        <path d="M12 3 A 2 2 0 0 0 10 5 H 14 A 2 2 0 0 0 12 3 Z" fill="#616161"/>
        <path d="M3 6h2v2H3z m0 4h2v2H3z m0 4h2v2H3z m16-8h2v2h-2z m0 4h2v2h-2z m0 4h2v2h-2z" fill="#9E9E9E"/>
        <text x="12" y="13.5" textAnchor="middle" dominantBaseline="central" fill="#BDBDBD" fontSize="5" fontFamily="monospace">{label}</text>
    </svg>
);

export const MultiplexerIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <GenericIcIcon label="4051" {...props} />
);

export const DecoderIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <GenericIcIcon label="138" {...props} />
);

export const ShiftRegisterSipoIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <GenericIcIcon label="595" {...props} />
);

export const ShiftRegisterPisoIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <GenericIcIcon label="165" {...props} />
);

export const IoExpanderMcp23017Icon: FC<SVGProps<SVGSVGElement>> = (props) => (
     <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
        <rect x="4" y="2" width="16" height="20" rx="1.5" fill="#424242"/>
        <path d="M12 2 A 2 2 0 0 0 10 4 H 14 A 2 2 0 0 0 12 2 Z" fill="#616161"/>
        <path d="M2 5h2v2H2z m0 3h2v2H2z m0 3h2v2H2z m0 3h2v2H2z m0 3h2v2H2z" fill="#9E9E9E"/>
        <path d="M20 5h2v2h-2z m0 3h2v2h-2z m0 3h2v2h-2z m0 3h2v2h-2z m0 3h2v2h-2z" fill="#9E9E9E"/>
        <text x="12" y="13" textAnchor="middle" dominantBaseline="central" fill="#BDBDBD" fontSize="4" fontFamily="monospace">MCP23017</text>
    </svg>
);


// --- UTILITY ICONS --- (Unchanged)
export const LayoutIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 8.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
    </svg>
);

export const FullScreenEnterIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
    </svg>
);

export const FullScreenExitIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9V4.5M15 9h4.5M15 9l5.25-5.25M15 15v4.5M15 15h4.5M15 15l5.25 5.25" />
    </svg>
);

export const DownloadIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);

export const PlayIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M8 5v14l11-7z" />
    </svg>
);

export const StopIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M6 6h12v12H6z" />
    </svg>
);

export const SunIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
    </svg>
);

export const MoonIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
    </svg>
);

export const PlusIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
);

export const MinusIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
    </svg>
);

export const ArrowPathIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 11.667 0l3.181-3.183m-4.991-2.691v4.992m0 0h-4.992m4.992 0-3.181-3.183a8.25 8.25 0 0 0-11.667 0L2.985 16.953Z" />
    </svg>
);

export const FloppyDiskIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h14l4 4v14H3V3z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 3v6H8V3" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 14h8" />
    </svg>
);

export const FolderOpenIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
  </svg>
);

export const PdfFileIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM9.5 18H7v-5h2.5c.83 0 1.5.67 1.5 1.5v2c0 .83-.67 1.5-1.5 1.5zm-1-3.5h-1.5v2h1.5v-2zm3.5-1H11v4h1v-1.5h1c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5zm.5 1.5h-1v-1h1v1zm4.5-1.5h-2.5V13H15v5h1.5v-1.5h1V15h-1v-1.5h1.5v-1zM13 9V3.5L18.5 9H13z"/>
    </svg>
);