import { Donut } from '../charts';
import { DONUT_SIZE } from '../types';
import type { DonutWithLegendProps, LegendProps } from '../types';

// #region Components

export const Legend: React.FC<LegendProps> = ({ rows, format }) => (
  <div className="flex flex-col gap-1.5 min-w-0 flex-1">
    {rows.map((row) => (
      <div key={row.label} className="flex items-center gap-2 text-xs">
        <span
          className="size-2.5 rounded-full shrink-0"
          style={{ backgroundColor: row.color }}
        />
        <span className="text-magy-text truncate">{row.label}</span>
        <span className="text-magy-muted ml-auto shrink-0">{format(row.value)}</span>
      </div>
    ))}
  </div>
);

export const DonutWithLegend: React.FC<DonutWithLegendProps> = ({ slices, center, format }) => (
  <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
    <Donut slices={slices} size={DONUT_SIZE}>
      {center}
    </Donut>
    <Legend rows={slices} format={format} />
  </div>
);

// #endregion
