# Customization layer

Everything the user sees should be adjustable by them (RULES.md, rule 16).
This layer makes adding such an option a matter of one schema entry.

## Pieces

| File | Role |
| --- | --- |
| `src/types/customization.ts` | Option kinds (`Toggle`, `Choice`, `Number`, `Order`, `Color`), shared colour palettes and schema types |
| `src/utils/customization.ts` | `defineCustomization`, validation, resolving stored values against defaults |
| `src/store/useCustomizationStore.ts` | One persisted store for all modules, values grouped by scope |
| `src/hooks/useCustomization.ts` | Typed access: `const { values, setOption, resetToDefaults } = useCustomization(SCHEMA)` |
| `src/components/customization/` | UI generated from a schema: `CustomizationPanel`, `CustomizationPopover` |
| `src/modules/customizationSchemas.ts` | Every schema. A schema with `moduleKey` appears under its module in Settings → Modules (gear button next to the toggle); others get their own card (Settings → Navigation) |

## Adding options to a module

1. Create `modules/<name>/customization.ts`:

   ```ts
   export const NOTES_CUSTOMIZATION = defineCustomization({
     scope: 'notes',
     moduleKey: 'notes',
     titleKey: 'notes.customize.title',
     options: {
       showPreview: { kind: OptionKind.Toggle, labelKey: 'notes.customize.showPreview', defaultValue: true },
     },
   });
   ```

2. Add it to `CUSTOMIZATION_SCHEMAS`.
3. Add every `labelKey` to both `uk.ts` and `en.ts`.
4. Read the values in the module: `const { values } = useCustomization(NOTES_CUSTOMIZATION)`.
5. Put `<ModuleSettingsButton onClick={onOpenSettings} />` in the module header. App passes
   `onOpenSettings={openSettingsOf('notes')}`, which opens the module's own settings page
   (Settings → Modules → module), one card per group. Module-specific cards that are not
   schema options (e.g. the dashboard widget layout) go to `MODULE_SETTINGS_EXTRAS` in
   `src/modules/settings/moduleSettingsExtras.tsx`.

`values` is fully typed from the schema: a `Choice` built from a constant object
yields that union type, a `Toggle` yields `boolean`, an `Order` yields an array
of its item values.

## Option kinds

| Kind | Value | Control |
| --- | --- | --- |
| `Toggle` | `boolean` | switch |
| `Choice` | one of `choices` | radio list |
| `Number` | number within `min`–`max` | slider with the current value shown as read-only text, optional `unit` |
| `Order` | every value of `items`, in the user's order | list with drag-and-drop and up/down buttons |
| `Color` | `THEME_COLOR` (`''`) or a `#RRGGBB` hex | "follow theme" swatch, the option's `palette`, a custom picker |

## Groups

