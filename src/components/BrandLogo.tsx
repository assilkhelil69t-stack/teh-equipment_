import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  lightText?: boolean;
}

export default function BrandLogo({ className = '', size = 'md', lightText = false }: BrandLogoProps) {
  const isSm = size === 'sm';
  const isLg = size === 'lg';

  // Sizing definitions
  const circleSize = isSm ? 'w-8 h-8' : isLg ? 'w-16 h-16' : 'w-12 h-12';
  const fontSizeText = isSm ? 'text-xs' : isLg ? 'text-xl' : 'text-lg';
  const subtitleSize = isSm ? 'text-[7px]' : isLg ? 'text-xs' : 'text-[9px]';
  const stripeWidth = isSm ? 'w-20' : isLg ? 'w-36' : 'w-28';
  const stripeHeight = isSm ? 'h-[2px]' : isLg ? 'h-[4px]' : 'h-[3px]';

  return (
    <div className={`flex items-center gap-3 select-none font-sans ${className}`}>
      {/* Circle logo */}
      <div className={`relative ${circleSize} rounded-full bg-[#E51E25] flex items-center justify-center shadow-sm shrink-0 transition-transform hover:scale-105 duration-300`}>
        <svg className="w-4/5 h-4/5" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Custom style for T extending over E and H */}
          <text 
            x="50" 
            y="66" 
            fill="white" 
            fontSize="45" 
            fontWeight="900" 
            fontFamily="'Inter', 'Helvetica Neue', system-ui, sans-serif" 
            textAnchor="middle" 
            letterSpacing="-3"
          >
            TEH
          </text>
          {/* The top bar of T extending horizontally over E and H */}
          <path d="M10 32 H90" stroke="white" strokeWidth="8" strokeLinecap="round" />
        </svg>
      </div>
      
      {/* Text column next to the circle */}
      <div className="flex flex-col justify-center">
        <span className={`text-[#E51E25] font-sans font-extrabold tracking-tight leading-none ${fontSizeText}`}>
          Taalouche
        </span>
        <span className={`font-sans font-bold tracking-widest uppercase leading-none mt-1 ${subtitleSize} ${lightText ? 'text-stone-300' : 'text-stone-900'}`}>
          CHEF SOLUTIONS
        </span>
        {/* Tricolor stripe (Italian Flag style: Green, White, Red) representing Italian quality */}
        <div className={`flex ${stripeWidth} ${stripeHeight} mt-1.5 rounded-full overflow-hidden shadow-2xs`}>
          <div className="bg-[#009246] h-full flex-1"></div>
          <div className="bg-[#FAF9F5] h-full flex-1"></div>
          <div className="bg-[#E51E25] h-full flex-1"></div>
        </div>
      </div>
    </div>
  );
}
