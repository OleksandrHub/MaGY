import React from 'react';
import { useModuleStore } from '../../store/useModulesStore';

export const Sidebar: React.FC = () => {
  const { modules } = useModuleStore();

  return (
    <aside style={sidebarStyle}>
      <h2 style={{ color: 'var(--color-accent-lime)', marginBottom: '20px' }}>MaGY</h2>
      <nav>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {modules.dashboard && <li style={itemStyle}>🏠 Dashboard</li>}
          {modules.projects && <li style={itemStyle}>📁 Projects</li>}
          {modules.tasks && <li style={itemStyle}>☑️ Tasks</li>}
          {modules.calendar && <li style={itemStyle}>📅 Calendar</li>}
          {modules.pomodoro && <li style={itemStyle}>⏱️ Pomodoro</li>}
          {modules.notes && <li style={itemStyle}>📝 Notes</li>}
          {modules.goals && <li style={itemStyle}>🎯 Goals</li>}
          {modules.budget && <li style={itemStyle}>💰 Budget & Taxes</li>}
          {modules.analytics && <li style={itemStyle}>📊 Analytics</li>}
          {modules.blog && <li style={itemStyle}>📚 Blog</li>}
        </ul>
      </nav>
    </aside>
  );
};

const sidebarStyle: React.CSSProperties = {
  width: '240px',
  height: '100vh',
  backgroundColor: '#1E1E1E',
  padding: '20px',
  boxSizing: 'border-box',
  borderRight: '1px solid #333',
};

const itemStyle: React.CSSProperties = {
  padding: '10px 0',
  cursor: 'pointer',
  fontSize: '14px',
  fontFamily: 'var(--font-body)',
};