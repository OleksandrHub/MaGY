import { useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { TasksModule } from './modules/tasks';
import { SettingsModule } from './modules/settings';
import { useSettingsStore, type AccentColor } from './modules/settings/store/useSettingsStore';

export type AppView = 'tasks' | 'settings';

// Per-accent palette applied to the "lime slot": primary/secondary (surfaces,
// hovers), text (headings, active nav) and the shadcn --primary/--ring tokens
// (switch tracks, checkboxes, focus rings). In light mode the text variant uses
// a darker shade so contrast on white stays >= 4.5:1.
const ACCENT_HEXES: Record<AccentColor, { primary: string; secondary: string; text: string; textLight: string }> = {
  lime: { primary: '#C7EA46', secondary: '#A1C938', text: '#C7EA46', textLight: '#4D7C0F' },
  violet: { primary: '#BF7CE8', secondary: '#E4B6FF', text: '#BF7CE8', textLight: '#6D28D9' },
  teal: { primary: '#1ABC9C', secondary: '#48C9B0', text: '#1ABC9C', textLight: '#0F766E' },
};

function App() {
  const [activeView, setActiveView] = useState<AppView>('tasks');
  const accentColor = useSettingsStore((state) => state.accentColor);
  const themeMode = useSettingsStore((state) => state.themeMode);

  // Theme and accent are applied to <html>: modals and popovers render in portals
  // (outside the root div), so classes/vars on the app root would not reach them.
  useEffect(() => {
    const root = document.documentElement;
    const isLight = themeMode === 'light';
    root.classList.toggle('light', isLight);

    const apply = (prop: string, value: string | null) => {
      if (value === null) root.style.removeProperty(prop);
      else root.style.setProperty(prop, value);
    };

    if (accentColor === 'lime') {
      // Default lime: let the stylesheet define everything for each theme.
      apply('--color-lime-primary', null);
      apply('--color-lime-secondary', null);
      apply('--color-lime-text', null);
      apply('--primary', null);
      apply('--ring', null);
    } else {
      const accent = ACCENT_HEXES[accentColor];
      apply('--color-lime-primary', accent.primary);
      apply('--color-lime-secondary', accent.secondary);
      apply('--color-lime-text', isLight ? accent.textLight : accent.text);
      apply('--primary', accent.primary);
      apply('--ring', accent.primary);
    }

    return () => {
      root.classList.remove('light');
      ['--color-lime-primary', '--color-lime-secondary', '--color-lime-text', '--primary', '--ring'].forEach((prop) =>
        root.style.removeProperty(prop)
      );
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
