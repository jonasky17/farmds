'use strict';

// Theme
const html = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');
const THEME_KEY = 'farmds-theme';

function applyTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  themeIcon.className = 'codicon codicon-color-mode';
  themeLabel.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
  window.dispatchEvent(new Event('theme-changed'));
}

themeToggleBtn.addEventListener('click', () => {
  const nextTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
});

applyTheme(localStorage.getItem(THEME_KEY) || 'dark');

// Title bar controls
document.getElementById('btn-close').addEventListener('click', () => window.electronAPI?.closeWindow());
document.getElementById('btn-minimize').addEventListener('click', () => window.electronAPI?.minimizeWindow());
document.getElementById('btn-maximize').addEventListener('click', () => window.electronAPI?.maximizeWindow());

// Activity bar
const activityItems = document.querySelectorAll('.activity-item[data-view]');
const sidebarViews = document.querySelectorAll('.sidebar-view');
const sidebarTitle = document.getElementById('sidebar-title');

const viewTitles = {
  explorer: 'EXPLORER',
  inventory: 'INVENTORY',
  reports: 'REPORTS',
  calendar: 'CALENDAR',
  settings: 'SETTINGS',
};

let currentView = 'explorer';

function switchView(viewId) {
  const sidebar = document.getElementById('sidebar');
  if (viewId === currentView) {
    sidebar.classList.toggle('collapsed');
    return;
  }

  sidebar.classList.remove('collapsed');
  currentView = viewId;

  activityItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.view === viewId);
  });

  sidebarViews.forEach((view) => {
    view.style.display = view.id === `view-${viewId}` ? '' : 'none';
  });

  sidebarTitle.textContent = viewTitles[viewId] || viewId.toUpperCase();
}

activityItems.forEach((item) => {
  item.addEventListener('click', () => switchView(item.dataset.view));
});

// Sidebar section collapse
document.querySelectorAll('.sidebar-section-header').forEach((header) => {
  const chevron = header.querySelector('.chevron');

  header.addEventListener('click', () => {
    const sectionEl = document.getElementById(`section-${header.dataset.section}`);
    if (!sectionEl) return;

    const isHidden = sectionEl.style.display === 'none';
    sectionEl.style.display = isHidden ? '' : 'none';
    header.classList.toggle('collapsed', !isHidden);

    if (chevron) {
      chevron.className = isHidden
        ? 'codicon codicon-chevron-down chevron'
        : 'codicon codicon-chevron-right chevron';
    }
  });
});

// Page navigation and tabs
const navItems = document.querySelectorAll('.nav-item[data-page]');
const pageViews = document.querySelectorAll('.page-view[id^="page-"]');
const tabsContainer = document.getElementById('content-tabs');
const openTabs = new Map();
let activePageId = 'dashboard';

const pageLabels = {
  dashboard: 'Dashboard',
  crops: 'Crops',
  livestock: 'Livestock',
  fields: 'Fields',
  seeds: 'Seeds',
  equipment: 'Equipment',
  supplies: 'Supplies',
  'yield-report': 'Yield Report',
  'expense-report': 'Expense Report',
  'planting-schedule': 'Planting Schedule',
  'harvest-schedule': 'Harvest Schedule',
  appearance: 'Appearance',
  account: 'Account',
};

const pageIcons = {
  dashboard: 'home',
  crops: 'symbol-namespace',
  livestock: 'heart',
  fields: 'map',
  seeds: 'layers',
  equipment: 'tools',
  supplies: 'inbox',
  'yield-report': 'graph-line',
  'expense-report': 'credit-card',
  'planting-schedule': 'list-ordered',
  'harvest-schedule': 'calendar',
  appearance: 'color-mode',
  account: 'account',
};

function openPage(pageId) {
  if (!openTabs.has(pageId)) {
    const label = pageLabels[pageId] || pageId;
    const codiconName = pageIcons[pageId] || 'file';

    const tab = document.createElement('div');
    tab.className = 'content-tab';
    tab.dataset.page = pageId;
    tab.innerHTML = `
      <i class="codicon codicon-${codiconName}" style="font-size:14px;flex-shrink:0;"></i>
      <span>${label}</span>
      <i class="codicon codicon-close tab-close" title="Close" style="margin-left:6px;font-size:12px;opacity:.6;flex-shrink:0;"></i>
    `;

    tab.addEventListener('click', (e) => {
      if (e.target.closest('.tab-close')) {
        closeTab(pageId);
      } else {
        activatePage(pageId);
      }
    });

    tabsContainer.appendChild(tab);
    openTabs.set(pageId, tab);
  }

  activatePage(pageId);
}

function activatePage(pageId) {
  activePageId = pageId;

  openTabs.forEach((tab, id) => {
    tab.classList.toggle('active', id === pageId);
  });

  pageViews.forEach((view) => {
    view.classList.toggle('active', view.id === `page-${pageId}`);
  });

  navItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.page === pageId);
  });
}

function closeTab(pageId) {
  const tab = openTabs.get(pageId);
  if (!tab) return;

  tab.remove();
  openTabs.delete(pageId);

  if (activePageId === pageId) {
    const remaining = [...openTabs.keys()];
    if (remaining.length > 0) {
      activatePage(remaining[remaining.length - 1]);
    } else {
      pageViews.forEach((view) => view.classList.remove('active'));
      navItems.forEach((item) => item.classList.remove('active'));
      activePageId = null;
    }
  }
}

navItems.forEach((item) => {
  item.addEventListener('click', () => openPage(item.dataset.page));
});

openPage('dashboard');

// Sidebar resize
const sidebar = document.getElementById('sidebar');
const resizeHandle = document.getElementById('sidebar-resize');
let isResizing = false;
let startX = 0;
let startWidth = 0;

resizeHandle.addEventListener('mousedown', (e) => {
  isResizing = true;
  startX = e.clientX;
  startWidth = sidebar.offsetWidth;
  resizeHandle.classList.add('dragging');
  document.body.style.cursor = 'ew-resize';
  document.body.style.userSelect = 'none';
});

document.addEventListener('mousemove', (e) => {
  if (!isResizing) return;
  const delta = e.clientX - startX;
  const newWidth = Math.min(480, Math.max(160, startWidth + delta));
  sidebar.style.width = `${newWidth}px`;
});

document.addEventListener('mouseup', () => {
  if (!isResizing) return;
  isResizing = false;
  resizeHandle.classList.remove('dragging');
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
});

// Status bar clock
const statusTime = document.getElementById('status-time');

