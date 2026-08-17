# Модуль 13: Адмін-портал та Безпека акаунта (Admin & Account Security)

> Статус: ✅ реалізовано (16.08.2026)

---

## 🔐 1. Акаунт та безпека (Налаштування)

Картка **«Акаунт та безпека»** у модулі Налаштувань (видно лише авторизованим):

### Зміна пароля
- Поля: поточний пароль, новий пароль, повторення нового пароля.
- Валідація: обидва поля заповнені, новий пароль ≥ 6 символів, нові паролі збігаються.
- Спершу **reauthentication** за поточним паролем (`reauthenticateWithCredential` + `EmailAuthProvider`), потім `updatePassword`.
- Помилки показуються під полями: «Невірний email або пароль», «Пароль занадто слабкий», «Потрібен недавній вхід» (`auth/requires-recent-login`).
- Успіх → тост «Пароль змінено ✅».

### Видалення акаунта
- Кнопка «Видалити акаунт» → модалка підтвердження (Shadcn Dialog) з полем поточного пароля.
- Reauthentication + `deleteUser`; після успіху auth-стан автоматично розлогінює користувача.
- Помилки — ті самі ключі перекладу.

**Технічне:** методи `changePassword` / `deleteAccount` у `src/store/useAuthStore.ts` (повертають `{ ok, error? }` з ключем перекладу), `mapAuthError` мапить Firebase-коди на UI-ключі (додано `auth.error.recentLogin`).

---

## 🛡️ 2. Адмін-портал

### Доступ
- Користувач — адмін, якщо:
  1. Його email у `VITE_ADMIN_EMAILS` (`.env`, супер-адмін, роздільник кома), **або**
  2. Існує документ `admins/{uid}` у Firestore.
- Пункт навігації «Адмін» (іконка Shield) показується **лише адмінам** (фільтр `adminOnly` у Sidebar + BottomNav).
- В адмін-модулі не-адмін бачить «Доступ лише для адміністраторів».

### Функціонал
- **Статистика:** кількість користувачів, адмінів, заблокованих.
- **Список користувачів** (живий `onSnapshot` колекції `users`): аватар, username/ім'я, email, кількість друзів, бейджі 👑 (адмін) і 🚫 (заблокований).
- **Підвищити до адміна / зняти права:** створення/видалення `admins/{uid}` (тости 👑).
- **Заблокувати / розблокувати:** перемикач пише `banned` у `users/{uid}` через окремий `allow update` для супер-адмінів. **Важливо:** рантайм цього Firestore-проєкту ламає правила з `get()`/`exists()`/`diff()` (відхиляє записи й колекційні запити), тому серверна перевірка бана через профіль неможлива. Бан застосовується клієнтськи: застосунок читає власний профіль, і якщо `banned: true` — блокує інтерфейс. Повне серверне блокування потребує custom claims (`request.auth.token.banned`), які ставляться лише через Admin SDK / Cloud Function (бекенд).
- **Пошук за email** (фільтр списку).

### Правила Firestore (`firestore.rules`)
```
function isBanned() { return get(users/$(request.auth.uid)).data.banned == true; }
function allowed()  { return request.auth != null && !isBanned(); }
function isAdmin()  { return exists(admins/$(request.auth.uid)) || request.auth.token.email in ['...']; }

match /admins/{uid} { allow read, write: if allowed() && isAdmin(); }
match /users/{uid}  { allow read: if allowed();
                      allow create, update, delete: if allowed() && request.auth.uid == uid
                        || isAdmin() && request.resource.data.diff().affectedKeys().hasOnly(['banned']); }
```
> Примітка: у `isAdmin()` зашитий email першого адміна (збігається з `VITE_ADMIN_EMAILS`) — це bootstrap-механізм для першого входу, коли `admins/{uid}` ще порожня.

---

## 🚀 Технічні нотатки

- `src/modules/admin/store/useAdminStore.ts` — стан (available/ready/canView/isAdmin/users), `init`/`reset`, `searchUsers`, `promote`, `demote`, `setBanned`; жива підписка на `admins` і `users`; таймаути на запити (graceful offline).
- `src/modules/admin/index.tsx` — UI порталу (masonry: статистика + користувачі).
- `src/App.tsx` — view `admin`, ініціалізація/reset разом з Community.
- `src/components/layout/navItems.tsx` — `adminOnly` прапорець; Sidebar/BottomNav фільтрують.
- `.env` — `VITE_ADMIN_EMAILS=sasha.klishch1@gmail.com`.
- Переклади uk/en: `nav.admin`, `admin.*`, `settings.account.*`, тости.
