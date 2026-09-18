import { isOnline } from '../utils';
import { PresenceDotSize } from '../types';
import type { PresenceDotProps } from '../types';

// #region Component

export const PresenceDot: React.FC<PresenceDotProps> = ({
  onlineAt,
  size = PresenceDotSize.Default,
}) => {
  const online = isOnline(onlineAt);
  return (
    <span
      title={online ? 'online' : 'offline'}
      className={`absolute bottom-0 right-0 ${size} rounded-full border-2 border-magy-surface shrink-0 ${
        online ? 'bg-magy-teal-primary' : 'bg-magy-muted/50'
      }`}
    />
  );
};

// #endregion