function updateClock() {
  statusTime.textContent = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

updateClock();
setInterval(updateClock, 30000);

// Dashboard V1 (single-profile mode)
const DASHBOARD_DEFAULT_PROFILE_ID = 'default';

const dashboardForm = document.getElementById('dashboard-entry-form');
const dashboardMessage = document.getElementById('dashboard-form-message');
const snapshotIdInput = document.getElementById('snapshot-id');
const entryDateInput = document.getElementById('entry-date');
const salesInput = document.getElementById('sales');
const expensesInput = document.getElementById('expenses');
const cashOnHandInput = document.getElementById('cash-on-hand');
const accountsReceivableInput = document.getElementById('accounts-receivable');
const inventoryValueInput = document.getElementById('inventory-value');
const notesInput = document.getElementById('notes');
const clearFormButton = document.getElementById('clear-form-btn');
const saveSnapshotButton = document.getElementById('save-snapshot-btn');
const logEntryButton = document.getElementById('log-entry-btn');
const periodChips = document.querySelectorAll('.period-chip[data-period]');
const customRangeFromInput = document.getElementById('custom-range-from');
const customRangeToInput = document.getElementById('custom-range-to');
const applyCustomRangeButton = document.getElementById('apply-custom-range-btn');
const clearCustomRangeButton = document.getElementById('clear-custom-range-btn');
const rangePresetButtons = document.querySelectorAll('.range-preset-btn[data-range-preset]');

const summaryDate = document.getElementById('summary-date');
const summaryPeriodLabel = document.getElementById('summary-period-label');
const summarySales = document.getElementById('summary-sales');
const summaryExpenses = document.getElementById('summary-expenses');
const summaryNetIncome = document.getElementById('summary-net-income');
const summaryCash = document.getElementById('summary-cash');
const summaryAssets = document.getElementById('summary-assets');
const kpiReceivable = document.getElementById('kpi-receivable');
const kpiInventory = document.getElementById('kpi-inventory');
const kpiUpdatedDate = document.getElementById('kpi-updated-date');

const overviewTotalEntries = document.getElementById('overview-total-entries');
const overviewLatestNet = document.getElementById('overview-latest-net');
const overviewLatestAssets = document.getElementById('overview-latest-assets');
const overviewBarChart = document.getElementById('overview-bar-chart');
const salesExpensesChart = document.getElementById('sales-expenses-chart');
const cashTrendChart = document.getElementById('cash-trend-chart');
const assetBreakdownChart = document.getElementById('asset-breakdown-chart');
const assetPie = document.getElementById('asset-pie');
const assetCashLabel = document.getElementById('asset-cash-label');
const assetReceivableLabel = document.getElementById('asset-receivable-label');
const assetInventoryLabel = document.getElementById('asset-inventory-label');
const cashInflow = document.getElementById('cash-inflow');
const cashOutflow = document.getElementById('cash-outflow');
const cashNet = document.getElementById('cash-net');
const historyTableBody = document.getElementById('history-table-body');
const importJsonButton = document.getElementById('import-json-btn');
const exportJsonButton = document.getElementById('export-json-btn');
const toastRegion = document.getElementById('toast-region');
const importLogChip = document.getElementById('import-log-chip');

const reportTabs = document.querySelectorAll('.report-tab[data-report-tab]');
const reportPanels = {
  overview: document.getElementById('report-overview'),
  'sales-expenses': document.getElementById('report-sales-expenses'),
  'cash-flow': document.getElementById('report-cash-flow'),
  history: document.getElementById('report-history'),
};
const chartLegendToggles = document.querySelectorAll('.legend-item.toggleable[data-legend-chart][data-series]');
const chartFullscreenButtons = document.querySelectorAll('.chart-fullscreen-btn[data-target-card]');

let dashboardSnapshots = [];
let selectedSnapshotId = null;
let activePeriod = 'month';
let customRange = { from: null, to: null };
let importInProgress = false;
const hiddenSeriesByChart = {
  'sales-expenses': new Set(),
  'asset-breakdown': new Set(),
};

function toInputDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function setActivePeriodChip(period) {
  periodChips.forEach((button) => {
    button.classList.toggle('active', button.dataset.period === period);
  });
}

function periodLabelText() {
  if (activePeriod === 'today') return 'Today';
  if (activePeriod === 'week') return 'This week';
  if (activePeriod === 'month') return 'This month';
  if (activePeriod === 'year') return 'This year';
  if (activePeriod === 'custom' && customRange.from && customRange.to) {
    return `${formatEntryDate(customRange.from)} to ${formatEntryDate(customRange.to)}`;
  }
  return 'Custom range';
}

function refreshPeriodLabel() {
  if (summaryPeriodLabel) {
    summaryPeriodLabel.textContent = periodLabelText();
  }
}

function applyCustomRangeFilter() {
  const fromValue = customRangeFromInput?.value;
  const toValue = customRangeToInput?.value;

  if (!fromValue || !toValue) {
    showMessage('Select both From and To dates for custom range.', true);
    return;
  }

  const fromDate = new Date(`${fromValue}T00:00:00`);
  const toDate = new Date(`${toValue}T00:00:00`);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    showMessage('Invalid custom range dates.', true);
    return;
  }

  if (fromDate > toDate) {
    showMessage('Custom range start date must be before end date.', true);
    return;
  }

  customRange = { from: fromValue, to: toValue };
  activePeriod = 'custom';
  setActivePeriodChip('custom');
  showMessage('Custom range applied.');
  renderHistoryTable();
}

function setCustomRangeToSnapshotBounds(snapshots) {
  if (!Array.isArray(snapshots) || snapshots.length === 0) return false;

  const dates = snapshots
    .map((entry) => new Date(entry.entry_date))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((a, b) => a - b);

  if (dates.length === 0) return false;

  const from = toInputDateValue(dates[0]);
  const to = toInputDateValue(dates[dates.length - 1]);

  if (customRangeFromInput) customRangeFromInput.value = from;
  if (customRangeToInput) customRangeToInput.value = to;

  customRange = { from, to };
  activePeriod = 'custom';
  setActivePeriodChip('custom');
  return true;
}

