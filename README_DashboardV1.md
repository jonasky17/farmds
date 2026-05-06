# Dashboard V1 Module README

This document is the implementation guide for Dashboard V1 in this repository.

## 1) Current Reality In This Repo

This project is an Electron desktop shell with static renderer files.

Implemented foundation:
- Electron app entry in main.js
- Secure preload bridge in preload.js
- Renderer shell in renderer/index.html and renderer/js/renderer.js
- Custom title bar controls, sidebar navigation, tabs, theme toggle, status clock

Current Dashboard page state:
- Dashboard V1 is implemented with a professional KPI-first layout, entry form, computed summary, report panels, and history table
- Snapshot Create/Edit/Delete is implemented
- Import/Export JSON is implemented via native file dialogs
- Snapshot persistence is implemented via main-process JSON storage and preload IPC bridge
- Sales and Expenses chart and Cash Flow charts are rendered using SVG chart canvases
- Dashboard colors are aligned to VS Code theme tokens for dark/light consistency

Important mismatch from earlier spec:
- This repo does not contain a React or Vite dashboard route/module.
- Paths like src/pages/dashboard/... and src/components/... are not present here.

## 2) Feasibility Assessment For This Module

### Can do now (in this codebase)
1. Build Dashboard V1 UI directly inside renderer/index.html and renderer/js/renderer.js.
2. Implement snapshot CRUD, entry history, and computed summary metrics.
3. Add secure IPC channels in main.js and expose a minimal dashboard API from preload.js.
4. Implement persistent local desktop storage (electron-store or JSON file).
5. Add import/export using native Electron file dialogs.
6. Keep the module offline-first with no backend dependency.

### Cannot do as written (without scope change)
1. Directly implement React route/page integration because the React app is not in this repository.
2. Reuse MUI/Recharts behavior from a prior React module without adding those dependencies and renderer architecture.
3. Preserve existing Dashboard chart behavior from another project verbatim, since no dashboard charts are currently implemented here.

## 3) Target Functional Scope (Dashboard V1)

The following is the agreed feature set for implementation in this Electron module:

1. Create snapshot entries.
2. Edit snapshot entries.
3. Load snapshots in single-profile mode (no profile selector in UI).
4. Compute summary metrics from selected/latest snapshot.
5. Display report areas for:
   - Overview
   - Sales and Expenses
   - Cash Flow
   - Entry History
6. Import snapshots from JSON.
7. Export snapshots to JSON.
8. Delete snapshots.

Computed values:
- Net Income = Sales - Expenses
- Total Assets = Cash on Hand + Accounts Receivable + Inventory Value

## 4) Snapshot Data Model

Proposed schema:

```json
{
  "id": 1715000000000,
   "profile_id": "default",
  "entry_date": "2026-05-01T00:00:00.000Z",
  "sales": 15000,
  "expenses": 9000,
  "cash_on_hand": 12000,
  "accounts_receivable": 5000,
  "inventory_value": 7000,
  "notes": "Optional text"
}
```

Field rules:
- id: unique id (client generated)
- profile_id: stored as "default" internally in current single-profile mode
- entry_date: required ISO date string
- Numeric fields: nullable numbers
- notes: optional string

Export behavior:
- profile_id is omitted from exported JSON files in single-profile mode.

## 5) Implementation Status and Next Plan

### Completed: Phase 1 (Dashboard UI)
1. Dashboard placeholder replaced with a full snapshot UI.
2. Entry form and required field validation added.
3. Summary metrics and report panels added.
4. History table with Select/Edit/Delete actions added.
5. Professional dashboard surface added (toolbar, KPI cards, chart-focused panels).

### Completed: Phase 2 (Secure Persistence)
1. Implemented dashboard IPC handlers in main.js:
   - dashboard:getSnapshots
   - dashboard:saveSnapshot
   - dashboard:updateSnapshot
   - dashboard:deleteSnapshot
   - dashboard:importSnapshots
   - dashboard:exportSnapshots
2. Exposed strict preload API in preload.js via contextBridge.
3. Renderer now uses preload API calls, with local fallback behavior if API is unavailable.

### Completed: Phase 3 (Import/Export)
1. Native open/save dialogs are used from main process.
2. Imported JSON payload must be an array and entries are normalized/validated.
3. Merge uses id-aware behavior (incoming id overwrites same id).

### Completed: Phase 3.5 (Charts and Theming)
1. Sales and Expenses report now uses plotted SVG chart rendering.
2. Cash Flow report now includes trend charts (cash and asset breakdown over time).
3. Period chips (today/week/month/year) now filter KPI values, charts, and entry history.
4. Chart and dashboard colors are mapped to VS Code theme tokens (including chart tokens).

### Remaining: Phase 4 (Packaging and QA)
1. Add Electron Forge for packaging.
2. Build and run installer smoke tests on clean user profile.
3. Verify persistence across app restart.
4. Run full manual Dashboard V1 acceptance checklist.

## 6) Security and Architecture Rules

1. Keep contextIsolation true.
2. Keep nodeIntegration false.
3. Do not expose raw ipcRenderer to window.
4. Use channel-specific preload methods only.
5. Validate all imported JSON in main process before persistence.

## 7) VS Code Theming Notes

The dashboard UI follows VS Code Theme Color guidance and uses CSS custom properties mapped to VS Code token-style names.

Relevant token groups used:
- Base/workbench tokens (foreground, panel, input, button, list, focus)
- Chart tokens (charts.foreground, charts.lines, charts.red/blue/orange/green, chart.axis, chart.guide)

Reference:
- https://code.visualstudio.com/api/references/theme-color

## 8) Validation Checklist

- Dashboard loads without backend.
- Create and edit snapshot works.
- Delete snapshot works.
- Entry history selection updates summary metrics.
- Report areas render both data and empty states.
- Sales and Expenses chart renders correctly for filtered period.
- Cash Flow charts render correctly for filtered period.
- Import accepts valid JSON and rejects invalid JSON.
- Export generates valid JSON file.
- Data persists after app restart.

## 9) Manual QA Script (Current)

1. Open Dashboard and create two entries.
2. Edit one existing entry and verify summary updates.
3. Delete one entry and verify history/summary refresh.
4. Switch period filters and verify KPI values/charts/history update.
5. Check both dark and light theme and verify chart contrast/readability.
6. Import exported JSON and verify merged history.
7. Export and verify output JSON structure.
8. Restart app and confirm all persisted data remains.

## 10) Suggested Next Engineering Tasks

1. Add undo-delete feedback flow.
2. Add row click selection and keyboard focus states.
3. Add stricter numeric validation and friendly field-level errors.
4. Add Electron Forge packaging config and release scripts.
5. Add a small regression test checklist in DEVLOG.md.
