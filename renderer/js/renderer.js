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

// Dashboard V1 (business-profile mode)
const DASHBOARD_DEFAULT_PROFILE_ID = 'default';
const DASHBOARD_DEFAULT_PROFILE_NAME = 'Default Business';
const DASHBOARD_PROFILE_LIST_KEY = 'dashboard-business-profiles';
const DASHBOARD_ACTIVE_PROFILE_KEY = 'dashboard-active-profile-id';

const dashboardForm = document.getElementById('dashboard-entry-form');
const dashboardMessage = document.getElementById('dashboard-form-message');
const snapshotIdInput = document.getElementById('snapshot-id');
const entryDateInput = document.getElementById('entry-date');
const salesInput = document.getElementById('sales');
const expensesInput = document.getElementById('expenses');
const cashOnHandInput = document.getElementById('cash-on-hand');
const accountsReceivableInput = document.getElementById('accounts-receivable');
const inventoryValueInput = document.getElementById('inventory-value');
const totalChickensInput = document.getElementById('total-chickens');
const chickensDiedInput = document.getElementById('chickens-died');
const notesInput = document.getElementById('notes');
const clearFormButton = document.getElementById('clear-form-btn');
const saveSnapshotButton = document.getElementById('save-snapshot-btn');
const logEntryButton = document.getElementById('log-entry-btn');
const dashboardEntryOverlay = document.getElementById('dashboard-entry-overlay');
const dashboardEntryDrawerCloseButton = document.getElementById('close-entry-drawer-btn');
const dashboardEntryBackdrop = document.getElementById('dashboard-entry-backdrop');
const periodChips = document.querySelectorAll('.period-chip[data-period]');
const customRangeFromInput = document.getElementById('custom-range-from');
const customRangeToInput = document.getElementById('custom-range-to');
const customRangePresetSelect = document.getElementById('custom-range-preset');
const applyCustomRangeButton = document.getElementById('apply-custom-range-btn');
const clearCustomRangeButton = document.getElementById('clear-custom-range-btn');
const businessProfileSelect = document.getElementById('business-profile-select');
const createBusinessProfileButton = document.getElementById('create-business-profile-btn');
const clearBusinessDataButton = document.getElementById('clear-business-data-btn');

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
const mortalityTotalChickens = document.getElementById('mortality-total-chickens');
const mortalityTotalDied = document.getElementById('mortality-total-died');
const mortalityRate = document.getElementById('mortality-rate');
const mortalityDiedLabel = document.getElementById('mortality-died-label');
const mortalityScopeChips = document.querySelectorAll('.mortality-scope-chip[data-mortality-scope]');
const openMortalityEntryButton = document.getElementById('open-mortality-entry-btn');
const openMortalityHistoryButton = document.getElementById('open-mortality-history-btn');
const mortalityEntryOverlay = document.getElementById('mortality-entry-overlay');
const closeMortalityEntryButton = document.getElementById('close-mortality-entry-btn');
const mortalityEntryBackdrop = document.getElementById('mortality-entry-backdrop');
const mortalityHistoryOverlay = document.getElementById('mortality-history-overlay');
const closeMortalityHistoryButton = document.getElementById('close-mortality-history-btn');
const mortalityHistoryBackdrop = document.getElementById('mortality-history-backdrop');
const mortalityHistoryBody = document.getElementById('mortality-history-body');
const mortalityHistorySearchInput = document.getElementById('mortality-history-search-input');
const toggleMortalitySortButton = document.getElementById('toggle-mortality-sort-btn');
const mortalityHistorySummaryRecords = document.getElementById('mortality-history-summary-records');
const mortalityHistorySummaryDied = document.getElementById('mortality-history-summary-died');
const mortalityHistorySummaryRate = document.getElementById('mortality-history-summary-rate');
const mortalityHistoryFilterFromInput = document.getElementById('mortality-history-filter-from');
const mortalityHistoryFilterToInput = document.getElementById('mortality-history-filter-to');
const clearMortalityHistoryFilterButton = document.getElementById('clear-mortality-history-filter-btn');
const mortalityPaginationSummary = document.getElementById('mortality-pagination-summary');
const mortalityPaginationPage = document.getElementById('mortality-pagination-page');
const mortalityPrevPageButton = document.getElementById('mortality-prev-page-btn');
const mortalityNextPageButton = document.getElementById('mortality-next-page-btn');
const mortalityPageSizeSelect = document.getElementById('mortality-page-size');
const mortalityEntryForm = document.getElementById('mortality-entry-form');
const mortalityEditSnapshotIdInput = document.getElementById('mortality-edit-snapshot-id');
const mortalityEntryDateInput = document.getElementById('mortality-entry-date');
const mortalityTotalChickensInput = document.getElementById('mortality-total-chickens-input');
const mortalityChickensDiedInput = document.getElementById('mortality-chickens-died-input');
const mortalityFormMessage = document.getElementById('mortality-form-message');
const saveMortalityEntryButton = document.getElementById('save-mortality-entry-btn');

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
const historySearchInput = document.getElementById('history-search-input');
const historySearchClearButton = document.getElementById('history-search-clear-btn');
const historyQueryChip = document.getElementById('history-query-chip');
const historyPaginationSummary = document.getElementById('history-pagination-summary');
const historyPaginationPage = document.getElementById('history-pagination-page');
const historyPrevPageButton = document.getElementById('history-prev-page-btn');
const historyNextPageButton = document.getElementById('history-next-page-btn');
const historyPageSizeSelect = document.getElementById('history-page-size');
const importJsonButton = document.getElementById('import-json-btn');
const exportJsonButton = document.getElementById('export-json-btn');
const imageReportButton = document.getElementById('image-report-btn');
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
let activeProfileId = DASHBOARD_DEFAULT_PROFILE_ID;
let businessProfiles = [];
let activePeriod = 'all';
let customRange = { from: null, to: null };
let importInProgress = false;
let historySearchQuery = '';
let historySearchDebounceTimer = null;
let mortalityHistorySearchQuery = '';
let mortalityHistorySortDirection = 'desc';
let mortalityHistoryDateRange = { from: null, to: null };
let mortalitySummaryScope = 'period';
let historyPage = 1;
let historyPageSize = 25;
let mortalityHistoryPage = 1;
let mortalityHistoryPageSize = 25;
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

function enableDatePickerOnClick(input) {
  if (!(input instanceof HTMLInputElement)) return;
  if (input.type !== 'date') return;
  if (typeof input.showPicker !== 'function') return;

  input.addEventListener('click', () => {
    try {
      input.showPicker();
    } catch {
      // Ignore browsers or states where the picker cannot be opened.
    }
  });
}

function setActivePeriodChip(period) {
  periodChips.forEach((button) => {
    button.classList.toggle('active', button.dataset.period === period);
  });
  const toolbar = document.getElementById('dashboard-toolbar');
  toolbar?.classList.toggle('custom-active', period === 'custom');
}

