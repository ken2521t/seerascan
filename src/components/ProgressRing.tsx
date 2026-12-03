import { useEffect, useRef } from 'react';

interface ProgressRingProps {
  value: number;
  label: string;
  size?: number;
  accentColor?: string;
}

export function ProgressRing({
  value,
  label,
  size = 112,
  accentColor,
}: ProgressRingProps) {
  const progRef = useRef<HTMLProgressElement>(null);
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  // Fallback for browsers without CSS attr(value type(<number>)) per modern-web-guidance `progress-ring`
  useEffect(() => {
    const el = progRef.current;
    if (!el) return;
    if (!CSS.supports('width: attr(value type(<number>))')) {
      el.style.setProperty('--value', String(clamped));
    }
  }, [clamped]);

  const resolvedColor =
    accentColor ??
    (clamped >= 75 ? '#059669' : clamped >= 50 ? '#d97706' : '#dc2626');

  return (
    <div className="progress-ring-wrapper">
      <progress
        ref={progRef}
        value={clamped}
        max={100}
        aria-label={label}
        aria-valuetext={`${clamped}%`}
        className="progress-ring"
        style={
          {
            '--size': `${size}px`,
            '--fill-color': resolvedColor,
          } as React.CSSProperties
        }
      />
      <div className="progress-ring-content" aria-hidden="true">
        <strong className="mono" style={{ fontSize: '1.45rem', fontWeight: 700 }}>
          {clamped}
        </strong>
        <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>/ 100</span>
      </div>
    </div>
  );
}
