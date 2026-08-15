import { useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { TasksModule } from './modules/tasks';
import { SettingsModule } from './modules/settings';
import { useSettingsStore, type AccentColor } from './modules/settings/store/useSettingsStore';

export type AppView = 'tasks' | 'settings';

const ACCENT_HEXES: Record<AccentColor, { primary: string; secondary: string }> = {
  lime: { primary: '#C7EA46', secondary: '#A1C938' },
  violet: { primary: '#BF7CE8', secondary: '#E4B6FF' },
  teal: { primary: '#1ABC9C', secondary: '#48C9B0' },
};

function App() {
  const [activeView, setActiveView] = useState<AppView>('tasks');
  const accentColor = useSettingsStore((state) => state.accentColor);
  const themeMode = useSettingsStore((state) => state.themeMode);

  // Theme and accent are applied to <html>: modals and popovers render in portals
  // (outside the root div), so classes/vars on the app root would not reach them.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', themeMode === 'light');

    if (accentColor === 'lime') {
      root.style.removeProperty('--color-lime-primary');
      root.style.removeProperty('--color-lime-secondary');
    } else {
      root.style.setProperty('--color-lime-primary', ACCENT_HEXES[accentColor].primary);
      root.style.setProperty('--color-lime-secondary', ACCENT_HEXES[accentColor].secondary);
    }

    return () => {
      root.classList.remove('light');
      root.style.removeProperty('--color-lime-primary');
      root.style.removeProperty('--color-lime-secondary');
    };
  }, [accentColor, themeMode]);

  return (
    <div className="flex h-screen overflow-hidden bg-magy-bg font-body">
      {/* Sidebar is desktop-only; it does not scroll with the content */}
      <div className="hidden md:block shrink-0">
        <Sidebar activeView={activeView} onNavigate={setActiveView} />
      </div>
      {/* Content scrolls independently; bottom padding clears the mobile nav */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
        {activeView === 'settings' ? <SettingsModule /> : <TasksModule />}
      </main>
      {/* Telegram-style bottom nav, mobile only */}
      <BottomNav activeView={activeView} onNavigate={setActiveView} />
    </div>
  );
}

export default App;
