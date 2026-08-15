import { useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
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

  // Тему та акцент вішаємо на <html>: модалки й popover рендеряться в портали
  // (поза кореневим div), тому клас/змінні на корені застосунку їх не дістали б.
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
    <div className="flex min-h-screen bg-magy-bg font-body">
      <Sidebar activeView={activeView} onNavigate={setActiveView} />
      <main className="p-8 flex-grow">
        {activeView === 'settings' ? <SettingsModule /> : <TasksModule />}
      </main>
    </div>
  );
}

export default App;
