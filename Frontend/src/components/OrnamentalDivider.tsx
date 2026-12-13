interface OrnamentalDividerProps {
  tone?: 'gold' | 'maroon';
  align?: 'center' | 'left';
  className?: string;
}

export function OrnamentalDivider({
  tone = 'gold',
  align = 'center',
  className = '',
}: OrnamentalDividerProps) {
  const strokeColor = tone === 'gold' ? '#D4A853' : '#641E24';
  const alignClass = align === 'center' ? 'justify-center' : 'justify-start';

  return (
    <div
      className={`flex items-center ${alignClass} ${className}`}
      aria-hidden="true"
    >
      <svg
        width="136"
        height="16"
        viewBox="0 0 136 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="opacity-85"
      >
        <line x1="0" y1="8" x2="48" y2="8" stroke={strokeColor} strokeOpacity="0.55" strokeWidth="1" />
        <path
          d="M58 8L68 2.5L78 8L68 13.5L58 8Z"
          stroke={strokeColor}
          strokeWidth="1.2"
          fill={strokeColor}
          fillOpacity="0.16"
        />
        <circle cx="68" cy="8" r="2" fill={strokeColor} />
        <circle cx="52" cy="8" r="1.2" fill={strokeColor} fillOpacity="0.7" />
        <circle cx="84" cy="8" r="1.2" fill={strokeColor} fillOpacity="0.7" />
        <line x1="88" y1="8" x2="136" y2="8" stroke={strokeColor} strokeOpacity="0.55" strokeWidth="1" />
      </svg>
    </div>
  );
}