function periodLabelText() {
  if (activePeriod === 'all') return 'All time';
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
  historyPage = 1;
  mortalityHistoryPage = 1;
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
  historyPage = 1;
  mortalityHistoryPage = 1;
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

async function generateImageReport() {
  try {
  const api = getDashboardStorageApi();
  if (!api?.captureRegion) {
    showToast('Image report requires Electron desktop mode.', 'error');
    return;
  }

  const filteredSnaps = getFilteredSnapshots();
  if (filteredSnaps.length === 0) {
    showToast('No data in the current period to generate a report.', 'error');
    return;
  }

  if (api?.generateImageReportBundleOffscreen) {
    const previousMarkup = imageReportButton?.innerHTML || '';
    const overlayId = 'report-export-progress-overlay';

    const showOffscreenProgressOverlay = (message) => {
      let overlay = document.getElementById(overlayId);
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = overlayId;
        overlay.className = 'report-export-progress-overlay';
        overlay.innerHTML = `
          <div class="report-export-progress-panel" role="status" aria-live="polite" aria-busy="true">
            <i class="codicon codicon-loading codicon-modifier-spin" aria-hidden="true"></i>
            <h3>Generating image report</h3>
            <p class="report-export-progress-message"></p>
          </div>
        `;
        document.body.appendChild(overlay);
      }

      const messageEl = overlay.querySelector('.report-export-progress-message');
      if (messageEl) {
        messageEl.textContent = String(message || 'Please wait...');
      }
      overlay.classList.add('visible');
    };

    const hideOffscreenProgressOverlay = () => {
      const overlay = document.getElementById(overlayId);
      if (overlay) {
        overlay.remove();
      }
    };

    try {
      if (imageReportButton) {
        imageReportButton.disabled = true;
        imageReportButton.innerHTML = '<i class="codicon codicon-loading codicon-modifier-spin" aria-hidden="true"></i><span>Generating image report...</span>';
      }
      showOffscreenProgressOverlay('Preparing hidden export worker...');

      const hiddenSeriesState = Object.fromEntries(
        Object.entries(hiddenSeriesByChart).map(([key, hiddenSet]) => [key, Array.from(hiddenSet || [])])
      );

      const profileId = getActiveProfileId();
      const profileSlug = String(profileId || 'default')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'default';
      const now = new Date().toISOString().slice(0, 10);

      const result = await api.generateImageReportBundleOffscreen({
        profileId,
        activePeriod,
        customRange,
        hiddenSeriesByChart: hiddenSeriesState,
        theme: html.getAttribute('data-theme') || 'dark',
        suggestedName: `dashboard-chart-report-${profileSlug}-${now}.zip`,
      });

      if (!result?.canceled) {
        showToast(`Saved ${result?.saved ?? 0} chart image(s) as ZIP.`, 'success');
      }
      return;
    } catch (err) {
      console.warn('Offscreen report export failed, falling back to live capture.', err);
      showToast('Offscreen export failed; using live capture fallback.', 'info', 2200);
    } finally {
      hideOffscreenProgressOverlay();
      if (imageReportButton) {
        imageReportButton.disabled = false;
        imageReportButton.innerHTML = previousMarkup || '<i class="codicon codicon-graph" aria-hidden="true"></i><span>Image Report</span>';
      }
    }
  }

  const totalChartsToCapture = 5;
  const originalReportButtonMarkup = imageReportButton?.innerHTML || '';

  const updateReportProgress = (current, total, label = '') => {
    if (!imageReportButton) return;
    imageReportButton.disabled = true;
    const text = label || (total ? `Generating ${current}/${total}...` : 'Generating...');
    imageReportButton.innerHTML = `<i class="codicon codicon-loading codicon-modifier-spin" aria-hidden="true"></i><span>${text}</span>`;
  };

  const resetReportProgress = () => {
    if (!imageReportButton) return;
    imageReportButton.disabled = false;
    if (originalReportButtonMarkup) {
      imageReportButton.innerHTML = originalReportButtonMarkup;
    }
  };

  const toFileSlug = (value) => {
    return String(value || 'chart')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'chart';
  };

  // Helper: wait two animation frames so the DOM has fully painted
  const waitForPaint = () => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

  const waitForLayoutSettle = (delayMs = 70) => new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });

  // Decode capture into a draw-ready source with explicit dimensions and cleanup.
  const decodeCapture = async (base64) => {
    if (!base64 || typeof base64 !== 'string' || base64.length === 0) {
      throw new Error('Invalid base64 image payload.');
    }

    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: 'image/png' });

    if (typeof window.createImageBitmap === 'function') {
      const bitmap = await window.createImageBitmap(blob);
      return {
        source: bitmap,
        sourceW: bitmap.width,
        sourceH: bitmap.height,
        cleanup: () => {
          if (typeof bitmap.close === 'function') {
            bitmap.close();
          }
        },
      };
    }

    const objectUrl = URL.createObjectURL(blob);
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Image failed to load from capture payload.'));
        img.src = objectUrl;
      });

      return {
        source: image,
        sourceW: image.naturalWidth,
        sourceH: image.naturalHeight,
        cleanup: () => {
          URL.revokeObjectURL(objectUrl);
        },
      };
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      throw error;
    }
  };

  // Helper: activate a report tab and wait for paint
  const activateTab = async (tabId) => {
    activateReportTab(tabId);
    await waitForPaint();
    await waitForLayoutSettle();
  };

  // Scroll an element so it is fully in view, then wait for paint
  const scrollIntoViewAndWait = async (el) => {
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    await waitForPaint();
    await waitForLayoutSettle();
  };

  const setExportCaptureFocus = async (el, enabled) => {
    if (!(el instanceof HTMLElement)) return;
    el.classList.toggle('report-export-focus', enabled);

    // Re-render charts after layout mode changes so captures use large export dimensions.
    renderHistoryTable();
    await waitForPaint();
    await waitForLayoutSettle(120);
  };

  // Capture a DOM element using Electron's capturePage (real pixel screenshot)
  const captureCard = async (el) => {
    const rect = el.getBoundingClientRect();

    const viewportW = window.innerWidth || document.documentElement.clientWidth || 0;
    const viewportH = window.innerHeight || document.documentElement.clientHeight || 0;
    const x = Math.max(0, Math.floor(rect.left));
    const y = Math.max(0, Math.floor(rect.top));
    const maxW = Math.max(0, viewportW - x);
    const maxH = Math.max(0, viewportH - y);

    const region = {
      x,
      y,
      width: Math.min(Math.ceil(rect.width), maxW),
      height: Math.min(Math.ceil(rect.height), maxH),
    };

    if (region.width <= 0 || region.height <= 0) return null;
    const base64 = await api.captureRegion(region);
    const decoded = await decodeCapture(base64);
    // capturePage returns device pixels; logical size is what we want for layout
    return { ...decoded, logicalW: region.width, logicalH: region.height };
  };

  // ── Capture all 5 chart cards ──────────────────────────────────────────────
  // Each entry: { tabId, cardId, title }
  const chartDefs = [
    { tabId: 'overview',        cardId: 'card-overview-sales-expenses', title: 'Sales vs Expenses' },
    { tabId: 'overview',        cardId: 'card-overview-assets',          title: 'Asset Allocation (Latest)' },
    { tabId: 'sales-expenses',  cardId: 'card-report-sales-expenses',    title: 'Sales and Expenses Trend' },
    { tabId: 'cash-flow',       cardId: 'card-report-cash-trend',        title: 'Cash on Hand Trend' },
    { tabId: 'cash-flow',       cardId: 'card-report-asset-breakdown',   title: 'Asset Breakdown Over Time' },
  ];

  // Remember which tab was active so we can restore it
  const originalActiveTab = Object.keys(reportPanels).find(
    (k) => reportPanels[k]?.classList.contains('active')
  ) || 'overview';

  const captures = [];
  const captureCleanup = [];
  let lastTab = null;

  document.body.classList.add('report-export-active');
  updateReportProgress(0, totalChartsToCapture, 'Preparing charts...');

  for (let index = 0; index < chartDefs.length; index += 1) {
    const def = chartDefs[index];
    updateReportProgress(index + 1, chartDefs.length);

    if (def.tabId !== lastTab) {
      await activateTab(def.tabId);
      lastTab = def.tabId;
    }
    const el = document.getElementById(def.cardId);
    if (!el) {
      console.warn(`Chart element not found: ${def.cardId}`);
      continue;
    }

    try {
      await scrollIntoViewAndWait(el);
      await setExportCaptureFocus(el, true);
      await waitForPaint();
      const capture = await captureCard(el);
      if (capture) {
        captures.push({ title: def.title, ...capture });
        captureCleanup.push(capture.cleanup);
      } else {
        console.warn(`Failed to capture ${def.cardId}: zero dimensions`);
      }
    } catch (err) {
      console.error(`Failed to capture ${def.cardId}:`, err);
    } finally {
      await setExportCaptureFocus(el, false);
    }
  }

  // Restore original tab
  activateReportTab(originalActiveTab);

  if (captures.length === 0) {
    showToast('No charts could be captured.', 'error');
    return;
  }

  const bundleEntries = captures.map((capture, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = capture.sourceW;
    canvas.height = capture.sourceH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to create image canvas context.');
    }

    if (!capture.source || !capture.sourceW || !capture.sourceH) {
      throw new Error(`Invalid image dimensions for ${capture.title}.`);
    }

    ctx.drawImage(capture.source, 0, 0, capture.sourceW, capture.sourceH, 0, 0, capture.sourceW, capture.sourceH);

    const prefix = String(index + 1).padStart(2, '0');
    const fileName = `${prefix}-${toFileSlug(capture.title)}.png`;
    const base64 = canvas.toDataURL('image/png').split(',')[1];

    return {
      name: fileName,
      base64,
    };
  });

  const now = new Date().toISOString().slice(0, 10);
  const profileSlug = toFileSlug(getActiveProfileId());

    try {
    updateReportProgress(chartDefs.length, chartDefs.length, 'Saving ZIP...');
    const result = await api.saveImageReportBundle(bundleEntries, `dashboard-chart-report-${profileSlug}-${now}.zip`);
    if (!result?.canceled) {
      showToast(`Saved ${result?.saved || bundleEntries.length} chart image(s) as ZIP.`, 'success');
    }
    } catch (err) {
      showToast(err.message || 'Failed to save chart image bundle.', 'error', 3400);
    } finally {
      document.body.classList.remove('report-export-active');
      document.querySelectorAll('.chart-card.report-export-focus').forEach((card) => {
        card.classList.remove('report-export-focus');
      });

      captureCleanup.forEach((cleanup) => {
        try {
          if (typeof cleanup === 'function') cleanup();
        } catch {
          // Ignore cleanup failures; report is already generated.
        }
      });

      resetReportProgress();
    }
  } catch (err) {
    document.body.classList.remove('report-export-active');
    document.querySelectorAll('.chart-card.report-export-focus').forEach((card) => {
      card.classList.remove('report-export-focus');
    });
    if (imageReportButton) {
      imageReportButton.disabled = false;
      if (imageReportButton.innerHTML.includes('codicon-loading') && imageReportButton.innerHTML !== '') {
        imageReportButton.innerHTML = '<i class="codicon codicon-graph" aria-hidden="true"></i><span>Image Report</span>';
      }
    }
    console.error('generateImageReport error:', err);
    showToast(err?.message || 'Failed to generate report.', 'error', 3400);
  }
}

