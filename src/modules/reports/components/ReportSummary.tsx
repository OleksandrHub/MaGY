import { useT } from '@/i18n/useI18nStore';
import { summaryTiles } from '../format';
import type { ReportSummaryProps } from '../types';

// #region Component

export const ReportSummary: React.FC<ReportSummaryProps> = ({ report, options }) => {
  const t = useT();
  const tiles = summaryTiles(report, options, t);

  if (tiles.length === 0) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {tiles.map((tile) => (
        <div key={tile.key} className="rounded-lg border border-magy-border bg-magy-surface px-3 py-2 min-w-0">
          <p className="text-[11px] text-magy-muted truncate">{tile.label}</p>
          <p className={`text-lg font-heading truncate ${tile.tone}`}>{tile.value}</p>
        </div>
      ))}
    </div>
  );
};

// #endregion
