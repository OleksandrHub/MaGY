Крок 3. Створення React + TypeScript проєкту у поточній папці
Оскільки ти вже знаходишся всередині папки magy-app, запусти команду створення Vite у поточну директорію (крапка . в кінці означає «створити прямо тут»):

Bash
npm create vite@latest . -- --template react-ts
Якщо Vite запитає "Current directory is not empty, continue?", обери Yes або відміть очищення.

Запусти проєкт у локальному режимі:

Bash
npm run dev
Перейди за посиланням у терміналі (зазвичай http://localhost:5173), щоб переконатися, що тестова сторінка React працює!

1. Універсальна команда (для будь-якого стандартного React-проєкту)
Створює базові папки components, hooks, store, services, types і т.д. всередині src/:

🐧 Для Linux / macOS / Git Bash (Terminal у VS Code):
Bash
mkdir -p src/{assets,components/{ui,layout},config,hooks,services,store,styles,types,utils}
🪟 Для Windows PowerShell:
PowerShell
New-Item -ItemType Directory -Path src/assets, src/components/ui, src/components/layout, src/config, src/hooks, src/services, src/store, src/styles, src/types, src/utils -Force