async function captureReportBundleForCurrentWindow(options = {}) {
  const api = getDashboardStorageApi();
  if (!api?.captureRegion) {
    throw new Error('Image report requires Electron desktop mode.');
  }

  if (options?.theme) {
    applyTheme(options.theme === 'light' ? 'light' : 'dark');
  }

  const requestedProfileId = sanitizeProfileId(options?.profileId || getActiveProfileId());
  if (requestedProfileId !== getActiveProfileId() && businessProfiles.some((item) => item.id === requestedProfileId)) {
    setActiveProfile(requestedProfileId);
  }

  if (options?.customRange && typeof options.customRange === 'object') {
    customRange = {
      from: options.customRange.from || null,
      to: options.customRange.to || null,
    };
  }

  if (typeof options?.activePeriod === 'string' && options.activePeriod) {
    activePeriod = options.activePeriod;
  }

  if (customRangeFromInput && customRange.from) customRangeFromInput.value = customRange.from || '';
  if (customRangeToInput && customRange.to) customRangeToInput.value = customRange.to || '';
  setActivePeriodChip(activePeriod);

  if (options?.hiddenSeriesByChart && typeof options.hiddenSeriesByChart === 'object') {
    Object.entries(hiddenSeriesByChart).forEach(([chartKey, setRef]) => {
      const incoming = Array.isArray(options.hiddenSeriesByChart[chartKey])
        ? options.hiddenSeriesByChart[chartKey]
        : [];
      setRef.clear();
      incoming.forEach((label) => {
        if (label) setRef.add(String(label));
      });
    });
    syncLegendToggleStates();
  }

  historyPage = 1;
  mortalityHistoryPage = 1;
  await refreshDashboard(getActiveProfileId(), true);

  const filteredSnaps = getFilteredSnapshots();
  if (filteredSnaps.length === 0) {
    throw new Error('No data in the current period to generate a report.');
  }

  const waitForPaint = () => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

  const waitForLayoutSettle = (delayMs = 70) => new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });

  const decodeCapture = async (base64) => {
    if (!base64 || typeof base64 !== 'string' || base64.length === 0) {
      throw new Error('Invalid base64 image payload.');
    }

    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: 'image/png' });

    if (typeof window.createImageBitmap === 'function') {
      const bitmap = await window.createImageBitmap(blob);
      return {
        source: bitmap,
        sourceW: bitmap.width,
        sourceH: bitmap.height,
        cleanup: () => {
          if (typeof bitmap.close === 'function') {
            bitmap.close();
          }
        },
      };
    }

    const objectUrl = URL.createObjectURL(blob);
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Image failed to load from capture payload.'));
        img.src = objectUrl;
      });

      return {
        source: image,
        sourceW: image.naturalWidth,
        sourceH: image.naturalHeight,
        cleanup: () => {
          URL.revokeObjectURL(objectUrl);
        },
      };
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      throw error;
    }
  };

  const activateTab = async (tabId) => {
    activateReportTab(tabId);
    await waitForPaint();
    await waitForLayoutSettle();
  };

  const scrollIntoViewAndWait = async (el) => {
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    await waitForPaint();
    await waitForLayoutSettle();
  };

  const setExportCaptureFocus = async (el, enabled) => {
    if (!(el instanceof HTMLElement)) return;
    el.classList.toggle('report-export-focus', enabled);
    renderHistoryTable();
    await waitForPaint();
    await waitForLayoutSettle(120);
  };

  const captureCard = async (el) => {
    const rect = el.getBoundingClientRect();

    const viewportW = window.innerWidth || document.documentElement.clientWidth || 0;
    const viewportH = window.innerHeight || document.documentElement.clientHeight || 0;
    const x = Math.max(0, Math.floor(rect.left));
    const y = Math.max(0, Math.floor(rect.top));
    const maxW = Math.max(0, viewportW - x);
    const maxH = Math.max(0, viewportH - y);

    const region = {
      x,
      y,
      width: Math.min(Math.ceil(rect.width), maxW),
      height: Math.min(Math.ceil(rect.height), maxH),
    };

    if (region.width <= 0 || region.height <= 0) return null;
    const base64 = await api.captureRegion(region);
    const decoded = await decodeCapture(base64);
    return { ...decoded, logicalW: region.width, logicalH: region.height };
  };

  const chartDefs = [
    { tabId: 'overview',        cardId: 'card-overview-sales-expenses', title: 'Sales vs Expenses' },
    { tabId: 'overview',        cardId: 'card-overview-assets',          title: 'Asset Allocation (Latest)' },
    { tabId: 'sales-expenses',  cardId: 'card-report-sales-expenses',    title: 'Sales and Expenses Trend' },
    { tabId: 'cash-flow',       cardId: 'card-report-cash-trend',        title: 'Cash on Hand Trend' },
    { tabId: 'cash-flow',       cardId: 'card-report-asset-breakdown',   title: 'Asset Breakdown Over Time' },
  ];

  const originalActiveTab = Object.keys(reportPanels).find(
    (k) => reportPanels[k]?.classList.contains('active')
  ) || 'overview';

  const captures = [];
  const captureCleanup = [];
  let lastTab = null;

  document.body.classList.add('report-export-active');

  try {
    for (let index = 0; index < chartDefs.length; index += 1) {
      const def = chartDefs[index];
      if (def.tabId !== lastTab) {
        await activateTab(def.tabId);
        lastTab = def.tabId;
      }

      const el = document.getElementById(def.cardId);
      if (!el) continue;

      try {
        await scrollIntoViewAndWait(el);
        await setExportCaptureFocus(el, true);
        await waitForPaint();
        const capture = await captureCard(el);
        if (capture) {
          captures.push({ title: def.title, ...capture });
          captureCleanup.push(capture.cleanup);
        }
      } finally {
        await setExportCaptureFocus(el, false);
      }
    }

    if (captures.length === 0) {
      throw new Error('No charts could be captured.');
    }

    const toFileSlug = (value) => {
      return String(value || 'chart')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'chart';
    };

    const entries = captures.map((capture, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = capture.sourceW;
      canvas.height = capture.sourceH;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to create image canvas context.');
      }

      ctx.drawImage(capture.source, 0, 0, capture.sourceW, capture.sourceH, 0, 0, capture.sourceW, capture.sourceH);

      const prefix = String(index + 1).padStart(2, '0');
      return {
        name: `${prefix}-${toFileSlug(capture.title)}.png`,
        base64: canvas.toDataURL('image/png').split(',')[1],
      };
    });

    const profileSlug = toFileSlug(getActiveProfileId());
    const now = new Date().toISOString().slice(0, 10);

    return {
      entries,
      suggestedName: options?.suggestedName || `dashboard-chart-report-${profileSlug}-${now}.zip`,
    };
  } finally {
    activateReportTab(originalActiveTab);
    document.body.classList.remove('report-export-active');
    document.querySelectorAll('.chart-card.report-export-focus').forEach((card) => {
      card.classList.remove('report-export-focus');
    });

    captureCleanup.forEach((cleanup) => {
      try {
        if (typeof cleanup === 'function') cleanup();
      } catch {
        // Ignore cleanup failures.
      }
    });
  }
}

window.__farmdsCaptureReportBundle = async (options = {}) => {
  return captureReportBundleForCurrentWindow(options);
};

function sanitizeProfileId(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || DASHBOARD_DEFAULT_PROFILE_ID;
}

function loadBusinessProfilesFromStorage() {
  const fallback = [{ id: DASHBOARD_DEFAULT_PROFILE_ID, name: DASHBOARD_DEFAULT_PROFILE_NAME }];

  try {
    const raw = localStorage.getItem(DASHBOARD_PROFILE_LIST_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;

    const normalized = parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => {
        const id = sanitizeProfileId(item.id || item.name || DASHBOARD_DEFAULT_PROFILE_ID);
        const name = String(item.name || id).trim() || id;
        return { id, name };
      });

    if (!normalized.some((item) => item.id === DASHBOARD_DEFAULT_PROFILE_ID)) {
      normalized.unshift({ id: DASHBOARD_DEFAULT_PROFILE_ID, name: DASHBOARD_DEFAULT_PROFILE_NAME });
    }

    return normalized;
  } catch {
    return fallback;
  }
}

function persistBusinessProfilesToStorage() {
  localStorage.setItem(DASHBOARD_PROFILE_LIST_KEY, JSON.stringify(businessProfiles));
}

