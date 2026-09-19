import type { StatPairProps } from '../types';

// #region Component

export const StatPair: React.FC<StatPairProps> = ({
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  icon,
}) => (
  <div className="flex items-center justify-between gap-4">
    <div className="flex-1">
      <p className="text-xs text-magy-muted">{leftLabel}</p>
      <p className="text-lg font-heading text-magy-text">{leftValue}</p>
    </div>
    {icon}
    <div className="flex-1 text-right">
      <p className="text-xs text-magy-muted">{rightLabel}</p>
      <p className="text-lg font-heading text-magy-text">{rightValue}</p>
    </div>
  </div>
);

// #endregion
