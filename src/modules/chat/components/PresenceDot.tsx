import { isOnline } from '../utils';

/** Green/gray presence dot over an avatar (bottom-right corner). */
export const PresenceDot: React.FC<{ onlineAt?: string; size?: string }> = ({
  onlineAt,
  size = 'size-2.5',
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