function ensureBusinessProfiles() {
  businessProfiles = loadBusinessProfilesFromStorage();
  const storedActive = sanitizeProfileId(localStorage.getItem(DASHBOARD_ACTIVE_PROFILE_KEY) || DASHBOARD_DEFAULT_PROFILE_ID);
  activeProfileId = businessProfiles.some((item) => item.id === storedActive)
    ? storedActive
    : DASHBOARD_DEFAULT_PROFILE_ID;
  localStorage.setItem(DASHBOARD_ACTIVE_PROFILE_KEY, activeProfileId);
}

function renderBusinessProfileOptions() {
  if (!businessProfileSelect) return;

  businessProfileSelect.innerHTML = businessProfiles
    .map((profile) => `<option value="${profile.id}">${profile.name}</option>`)
    .join('');

  businessProfileSelect.value = activeProfileId;
}

function setActiveProfile(profileId) {
  const next = sanitizeProfileId(profileId);
  if (!businessProfiles.some((item) => item.id === next)) return;
  activeProfileId = next;
  localStorage.setItem(DASHBOARD_ACTIVE_PROFILE_KEY, activeProfileId);
  if (businessProfileSelect) businessProfileSelect.value = activeProfileId;
}

function addBusinessProfile(nameInput) {
  const trimmedName = String(nameInput || '').trim();
  if (!trimmedName) {
    throw new Error('Business name is required.');
  }

  const baseId = sanitizeProfileId(trimmedName);
  let nextId = baseId;
  let suffix = 2;
  while (businessProfiles.some((item) => item.id === nextId)) {
    nextId = `${baseId}-${suffix}`;
    suffix += 1;
  }

  const profile = { id: nextId, name: trimmedName };
  businessProfiles.push(profile);
  persistBusinessProfilesToStorage();
  setActiveProfile(nextId);
  renderBusinessProfileOptions();
  return profile;
}

function getActiveProfileId() {
  return activeProfileId;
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

function parseCount(value) {
  const numeric = parseNumber(value);
  if (numeric == null) return null;
  return Math.max(0, Math.round(numeric));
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

function toCount(value) {
  return Math.round(safeNumber(value)).toLocaleString();
}

function toPercent(value) {
  return `${safeNumber(value).toFixed(2)}%`;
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

function formatEntryDateAxisParts(isoDate) {
  if (!isoDate) {
    return { month: '-', day: '-' };
  }

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { month: '-', day: '-' };
  }

  const parts = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).formatToParts(date);

  const month = parts.find((part) => part.type === 'month')?.value
    || date.toLocaleDateString(undefined, { month: 'short' });
  const day = parts.find((part) => part.type === 'day')?.value
    || String(date.getDate());

  return { month, day };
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

function computeMortalityRate(totalChickens, chickensDied) {
  const total = safeNumber(totalChickens);
  if (total <= 0) return 0;
  return (safeNumber(chickensDied) / total) * 100;
}

function downsampleEntries(entries, maxPoints) {
  if (!Array.isArray(entries) || entries.length <= maxPoints) {
    return Array.isArray(entries) ? entries : [];
  }

  const target = Math.max(2, maxPoints);
  const step = (entries.length - 1) / (target - 1);
  const sampled = [];

  for (let index = 0; index < target; index += 1) {
    sampled.push(entries[Math.round(index * step)]);
  }

  return sampled;
}

function paginateRows(rows, page, pageSize) {
  const safeSize = Math.max(1, Number(pageSize) || 25);
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));
  const startOffset = totalItems === 0 ? 0 : (safePage - 1) * safeSize;

  return {
    items: rows.slice(startOffset, startOffset + safeSize),
    totalItems,
    totalPages,
    page: safePage,
    startIndex: totalItems === 0 ? 0 : startOffset + 1,
    endIndex: totalItems === 0 ? 0 : Math.min(startOffset + safeSize, totalItems),
  };
}

function parseHistorySearchQuery(rawQuery) {
  const normalized = String(rawQuery || '').trim().toLowerCase();
  if (!normalized) {
    return { freeText: '', tags: {} };
  }

  const tags = {};
  const freeTokens = [];

  normalized.split(/\s+/).forEach((token) => {
    const separatorIndex = token.indexOf(':');
    if (separatorIndex > 0 && separatorIndex < token.length - 1) {
      const key = token.slice(0, separatorIndex).trim();
      const value = token.slice(separatorIndex + 1).trim();
      if (key && value) {
        tags[key] = value;
        return;
      }
    }

    freeTokens.push(token);
  });

  return {
    freeText: freeTokens.join(' '),
    tags,
  };
}

function buildHistoryApiQuery(page, limit, rawSearch) {
  const parsed = parseHistorySearchQuery(rawSearch);
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (parsed.freeText) {
    params.set('search', parsed.freeText);
  }

  const tagEntries = Object.entries(parsed.tags);
  if (tagEntries.length > 0) {
    const tagParam = tagEntries.map(([key, value]) => `${key}:${value}`).join(',');
    params.set('tag', tagParam);
  }

  return {
    ...parsed,
    queryString: params.toString(),
  };
}

function entryMatchesHistoryTags(entry, tags) {
  const tagKeys = Object.keys(tags);
  if (tagKeys.length === 0) return true;

  const valuesByTag = {
    date: formatEntryDate(entry.entry_date).toLowerCase(),
    sales: toCurrency(entry.sales).toLowerCase(),
    expenses: toCurrency(entry.expenses).toLowerCase(),
    cash: toCurrency(entry.cash_on_hand).toLowerCase(),
    receivable: toCurrency(entry.accounts_receivable).toLowerCase(),
    ar: toCurrency(entry.accounts_receivable).toLowerCase(),
    net: toCurrency(computeNetIncome(entry)).toLowerCase(),
    assets: toCurrency(computeTotalAssets(entry)).toLowerCase(),
  };

  return tagKeys.every((tagKey) => {
    const tagValue = tags[tagKey];
    const haystack = valuesByTag[tagKey];
    if (!haystack) return true;
    return haystack.includes(tagValue);
  });
}

function scheduleHistorySearchRender() {
  if (historySearchDebounceTimer) {
    window.clearTimeout(historySearchDebounceTimer);
  }

  historySearchDebounceTimer = window.setTimeout(() => {
    historyPage = 1;
    renderHistoryTable();
  }, 120);
}

function syncTablePagination(meta, refs) {
  const { summaryEl, pageEl, prevBtn, nextBtn } = refs;
  if (summaryEl) {
    summaryEl.textContent = `Showing ${meta.startIndex} to ${meta.endIndex} of ${meta.totalItems} records`;
  }
  if (pageEl) {
    pageEl.textContent = `Page ${meta.page} of ${meta.totalPages}`;
  }
  if (prevBtn) {
    prevBtn.disabled = meta.page <= 1 || meta.totalItems === 0;
  }
  if (nextBtn) {
    nextBtn.disabled = meta.page >= meta.totalPages || meta.totalItems === 0;
  }
}

