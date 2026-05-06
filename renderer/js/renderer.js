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
