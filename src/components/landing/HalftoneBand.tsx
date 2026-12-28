import React from 'react';

interface HalftoneBandProps {
  from: 'burgundy' | 'ivory' | 'sandstone';
  to: 'burgundy' | 'ivory' | 'sandstone';
  heightClass?: string;
}

const COLORS = {
  burgundy: '#35131F',
  ivory: '#FAF5EC',
  sandstone: '#F3EBDD',
};

/**
 * Dot Studio-inspired architectural halftone dot pattern transition
 * dissolving smoothly between dark burgundy heritage bands and warm sandstone.
 */
export const HalftoneBand: React.FC<HalftoneBandProps> = ({
  from,
  to,
  heightClass = 'h-14 sm:h-20',
}) => {
  const fromColor = COLORS[from];
  const toColor = COLORS[to];
  const dotColor = from === 'burgundy' ? '#CFA869' : '#551B2B';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden ${heightClass}`}
      style={{ backgroundColor: toColor }}
    >
      {/* Top gradient dissolve with crisp halftone dots */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${fromColor} 0%, ${fromColor}00 100%)`,
          opacity: 0.9,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(${dotColor} 1.35px, transparent 1.35px)`,
          backgroundSize: '14px 14px',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.0) 95%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.0) 95%)',
        }}
      />
    </div>
  );
};