function hasMortalityData(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  return snapshot.total_chickens != null || snapshot.chickens_died != null;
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
  const entries = downsampleEntries(filteredSnapshots.slice().reverse(), 60);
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

    if (activePeriod === 'all') {
      return true;
    }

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
    const entries = downsampleEntries(filteredSnapshots.slice().reverse(), 72);
    if (entries.length === 0) {
      overviewBarChart.classList.remove('report-export-fit-all');
      overviewBarChart.style.removeProperty('--report-bar-col-width');
      overviewBarChart.innerHTML = '<p class="overview-bars-empty">No data yet. Create an entry to render charts.</p>';
    } else {
      const overviewCard = document.getElementById('card-overview-sales-expenses');
      const isReportExport = overviewCard?.classList.contains('report-export-focus');
      const isFullscreen = document.fullscreenElement?.id === 'card-overview-sales-expenses'
        || isReportExport;

      overviewBarChart.classList.toggle('report-export-fit-all', Boolean(isReportExport));
      if (isReportExport) {
        const bounds = overviewBarChart.getBoundingClientRect();
        const barCount = Math.max(1, entries.length);
        const gapPx = 10;
        const availableWidth = Math.max(320, Math.floor(bounds.width) - 2);
        const computedColWidth = Math.floor((availableWidth - gapPx * (barCount - 1)) / barCount);
        const clampedColWidth = Math.max(14, Math.min(72, computedColWidth));
        overviewBarChart.style.setProperty('--report-bar-col-width', `${clampedColWidth}px`);
      } else {
        overviewBarChart.style.removeProperty('--report-bar-col-width');
      }

      const visibleLabelTarget = isReportExport ? 12 : (isFullscreen ? 24 : 12);
      const xLabelStep = Math.max(1, Math.ceil(entries.length / visibleLabelTarget));
      const maxValue = Math.max(
        1,
        ...entries.map((entry) => Math.max(safeNumber(entry.sales), safeNumber(entry.expenses)))
      );

      const axisTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => {
        return `<span class="overview-axis-label">${toCompactNumber(maxValue * ratio)}</span>`;
      }).join('');

      const barsMarkup = entries
        .map((entry, index) => {
          const salesHeight = Math.max(2, (safeNumber(entry.sales) / maxValue) * 100);
          const expensesHeight = Math.max(2, (safeNumber(entry.expenses) / maxValue) * 100);
          const showCaption = index % xLabelStep === 0 || index === entries.length - 1;
          const axisLabel = formatEntryDateAxisParts(entry.entry_date);
          const captionClass = showCaption ? 'bar-caption' : 'bar-caption bar-caption-placeholder';
          return `
            <div class="bar-group">
              <div class="bar-pair">
                <div class="bar-col sales" style="height:${salesHeight}%" title="Sales: ${toCurrency(entry.sales)}"></div>
                <div class="bar-col expenses" style="height:${expensesHeight}%" title="Expenses: ${toCurrency(entry.expenses)}"></div>
              </div>
              <span class="${captionClass}">
                <span class="bar-caption-month">${axisLabel.month}</span>
                <span class="bar-caption-day">${axisLabel.day}</span>
              </span>
            </div>
          `;
        })
        .join('');

      overviewBarChart.innerHTML = `
        <div class="overview-bar-axis" aria-hidden="true">${axisTicks}</div>
        <div class="overview-bar-plot">${barsMarkup}</div>
      `;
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

async function saveMortalityEntry(profileId, mortalityPayload) {
  const api = getDashboardStorageApi();
  if (!api?.saveMortalityEntry) {
    const snapshots = loadSnapshotsFallback(profileId);
    const targetDate = mortalityPayload.entry_date.slice(0, 10);
    const existing = snapshots.find((entry) => entry?.entry_date?.slice(0, 10) === targetDate);
    const merged = existing
      ? {
          ...existing,
          ...mortalityPayload,
          id: Number(existing.id),
        }
      : {
          id: Date.now(),
          profile_id: profileId,
          entry_date: mortalityPayload.entry_date,
          sales: null,
          expenses: null,
          cash_on_hand: null,
          accounts_receivable: null,
          inventory_value: null,
          total_chickens: mortalityPayload.total_chickens,
          chickens_died: mortalityPayload.chickens_died,
          notes: mortalityPayload.notes ?? null,
        };

    if (existing) {
      const index = snapshots.findIndex((entry) => Number(entry.id) === Number(existing.id));
      snapshots[index] = merged;
    } else {
      snapshots.push(merged);
    }

    snapshots.sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
    persistSnapshotsFallback(profileId, snapshots);
    return merged;
  }

  return api.saveMortalityEntry(profileId, mortalityPayload);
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

async function clearSnapshotsForProfile(profileId) {
  const api = getDashboardStorageApi();
  if (!api?.clearSnapshots) {
    persistSnapshotsFallback(profileId, []);
    return { cleared: true, profileId: String(profileId), removed: 0 };
  }

  return api.clearSnapshots(profileId);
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

function showMortalityFormMessage(message, isError = false) {
  if (!mortalityFormMessage) return;
  mortalityFormMessage.textContent = message;
  mortalityFormMessage.style.color = isError
    ? 'var(--vscode-charts-red)'
    : 'var(--vscode-disabledForeground)';
}

function clearForm(resetMessage = true) {
  snapshotIdInput.value = '';
  entryDateInput.value = '';
  salesInput.value = '';
  expensesInput.value = '';
  cashOnHandInput.value = '';
  accountsReceivableInput.value = '';
  inventoryValueInput.value = '';
  totalChickensInput.value = '';
  chickensDiedInput.value = '';
  notesInput.value = '';
  saveSnapshotButton.innerHTML = '<i class="codicon codicon-save" aria-hidden="true"></i><span>Save Snapshot</span>';

  if (resetMessage) {
    showMessage('');
  }
}

function isEntryDrawerOpen() {
  return dashboardEntryOverlay?.getAttribute('aria-hidden') === 'false';
}

function openEntryDrawer() {
  if (!dashboardEntryOverlay) return;
  dashboardEntryOverlay.setAttribute('aria-hidden', 'false');
}

function closeEntryDrawer() {
  if (!dashboardEntryOverlay) return;
  dashboardEntryOverlay.setAttribute('aria-hidden', 'true');
}

function isMortalityHistoryOpen() {
  return mortalityHistoryOverlay?.getAttribute('aria-hidden') === 'false';
}

function openMortalityHistory() {
  if (!mortalityHistoryOverlay) return;
  mortalityHistoryOverlay.setAttribute('aria-hidden', 'false');
  mortalityHistoryPage = 1;
  seedMortalityHistoryDateRange(getFilteredSnapshots());
  renderMortalityHistoryTable(getFilteredSnapshots());
}

function closeMortalityHistory() {
  if (!mortalityHistoryOverlay) return;
  mortalityHistoryOverlay.setAttribute('aria-hidden', 'true');
}

function syncMortalityHistoryControls() {
  if (toggleMortalitySortButton) {
    const label = mortalityHistorySortDirection === 'desc' ? 'Newest First' : 'Oldest First';
    toggleMortalitySortButton.innerHTML = `<i class="codicon codicon-sort-precedence" aria-hidden="true"></i><span>${label}</span>`;
  }
}

function isMortalityEntryOpen() {
  return mortalityEntryOverlay?.getAttribute('aria-hidden') === 'false';
}

function openMortalityEntry() {
  if (!mortalityEntryOverlay) return;
  mortalityEntryOverlay.setAttribute('aria-hidden', 'false');
}

function closeMortalityEntry() {
  if (!mortalityEntryOverlay) return;
  mortalityEntryOverlay.setAttribute('aria-hidden', 'true');
}

function clearMortalityForm(resetMessage = true) {
  if (mortalityEditSnapshotIdInput) mortalityEditSnapshotIdInput.value = '';
  if (mortalityEntryDateInput) mortalityEntryDateInput.value = toInputDateValue(new Date());
  if (mortalityTotalChickensInput) mortalityTotalChickensInput.value = '';
  if (mortalityChickensDiedInput) mortalityChickensDiedInput.value = '';
  if (saveMortalityEntryButton) {
    saveMortalityEntryButton.innerHTML = '<i class="codicon codicon-save" aria-hidden="true"></i><span>Save Mortality</span>';
  }

  if (resetMessage) {
    showMortalityFormMessage('');
  }
}

function syncMortalityHistoryDateRangeInputs() {
  if (mortalityHistoryFilterFromInput) {
    mortalityHistoryFilterFromInput.value = mortalityHistoryDateRange.from || '';
  }

  if (mortalityHistoryFilterToInput) {
    mortalityHistoryFilterToInput.value = mortalityHistoryDateRange.to || '';
  }
}

function seedMortalityHistoryDateRange(filteredSnapshots) {
  const rows = filteredSnapshots.filter((entry) => {
    return safeNumber(entry.total_chickens) > 0 || safeNumber(entry.chickens_died) > 0;
  });

  if (rows.length === 0) {
    mortalityHistoryDateRange = { from: null, to: null };
    syncMortalityHistoryDateRangeInputs();
    return;
  }

  const sortedByDate = rows
    .slice()
    .sort((left, right) => new Date(left.entry_date) - new Date(right.entry_date));
  mortalityHistoryDateRange = {
    from: sortedByDate[0].entry_date.slice(0, 10),
    to: sortedByDate[sortedByDate.length - 1].entry_date.slice(0, 10),
  };
  syncMortalityHistoryDateRangeInputs();
}

function getMortalityEntries(filteredSnapshots) {
  return filteredSnapshots.filter((entry) => {
    if (!(safeNumber(entry.total_chickens) > 0 || safeNumber(entry.chickens_died) > 0)) {
      return false;
    }

    const entryDate = new Date(entry.entry_date);
    if (Number.isNaN(entryDate.getTime())) {
      return false;
    }

    if (mortalityHistoryDateRange.from || mortalityHistoryDateRange.to) {
      const fromDate = mortalityHistoryDateRange.from
        ? new Date(`${mortalityHistoryDateRange.from}T00:00:00`)
        : null;
      const toDate = mortalityHistoryDateRange.to
        ? new Date(`${mortalityHistoryDateRange.to}T23:59:59`)
        : null;

      if (fromDate && !Number.isNaN(fromDate.getTime()) && entryDate < fromDate) {
        return false;
      }

      if (toDate && !Number.isNaN(toDate.getTime()) && entryDate > toDate) {
        return false;
      }
    }

    if (!mortalityHistorySearchQuery) return true;

    const total = toCount(entry.total_chickens);
    const died = toCount(entry.chickens_died);
    const date = formatEntryDate(entry.entry_date);
    const haystack = `${date} ${total} ${died}`.toLowerCase();
    return haystack.includes(mortalityHistorySearchQuery);
  });
}

function renderMortalityHistorySummary(rows) {
  const records = rows.length;
  const totalDied = rows.reduce((sum, entry) => sum + safeNumber(entry.chickens_died), 0);
  const averageRate = records === 0
    ? 0
    : rows.reduce((sum, entry) => {
      return sum + computeMortalityRate(safeNumber(entry.total_chickens), safeNumber(entry.chickens_died));
    }, 0) / records;

  if (mortalityHistorySummaryRecords) mortalityHistorySummaryRecords.textContent = toCount(records);
  if (mortalityHistorySummaryDied) mortalityHistorySummaryDied.textContent = toCount(totalDied);
  if (mortalityHistorySummaryRate) mortalityHistorySummaryRate.textContent = toPercent(averageRate);
}

function fillMortalityForm(snapshot) {
  if (mortalityEditSnapshotIdInput) mortalityEditSnapshotIdInput.value = String(snapshot.id);
  if (mortalityEntryDateInput) mortalityEntryDateInput.value = snapshot.entry_date ? snapshot.entry_date.slice(0, 10) : '';
  if (mortalityTotalChickensInput) mortalityTotalChickensInput.value = snapshot.total_chickens ?? '';
  if (mortalityChickensDiedInput) mortalityChickensDiedInput.value = snapshot.chickens_died ?? '';
  if (saveMortalityEntryButton) {
    saveMortalityEntryButton.innerHTML = '<i class="codicon codicon-save" aria-hidden="true"></i><span>Update Mortality</span>';
  }
}

function syncMortalitySummaryScopeControls() {
  mortalityScopeChips.forEach((button) => {
    button.classList.toggle('active', button.dataset.mortalityScope === mortalitySummaryScope);
  });
}

function getMortalitySummaryScopeLabel() {
  if (mortalitySummaryScope === 'today') return 'Today';
  if (mortalitySummaryScope === 'all') return 'All time';
  return 'Period';
}

function getMortalitySummarySnapshots(periodSnapshots) {
  if (mortalitySummaryScope === 'all') {
    return dashboardSnapshots.filter((entry) => {
      return safeNumber(entry.total_chickens) > 0 || safeNumber(entry.chickens_died) > 0;
    });
  }

  if (mortalitySummaryScope === 'today') {
    const today = new Date().toDateString();
    return dashboardSnapshots.filter((entry) => {
      const entryDate = new Date(entry.entry_date);
      if (Number.isNaN(entryDate.getTime())) return false;
      if (entryDate.toDateString() !== today) return false;
      return safeNumber(entry.total_chickens) > 0 || safeNumber(entry.chickens_died) > 0;
    });
  }

  return periodSnapshots.filter((entry) => {
    return safeNumber(entry.total_chickens) > 0 || safeNumber(entry.chickens_died) > 0;
  });
}

function fillForm(snapshot) {
  snapshotIdInput.value = String(snapshot.id);
  entryDateInput.value = snapshot.entry_date ? snapshot.entry_date.slice(0, 10) : '';
  salesInput.value = snapshot.sales ?? '';
  expensesInput.value = snapshot.expenses ?? '';
  cashOnHandInput.value = snapshot.cash_on_hand ?? '';
  accountsReceivableInput.value = snapshot.accounts_receivable ?? '';
  inventoryValueInput.value = snapshot.inventory_value ?? '';
  totalChickensInput.value = snapshot.total_chickens ?? '';
  chickensDiedInput.value = snapshot.chickens_died ?? '';
  notesInput.value = snapshot.notes ?? '';
  saveSnapshotButton.innerHTML = '<i class="codicon codicon-save" aria-hidden="true"></i><span>Update Snapshot</span>';
}

function renderMortalityHistoryTable(filteredSnapshots) {
  if (!mortalityHistoryBody) return;

  const rows = getMortalityEntries(filteredSnapshots)
    .sort((left, right) => {
      const delta = new Date(left.entry_date) - new Date(right.entry_date);
      return mortalityHistorySortDirection === 'asc' ? delta : -delta;
    });

  renderMortalityHistorySummary(rows);

  const pagination = paginateRows(rows, mortalityHistoryPage, mortalityHistoryPageSize);
  mortalityHistoryPage = pagination.page;
  syncTablePagination(pagination, {
    summaryEl: mortalityPaginationSummary,
    pageEl: mortalityPaginationPage,
    prevBtn: mortalityPrevPageButton,
    nextBtn: mortalityNextPageButton,
  });

  if (rows.length === 0) {
    mortalityHistoryBody.innerHTML = '<tr><td colspan="5" class="history-empty">No mortality entries for this period.</td></tr>';
    return;
  }

  mortalityHistoryBody.innerHTML = pagination.items
    .map((entry) => {
      const total = safeNumber(entry.total_chickens);
      const died = safeNumber(entry.chickens_died);
      const rate = computeMortalityRate(total, died);

      return `
        <tr>
          <td>${formatEntryDate(entry.entry_date)}</td>
          <td>${toCount(total)}</td>
          <td>${toCount(died)}</td>
          <td>${toPercent(rate)}</td>
          <td>
            <div class="history-actions">
              <button type="button" class="dashboard-btn dashboard-btn-warning mortality-history-edit" data-id="${entry.id}"><i class="codicon codicon-edit" aria-hidden="true"></i><span>Edit</span></button>
              <button type="button" class="dashboard-btn dashboard-btn-danger history-delete mortality-history-delete" data-id="${entry.id}"><i class="codicon codicon-trash" aria-hidden="true"></i><span>Delete</span></button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderMortalitySummary(activeSnapshot, filteredSnapshots) {
  const scopeSnapshots = getMortalitySummarySnapshots(filteredSnapshots);
  const latestSnapshot = scopeSnapshots[0] || activeSnapshot;
  const total = safeNumber(latestSnapshot?.total_chickens);
  const diedInScope = scopeSnapshots.reduce((sum, entry) => {
    return sum + safeNumber(entry.chickens_died);
  }, 0);
  const rate = computeMortalityRate(total, diedInScope);

  if (mortalityTotalChickens) mortalityTotalChickens.textContent = toCount(total);
  if (mortalityTotalDied) mortalityTotalDied.textContent = toCount(diedInScope);
  if (mortalityRate) mortalityRate.textContent = toPercent(rate);
  if (mortalityDiedLabel) mortalityDiedLabel.textContent = `Died (${getMortalitySummaryScopeLabel()})`;
  syncMortalitySummaryScopeControls();

  renderMortalityHistoryTable(scopeSnapshots);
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
    renderMortalitySummary(null, filteredSnapshots);
    return;
  }

  const periodTotals = filteredSnapshots.reduce(
    (totals, snapshot) => {
      totals.sales += safeNumber(snapshot.sales);
      totals.expenses += safeNumber(snapshot.expenses);
      return totals;
    },
    { sales: 0, expenses: 0 }
  );

  const oldestSnapshot = filteredSnapshots[filteredSnapshots.length - 1] || activeSnapshot;
  const sales = periodTotals.sales;
  const expenses = periodTotals.expenses;
  const netIncome = sales - expenses;
  const latestCash = safeNumber(activeSnapshot.cash_on_hand);
  const latestReceivable = safeNumber(activeSnapshot.accounts_receivable);
  const latestInventory = safeNumber(activeSnapshot.inventory_value);
  const totalAssets = computeTotalAssets(activeSnapshot);
  const revenue = sales;
  const periodExpenses = expenses;
  const cashChange = latestCash - safeNumber(oldestSnapshot.cash_on_hand);

  summaryDate.textContent = formatEntryDate(activeSnapshot.entry_date);
  if (kpiUpdatedDate) {
    kpiUpdatedDate.textContent = formatLongDate(activeSnapshot.entry_date);
  }
  summarySales.textContent = toCurrency(sales);
  summaryExpenses.textContent = toCurrency(expenses);
  summaryNetIncome.textContent = toCurrency(netIncome);
  summaryCash.textContent = toCurrency(latestCash);
  kpiReceivable.textContent = toCurrency(latestReceivable);
  kpiInventory.textContent = toCurrency(latestInventory);
  summaryAssets.textContent = toCurrency(totalAssets);

  overviewLatestNet.textContent = toCurrency(computeNetIncome(activeSnapshot));
  overviewLatestAssets.textContent = toCurrency(computeTotalAssets(activeSnapshot));

  cashInflow.textContent = toCurrency(revenue);
  cashOutflow.textContent = toCurrency(periodExpenses);
  cashNet.textContent = toCurrency(cashChange);
  overviewTotalEntries.textContent = String(filteredSnapshots.length);
  renderOverviewCharts(activeSnapshot, filteredSnapshots);
  renderTrendCharts(filteredSnapshots);
  renderMortalitySummary(activeSnapshot, filteredSnapshots);
}

function renderHistoryTable() {
  const periodSnapshots = getFilteredSnapshots();
  const searchContext = buildHistoryApiQuery(historyPage, historyPageSize, historySearchQuery);

  if (historyQueryChip) {
    historyQueryChip.textContent = `query: ${searchContext.queryString}`;
  }

  const filteredSnapshots = periodSnapshots.filter((entry) => {
    if (!searchContext.freeText && Object.keys(searchContext.tags).length === 0) return true;

    const haystack = [
      formatEntryDate(entry.entry_date),
      toCurrency(entry.sales),
      toCurrency(entry.expenses),
      toCurrency(entry.cash_on_hand),
      toCurrency(entry.accounts_receivable),
      toCurrency(computeNetIncome(entry)),
      toCurrency(computeTotalAssets(entry)),
    ].join(' ').toLowerCase();

    const freeTextMatch = !searchContext.freeText || haystack.includes(searchContext.freeText);
    const tagMatch = entryMatchesHistoryTags(entry, searchContext.tags);
    return freeTextMatch && tagMatch;
  });

  const pagination = paginateRows(filteredSnapshots, historyPage, historyPageSize);
  historyPage = pagination.page;

  syncTablePagination(pagination, {
    summaryEl: historyPaginationSummary,
    pageEl: historyPaginationPage,
    prevBtn: historyPrevPageButton,
    nextBtn: historyNextPageButton,
  });

  if (filteredSnapshots.length === 0) {
    historyTableBody.innerHTML = '<tr><td colspan="8" class="history-empty">No snapshots found for this period.</td></tr>';
    renderSummary();
    return;
  }

  historyTableBody.innerHTML = pagination.items
    .map((entry) => {
      const netIncome = computeNetIncome(entry);
      const totalAssets = computeTotalAssets(entry);
      const selectedClass = selectedSnapshotId === entry.id ? 'data-selected="true"' : '';

      return `
        <tr ${selectedClass} data-row-id="${entry.id}" tabindex="0">
          <td>${formatEntryDate(entry.entry_date)}</td>
          <td>${toCurrency(entry.sales)}</td>
          <td>${toCurrency(entry.expenses)}</td>
          <td>${toCurrency(entry.cash_on_hand)}</td>
          <td>${toCurrency(entry.accounts_receivable)}</td>
          <td>${toCurrency(netIncome)}</td>
          <td>${toCurrency(totalAssets)}</td>
          <td class="history-actions-cell">
            <div class="history-actions">
              <button type="button" class="dashboard-btn dashboard-btn-warning history-icon-btn history-edit" data-id="${entry.id}" aria-label="Edit snapshot" title="Edit snapshot"><i class="codicon codicon-edit" aria-hidden="true"></i></button>
              <button type="button" class="dashboard-btn dashboard-btn-danger history-icon-btn history-delete" data-id="${entry.id}" aria-label="Delete snapshot" title="Delete snapshot"><i class="codicon codicon-trash" aria-hidden="true"></i></button>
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

  historyPage = 1;
  mortalityHistoryPage = 1;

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

[entryDateInput, mortalityEntryDateInput, customRangeFromInput, customRangeToInput, mortalityHistoryFilterFromInput, mortalityHistoryFilterToInput].forEach((input) => {
  enableDatePickerOnClick(input);
});

if (dashboardForm) {
  ensureBusinessProfiles();
  renderBusinessProfileOptions();

  if (mortalityEntryDateInput && !mortalityEntryDateInput.value) {
    mortalityEntryDateInput.value = toInputDateValue(new Date());
  }

  syncMortalityHistoryControls();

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

  refreshDashboard(getActiveProfileId()).catch((error) => {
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
    const totalChickens = parseNumber(totalChickensInput.value);
    const chickensDied = parseNumber(chickensDiedInput.value);

    if (totalChickens != null && chickensDied != null && chickensDied > totalChickens) {
      showMessage('Chickens died cannot be greater than total chickens.', true);
      return;
    }

    const snapshotPayload = {
      profile_id: profileId,
      entry_date: new Date(`${entryDate}T00:00:00.000Z`).toISOString(),
      sales: parseNumber(salesInput.value),
      expenses: parseNumber(expensesInput.value),
      cash_on_hand: parseNumber(cashOnHandInput.value),
      accounts_receivable: parseNumber(accountsReceivableInput.value),
      inventory_value: parseNumber(inventoryValueInput.value),
      total_chickens: totalChickens,
      chickens_died: chickensDied,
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
      closeEntryDrawer();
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

    if (rowAction.classList.contains('history-edit')) {
      selectedSnapshotId = snapshot.id;
      fillForm(snapshot);
      openEntryDrawer();
      entryDateInput.focus();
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
      const nextPeriod = chip.dataset.period || 'all';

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
      historyPage = 1;
      mortalityHistoryPage = 1;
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

  customRangePresetSelect?.addEventListener('change', () => {
    const preset = customRangePresetSelect.value;
    if (!preset) return;
    setPresetRange(preset);
  });

  const chartCardSelector = '.chart-card';
  const chartCardInteractiveSelector = '.overview-bar-chart, .asset-pie, .chart-svg-wrap, h4';

  const getCardForFullscreenButton = (button) => {
    const cardId = button.dataset.targetCard;
    if (!cardId) return null;
    return document.getElementById(cardId);
  };

  const toggleCardFullscreen = async (card) => {
    if (!card) return;

    try {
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
    } catch (error) {
      showToast(error?.message || 'Unable to toggle fullscreen for this chart.', 'error', 3200);
    }
  };

  chartFullscreenButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      await toggleCardFullscreen(getCardForFullscreenButton(button));
    });

    const card = getCardForFullscreenButton(button);
    if (!card) return;

    if (!card.hasAttribute('tabindex')) {
      card.setAttribute('tabindex', '0');
    }

    card.addEventListener('dblclick', async (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.closest(chartCardInteractiveSelector)) return;
      if (target.closest('.legend-item.toggleable')) return;
      await toggleCardFullscreen(card);
    });

    card.addEventListener('keydown', async (event) => {
      if (event.key !== 'Enter' && event.key.toLowerCase() !== 'f') return;
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.closest(chartCardSelector)) return;
      event.preventDefault();
      await toggleCardFullscreen(card);
    });
  });

  document.addEventListener('fullscreenerror', () => {
    showToast('Fullscreen is not available for this chart right now.', 'error', 3200);
  });

  document.addEventListener('fullscreenchange', () => {
    chartFullscreenButtons.forEach((button) => {
      const card = getCardForFullscreenButton(button);
      if (!card) return;
      const isActive = document.fullscreenElement === card;
      const label = isActive ? 'Exit fullscreen' : 'Enter fullscreen';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      card.classList.toggle('is-fullscreen', isActive);
    });

    renderHistoryTable();
  });

  clearCustomRangeButton?.addEventListener('click', () => {
    customRange = { from: null, to: null };
    if (customRangeFromInput) customRangeFromInput.value = '';
    if (customRangeToInput) customRangeToInput.value = '';
    if (customRangePresetSelect) customRangePresetSelect.value = '';
    activePeriod = 'all';
    setActivePeriodChip('all');
    historyPage = 1;
    mortalityHistoryPage = 1;
    showMessage('Custom range cleared.');
    renderHistoryTable();
  });

  if (logEntryButton) {
    logEntryButton.addEventListener('click', () => {
      openEntryDrawer();
      entryDateInput.focus();
    });
  }

  dashboardEntryDrawerCloseButton?.addEventListener('click', () => {
    closeEntryDrawer();
  });

  dashboardEntryBackdrop?.addEventListener('click', () => {
    closeEntryDrawer();
  });

  mortalityEntryForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const profileId = getActiveProfileId();
    const entryDate = mortalityEntryDateInput?.value;
    const editingSnapshotId = mortalityEditSnapshotIdInput?.value ? Number(mortalityEditSnapshotIdInput.value) : null;
    const totalChickens = parseCount(mortalityTotalChickensInput?.value);
    const chickensDied = parseCount(mortalityChickensDiedInput?.value);

    if (!entryDate) {
      showMortalityFormMessage('Entry date is required.', true);
      return;
    }

    if (totalChickens == null || chickensDied == null) {
      showMortalityFormMessage('Enter both total chickens and chickens died.', true);
      return;
    }

    if (chickensDied > totalChickens) {
      showMortalityFormMessage('Chickens died cannot be greater than total chickens.', true);
      return;
    }

    const existingSameDateSnapshot = dashboardSnapshots.find((entry) => {
      return entry?.entry_date?.slice(0, 10) === entryDate;
    });

    const existingMortalitySnapshot = hasMortalityData(existingSameDateSnapshot)
      ? existingSameDateSnapshot
      : null;

    if (existingMortalitySnapshot && Number(existingMortalitySnapshot.id) !== editingSnapshotId) {
      const confirmOverwrite = window.confirm('A mortality entry already exists for this date. Replace it?');
      if (!confirmOverwrite) {
        showMortalityFormMessage('Save canceled. Choose another date or edit the existing entry.', true);
        showToast('Mortality save canceled.', 'info');
        return;
      }
      showToast('Existing mortality entry will be updated.', 'info');
    }

    const mortalityPayload = {
      profile_id: profileId,
      entry_date: new Date(`${entryDate}T00:00:00.000Z`).toISOString(),
      total_chickens: totalChickens,
      chickens_died: chickensDied,
      notes: null,
    };

    try {
      const savedSnapshot = await saveMortalityEntry(profileId, mortalityPayload);
      const actionLabel = editingSnapshotId || existingMortalitySnapshot ? 'updated' : 'saved';
      showMortalityFormMessage(`Mortality entry ${actionLabel}.`);
      showToast(`Mortality entry ${actionLabel}.`, 'success');

      selectedSnapshotId = Number(savedSnapshot.id);
      await refreshDashboard(profileId, true);
      clearMortalityForm(false);
      closeMortalityEntry();
    } catch (error) {
      showMortalityFormMessage(error.message || 'Failed to save mortality entry.', true);
      showToast(error.message || 'Failed to save mortality entry.', 'error', 3200);
    }
  });

  mortalityHistoryBody?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const actionButton = target.closest('button[data-id]');
    if (!actionButton) return;

    const snapshotId = Number(actionButton.dataset.id);
    const snapshot = dashboardSnapshots.find((entry) => Number(entry.id) === snapshotId);
    if (!snapshot) return;

    if (actionButton.classList.contains('mortality-history-edit')) {
      fillMortalityForm(snapshot);
      openMortalityEntry();
      closeMortalityHistory();
      mortalityEntryDateInput?.focus();
      showMortalityFormMessage('Editing mortality entry.');
      showToast('Editing mortality entry.', 'info');
      return;
    }

    if (actionButton.classList.contains('mortality-history-delete')) {
      const profileId = getActiveProfileId();
      const confirmDelete = window.confirm('Delete this mortality entry? This action cannot be undone.');
      if (!confirmDelete) {
        showToast('Delete canceled.', 'info');
        return;
      }

      deleteSnapshot(profileId, snapshotId)
        .then(async () => {
          if (selectedSnapshotId === snapshotId) {
            selectedSnapshotId = null;
          }
          clearMortalityForm();
          await refreshDashboard(profileId, true);
          showMortalityFormMessage('');
          showToast('Mortality entry deleted.', 'success');
        })
        .catch((error) => {
          showMortalityFormMessage(error.message || 'Failed to delete mortality entry.', true);
          showToast(error.message || 'Failed to delete mortality entry.', 'error', 3200);
        });
    }
  });

  openMortalityEntryButton?.addEventListener('click', () => {
    clearMortalityForm();
    openMortalityEntry();
    mortalityEntryDateInput?.focus();
    showToast('Mortality drawer opened.', 'info');
  });

  closeMortalityEntryButton?.addEventListener('click', () => {
    closeMortalityEntry();
  });

  mortalityEntryBackdrop?.addEventListener('click', () => {
    closeMortalityEntry();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (isMortalityHistoryOpen()) {
      closeMortalityHistory();
      return;
    }
    if (isMortalityEntryOpen()) {
      closeMortalityEntry();
      return;
    }
    if (!isEntryDrawerOpen()) return;
    closeEntryDrawer();
  });

  openMortalityHistoryButton?.addEventListener('click', () => {
    openMortalityHistory();
    showToast('Mortality history opened.', 'info');
  });

  mortalityHistorySearchInput?.addEventListener('input', () => {
    mortalityHistorySearchQuery = mortalityHistorySearchInput.value.trim().toLowerCase();
    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  toggleMortalitySortButton?.addEventListener('click', () => {
    mortalityHistorySortDirection = mortalityHistorySortDirection === 'desc' ? 'asc' : 'desc';
    syncMortalityHistoryControls();
    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  mortalityHistoryFilterFromInput?.addEventListener('change', () => {
    mortalityHistoryDateRange.from = mortalityHistoryFilterFromInput.value || null;

    const fromDate = mortalityHistoryDateRange.from ? new Date(`${mortalityHistoryDateRange.from}T00:00:00`) : null;
    const toDate = mortalityHistoryDateRange.to ? new Date(`${mortalityHistoryDateRange.to}T00:00:00`) : null;
    if (fromDate && toDate && fromDate > toDate) {
      mortalityHistoryDateRange.to = mortalityHistoryDateRange.from;
      syncMortalityHistoryDateRangeInputs();
    }

    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  mortalityHistoryFilterToInput?.addEventListener('change', () => {
    mortalityHistoryDateRange.to = mortalityHistoryFilterToInput.value || null;

    const fromDate = mortalityHistoryDateRange.from ? new Date(`${mortalityHistoryDateRange.from}T00:00:00`) : null;
    const toDate = mortalityHistoryDateRange.to ? new Date(`${mortalityHistoryDateRange.to}T00:00:00`) : null;
    if (fromDate && toDate && fromDate > toDate) {
      mortalityHistoryDateRange.from = mortalityHistoryDateRange.to;
      syncMortalityHistoryDateRangeInputs();
    }

    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  clearMortalityHistoryFilterButton?.addEventListener('click', () => {
    seedMortalityHistoryDateRange(getFilteredSnapshots());
    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  historyPageSizeSelect?.addEventListener('change', () => {
    historyPageSize = Number(historyPageSizeSelect.value) || 25;
    historyPage = 1;
    renderHistoryTable();
  });

  historySearchInput?.addEventListener('input', () => {
    historySearchQuery = historySearchInput.value.trim().toLowerCase();
    scheduleHistorySearchRender();
  });

  historySearchClearButton?.addEventListener('click', () => {
    historySearchQuery = '';
    if (historySearchInput) {
      historySearchInput.value = '';
      historySearchInput.focus();
    }
    historyPage = 1;
    renderHistoryTable();
  });

  historyPrevPageButton?.addEventListener('click', () => {
    historyPage = Math.max(1, historyPage - 1);
    renderHistoryTable();
  });

  historyNextPageButton?.addEventListener('click', () => {
    historyPage += 1;
    renderHistoryTable();
  });

  businessProfileSelect?.addEventListener('change', async () => {
    const nextProfileId = businessProfileSelect.value;
    if (!nextProfileId) return;

    setActiveProfile(nextProfileId);
    selectedSnapshotId = null;
    clearForm();
    clearMortalityForm();

    try {
      await refreshDashboard(getActiveProfileId());
      showMessage('Business switched.');
      showToast('Business profile loaded.', 'success');
    } catch (error) {
      showMessage(error.message || 'Failed to switch business.', true);
      showToast(error.message || 'Failed to switch business.', 'error', 3200);
    }
  });

  createBusinessProfileButton?.addEventListener('click', async () => {
    const confirmed = window.confirm('Creating a new business will switch context. Any unsaved changes in the current view will be lost. Continue?');
    if (!confirmed) return;
    const name = window.prompt('Business name for new records:');
    if (!name) return;

    try {
      const profile = addBusinessProfile(name);
      selectedSnapshotId = null;
      clearForm();
      clearMortalityForm();
      await refreshDashboard(profile.id);
      showMessage(`Created business: ${profile.name}.`);
      showToast(`Business created: ${profile.name}`, 'success');
    } catch (error) {
      showMessage(error.message || 'Failed to create business profile.', true);
      showToast(error.message || 'Failed to create business profile.', 'error', 3200);
    }
  });

  clearBusinessDataButton?.addEventListener('click', async () => {
    const profileId = getActiveProfileId();
    const currentProfile = businessProfiles.find((item) => item.id === profileId);
    const label = currentProfile?.name || profileId;
    const confirmClear = window.confirm(`Start fresh for "${label}"? This deletes all dashboard records for this business.`);
    if (!confirmClear) return;

    try {
      await clearSnapshotsForProfile(profileId);
      selectedSnapshotId = null;
      clearForm();
      clearMortalityForm();
      await refreshDashboard(profileId);
      showMessage('Started fresh for selected business.');
      showToast('All records cleared for this business.', 'success');
    } catch (error) {
      showMessage(error.message || 'Failed to clear records for this business.', true);
      showToast(error.message || 'Failed to clear records for this business.', 'error', 3200);
    }
  });

  mortalityScopeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const nextScope = chip.dataset.mortalityScope;
      if (!nextScope) return;

      mortalitySummaryScope = nextScope;
      mortalityHistoryPage = 1;
      renderSummary();
    });
  });

  mortalityPageSizeSelect?.addEventListener('change', () => {
    mortalityHistoryPageSize = Number(mortalityPageSizeSelect.value) || 25;
    mortalityHistoryPage = 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  mortalityPrevPageButton?.addEventListener('click', () => {
    mortalityHistoryPage = Math.max(1, mortalityHistoryPage - 1);
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  mortalityNextPageButton?.addEventListener('click', () => {
    mortalityHistoryPage += 1;
    renderMortalityHistoryTable(getFilteredSnapshots());
  });

  document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'f') return;
    if (!reportPanels.history?.classList.contains('active')) return;

    event.preventDefault();
    historySearchInput?.focus();
    historySearchInput?.select();
  });

  closeMortalityHistoryButton?.addEventListener('click', () => {
    closeMortalityHistory();
  });

  mortalityHistoryBackdrop?.addEventListener('click', () => {
    closeMortalityHistory();
  });

  importJsonButton.addEventListener('click', async () => {
    if (importInProgress) return;

    const confirmed = window.confirm('Importing a file will replace all current records for this business with the imported data. Any unsaved changes will be lost. Continue?');
    if (!confirmed) return;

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

  imageReportButton?.addEventListener('click', generateImageReport);
}