function setPresetRange(preset) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let start = new Date(end);

  if (preset === 'last-7') {
    start.setDate(end.getDate() - 6);
  } else if (preset === 'last-30') {
    start.setDate(end.getDate() - 29);
  } else if (preset === 'previous-week') {
    const dayOfWeek = (end.getDay() + 6) % 7;
    const currentWeekStart = new Date(end);
    currentWeekStart.setDate(end.getDate() - dayOfWeek);
    const previousWeekStart = new Date(currentWeekStart);
    previousWeekStart.setDate(currentWeekStart.getDate() - 7);
    const previousWeekEnd = new Date(currentWeekStart);
    previousWeekEnd.setDate(currentWeekStart.getDate() - 1);
    customRangeFromInput.value = toInputDateValue(previousWeekStart);
    customRangeToInput.value = toInputDateValue(previousWeekEnd);
    applyCustomRangeFilter();
    showMessage('Preset applied: Previous week.');
    return;
  } else if (preset === 'qtd') {
    const quarterStartMonth = Math.floor(end.getMonth() / 3) * 3;
    const quarterStart = new Date(end.getFullYear(), quarterStartMonth, 1);
    customRangeFromInput.value = toInputDateValue(quarterStart);
    customRangeToInput.value = toInputDateValue(end);
    applyCustomRangeFilter();
    showMessage('Preset applied: Quarter to date.');
    return;
  } else if (preset === 'previous-month') {
    start = new Date(end.getFullYear(), end.getMonth() - 1, 1);
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0);
    customRangeFromInput.value = toInputDateValue(start);
    customRangeToInput.value = toInputDateValue(prevMonthLastDay);
    applyCustomRangeFilter();
    showMessage('Preset applied: Previous month.');
    return;
  } else {
    return;
  }

  customRangeFromInput.value = toInputDateValue(start);
  customRangeToInput.value = toInputDateValue(end);
  applyCustomRangeFilter();

  if (preset === 'last-7') {
    showMessage('Preset applied: Last 7 days.');
  } else if (preset === 'last-30') {
    showMessage('Preset applied: Last 30 days.');
  }
}

function syncLegendToggleStates() {
  chartLegendToggles.forEach((item) => {
    const chartKey = item.dataset.legendChart;
    const seriesLabel = item.dataset.series;
    if (!chartKey || !seriesLabel) return;

    const hiddenSet = hiddenSeriesByChart[chartKey];
    const isHidden = hiddenSet?.has(seriesLabel);
    item.classList.toggle('is-hidden', Boolean(isHidden));
    item.setAttribute('aria-pressed', String(!isHidden));
  });
}

function getActiveProfileId() {
  return DASHBOARD_DEFAULT_PROFILE_ID;
}

function getSnapshotStorageKey(profileId) {
  return `dashboard_snapshots_${profileId}`;
}

function getDashboardStorageApi() {
  return window.electronAPI?.dashboardStorage || null;
}

