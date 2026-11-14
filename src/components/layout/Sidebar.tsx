import React from 'react';
import { NAV_ITEMS, isModuleAvailable } from './navItems';
import { useAuthStore } from '../../store/useAuthStore';
import { useModuleStore } from '../../store/useModulesStore';
import { useSettingsStore } from '../../modules/settings/store/useSettingsStore';
import { useAdminAccessStore } from '../../store/useAdminAccessStore';
import { useT } from '../../i18n/useI18nStore';
import type { AppView } from '../../App';

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate }) => {
  const modules = useModuleStore((state) => state.modules);
  const userName = useSettingsStore((state) => state.userName);
  const canViewAdmin = useAdminAccessStore((state) => state.canView);
  const signedIn = useAuthStore((state) => !!state.user);
  const t = useT();

  return (
    <aside style={sidebarStyle}>
      <h2 style={logoStyle}>MaGY</h2>
      <p style={greetingStyle}>{t('nav.greeting', { name: userName })}</p>
      <nav>
        <ul style={listStyle}>
          {NAV_ITEMS.map((item) => {
            // Settings is always available; other modules follow the config.
            const enabled = !item.moduleKey || isModuleAvailable(item.moduleKey, modules, signedIn);
            if (!enabled) return null;
            // Admin portal is only shown to admins.
            if (item.adminOnly && !canViewAdmin) return null;

            const isActive = item.view === activeView;

            return (
              <li key={item.view}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  aria-current={isActive ? 'page' : undefined}
                  className="magy-nav-item"
                  style={isActive ? { ...itemStyle, ...activeStyle } : itemStyle}
                >
                  <span style={rowStyle}>
                    {item.icon}
                    <span>{t(item.labelKey)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

const sidebarStyle: React.CSSProperties = {
  width: '248px',
  height: '100vh',
  backgroundColor: 'var(--magy-surface)',
  padding: '24px 16px',
  boxSizing: 'border-box',
  borderRight: '1px solid var(--magy-border)',
  overflowY: 'auto',
  flexShrink: 0,
};

const logoStyle: React.CSSProperties = {
  color: 'var(--color-lime-text)',
  margin: '0 0 4px 12px',
  fontSize: '26px',
  letterSpacing: '-0.02em',
};

const greetingStyle: React.CSSProperties = {
  color: 'var(--magy-muted)',
  fontSize: '14px',
  margin: '0 0 24px 12px',
  fontFamily: 'var(--font-body)',
};

const listStyle: React.CSSProperties = {
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
};

const rowStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '12px',
  verticalAlign: 'middle',
};

const itemStyle: React.CSSProperties = {
  padding: '10px 12px',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 500,
  fontFamily: 'var(--font-body)',
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '10px',
  color: 'var(--magy-muted)',
  textAlign: 'left',
  width: '100%',
  display: 'block',
};

const activeStyle: React.CSSProperties = {
  color: 'var(--color-lime-text)',
  fontWeight: 600,
  backgroundColor: 'color-mix(in srgb, var(--color-lime-primary) 14%, transparent)',
};
