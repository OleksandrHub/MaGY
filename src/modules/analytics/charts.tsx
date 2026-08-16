import React from 'react';

/** One bar of a bar chart. */
export interface BarDatum {
  label: string;
  value: number;
  color: string;
}

/**
 * Vertical bar chart built from plain divs — theme-friendly (colors come from
 * the caller) and dependency-free. Bars scale to the maximum value in `data`.
 */
export const BarChart: React.FC<{ data: BarDatum[]; height?: number }> = ({ data, height = 140 }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2 w-full" style={{ height }}>
      {data.map((d, index) => (
        <div key={index} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
          <span className="text-[10px] text-magy-muted leading-none">{d.value > 0 ? d.value : ''}</span>
          <div
            className="w-full max-w-10 rounded-t-md transition-all duration-500"
            style={{
              height: `${Math.max(2, (d.value / max) * (height - 34))}px`,
              backgroundColor: d.color,
            }}
          />
          <span className="text-[10px] text-magy-muted truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

/** One slice of a donut chart. */
export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

/**
 * Donut chart rendered as SVG stroke segments. `children` can be used to draw
 * a centered label inside the ring.
 */
export const Donut: React.FC<{
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  children?: React.ReactNode;
}> = ({ slices, size = 150, thickness = 22, children }) => {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = slices
    .filter((slice) => slice.value > 0)
    .map((slice) => {
      const fraction = slice.value / (total || 1);
      const dash = fraction * circumference;
      const segment = { ...slice, dash, offset: -cumulative };
      cumulative += dash;
      return segment;
    });

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-magy-surface-2, #3a3a3a)"
          strokeWidth={thickness}
        />
        {segments.map((segment, index) => (
          <circle
            key={index}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth={thickness}
            strokeDasharray={`${segment.dash} ${circumference - segment.dash}`}
            strokeDashoffset={segment.offset}
            className="transition-all duration-500"
          />
        ))}
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">{children}</div>
      )}
    </div>
  );
};

/** Horizontal progress bar (used for goal progress lines). */
export const ProgressBar: React.FC<{ value: number; color: string }> = ({ value, color }) => (
  <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
    <div
      className="h-full rounded-full transition-all duration-300"
      style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
    />
  </div>
);
