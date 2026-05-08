const { app, BrowserWindow, dialog, ipcMain, screen } = require('electron');
const fs = require('fs');
const path = require('path');

const SNAPSHOT_FILENAME = 'dashboard-snapshots.json';

function getStorageFilePath() {
  return path.join(app.getPath('userData'), SNAPSHOT_FILENAME);
}

async function readStorage() {
  const filePath = getStorageFilePath();

  try {
    const raw = await fs.promises.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {};
    }
    throw new Error('Failed to read dashboard storage file.');
  }
}

async function writeStorage(data) {
  const filePath = getStorageFilePath();
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function toStorageKey(profileId) {
  return `dashboard_snapshots_${String(profileId)}`;
}

function sanitizeNumber(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeSnapshot(profileId, payload) {
  const entryDate = new Date(payload.entry_date);
  if (Number.isNaN(entryDate.getTime())) {
    throw new Error('entry_date must be a valid ISO date string.');
  }

  return {
    id: Number(payload.id) || Date.now(),
    profile_id: String(profileId),
    entry_date: entryDate.toISOString(),
    sales: sanitizeNumber(payload.sales),
    expenses: sanitizeNumber(payload.expenses),
    cash_on_hand: sanitizeNumber(payload.cash_on_hand),
    accounts_receivable: sanitizeNumber(payload.accounts_receivable),
    inventory_value: sanitizeNumber(payload.inventory_value),
    total_chickens: sanitizeNumber(payload.total_chickens),
    chickens_died: sanitizeNumber(payload.chickens_died),
    notes: payload.notes ? String(payload.notes) : null,
  };
}

function sortSnapshots(items) {
  return [...items].sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
}

function sameEntryDay(left, right) {
  if (!left || !right) return false;
  return new Date(left).toISOString().slice(0, 10) === new Date(right).toISOString().slice(0, 10);
}

async function getSnapshotsByProfile(profileId) {
  const storage = await readStorage();
  const key = toStorageKey(profileId);
  const snapshots = storage[key];
  return Array.isArray(snapshots) ? sortSnapshots(snapshots) : [];
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  // Maximize window if screen is 1080p or larger
  const shouldMaximize = screenWidth >= 1920 || screenHeight >= 1080;

  const win = new BrowserWindow({
    width: shouldMaximize ? screenWidth : 1280,
    height: shouldMaximize ? screenHeight : 800,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (shouldMaximize) {
    win.maximize();
  }

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function getDialogWindow() {
  return BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0] || null;
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle('dashboard:getSnapshots', async (_, profileId) => {
    if (!profileId) return [];
    return getSnapshotsByProfile(profileId);
  });

  ipcMain.handle('dashboard:saveSnapshot', async (_, profileId, payload) => {
    if (!profileId) throw new Error('profileId is required.');
    if (!payload || typeof payload !== 'object') throw new Error('snapshot payload is required.');

    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];
    const snapshot = normalizeSnapshot(profileId, payload);

    current.push(snapshot);
    storage[key] = sortSnapshots(current);
    await writeStorage(storage);

    return snapshot;
  });

  ipcMain.handle('dashboard:updateSnapshot', async (_, profileId, snapshotId, payload) => {
    if (!profileId) throw new Error('profileId is required.');
    if (!snapshotId) throw new Error('snapshot id is required.');
    if (!payload || typeof payload !== 'object') throw new Error('snapshot payload is required.');

    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];
    const index = current.findIndex((item) => Number(item.id) === Number(snapshotId));

    if (index < 0) {
      throw new Error('Snapshot not found for update.');
    }

    const snapshot = normalizeSnapshot(profileId, { ...payload, id: Number(snapshotId) });
    current[index] = snapshot;
    storage[key] = sortSnapshots(current);
    await writeStorage(storage);

    return snapshot;
  });

  ipcMain.handle('dashboard:saveMortalityEntry', async (_, profileId, payload) => {
    if (!profileId) throw new Error('profileId is required.');
    if (!payload || typeof payload !== 'object') throw new Error('mortality payload is required.');

    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];

    const existing = current.find((item) => sameEntryDay(item.entry_date, payload.entry_date));
    const mergedPayload = existing
      ? {
          ...existing,
          ...payload,
          id: Number(existing.id),
          profile_id: String(profileId),
        }
      : {
          profile_id: String(profileId),
          entry_date: payload.entry_date,
          sales: null,
          expenses: null,
          cash_on_hand: null,
          accounts_receivable: null,
          inventory_value: null,
          total_chickens: payload.total_chickens,
          chickens_died: payload.chickens_died,
          notes: payload.notes ?? null,
        };

    const snapshot = normalizeSnapshot(profileId, mergedPayload);

    if (existing) {
      const index = current.findIndex((item) => Number(item.id) === Number(existing.id));
      current[index] = snapshot;
    } else {
      current.push(snapshot);
    }

    storage[key] = sortSnapshots(current);
    await writeStorage(storage);

    return snapshot;
  });

  ipcMain.handle('dashboard:deleteSnapshot', async (_, profileId, snapshotId) => {
    if (!profileId) throw new Error('profileId is required.');
    if (!snapshotId) throw new Error('snapshot id is required.');

    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];
    const filtered = current.filter((item) => Number(item.id) !== Number(snapshotId));

    if (filtered.length === current.length) {
      throw new Error('Snapshot not found for delete.');
    }

    storage[key] = sortSnapshots(filtered);
    await writeStorage(storage);
    return { deleted: true, id: Number(snapshotId) };
  });

  ipcMain.handle('dashboard:clearSnapshots', async (_, profileId) => {
    if (!profileId) throw new Error('profileId is required.');

    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];
    storage[key] = [];
    await writeStorage(storage);

    return { cleared: true, profileId: String(profileId), removed: current.length };
  });

  ipcMain.handle('dashboard:importSnapshots', async (_, profileId) => {
    if (!profileId) throw new Error('profileId is required.');

    const { canceled, filePaths } = await dialog.showOpenDialog(getDialogWindow(), {
      title: 'Import dashboard snapshots',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile'],
    });

    if (canceled || filePaths.length === 0) {
      return { imported: 0, canceled: true, fileName: null, filePath: null };
    }

    const importFilePath = filePaths[0];
    const importFileName = path.basename(importFilePath);

    const raw = await fs.promises.readFile(importFilePath, 'utf8');
    const sanitizedRaw = raw.replace(/^\uFEFF/, '').trim();
    if (!sanitizedRaw) {
      throw new Error('Imported file is empty.');
    }

    const parsed = JSON.parse(sanitizedRaw);
    if (!Array.isArray(parsed)) {
      throw new Error('Imported file must contain a JSON array.');
    }

    const incoming = parsed.map((item) => normalizeSnapshot(profileId, item));
    const storage = await readStorage();
    const key = toStorageKey(profileId);
    const current = Array.isArray(storage[key]) ? storage[key] : [];
    const byId = new Map(current.map((item) => [Number(item.id), item]));

    incoming.forEach((item) => {
      byId.set(Number(item.id), item);
    });

    storage[key] = sortSnapshots(Array.from(byId.values()));
    await writeStorage(storage);

    return {
      imported: incoming.length,
      canceled: false,
      fileName: importFileName,
      filePath: importFilePath,
      importedItems: incoming,
    };
  });

  ipcMain.handle('dashboard:exportSnapshots', async (_, profileId) => {
    if (!profileId) throw new Error('profileId is required.');

    const snapshots = await getSnapshotsByProfile(profileId);
    const exportPayload = snapshots.map(({ profile_id, ...rest }) => rest);
    const now = new Date().toISOString().slice(0, 10);

    const { canceled, filePath } = await dialog.showSaveDialog(getDialogWindow(), {
      title: 'Export dashboard snapshots',
      defaultPath: `dashboard-snapshots-${profileId}-${now}.json`,
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });

    if (canceled || !filePath) {
      return { exported: 0, canceled: true };
    }

    await fs.promises.writeFile(filePath, JSON.stringify(exportPayload, null, 2), 'utf8');
    return { exported: exportPayload.length, canceled: false };
  });

  ipcMain.handle('dashboard:captureRegion', async (event, rect) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) throw new Error('Window not found');
    const image = await win.webContents.capturePage(rect);
    return image.toPNG().toString('base64');
  });

  ipcMain.handle('dashboard:saveImageReport', async (_, base64Png) => {
    const now = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(getDialogWindow(), {
      title: 'Save Dashboard Image Report',
      defaultPath: `dashboard-report-${now}.png`,
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    const buffer = Buffer.from(base64Png, 'base64');
    await fs.promises.writeFile(filePath, buffer);
    return { canceled: false, filePath };
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

ipcMain.on('window-close', () => {
  BrowserWindow.getFocusedWindow()?.close();
});

ipcMain.on('window-minimize', () => {
  BrowserWindow.getFocusedWindow()?.minimize();
});

ipcMain.on('window-maximize', () => {
  const win = BrowserWindow.getFocusedWindow();
  if (!win) return;
  win.isMaximized() ? win.unmaximize() : win.maximize();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
