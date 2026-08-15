import React from 'react';
import { useModuleStore } from '../../store/useModulesStore';
import { useSettingsStore } from '../../modules/settings/store/useSettingsStore';
import { useT } from '../../i18n/useI18nStore';
import type { AppView } from '../../App';

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

interface NavItem {
  key: string;
  label?: string;
  labelKey?: string;
  view?: AppView;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: '🏠 Dashboard' },
  { key: 'projects', label: '📁 Projects' },
  { key: 'tasks', labelKey: 'nav.tasks', view: 'tasks' },
  { key: 'calendar', label: '📅 Calendar' },
  { key: 'pomodoro', label: '⏱️ Pomodoro' },
  { key: 'notes', label: '📝 Notes' },
  { key: 'goals', label: '🎯 Goals' },
  { key: 'budget', label: '💰 Budget & Taxes' },
  { key: 'analytics', label: '📊 Analytics' },
  { key: 'blog', label: '📚 Blog' },
  { key: 'settings', labelKey: 'nav.settings', view: 'settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate }) => {
  const { modules } = useModuleStore();
  const userName = useSettingsStore((state) => state.userName);
  const t = useT();

  return (
    <aside style={sidebarStyle}>
      <h2 style={{ color: 'var(--color-lime-text)', marginBottom: '8px' }}>MaGY</h2>
      <p style={greetingStyle}>{t('nav.greeting', { name: userName })}</p>
      <nav>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {NAV_ITEMS.map((item) => {
            // Settings is always available; other modules follow the config
            const enabled =
              item.key === 'settings' || modules[item.key as keyof typeof modules];
            if (!enabled) return null;

            const isActive = item.view === activeView;
            const label = item.labelKey ? t(item.labelKey) : (item.label ?? item.key);

            if (item.view) {
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.view as AppView)}
                    style={isActive ? { ...itemStyle, ...activeStyle } : itemStyle}
                  >
                    {label}
                  </button>
                </li>
              );
            }

            return (
              <li key={item.key} style={itemStyle}>
                {label}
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