function parseNumber(value) {
  if (value === '' || value == null) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function safeNumber(value) {
  return Number.isFinite(value) ? value : 0;
}

function toCurrency(value) {
  return safeNumber(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function toCompactNumber(value) {
  return new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(safeNumber(value));
}

function formatEntryDate(isoDate) {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString();
}

function formatEntryDateCompact(isoDate) {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function formatLongDate(isoDate) {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function themeColor(tokenName, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
  return value || fallback;
}

function computeNetIncome(snapshot) {
  return safeNumber(snapshot.sales) - safeNumber(snapshot.expenses);
}

function computeTotalAssets(snapshot) {
  return (
    safeNumber(snapshot.cash_on_hand) +
    safeNumber(snapshot.accounts_receivable) +
    safeNumber(snapshot.inventory_value)
  );
}

function renderChartSeries(container, entries, seriesList, options = {}) {
  if (!container) return;

  if (!entries || entries.length === 0) {
    container.innerHTML = '<p class="chart-empty">No data for this period.</p>';
    return;
  }

  const width = 920;
  const height = 280;
  const padding = { left: 46, right: 14, top: 10, bottom: 30 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const maxValue = Math.max(
    1,
    ...entries.flatMap((entry) => seriesList.map((series) => safeNumber(series.value(entry))))
  );

  const xFor = (index) => {
    if (entries.length === 1) return padding.left + plotWidth / 2;
    return padding.left + (index / (entries.length - 1)) * plotWidth;
  };

  const yFor = (value) => padding.top + plotHeight - (safeNumber(value) / maxValue) * plotHeight;

  const guideColor = themeColor('--vscode-chart-guide', '#4b567c');
  const lineGuideColor = themeColor('--vscode-charts-lines', '#4c587f');
  const axisColor = themeColor('--vscode-chart-axis', '#8894bc');
  const textColor = themeColor('--vscode-charts-foreground', '#cfd8ff');
  const markerStroke = themeColor('--vscode-editorWidget-background', '#252526');
  const tagBackground = themeColor('--vscode-menu-background', '#252526');
  const tagBorder = themeColor('--vscode-panel-border', '#454545');

  const xLabelStep = Math.max(1, Math.ceil(entries.length / 6));

  const gridLines = Array.from({ length: 5 }).map((_, i) => {
    const ratio = i / 4;
    const y = padding.top + ratio * plotHeight;
    const label = toCompactNumber(maxValue * (1 - ratio));
    return `
      <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="${guideColor}" stroke-dasharray="3 4" stroke-width="1" opacity="0.75" />
      <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" fill="${textColor}" font-size="10" opacity="0.92">${label}</text>
    `;
  }).join('');

  const verticalGuides = entries.map((_, index) => {
    const x = xFor(index);
    return `<line x1="${x}" y1="${padding.top}" x2="${x}" y2="${height - padding.bottom}" stroke="${lineGuideColor}" stroke-width="1" opacity="0.18" />`;
  }).join('');

  const xLabels = entries.map((entry, index) => {
    const x = xFor(index);
    const showLabel = index % xLabelStep === 0 || index === entries.length - 1;
    if (!showLabel) return '';
    return `<text x="${x}" y="${height - 8}" text-anchor="middle" fill="${textColor}" font-size="10" opacity="0.92">${formatEntryDate(entry.entry_date)}</text>`;
  }).join('');

  const seriesSvg = seriesList.map((series) => {
    const values = entries.map((entry, index) => ({
      index,
      value: safeNumber(series.value(entry)),
      date: entry.entry_date,
    }));

    let minPoint = values[0];
    let maxPoint = values[0];
    values.forEach((point) => {
      if (point.value < minPoint.value) minPoint = point;
      if (point.value > maxPoint.value) maxPoint = point;
    });

    const latestPoint = values[values.length - 1];
    const points = entries.map((entry, index) => `${xFor(index)},${yFor(series.value(entry))}`).join(' ');
    const circles = entries.map((entry, index) => {
      const x = xFor(index);
      const value = safeNumber(series.value(entry));
      const y = yFor(value);
      return `<circle class="chart-point" tabindex="0" cx="${x}" cy="${y}" r="3.2" fill="${series.color}" stroke="${markerStroke}" stroke-width="1.3" data-series="${series.label}" data-value="${toCurrency(value)}" data-date="${formatLongDate(entry.entry_date)}" data-kind="" />`;
    }).join('');

    const minX = xFor(minPoint.index);
    const minY = yFor(minPoint.value);
    const maxX = xFor(maxPoint.index);
    const maxY = yFor(maxPoint.value);

    const minMarker = `<circle class="chart-point" tabindex="0" cx="${minX}" cy="${minY}" r="5" fill="none" stroke="${series.color}" stroke-width="2" data-series="${series.label}" data-value="${toCurrency(minPoint.value)}" data-date="${formatLongDate(minPoint.date)}" data-kind="Min" />`;
    const maxMarker = minPoint.index === maxPoint.index
      ? ''
      : `<circle class="chart-point" tabindex="0" cx="${maxX}" cy="${maxY}" r="5" fill="none" stroke="${series.color}" stroke-width="2" data-series="${series.label}" data-value="${toCurrency(maxPoint.value)}" data-date="${formatLongDate(maxPoint.date)}" data-kind="Max" />`;

    const latestX = xFor(latestPoint.index);
    const latestY = yFor(latestPoint.value);
    const latestText = `${series.label}: ${toCompactNumber(latestPoint.value)}`;
    const latestRectWidth = Math.max(64, latestText.length * 7 + 10);
    const useEndAnchor = latestX > width - padding.right - 100;
    const latestTextX = useEndAnchor ? latestX - 8 : latestX + 8;
    const latestRectX = useEndAnchor ? latestTextX - latestRectWidth + 4 : latestTextX - 4;
    const latestRectY = Math.max(padding.top + 2, latestY - 18);
    const latestTextAnchor = useEndAnchor ? 'end' : 'start';
    const latestBadge = `
      <rect x="${latestRectX}" y="${latestRectY}" width="${latestRectWidth}" height="14" rx="4" ry="4" fill="${tagBackground}" stroke="${tagBorder}" stroke-width="1" opacity="0.95" />
      <text x="${latestTextX}" y="${latestRectY + 10}" text-anchor="${latestTextAnchor}" fill="${textColor}" font-size="10">${latestText}</text>
    `;

    return `
      <polyline fill="none" stroke="${series.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${points}" />
      ${circles}
      ${minMarker}
      ${maxMarker}
      ${latestBadge}
    `;
  }).join('');

  container.innerHTML = `
    <div class="chart-tooltip" role="status" aria-live="polite"></div>
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${options.ariaLabel || 'chart'}" style="font-family: 'Cascadia Code', Consolas, 'Courier New', monospace;">
      ${gridLines}
      ${verticalGuides}
      <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="${axisColor}" stroke-width="1" opacity="0.85" />
      <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="${axisColor}" stroke-width="1" />
      ${seriesSvg}
      ${xLabels}
    </svg>
  `;

  const tooltip = container.querySelector('.chart-tooltip');
  const points = container.querySelectorAll('.chart-point');
  const showTooltip = (pointEl) => {
    if (!tooltip || !(pointEl instanceof SVGCircleElement)) return;
    const kindSuffix = pointEl.dataset.kind ? ` (${pointEl.dataset.kind})` : '';
    tooltip.textContent = `${pointEl.dataset.series}${kindSuffix} | ${pointEl.dataset.value} | ${pointEl.dataset.date}`;
    tooltip.classList.add('visible');
  };

  const hideTooltip = () => {
    if (!tooltip) return;
    tooltip.classList.remove('visible');
  };

  const moveTooltip = (event) => {
    if (!tooltip || !container) return;
    const bounds = container.getBoundingClientRect();
    const x = event.clientX - bounds.left + 12;
    const y = event.clientY - bounds.top - 34;
    tooltip.style.left = `${Math.max(8, Math.min(x, bounds.width - 220))}px`;
    tooltip.style.top = `${Math.max(8, y)}px`;
  };

  points.forEach((point) => {
    point.addEventListener('mouseenter', (event) => {
      showTooltip(point);
      moveTooltip(event);
    });
    point.addEventListener('mousemove', moveTooltip);
    point.addEventListener('mouseleave', hideTooltip);
    point.addEventListener('focus', () => {
      showTooltip(point);
      const bounds = point.getBoundingClientRect();
      const syntheticEvent = { clientX: bounds.left + bounds.width / 2, clientY: bounds.top };
      moveTooltip(syntheticEvent);
    });
    point.addEventListener('blur', hideTooltip);
  });
}

function renderTrendCharts(filteredSnapshots) {
  const entries = filteredSnapshots.slice(0, 8).reverse();
  const salesColor = themeColor('--vscode-charts-green', '#22c55e');
  const expenseColor = themeColor('--vscode-charts-red', '#ef4444');
  const cashColor = themeColor('--vscode-charts-blue', '#3b82f6');
  const inventoryColor = themeColor('--vscode-charts-green', '#22c55e');
  const receivableColor = themeColor('--vscode-charts-orange', '#f59e0b');

  const salesExpenseSeries = [
    { label: 'Sales', color: salesColor, value: (entry) => safeNumber(entry.sales) },
    { label: 'Expenses', color: expenseColor, value: (entry) => safeNumber(entry.expenses) },
  ];
  const assetBreakdownSeries = [
    { label: 'Cash', color: cashColor, value: (entry) => safeNumber(entry.cash_on_hand) },
    { label: 'Inventory', color: inventoryColor, value: (entry) => safeNumber(entry.inventory_value) },
    { label: 'Receivables', color: receivableColor, value: (entry) => safeNumber(entry.accounts_receivable) },
  ];

  const visibleSalesExpenseSeries = salesExpenseSeries.filter(
    (series) => !hiddenSeriesByChart['sales-expenses'].has(series.label)
  );
  const visibleAssetBreakdownSeries = assetBreakdownSeries.filter(
    (series) => !hiddenSeriesByChart['asset-breakdown'].has(series.label)
  );

  renderChartSeries(
    salesExpensesChart,
    entries,
    visibleSalesExpenseSeries,
    { ariaLabel: 'Sales and expenses trend chart' }
  );

  renderChartSeries(
    cashTrendChart,
    entries,
    [{ label: 'Cash', color: cashColor, value: (entry) => safeNumber(entry.cash_on_hand) }],
    { ariaLabel: 'Cash on hand trend chart' }
  );

  renderChartSeries(
    assetBreakdownChart,
    entries,
    visibleAssetBreakdownSeries,
    { ariaLabel: 'Asset breakdown over time chart' }
  );
}

function getFilteredSnapshots() {
  const now = new Date();

  return dashboardSnapshots.filter((entry) => {
    const entryDate = new Date(entry.entry_date);
    if (Number.isNaN(entryDate.getTime())) return false;

    if (activePeriod === 'today') {
      return entryDate.toDateString() === now.toDateString();
    }

    if (activePeriod === 'week') {
      const startOfWeek = new Date(now);
      const dayOfWeek = (startOfWeek.getDay() + 6) % 7;
      startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek);
      startOfWeek.setHours(0, 0, 0, 0);
      return entryDate >= startOfWeek;
    }

    if (activePeriod === 'month') {
      return (
        entryDate.getFullYear() === now.getFullYear() &&
        entryDate.getMonth() === now.getMonth()
      );
    }

    if (activePeriod === 'year') {
      return entryDate.getFullYear() === now.getFullYear();
    }

    if (activePeriod === 'custom') {
      if (!customRange.from || !customRange.to) return false;
      const fromDate = new Date(`${customRange.from}T00:00:00`);
      const toDate = new Date(`${customRange.to}T23:59:59`);
      return entryDate >= fromDate && entryDate <= toDate;
    }

    return true;
  });
}

function renderOverviewCharts(activeSnapshot, filteredSnapshots) {
  if (overviewBarChart) {
    const entries = filteredSnapshots.slice().reverse();
    if (entries.length === 0) {
      overviewBarChart.innerHTML = '<p class="overview-bars-empty">No data yet. Create an entry to render charts.</p>';
    } else {
      const isFullscreen = document.fullscreenElement?.id === 'card-overview-sales-expenses';
      const visibleLabelTarget = isFullscreen ? 24 : 12;
      const xLabelStep = Math.max(1, Math.ceil(entries.length / visibleLabelTarget));
      const maxValue = Math.max(
        1,
        ...entries.map((entry) => Math.max(safeNumber(entry.sales), safeNumber(entry.expenses)))
      );

      overviewBarChart.innerHTML = entries
        .map((entry, index) => {
          const salesHeight = Math.max(2, (safeNumber(entry.sales) / maxValue) * 100);
          const expensesHeight = Math.max(2, (safeNumber(entry.expenses) / maxValue) * 100);
          const showCaption = index % xLabelStep === 0 || index === entries.length - 1;
          const captionClass = showCaption ? 'bar-caption' : 'bar-caption is-dim';
          const captionText = showCaption ? formatEntryDateCompact(entry.entry_date) : '...';
          return `
            <div class="bar-group">
              <div class="bar-pair">
                <div class="bar-col sales" style="height:${salesHeight}%" title="Sales: ${toCurrency(entry.sales)}"></div>
                <div class="bar-col expenses" style="height:${expensesHeight}%" title="Expenses: ${toCurrency(entry.expenses)}"></div>
              </div>
              <span class="${captionClass}">${captionText}</span>
            </div>
          `;
        })
        .join('');
    }
  }

  const snapshot = activeSnapshot || {};
  const cash = safeNumber(snapshot.cash_on_hand);
  const receivable = safeNumber(snapshot.accounts_receivable);
  const inventory = safeNumber(snapshot.inventory_value);
  const total = cash + receivable + inventory;

  if (assetCashLabel) assetCashLabel.textContent = toCurrency(cash);
  if (assetReceivableLabel) assetReceivableLabel.textContent = toCurrency(receivable);
  if (assetInventoryLabel) assetInventoryLabel.textContent = toCurrency(inventory);

  if (assetPie) {
    const cashColor = themeColor('--vscode-charts-blue', '#3b82f6');
    const receivableColor = themeColor('--vscode-charts-orange', '#f59e0b');
    const inventoryColor = themeColor('--vscode-charts-green', '#22c55e');
    const emptyColor = themeColor('--vscode-chart-guide', '#3b425f');

    if (total <= 0) {
      assetPie.style.background = `conic-gradient(${emptyColor} 0 100%)`;
    } else {
      const cashPct = (cash / total) * 100;
      const receivablePct = (receivable / total) * 100;
      const secondStop = cashPct + receivablePct;
      assetPie.style.background = `conic-gradient(${cashColor} 0 ${cashPct}%, ${receivableColor} ${cashPct}% ${secondStop}%, ${inventoryColor} ${secondStop}% 100%)`;
    }
  }
}

function loadSnapshotsFallback(profileId) {
  const raw = localStorage.getItem(getSnapshotStorageKey(profileId));
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === 'object' && entry.entry_date)
      .sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
  } catch {
    return [];
  }
}

function persistSnapshotsFallback(profileId, snapshots) {
  localStorage.setItem(getSnapshotStorageKey(profileId), JSON.stringify(snapshots));
}

async function loadSnapshots(profileId) {
  const api = getDashboardStorageApi();
  if (!api) return loadSnapshotsFallback(profileId);

  const snapshots = await api.getSnapshots(profileId);
  if (!Array.isArray(snapshots)) return [];

  return snapshots
    .filter((entry) => entry && typeof entry === 'object' && entry.entry_date)
    .sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
}

async function saveSnapshot(profileId, snapshotPayload) {
  const api = getDashboardStorageApi();
  if (!api) {
    const snapshots = loadSnapshotsFallback(profileId);
    snapshots.push(snapshotPayload);
    snapshots.sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
    persistSnapshotsFallback(profileId, snapshots);
    return snapshotPayload;
  }

  return api.saveSnapshot(profileId, snapshotPayload);
}

async function updateSnapshot(profileId, snapshotId, snapshotPayload) {
  const api = getDashboardStorageApi();
  if (!api) {
    const snapshots = loadSnapshotsFallback(profileId);
    const index = snapshots.findIndex((entry) => Number(entry.id) === Number(snapshotId));
    if (index >= 0) {
      snapshots[index] = { ...snapshotPayload, id: Number(snapshotId) };
      snapshots.sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
      persistSnapshotsFallback(profileId, snapshots);
      return snapshots[index];
    }
    throw new Error('Snapshot not found for update.');
  }

  return api.updateSnapshot(profileId, snapshotId, snapshotPayload);
}

async function deleteSnapshot(profileId, snapshotId) {
  const api = getDashboardStorageApi();
  if (!api) {
    const snapshots = loadSnapshotsFallback(profileId);
    const filtered = snapshots.filter((entry) => Number(entry.id) !== Number(snapshotId));
    if (filtered.length === snapshots.length) {
      throw new Error('Snapshot not found for delete.');
    }
    persistSnapshotsFallback(profileId, filtered);
    return { deleted: true, id: Number(snapshotId) };
  }

  return api.deleteSnapshot(profileId, snapshotId);
}

function showMessage(message, isError = false) {
  dashboardMessage.textContent = message;
  dashboardMessage.style.color = isError
    ? 'var(--vscode-charts-red)'
    : 'var(--vscode-disabledForeground)';
}

function showToast(message, type = 'success', durationMs = 2800) {
  if (!toastRegion || !message) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastRegion.appendChild(toast);

  window.requestAnimationFrame(() => {
    toast.classList.add('visible');
  });

  window.setTimeout(() => {
    toast.classList.remove('visible');
    window.setTimeout(() => {
      toast.remove();
    }, 180);
  }, durationMs);
}

function setImportLog(text, isError = false) {
  if (!importLogChip) return;
  importLogChip.textContent = text;
  importLogChip.style.borderColor = isError
    ? 'var(--vscode-charts-red)'
    : 'var(--vscode-panel-border)';
}

function clearForm(resetMessage = true) {
  snapshotIdInput.value = '';
  entryDateInput.value = '';
  salesInput.value = '';
  expensesInput.value = '';
  cashOnHandInput.value = '';
  accountsReceivableInput.value = '';
  inventoryValueInput.value = '';
  notesInput.value = '';
  saveSnapshotButton.textContent = 'Save Snapshot';

  if (resetMessage) {
    showMessage('');
  }
}

function fillForm(snapshot) {
  snapshotIdInput.value = String(snapshot.id);
  entryDateInput.value = snapshot.entry_date ? snapshot.entry_date.slice(0, 10) : '';
  salesInput.value = snapshot.sales ?? '';
  expensesInput.value = snapshot.expenses ?? '';
  cashOnHandInput.value = snapshot.cash_on_hand ?? '';
  accountsReceivableInput.value = snapshot.accounts_receivable ?? '';
  inventoryValueInput.value = snapshot.inventory_value ?? '';
  notesInput.value = snapshot.notes ?? '';
  saveSnapshotButton.textContent = 'Update Snapshot';
}

function getSelectedOrLatestSnapshot() {
  const filteredSnapshots = getFilteredSnapshots();
  if (filteredSnapshots.length === 0) return null;
  if (selectedSnapshotId == null) return filteredSnapshots[0];
  return (
    filteredSnapshots.find((entry) => entry.id === selectedSnapshotId) ||
    filteredSnapshots[0]
  );
}

function renderSummary() {
  const activeSnapshot = getSelectedOrLatestSnapshot();
  const filteredSnapshots = getFilteredSnapshots();
  refreshPeriodLabel();

  if (!activeSnapshot) {
    summaryDate.textContent = '-';
    summarySales.textContent = '0.00';
    summaryExpenses.textContent = '0.00';
    summaryNetIncome.textContent = '0.00';
    summaryCash.textContent = '0.00';
    summaryAssets.textContent = '0.00';
    kpiReceivable.textContent = '0.00';
    kpiInventory.textContent = '0.00';
    if (kpiUpdatedDate) kpiUpdatedDate.textContent = formatLongDate(new Date());
    overviewLatestNet.textContent = '0.00';
    overviewLatestAssets.textContent = '0.00';
    cashInflow.textContent = '0.00';
    cashOutflow.textContent = '0.00';
    cashNet.textContent = '0.00';
    overviewTotalEntries.textContent = String(filteredSnapshots.length);
    renderOverviewCharts(null, filteredSnapshots);
    renderTrendCharts(filteredSnapshots);
    return;
  }

  const periodTotals = filteredSnapshots.reduce(
    (totals, snapshot) => {
      totals.sales += safeNumber(snapshot.sales);
      totals.expenses += safeNumber(snapshot.expenses);
      totals.cash += safeNumber(snapshot.cash_on_hand);
      totals.receivable += safeNumber(snapshot.accounts_receivable);
      totals.inventory += safeNumber(snapshot.inventory_value);
      return totals;
    },
    { sales: 0, expenses: 0, cash: 0, receivable: 0, inventory: 0 }
  );

  const sales = periodTotals.sales;
  const expenses = periodTotals.expenses;
  const netIncome = sales - expenses;
  const totalAssets = periodTotals.cash + periodTotals.receivable + periodTotals.inventory;
  const inflow = sales + periodTotals.receivable;
  const outflow = expenses;
  const netCashFlow = inflow - outflow;

  summaryDate.textContent = formatEntryDate(activeSnapshot.entry_date);
  if (kpiUpdatedDate) {
    kpiUpdatedDate.textContent = formatLongDate(activeSnapshot.entry_date);
  }
  summarySales.textContent = toCurrency(sales);
  summaryExpenses.textContent = toCurrency(expenses);
  summaryNetIncome.textContent = toCurrency(netIncome);
  summaryCash.textContent = toCurrency(periodTotals.cash);
  kpiReceivable.textContent = toCurrency(periodTotals.receivable);
  kpiInventory.textContent = toCurrency(periodTotals.inventory);
  summaryAssets.textContent = toCurrency(totalAssets);

  overviewLatestNet.textContent = toCurrency(computeNetIncome(activeSnapshot));
  overviewLatestAssets.textContent = toCurrency(computeTotalAssets(activeSnapshot));

  cashInflow.textContent = toCurrency(inflow);
  cashOutflow.textContent = toCurrency(outflow);
  cashNet.textContent = toCurrency(netCashFlow);
  overviewTotalEntries.textContent = String(filteredSnapshots.length);
  renderOverviewCharts(activeSnapshot, filteredSnapshots);
  renderTrendCharts(filteredSnapshots);
}

function renderHistoryTable() {
  const filteredSnapshots = getFilteredSnapshots();

  if (filteredSnapshots.length === 0) {
    historyTableBody.innerHTML = '<tr><td colspan="6" class="history-empty">No snapshots found for this period.</td></tr>';
    renderSummary();
    return;
  }

  historyTableBody.innerHTML = filteredSnapshots
    .map((entry) => {
      const netIncome = computeNetIncome(entry);
      const totalAssets = computeTotalAssets(entry);
      const selectedClass = selectedSnapshotId === entry.id ? 'data-selected="true"' : '';

      return `
        <tr ${selectedClass} data-row-id="${entry.id}" tabindex="0">
          <td>${formatEntryDate(entry.entry_date)}</td>
          <td>${toCurrency(entry.sales)}</td>
          <td>${toCurrency(entry.expenses)}</td>
          <td>${toCurrency(netIncome)}</td>
          <td>${toCurrency(totalAssets)}</td>
          <td>
            <div class="history-actions">
              <button type="button" class="dashboard-btn history-select" data-id="${entry.id}">Select</button>
              <button type="button" class="dashboard-btn history-edit" data-id="${entry.id}">Edit</button>
              <button type="button" class="dashboard-btn history-delete" data-id="${entry.id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  renderSummary();
}

async function refreshDashboard(profileId, preserveSelection = false) {
  const previousSelection = selectedSnapshotId;
  dashboardSnapshots = await loadSnapshots(profileId);
  const filteredSnapshots = getFilteredSnapshots();

  if (preserveSelection) {
    selectedSnapshotId = filteredSnapshots.some((item) => item.id === previousSelection)
      ? previousSelection
      : filteredSnapshots[0]?.id ?? null;
  } else {
    selectedSnapshotId = filteredSnapshots[0]?.id ?? null;
  }

  renderHistoryTable();
}

function activateReportTab(tabId) {
  reportTabs.forEach((button) => {
    button.classList.toggle('active', button.dataset.reportTab === tabId);
  });

  Object.keys(reportPanels).forEach((key) => {
    reportPanels[key].classList.toggle('active', key === tabId);
  });
}

if (dashboardForm) {
  const profileId = getActiveProfileId();

  syncLegendToggleStates();

  const toggleLegendSeries = (legendItem) => {
    const chartKey = legendItem.dataset.legendChart;
    const seriesLabel = legendItem.dataset.series;
    if (!chartKey || !seriesLabel || !hiddenSeriesByChart[chartKey]) return;

    const allSeries = Array.from(chartLegendToggles)
      .filter((item) => item.dataset.legendChart === chartKey)
      .map((item) => item.dataset.series)
      .filter(Boolean);

    const hiddenSet = hiddenSeriesByChart[chartKey];
    if (hiddenSet.has(seriesLabel)) {
      hiddenSet.delete(seriesLabel);
      showMessage('');
    } else {
      const visibleCount = allSeries.length - hiddenSet.size;
      if (visibleCount <= 1) {
        legendItem.classList.add('is-locked');
        showMessage('At least one chart series must remain visible.');
        window.setTimeout(() => {
          legendItem.classList.remove('is-locked');
        }, 420);
        return;
      }
      hiddenSet.add(seriesLabel);
      showMessage('');
    }

    syncLegendToggleStates();
    renderHistoryTable();
  };

  chartLegendToggles.forEach((item) => {
    item.addEventListener('click', () => toggleLegendSeries(item));
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      toggleLegendSeries(item);
    });
  });

  window.addEventListener('theme-changed', () => {
    renderHistoryTable();
  });

  refreshDashboard(profileId).catch((error) => {
    showMessage(error.message || 'Failed to load snapshots.', true);
  });

  dashboardForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const profileId = getActiveProfileId();
    const entryDate = entryDateInput.value;

    if (!entryDate) {
      showMessage('Entry date is required.', true);
      return;
    }

    const existingSnapshotId = snapshotIdInput.value ? Number(snapshotIdInput.value) : null;

    const snapshotPayload = {
      profile_id: profileId,
      entry_date: new Date(`${entryDate}T00:00:00.000Z`).toISOString(),
      sales: parseNumber(salesInput.value),
      expenses: parseNumber(expensesInput.value),
      cash_on_hand: parseNumber(cashOnHandInput.value),
      accounts_receivable: parseNumber(accountsReceivableInput.value),
      inventory_value: parseNumber(inventoryValueInput.value),
      notes: notesInput.value.trim() || null,
    };

    try {
      let savedSnapshot;
      if (existingSnapshotId) {
        savedSnapshot = await updateSnapshot(profileId, existingSnapshotId, snapshotPayload);
        showMessage('Snapshot updated.');
        showToast('Entry updated successfully.', 'success');
      } else {
        savedSnapshot = await saveSnapshot(profileId, snapshotPayload);
        showMessage('Snapshot created.');
        showToast('Entry saved successfully.', 'success');
      }

      selectedSnapshotId = Number(savedSnapshot.id);
      await refreshDashboard(profileId, true);
      clearForm(false);
    } catch (error) {
      showMessage(error.message || 'Failed to save snapshot.', true);
      showToast(error.message || 'Failed to save entry.', 'error', 3200);
    }
  });

  clearFormButton.addEventListener('click', () => {
    clearForm();
  });

  historyTableBody.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const row = target.closest('tr[data-row-id]');
    if (row && !target.closest('button[data-id]')) {
      const rowId = Number(row.dataset.rowId);
      const snapshot = dashboardSnapshots.find((entry) => entry.id === rowId);
      if (!snapshot) return;

      selectedSnapshotId = snapshot.id;
      renderHistoryTable();
      showMessage('Snapshot selected.');
      return;
    }

    const rowAction = target.closest('button[data-id]');
    if (!rowAction) return;

    const snapshotId = Number(rowAction.dataset.id);
    const snapshot = dashboardSnapshots.find((entry) => entry.id === snapshotId);
    if (!snapshot) return;

    if (rowAction.classList.contains('history-select')) {
      selectedSnapshotId = snapshot.id;
      renderHistoryTable();
      showMessage('Snapshot selected.');
      return;
    }

    if (rowAction.classList.contains('history-edit')) {
      selectedSnapshotId = snapshot.id;
      fillForm(snapshot);
      renderHistoryTable();
      showMessage('Editing selected snapshot.');
      return;
    }

    if (rowAction.classList.contains('history-delete')) {
      const profileId = getActiveProfileId();
      const confirmDelete = window.confirm('Delete this snapshot? This action cannot be undone.');
      if (!confirmDelete) return;

      deleteSnapshot(profileId, snapshotId)
        .then(async () => {
          if (selectedSnapshotId === snapshotId) {
            selectedSnapshotId = null;
          }
          clearForm();
          await refreshDashboard(profileId, true);
          showMessage('Snapshot deleted.');
        })
        .catch((error) => {
          showMessage(error.message || 'Failed to delete snapshot.', true);
        });
    }
  });

  historyTableBody.addEventListener('keydown', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const row = target.closest('tr[data-row-id]');
    if (!row) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      const rows = Array.from(historyTableBody.querySelectorAll('tr[data-row-id]'));
      const currentIndex = rows.indexOf(row);
      if (currentIndex < 0) return;

      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = Math.min(rows.length - 1, Math.max(0, currentIndex + direction));
      rows[nextIndex].focus();
      return;
    }

    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();

    const rowId = Number(row.dataset.rowId);
    const snapshot = dashboardSnapshots.find((entry) => entry.id === rowId);
    if (!snapshot) return;

    selectedSnapshotId = snapshot.id;
    renderHistoryTable();
    showMessage('Snapshot selected.');
  });

  reportTabs.forEach((button) => {
    button.addEventListener('click', () => activateReportTab(button.dataset.reportTab));
  });

  periodChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const nextPeriod = chip.dataset.period || 'month';

      if (nextPeriod === 'custom') {
        if (!customRangeFromInput.value || !customRangeToInput.value) {
          const today = new Date();
          const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
          customRangeFromInput.value = toInputDateValue(currentMonthStart);
          customRangeToInput.value = toInputDateValue(today);
        }
        applyCustomRangeFilter();
        return;
      }

      setActivePeriodChip(nextPeriod);
      activePeriod = nextPeriod;
      showMessage('');

      const filteredSnapshots = getFilteredSnapshots();
      if (!filteredSnapshots.some((entry) => entry.id === selectedSnapshotId)) {
        selectedSnapshotId = filteredSnapshots[0]?.id ?? null;
      }

      renderHistoryTable();
    });
  });

  applyCustomRangeButton?.addEventListener('click', () => {
    applyCustomRangeFilter();
  });

  rangePresetButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const preset = button.dataset.rangePreset;
      if (!preset) return;
      setPresetRange(preset);
    });
  });

  chartFullscreenButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const cardId = button.dataset.targetCard;
      if (!cardId) return;
      const card = document.getElementById(cardId);
      if (!card) return;

      if (document.fullscreenElement === card) {
        await document.exitFullscreen();
        return;
      }

      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }

      if (card.requestFullscreen) {
        await card.requestFullscreen();
      }
    });
  });

  document.addEventListener('fullscreenchange', () => {
    chartFullscreenButtons.forEach((button) => {
      const cardId = button.dataset.targetCard;
      if (!cardId) return;
      const card = document.getElementById(cardId);
      const isActive = document.fullscreenElement === card;
      const label = isActive ? 'Exit fullscreen' : 'Enter fullscreen';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });

    if (document.fullscreenElement?.id === 'card-overview-sales-expenses' ||
        !document.fullscreenElement) {
      renderHistoryTable();
    }
  });

  clearCustomRangeButton?.addEventListener('click', () => {
    customRange = { from: null, to: null };
    if (customRangeFromInput) customRangeFromInput.value = '';
    if (customRangeToInput) customRangeToInput.value = '';
    activePeriod = 'month';
    setActivePeriodChip('month');
    showMessage('Custom range cleared.');
    renderHistoryTable();
  });

  if (logEntryButton) {
    logEntryButton.addEventListener('click', () => {
      const entryCard = document.getElementById('dashboard-entry-card');
      entryCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      entryDateInput.focus();
    });
  }

  importJsonButton.addEventListener('click', async () => {
    if (importInProgress) return;

    const profileId = getActiveProfileId();
    const api = getDashboardStorageApi();

    if (!api) {
      showMessage('Import is only available in Electron desktop mode.', true);
      return;
    }

    try {
      importInProgress = true;
      importJsonButton.disabled = true;
      showMessage('Waiting for import file selection...');
      const result = await api.importSnapshots(profileId);
      if (result?.canceled) {
        showMessage('Import canceled.');
        setImportLog('Import log: canceled');
        console.info('[dashboard import] canceled by user');
        return;
      }

      const importedCount = result?.imported ?? 0;
      const fileNameFromPath = typeof result?.filePath === 'string'
        ? result.filePath.split('\\').pop()?.split('/').pop()
        : '';
      const fileName = result?.fileName || fileNameFromPath || 'unknown file';
      const importedItems = Array.isArray(result?.importedItems) ? result.importedItems : [];
      const importedAt = new Date().toLocaleString();
      
      console.group('[dashboard import]');
      console.info(`file=${fileName} imported=${importedCount} at=${importedAt}`);
      console.info('imported content (full JSON):');
      console.log(importedItems);
      console.log(JSON.stringify(importedItems, null, 2));
      console.groupEnd();

      // Set custom range based on imported items BEFORE refreshing dashboard
      if (importedItems.length > 0) {
        console.info('[dashboard import] Setting custom date range to imported data bounds...');
        setCustomRangeToSnapshotBounds(importedItems);
      }

      // Reload dashboard with new data - will now use the custom range we just set
      await refreshDashboard(profileId, true);
      
      setImportLog(`Import log: ${fileName} | ${importedCount} row(s) | ${importedAt}`);

      showMessage(`Imported ${importedCount} snapshot(s) from ${fileName}. Switched to imported date range.`);
      showToast(`Import successful: ${importedCount} from ${fileName}.`, 'success');
    } catch (error) {
      showMessage(error.message || 'Failed to import snapshots.', true);
      setImportLog('Import log: failed', true);
      console.error('[dashboard import] failed', error);
      showToast(error.message || 'Failed to import snapshots.', 'error', 3400);
    } finally {
      importInProgress = false;
      importJsonButton.disabled = false;
    }
  });

  exportJsonButton.addEventListener('click', async () => {
    const profileId = getActiveProfileId();
    const api = getDashboardStorageApi();

    if (!api) {
      showMessage('Export is only available in Electron desktop mode.', true);
      return;
    }

    try {
      const result = await api.exportSnapshots(profileId);
      if (result?.canceled) {
        showMessage('Export canceled.');
        return;
      }

      showMessage(`Exported ${result?.exported ?? 0} snapshot(s).`);
      showToast(`Export successful: ${result?.exported ?? 0} snapshot(s).`, 'success');
    } catch (error) {
      showMessage(error.message || 'Failed to export snapshots.', true);
      showToast(error.message || 'Failed to export snapshots.', 'error', 3400);
    }
  });
}
