import React from 'react';

interface ProductSvgProps {
  id: string;
  className?: string;
  color?: string;
}

export default function ProductSvg({ id, className = "w-24 h-24", color = "#E51E25" }: ProductSvgProps) {
  // Return meticulous, elegant vector blueprint-style drawing of each tool
  switch (id) {
    case "teh-dd20": // Cordless Drill
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* Main Body */}
          <rect x="25" y="30" width="45" height="18" rx="8" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M52 48L60 85C60 87 58 89 55 89H38C35 89 33 87 33 85L38 48" stroke={color} strokeWidth="2" />
          {/* Chuck */}
          <rect x="13" y="34" width="12" height="10" rx="2" stroke={color} strokeWidth="2" />
          <line x1="7" y1="39" x2="13" y2="39" stroke={color} strokeWidth="3" strokeLinecap="round" />
          {/* Battery Pack */}
          <rect x="30" y="85" width="32" height="8" rx="2" stroke={color} strokeWidth="2" fill="none" />
          <rect x="34" y="81" width="24" height="4" rx="1" fill={color} opacity="0.3" />
          {/* Controls */}
          <circle cx="45" cy="58" r="4" stroke={color} strokeWidth="1.5" />
          <line x1="45" y1="58" x2="49" y2="58" stroke={color} strokeWidth="1.5" />
          {/* Fine concentric details */}
          <circle cx="58" cy="39" r="6" stroke={color} strokeWidth="1.5" strokeDasharray="2 2" />
          <line x1="25" y1="32" x2="25" y2="46" stroke={color} strokeWidth="1.5" />
        </svg>
      );

    case "teh-id20": // Impact Driver
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* Shorter Body */}
          <rect x="32" y="32" width="36" height="18" rx="6" stroke={color} strokeWidth="2" />
          <path d="M50 50L56 84C56 86 54 88 51 88H36C33 88 31 86 31 84L36 50" stroke={color} strokeWidth="2" />
          {/* Hex Collet */}
          <path d="M18 36H32V46H18L12 41L18 36Z" stroke={color} strokeWidth="2" />
          {/* Battery Pack */}
          <rect x="28" y="84" width="30" height="9" rx="3" stroke={color} strokeWidth="2" />
          {/* Micro Details */}
          <line x1="45" y1="36" x2="45" y2="46" stroke={color} strokeWidth="1.5" strokeDasharray="1 1" />
          <rect x="55" y="36" width="6" height="10" rx="1" fill={color} opacity="0.3" />
        </svg>
      );

    case "teh-cs1800": // Circular Saw
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* Top Handle */}
          <path d="M35 35C35 25 65 25 65 35" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="25" y="38" width="48" height="14" rx="4" stroke={color} strokeWidth="2" />
          {/* Shoe Plate */}
          <line x1="15" y1="78" x2="85" y2="78" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          {/* Blade Guard (Upper semicircular) */}
          <path d="M22 62C22 42 42 22 65 22" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray="3 2" />
          {/* Saw Blade */}
          <circle cx="50" cy="62" r="22" stroke={color} strokeWidth="1.5" />
          {/* Tooth accents */}
          <path d="M48 40L50 37L52 40 M68 53L71 55L69 57 M28 66L25 68L27 70 M50 84L48 81L52 81" stroke={color} strokeWidth="1.5" />
          {/* Motor hub */}
          <circle cx="50" cy="62" r="8" stroke={color} strokeWidth="2" fill={color} fillOpacity="0.2" />
        </svg>
      );

    case "teh-js750": // Jigsaw
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* D-Handle and Motor Housing */}
          <path d="M20 62H75V44C75 32 65 26 50 26C35 26 23 35 20 44V62Z" stroke={color} strokeWidth="2" />
          {/* Dynamic D-handle cutout */}
          <path d="M38 34C48 34 58 34 58 44" stroke={color} strokeWidth="2" strokeLinecap="round" />
          {/* Shoe Plate */}
          <rect x="15" y="72" width="66" height="6" rx="1" stroke={color} strokeWidth="2" />
          {/* Blade and Guide */}
          <line x1="24" y1="62" x2="24" y2="72" stroke={color} strokeWidth="3" />
          <line x1="28" y1="58" x2="28" y2="72" stroke={color} strokeWidth="1.5" strokeDasharray="2 1" />
          <rect x="62" y="44" width="10" height="12" rx="1" stroke={color} strokeWidth="1.5" fill={color} opacity="0.1" />
        </svg>
      );

    case "teh-ac50": // Air Compressor
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* Main Horizontal Cylindrical Tank */}
          <rect x="18" y="48" width="64" height="28" rx="14" stroke={color} strokeWidth="2" />
          {/* Wheels */}
          <circle cx="30" cy="84" r="8" stroke={color} strokeWidth="2" />
          <circle cx="30" cy="84" r="3" fill={color} />
          <circle cx="70" cy="84" r="8" stroke={color} strokeWidth="2" />
          <circle cx="70" cy="84" r="3" fill={color} />
          {/* Motor / Pump Assembly mounted on top */}
          <rect x="32" y="22" width="16" height="20" rx="2" stroke={color} strokeWidth="2" />
          <rect x="52" y="22" width="16" height="20" rx="2" stroke={color} strokeWidth="2" />
          {/* Cooling fins */}
          <line x1="32" y1="26" x2="48" y2="26" stroke={color} strokeWidth="1.5" />
          <line x1="32" y1="30" x2="48" y2="30" stroke={color} strokeWidth="1.5" />
          <line x1="52" y1="26" x2="68" y2="26" stroke={color} strokeWidth="1.5" />
          <line x1="52" y1="30" x2="68" y2="30" stroke={color} strokeWidth="1.5" />
          {/* Pipelines */}
          <path d="M40 42V48 M60 42V48" stroke={color} strokeWidth="2" />
          <path d="M48 28H52" stroke={color} strokeWidth="2" />
          {/* Pressure Gauge */}
          <circle cx="74" cy="34" r="6" stroke={color} strokeWidth="1.5" />
          <line x1="74" y1="34" x2="77" y2="31" stroke={color} strokeWidth="2" />
          {/* Handle */}
          <path d="M18 54C12 54 10 40 18 36" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "teh-rh40": // SDS Rotary Hammer
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
          {/* Main Heavy Demolition Body */}
          <rect x="36" y="28" width="46" height="26" rx="4" stroke={color} strokeWidth="2" />
          {/* Rear D-Handle */}
          <path d="M78 32C86 32 88 56 78 56V32Z" stroke={color} strokeWidth="2" strokeLinecap="round" />
          {/* Auxiliary Front Griff */}
          <path d="M44 48V78" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <rect x="42" y="74" width="4" height="6" rx="1" fill={color} />
          {/* SDS-Max heavy Chuck */}
          <rect x="18" y="34" width="18" height="14" rx="2" stroke={color} strokeWidth="2" />
          <rect x="8" y="38" width="10" height="6" rx="1" stroke={color} strokeWidth="2" />
          <line x1="2" y1="41" x2="8" y2="41" stroke={color} strokeWidth="3" />
          {/* Vibration buffer rings */}
          <line x1="72" y1="28" x2="72" y2="54" stroke={color} strokeWidth="2" strokeDasharray="2 1" />
          {/* Details */}
          <circle cx="56" cy="38" r="4" stroke={color} strokeWidth="1.5" />
          <rect x="52" y="46" width="14" height="4" rx="1" fill={color} opacity="0.3" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid slice">
          <rect x="20" y="20" width="60" height="60" rx="8" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M35 50H65 M50 35V65" stroke={color} strokeWidth="1.5" />
        </svg>
      );
  }
}