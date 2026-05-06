const { app, BrowserWindow, dialog, ipcMain } = require('electron');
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
    notes: payload.notes ? String(payload.notes) : null,
  };
}

function sortSnapshots(items) {
  return [...items].sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
}

async function getSnapshotsByProfile(profileId) {
  const storage = await readStorage();
  const key = toStorageKey(profileId);
  const snapshots = storage[key];
  return Array.isArray(snapshots) ? sortSnapshots(snapshots) : [];
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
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
