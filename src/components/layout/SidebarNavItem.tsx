import type React from 'react';
import { cn } from '@/lib/utils';

const ACTIVE_ITEM_STYLE: React.CSSProperties = {
  color: 'var(--color-lime-text)',
  fontWeight: 600,
  backgroundColor: 'color-mix(in srgb, var(--color-lime-primary) 14%, transparent)',
};

interface SidebarNavItemProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  showLabel: boolean;
  isHorizontal: boolean;
  onClick: () => void;
}

export const SidebarNavItem: React.FC<SidebarNavItemProps> = ({
  label,
  icon,
  isActive,
  showLabel,
  isHorizontal,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={isActive ? 'page' : undefined}
    aria-label={label}
    title={showLabel ? undefined : label}
    style={isActive ? ACTIVE_ITEM_STYLE : undefined}
    className={cn(
      'magy-nav-item flex items-center gap-3 rounded-[10px] px-3 py-2.5 border-none bg-transparent',
      'text-[15px] font-medium font-body text-magy-muted cursor-pointer whitespace-nowrap',
      isHorizontal ? 'w-auto' : 'w-full text-left',
      !showLabel && 'justify-center'
    )}
  >
    {icon}
    {showLabel && <span>{label}</span>}
  </button>
);
