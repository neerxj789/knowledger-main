import React from 'react';

interface LogoMarkProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function LogoMark({ size = 28, className = '', style }: LogoMarkProps) {
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        flexShrink: 0,
        color: 'var(--ink)',
        ...style
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="2.5"
          y="3.5"
          width="23"
          height="21"
          rx="5"
          fill="var(--surface)"
          stroke="currentColor"
          strokeWidth="2.25"
        />
        <line
          x1="15.5"
          y1="3.5"
          x2="15.5"
          y2="24.5"
          stroke="currentColor"
          strokeWidth="2.25"
        />
        <line
          x1="6.5"
          y1="9.5"
          x2="11.5"
          y2="9.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="6.5"
          y1="14"
          x2="11.5"
          y2="14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="6.5"
          y1="18.5"
          x2="10"
          y2="18.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="18.25"
          y="8.25"
          width="4.5"
          height="5.5"
          rx="1.2"
          fill="var(--pastel-yellow)"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    </span>
  );
}
