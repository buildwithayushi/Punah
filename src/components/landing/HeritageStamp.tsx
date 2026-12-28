import React from 'react';
import { motion } from 'framer-motion';

interface HeritageStampProps {
  className?: string;
  variant?: 'light' | 'dark';
}

/**
 * Original circular typographic heritage medallion honoring Varanasi & BENCO (1919).
 * Intentionally typographic — does not copy any official institute seal or logo.
 */
export const HeritageStamp: React.FC<HeritageStampProps> = ({
  className = 'h-24 w-24',
  variant = 'light',
}) => {
  const stroke = variant === 'light' ? '#CFA869' : '#551B2B';
  const textFill = variant === 'light' ? '#E4CD9E' : '#551B2B';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex items-center justify-center select-none ${className}`}
    >
      <motion.svg
        viewBox="0 0 120 120"
        className="h-full w-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
      >
        <defs>
          <path
            id="punahStampPath"
            d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
          />
        </defs>
        <circle cx="60" cy="60" r="54" fill="none" stroke={stroke} strokeOpacity="0.35" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="32" fill="none" stroke={stroke} strokeOpacity="0.3" strokeWidth="0.7" strokeDasharray="2 3" />
        <text
          fill={textFill}
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="2.3"
          opacity="0.82"
        >
          <textPath href="#punahStampPath" startOffset="0%">
            IIT (BHU) VARANASI • EST. 1919 • पुनः •
          </textPath>
        </text>
      </motion.svg>
      <span
        className={`absolute font-devanagari text-lg font-medium ${
          variant === 'light' ? 'text-brass-pale' : 'text-maroon-deep'
        }`}
      >
        पुनः
      </span>
    </div>
  );
};
