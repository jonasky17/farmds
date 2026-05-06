# FarmDS — Developer Log & Design Reference

> **Purpose:** This file is the single source of truth for every change made to the project, the design system tokens used, and the UI component inventory. Update this file whenever a module, page, or style is added or changed.

---

## Table of Contents

1. [Changelog](#changelog)
2. [Project Structure](#project-structure)
3. [VS Code Theme Color Reference](#vs-code-theme-color-reference)
4. [Icon System (Codicons)](#icon-system-codicons)
5. [Layout & Component Map](#layout--component-map)

---

## Changelog

### [0.1.0] — 2026-05-06  · Initial scaffold

**Added**
- `main.js` — Electron main process. Creates a frameless `BrowserWindow` (1280×800, min 800×600), loads `renderer/index.html`.
- `preload.js` — Context bridge exposing `window.electronAPI` with `closeWindow`, `minimizeWindow`, `maximizeWindow` via IPC.
- `package.json` — npm project config. Electron 29 as dev dependency. Start script: `electron .`
- `renderer/index.html` — App shell HTML. Custom title bar, activity bar, sidebar, main content area, status bar.
- `renderer/styles/themes.css` — Full VS Code Dark Modern + Light Modern token set as CSS custom properties (`--vscode-*`). See [VS Code Theme Color Reference](#vs-code-theme-color-reference) below.
- `renderer/styles/layout.css` — Complete layout stylesheet covering: title bar, activity bar, side bar (with resize handle), content tabs, page views, status bar, scrollbar, utilities.
- `renderer/js/renderer.js` — All renderer-side logic: theme toggle (persisted to `localStorage`), activity bar view switching, sidebar section collapse, page/tab navigation, sidebar drag-resize, status bar clock.
- `DEVLOG.md` — This file.

**Pages registered (placeholders)**
| Page ID              | Nav Label         | View         |
|----------------------|-------------------|--------------|
| `dashboard`          | Dashboard         | Explorer     |
| `crops`              | Crops             | Explorer     |
| `livestock`          | Livestock         | Explorer     |
| `fields`             | Fields            | Explorer     |
| `seeds`              | Seeds             | Inventory    |
| `equipment`          | Equipment         | Inventory    |
| `supplies`           | Supplies          | Inventory    |
| `yield-report`       | Yield Report      | Reports      |
| `expense-report`     | Expense Report    | Reports      |
| `planting-schedule`  | Planting Schedule | Calendar     |
| `harvest-schedule`   | Harvest Schedule  | Calendar     |
| `appearance`         | Appearance        | Settings     |
| `account`            | Account           | Settings     |

---

### [0.1.1] — 2026-05-06  · Icon upgrade

**Changed**
- Replaced all emoji/clipart icons in the activity bar, sidebar nav, and page placeholders with **Codicons** — the same SVG icon set used by VS Code itself (MIT licensed, `@vscode/codicons`).
- Added `renderer/styles/codicons.css` — local Codicon font + utility class `.codicon`.
- Copied `codicon.ttf` to `renderer/assets/fonts/`.

---

## Project Structure

```
farmds/
├── main.js                         Electron main process
├── preload.js                      Context bridge (IPC)
├── package.json
├── DEVLOG.md                       ← You are here
└── renderer/
    ├── index.html                  App shell
    ├── assets/
    │   └── fonts/
    │       └── codicon.ttf         VS Code Codicons font
    ├── styles/
    │   ├── themes.css              Dark + Light theme tokens (CSS vars)
    │   ├── layout.css              All layout & component styles
    │   └── codicons.css            @font-face + .codicon utility class
    └── js/
        └── renderer.js             All renderer logic
```

---

## VS Code Theme Color Reference

> These are the exact token names and their current values used in `themes.css`. You do **not** need to visit the VS Code docs website — everything is catalogued here.
>
> Official reference (for future additions): https://code.visualstudio.com/api/references/theme-color

### How tokens work

In `themes.css` every token is a CSS custom property named `--vscode-{category}-{property}`, mirroring VS Code's dot-notation (`activityBar.background` → `--vscode-activityBar-background`).

Switching themes is done by setting `data-theme="dark"` or `data-theme="light"` on `<html>`. The `:root` and `[data-theme="dark"]` selectors share the same values.

---

### Base Colors

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-foreground` | `#cccccc` | `#616161` | Default foreground everywhere |
| `--vscode-disabledForeground` | `#cccccc80` | `#61616180` | Dimmed / disabled text |
| `--vscode-focusBorder` | `#007fd4` | `#0090f1` | Keyboard-focus ring |
| `--vscode-selection-background` | `#264f78` | `#add6ff` | Text selection background |
| `--vscode-icon-foreground` | `#c5c5c5` | `#424242` | Default icon color |
| `--vscode-sash-hoverBorder` | `#007fd4` | `#0090f1` | Resize sash hover color |

---

### Editor

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-editor-background` | `#1e1e1e` | `#ffffff` | Main editor / content background |
| `--vscode-editor-foreground` | `#d4d4d4` | `#000000` | Editor text color |
| `--vscode-editorLineNumber-foreground` | `#858585` | `#237893` | Gutter line numbers |
| `--vscode-editorLineNumber-activeForeground` | `#c6c6c6` | `#0b216f` | Active line number |

---

### Title Bar

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-titleBar-activeBackground` | `#3c3c3c` | `#dddddd` | Title bar bg when window is focused |
| `--vscode-titleBar-activeForeground` | `#cccccc` | `#333333` | Title bar text/icons when focused |
| `--vscode-titleBar-inactiveBackground` | `#3c3c3c99` | `#eeeeee` | Title bar bg when window is blurred |
| `--vscode-titleBar-inactiveForeground` | `#cccccc99` | `#33333399` | Title bar text when blurred |
| `--vscode-titleBar-border` | `transparent` | `transparent` | Bottom border of title bar |

---

### Activity Bar

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-activityBar-background` | `#333333` | `#2c2c2c` | Activity bar background |
| `--vscode-activityBar-foreground` | `#ffffff` | `#ffffff` | Active icon color |
| `--vscode-activityBar-inactiveForeground` | `#ffffff66` | `#ffffff66` | Inactive icon color |
| `--vscode-activityBar-border` | `transparent` | `transparent` | Right border |
| `--vscode-activityBar-activeBorder` | `#ffffff` | `#ffffff` | Left accent border on active item |
| `--vscode-activityBar-activeBackground` | `transparent` | `transparent` | Active item background |
| `--vscode-activityBarBadge-background` | `#007acc` | `#007acc` | Notification badge background |
| `--vscode-activityBarBadge-foreground` | `#ffffff` | `#ffffff` | Notification badge text |

---

### Side Bar

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-sideBar-background` | `#252526` | `#f3f3f3` | Side bar background |
| `--vscode-sideBar-foreground` | `#cccccc` | `#616161` | Side bar text |
| `--vscode-sideBar-border` | `transparent` | `transparent` | Right border of side bar |
| `--vscode-sideBarTitle-foreground` | `#bbbbbb` | `#6f6f6f` | "EXPLORER" header text |
| `--vscode-sideBarSectionHeader-background` | `#00000000` | `#00000000` | Section header background |
| `--vscode-sideBarSectionHeader-foreground` | `#bbbbbb` | `#6f6f6f` | Section header text |
| `--vscode-sideBarSectionHeader-border` | `#cccccc1a` | `#6161611a` | Section header top border |

---

### Lists & Trees (Nav Items)

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-list-activeSelectionBackground` | `#094771` | `#0060c0` | Selected item bg (focused list) |
| `--vscode-list-activeSelectionForeground` | `#ffffff` | `#ffffff` | Selected item text (focused) |
| `--vscode-list-inactiveSelectionBackground` | `#37373d` | `#e4e6f1` | Selected item bg (unfocused) |
| `--vscode-list-hoverBackground` | `#2a2d2e` | `#e8e8e8` | Hover background |
| `--vscode-list-hoverForeground` | `#cccccc` | `#616161` | Hover text |
| `--vscode-list-highlightForeground` | `#2aaaff` | `#0066bf` | Search match highlight |

---

### Input Controls

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-input-background` | `#3c3c3c` | `#ffffff` | Input box background |
| `--vscode-input-foreground` | `#cccccc` | `#616161` | Input text |
| `--vscode-input-border` | `transparent` | `#cecece` | Input border |
| `--vscode-input-placeholderForeground` | `#cccccc80` | `#61616180` | Placeholder text |

---

### Buttons

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-button-background` | `#0e639c` | `#007acc` | Primary button background |
| `--vscode-button-foreground` | `#ffffff` | `#ffffff` | Primary button text |
| `--vscode-button-hoverBackground` | `#1177bb` | `#0062a3` | Primary button hover |
| `--vscode-button-secondaryBackground` | `#3a3d41` | `#5f6a79` | Secondary button background |
| `--vscode-button-secondaryForeground` | `#ffffff` | `#ffffff` | Secondary button text |
| `--vscode-button-secondaryHoverBackground` | `#45494e` | `#4c5561` | Secondary button hover |

---

### Badge

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-badge-background` | `#4d4d4d` | `#c4c4c4` | Badge background |
| `--vscode-badge-foreground` | `#ffffff` | `#333333` | Badge text |

---

### Status Bar

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-statusBar-background` | `#007acc` | `#007acc` | Status bar background |
| `--vscode-statusBar-foreground` | `#ffffff` | `#ffffff` | Status bar text |
| `--vscode-statusBar-border` | `transparent` | `transparent` | Top border |
| `--vscode-statusBar-debuggingBackground` | `#cc6633` | `#cc6633` | Status bar bg while debugging |
| `--vscode-statusBarItem-hoverBackground` | `#ffffff1a` | `#ffffff1a` | Status item hover |
| `--vscode-statusBarItem-activeBackground` | `#ffffff2e` | `#ffffff2e` | Status item click |

---

### Panel (bottom pane / content border)

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-panel-background` | `#1e1e1e` | `#ffffff` | Panel background |
| `--vscode-panel-border` | `#808080` | `#e7e7e7` | Panel top border / tab separator |
| `--vscode-panelTitle-activeForeground` | `#e7e7e7` | `#424242` | Active tab label |
| `--vscode-panelTitle-inactiveForeground` | `#e7e7e799` | `#42424299` | Inactive tab label |
| `--vscode-panelTitle-activeBorder` | `#e7e7e7` | `#424242` | Active tab bottom accent border |

---

### Scrollbar

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-scrollbarSlider-background` | `#79797966` | `#64646466` | Scrollbar thumb |
| `--vscode-scrollbarSlider-hoverBackground` | `#646464b3` | `#646464b3` | Scrollbar thumb hover |
| `--vscode-scrollbarSlider-activeBackground` | `#bfbfbf66` | `#00000099` | Scrollbar thumb active |

---

### Editor Widgets

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-editorWidget-background` | `#252526` | `#f3f3f3` | Widget (dropdown, hover) background |
| `--vscode-editorWidget-foreground` | `#cccccc` | `#616161` | Widget text |
| `--vscode-editorWidget-border` | `#454545` | `#c8c8c8` | Widget border |

---

### Notifications

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-notifications-background` | `#252526` | `#f3f3f3` | Toast background |
| `--vscode-notifications-foreground` | `#cccccc` | `#616161` | Toast text |
| `--vscode-notifications-border` | `#303031` | `#d4d4d4` | Toast border |

---

### Menu

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-menu-background` | `#252526` | `#ffffff` | Context menu background |
| `--vscode-menu-foreground` | `#cccccc` | `#616161` | Context menu text |
| `--vscode-menu-selectionBackground` | `#094771` | `#0060c0` | Menu item hover/selected bg |
| `--vscode-menu-selectionForeground` | `#ffffff` | `#ffffff` | Menu item hover/selected text |
| `--vscode-menu-separatorBackground` | `#bbbbbb` | `#888888` | Separator line |

---

### Text / Links

| Token | Dark Modern | Light Modern | Description |
|-------|-------------|--------------|-------------|
| `--vscode-textLink-foreground` | `#3794ff` | `#006ab1` | Hyperlink color |
| `--vscode-textLink-activeForeground` | `#3794ff` | `#006ab1` | Hyperlink hover/active |
| `--vscode-textCodeBlock-background` | `#0a0a0a66` | `#dcdcdc66` | Inline code background |
| `--vscode-textBlockQuote-background` | `#7f7f7f1a` | `#7f7f7f1a` | Block quote background |
| `--vscode-textBlockQuote-border` | `#007acc80` | `#007acc80` | Block quote left border |

---

## Icon System (Codicons)

FarmDS uses **Codicons** — the official VS Code icon font, the same icons used in VS Code's own UI. They are MIT licensed.

- **Package:** `@vscode/codicons`
- **Font file:** `renderer/assets/fonts/codicon.ttf`
- **CSS:** `renderer/styles/codicons.css`
- **Usage in HTML:** `<i class="codicon codicon-{name}"></i>`

### Full icon reference

Browse all 500+ icons at: https://microsoft.github.io/vscode-codicons/dist/codicon.html

### Icons used in FarmDS

| Location | Codicon class | Icon name | Visual |
|----------|--------------|-----------|--------|
| Activity Bar — Explorer | `codicon-files` | Files/Explorer | Two overlapping pages |
| Activity Bar — Inventory | `codicon-package` | Package/Box | Box with lines |
| Activity Bar — Reports | `codicon-graph` | Graph/Chart | Bar chart |
| Activity Bar — Calendar | `codicon-calendar` | Calendar | Calendar grid |
| Activity Bar — Settings | `codicon-settings-gear` | Settings Gear | Cog wheel |
| Sidebar — Dashboard | `codicon-home` | Home | House outline |
| Sidebar — Crops | `codicon-symbol-namespace` | Namespace (used for crops) | Curly braces |
| Sidebar — Livestock | `codicon-heart` | Heart | Heart shape |
| Sidebar — Fields | `codicon-map` | Map | Folded map |
| Sidebar — Seeds | `codicon-layers` | Layers | Stacked layers |
| Sidebar — Equipment | `codicon-tools` | Tools/Wrench | Wrench |
| Sidebar — Supplies | `codicon-inbox` | Inbox/Storage | Tray |
| Sidebar — Yield Report | `codicon-graph-line` | Line graph | Line chart |
| Sidebar — Expense Report | `codicon-credit-card` | Credit Card | Card outline |
| Sidebar — Planting Schedule | `codicon-list-ordered` | List ordered | Numbered list |
| Sidebar — Harvest Schedule | `codicon-calendar` | Calendar | Calendar grid |
| Sidebar — Appearance | `codicon-color-mode` | Color mode | Circle half-filled |
| Sidebar — Account | `codicon-account` | Account | Person silhouette |
| Theme Toggle (dark) | `codicon-color-mode` | Color mode | — |
| Tab close button | `codicon-close` | Close | × |
| Section chevron open | `codicon-chevron-down` | Chevron down | ∨ |
| Section chevron closed | `codicon-chevron-right` | Chevron right | › |
| Title bar minimize | `codicon-chrome-minimize` | Chrome minimize | — |
| Title bar maximize | `codicon-chrome-maximize` | Chrome maximize | □ |
| Title bar close | `codicon-chrome-close` | Chrome close | × |

---

## Layout & Component Map

### Shell layers (top → bottom)

```
#app  (flex column, 100vh)
  ├── #title-bar          35px  | custom frameless chrome
  ├── #workbench          flex row, flex:1
  │     ├── #activity-bar   48px wide | view switcher
  │     ├── #sidebar        240px (resizable 160–480px)
  │     │     ├── .sidebar-title
  │     │     ├── .sidebar-nav
  │     │     │     └── .sidebar-view  (one per activity item)
  │     │     │           ├── .sidebar-section-header
  │     │     │           └── .section-items > .nav-item
  │     │     └── #sidebar-resize   4px drag handle
  │     └── #main-content   flex:1
  │           ├── #content-tabs    35px tab bar
  │           └── #page-container  flex:1
  │                 └── .page-view  (one per page, absolute positioned)
  └── #status-bar         22px  | VS Code blue bar
```

### Key CSS class contracts

| Class | Purpose |
|-------|---------|
| `.activity-item.active` | Active view indicator (left white border) |
| `.nav-item.active` | Active page in sidebar list |
| `.content-tab.active` | Active tab (bottom accent border) |
| `.page-view.active` | Visible page (display: block) |
| `.sidebar-section-header.collapsed` | Rotates chevron 90° |
| `#sidebar.collapsed` | Collapses sidebar to 0 width |

### Theme switching

```js
// Toggle
document.documentElement.setAttribute('data-theme', 'light' | 'dark');
localStorage.setItem('farmds-theme', theme);
```

### Adding a new page (checklist)

1. Add a `<div class="page-view" id="page-{id}">` block in `index.html` inside `#page-container`.
2. Add a `.nav-item` with `data-page="{id}"` inside the appropriate `sidebar-view`.
3. Add an entry to the `pageLabels` object in `renderer.js`.
4. If it's a new activity bar section, add an `.activity-item` and a `.sidebar-view` in `index.html`, add the title to `viewTitles` in `renderer.js`.
