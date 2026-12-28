import React from 'react';

interface PunahMarkProps {
  className?: string;
  variant?: 'light' | 'dark' | 'brass';
}

/**
 * Original geometric arch monogram for PUNAH (पुनः).
 * Inspired by Chunar sandstone Indo-Gothic archways and circular reuse.
 * Intentionally distinct from official IIT (BHU) institutional crests or seals.
 */
export const PunahMark: React.FC<PunahMarkProps> = ({
  className = 'w-8 h-8',
  variant = 'brass',
}) => {
  const strokePrimary =
    variant === 'light' ? '#F3EBDD' : variant === 'dark' ? '#551B2B' : '#CFA869';
  const strokeSecondary =
    variant === 'light' ? '#CFA869' : variant === 'dark' ? '#B28A4A' : '#F3EBDD';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle outer heritage square frame */}
      <rect
        x="3"
        y="3"
        width="34"
        height="34"
        rx="6"
        stroke={strokePrimary}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Pointed Indo-Gothic sandstone archway */}
      <path
        d="M11 31V20C11 14 15.5 10.2 20 8C24.5 10.2 29 14 29 20V31"
        stroke={strokePrimary}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner continuous reuse return-arc */}
      <path
        d="M15.5 31V21.5C15.5 18 17.5 15.5 20 14C22.5 15.5 24.5 18 24.5 21.5V26"
        stroke={strokeSecondary}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Return dot representing a second beginning (पुनः) */}
      <circle cx="24.5" cy="29.5" r="1.8" fill={strokePrimary} />
      {/* Base plinth line */}
      <line
        x1="8.5"
        y1="31"
        x2="31.5"
        y2="31"
        stroke={strokePrimary}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