A schema can split its options into `groups` (`{ id, titleKey }`), each option
naming its `group`. The popover shows the groups
under subheadings in one panel. On the settings page a schema can instead give
each group its own card (`<CustomizationCard schema={…} groupId="…" />`) — the
navigation schema does this, so desktop, phone and menu items are three short
cards rather than one long one. "Reset to defaults" resets only the options of
the panel it sits in. Inside a group, labels stay short ("Width", not "Menu
width (desktop)") — the group title already gives the context.

Any option can take `isHidden: (values) => boolean` to hide it while it has no
effect — the sidebar width is hidden when the menu is horizontal.

Colours default to `THEME_COLOR`, which means "use the theme's own variable".
A fixed hex default would stop following the light/dark switch. Apply a colour
by setting a CSS variable only when it is not `THEME_COLOR`, and give that
variable a theme-based default in `:root` — see the navigation colours below.

`Order` has no `defaultValue`: the order of `items` is the default. Values the
schema no longer knows are dropped, and items added to the schema later are
appended at the end of the user's order — a new module shows up last in the
menu instead of resetting it.

## Where it is used

| Scope | Schema | Options |
| --- | --- | --- |
| `appearance` | `modules/settings/appearanceCustomization.ts` | accent, page background, card/dialog background (applied by `hooks/useThemeColors.ts`) |
| `navigation` | `components/layout/navigationCustomization.ts` | desktop position (left/right/top/bottom), width, height, icons only, logo, greeting; phone position (bottom/top), height, labels; item order (Sidebar and MobileNav share it via `hooks/useNavItems.ts`) |
| `projects` | `modules/projects/customization.ts` | sorting, columns, archived, deadline, progress, task counts |
| `dashboard` | `modules/dashboard/customization.ts` | layout: hide empty widgets (rules in `modules/dashboard/emptyWidgets.ts`, never in edit mode), max columns, density, rows in lists; week progress: tasks or hours, focus hours; money: hide amounts (click reveals), display currency. Widgets read them via `useDashboardOptions` |
| `sleep` | `modules/sleep/customization.ts` | day hint, morning prompt and its hours, week and awakenings views, history length |
| `schedule` | `modules/schedule/customization.ts` | max hours of tasks per day, max hours in a row, weekly hours kept free |

The navigation schema is in the startup chunk (Sidebar imports it), so keep
schemas free of heavy imports — constants and types only.

## Guarantees

- **Invalid stored values never reach the UI.** Imports, sync and older app
  versions can bring values that no longer fit the schema (a removed choice, a
  number out of range, a wrong type). `resolveCustomization` replaces each such
  value with the option's default.
- **Backup, sync and reset include it.** `CUSTOMIZATION_STORAGE_KEY` is listed in
  `APP_CONFIG_KEYS` (backup and sync) and `RESETTABLE_STORAGE_KEYS` (settings reset).
- **Renaming a `scope` or an option key drops the user's stored value** for it.
  Treat both as persisted identifiers.
- **Selector stability.** The hook selects the raw stored object and resolves it
  in `useMemo`, outside the zustand selector — see `zustand-selector-snapshot.md`.

## What is not data

Settings describe how things are shown. The manual order of projects is the
user's data (`Project.order` in IndexedDB), not a setting: it travels with the
records. The `sortMode` option only decides whether that order is used.

## Navigation layout and floating elements

The menu can sit on any side, so nothing may assume where it is. `App.tsx` sets
CSS variables from the navigation options (`navStyleOf` in
`components/layout/navLayout.ts`). Insets:

| Variable | Meaning |
| --- | --- |
| `--nav-mobile-bottom` | height of the phone menu when it is at the bottom, else `0px` |
| `--nav-desktop-bottom` | height of the desktop menu when it is at the bottom, else `0px` |
| `--nav-desktop-right` | width of the desktop menu when it is on the right, else `0px` |

Anything `fixed` to a screen edge offsets itself by them — see the
`FLOATING_*_POSITION` constants in `components/layout/types.ts`, used by the
chat dock and the sync button. Defaults live in `:root` in `index.css`.

The phone menu is part of the page flow (not `fixed`), so the content area needs
no padding to clear it.

## Navigation colours

| Variable | Default in `:root` | Overridden when the user picks |
| --- | --- | --- |
| `--nav-bg` | `var(--magy-surface)` | background |
| `--nav-hover-bg` | `var(--magy-surface-hover)` | background (becomes a tint of the text colour) |
| `--nav-text` / `--nav-text-hover` | `var(--magy-muted)` / `var(--magy-text)` | text |
| `--nav-accent` | `var(--color-lime-text)` | active item and logo |

Sidebar, MobileNav and `.magy-nav-item` read only these variables, never the
theme tokens directly, so a new nav colour option is one schema entry plus
one variable.

## Theme colours

`useThemeColors` (called from `App`) writes the theme variables on `<html>`,
not on the app's root `div`: dialogs and popovers render in portals outside it.
`utils/theme.ts` maps each chosen colour onto every variable that carries it —
the `--magy-*` tokens and their shadcn twins (`--card`, `--popover`,
`--border`, …), which hold literal values rather than `var()` references.

Only the base colour is picked; the rest is derived with `color-mix` towards
`--magy-text`, so it follows the light/dark switch:

| Picked | Derived |
| --- | --- |
| accent | secondary (80% with black), readable text in light theme (55% with black), note link/accent, `--primary`, `--ring` |
| card background | raised surface (92%), hover (86%), border (80%) |

The old three accent presets (`settings.accentColor`) are migrated once at
startup by `migrateLegacyAccentColor`: violet and teal become the matching hex
in the `appearance` scope, and the old field is reset to lime.

## Contrast

**The theme follows the chosen background.** `isLightThemeFor` decides the
`light` class on `<html>`: by the card colour if one is picked, else the page
colour, else the user's light/dark choice. A white card in the "dark" theme
therefore switches every text token (`.light` block in `index.css`) to its dark
variant instead of leaving light text on a light card. The colours card says so
in its hint.

**Navigation text follows the menu background** when only the background is
picked (`navColorVariablesOf`): a light background gets dark neutral text and
vice versa.

**Warnings** cover what cannot be fixed automatically — two colours the user
picked that clash. A schema lists `warnings` (`{ group, messageKey, isActive }`);
the panel shows the active ones above its options. Current checks, built on
`utils/color.ts` (WCAG contrast, readable below 3:1):

| Scope | Warning |
| --- | --- |
| `navigation` | own text colour vs own background; own accent vs own background |
| `appearance` | page and card backgrounds of opposite brightness |

Groups can also carry a `hintKey`, shown under the group title.

