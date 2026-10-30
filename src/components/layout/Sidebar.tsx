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
      <h2 style={{ color: 'var(--color-lime-text)', marginBottom: '8px' }}>MaGY</h2>
      <p style={greetingStyle}>{t('nav.greeting', { name: userName })}</p>
      <nav>
        <ul style={{ listStyle: 'none', padding: 0 }}>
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
  width: '240px',
  height: '100vh',
  backgroundColor: 'var(--magy-surface)',
  padding: '20px',
  boxSizing: 'border-box',
  borderRight: '1px solid var(--magy-border)',
  overflowY: 'auto',
  flexShrink: 0,
};

const greetingStyle: React.CSSProperties = {
  color: 'var(--color-lime-text)',
  fontSize: '13px',
  margin: '0 0 20px 0',
  fontFamily: 'var(--font-body)',
};

const rowStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '10px',
  verticalAlign: 'middle',
};

const itemStyle: React.CSSProperties = {
  padding: '10px 0',
  cursor: 'pointer',
  fontSize: '14px',
  fontFamily: 'var(--font-body)',
  background: 'transparent',
  border: 'none',
  color: 'var(--magy-text)',
  textAlign: 'left',
  width: '100%',
  display: 'block',
};

const activeStyle: React.CSSProperties = {
  color: 'var(--color-lime-text)',
  fontWeight: 'bold',
};
