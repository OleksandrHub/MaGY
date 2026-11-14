import { BAR_HEIGHT, CHART_COLOR, DONUT_SIZE } from './types';
import type { BarChartProps, DonutProps, ProgressBarProps } from './types';

// #region Internal helpers

const BAR_LABEL_SPACE = 34;

const MIN_BAR_HEIGHT = 2;

const DONUT_THICKNESS = 22;

// #endregion

// #region Components

export const BarChart: React.FC<BarChartProps> = ({ data, height = BAR_HEIGHT }) => {
  const max = Math.max(1, ...data.map((datum) => datum.value));

  return (
    <div className="flex items-end gap-2 w-full" style={{ height }}>
      {data.map((datum, index) => (
        <div
          key={index}
          className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0"
        >
          <span className="text-[0.6875rem] text-magy-muted leading-none">
            {datum.value > 0 ? datum.value : ''}
          </span>
          <div
            className="w-full max-w-10 rounded-t-md transition-all duration-500"
            style={{
              height: `${Math.max(MIN_BAR_HEIGHT, (datum.value / max) * (height - BAR_LABEL_SPACE))}px`,
              backgroundColor: datum.color,
            }}
          />
          <span className="text-[0.6875rem] text-magy-muted truncate w-full text-center">
            {datum.label}
          </span>
        </div>
      ))}
    </div>
  );
};

export const Donut: React.FC<DonutProps> = ({
  slices,
  size = DONUT_SIZE,
  thickness = DONUT_THICKNESS,
  children,
}) => {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = slices
    .filter((slice) => slice.value > 0)
    .reduce<{ color: string; dash: number; offset: number }[]>((acc, slice) => {
      const dash = (slice.value / (total || 1)) * circumference;
      const offset = acc.length === 0 ? 0 : acc[acc.length - 1].offset - acc[acc.length - 1].dash;
      acc.push({ color: slice.color, dash, offset });
      return acc;
    }, []);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={CHART_COLOR.Free}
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
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {children}
        </div>
      )}
    </div>
  );
};

export const ProgressBar: React.FC<ProgressBarProps> = ({ value, color }) => (
  <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
    <div
      className="h-full rounded-full transition-all duration-300"
      style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
    />
  </div>
);

// #endregion
