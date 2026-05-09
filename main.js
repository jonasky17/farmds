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

async function createHiddenExportWindow() {
  const workerWindow = new BrowserWindow({
    show: false,
    width: 1920,
    height: 1200,
    backgroundColor: '#1e1e1e',
    paintWhenInitiallyHidden: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  await workerWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'), {
    query: { exportWorker: '1' },
  });

  return workerWindow;
}

async function saveImageReportBundleToZip(files, suggestedName) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('No chart images were provided for export.');
  }

  const now = new Date().toISOString().slice(0, 10);
  const defaultPath = typeof suggestedName === 'string' && suggestedName.trim()
    ? suggestedName.trim()
    : `dashboard-chart-report-${now}.zip`;

  const { canceled, filePath } = await dialog.showSaveDialog(getDialogWindow(), {
    title: 'Save Dashboard Chart Image Bundle',
    defaultPath,
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
  });

  if (canceled || !filePath) return { canceled: true, saved: 0 };

  const zipBuffer = createZipBuffer(files);
  await fs.promises.writeFile(filePath, zipBuffer);
  return { canceled: false, filePath, saved: files.length };
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

function sanitizeBundleEntryName(name, fallbackIndex) {
  const raw = String(name || '').trim();
  const fallback = `chart-${String(fallbackIndex + 1).padStart(2, '0')}.png`;
  const normalized = (raw || fallback)
    .replace(/[\\/]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || fallback;
}

function createZipBuffer(fileEntries) {
  if (!Array.isArray(fileEntries) || fileEntries.length === 0) {
    throw new Error('No files provided for ZIP export.');
  }

  const now = new Date();
  const { dosTime, dosDate } = toDosDateTime(now);
  const localChunks = [];
  const centralChunks = [];
  const records = [];
  let offset = 0;

  fileEntries.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Invalid ZIP entry at index ${index}.`);
    }

    const fileName = sanitizeBundleEntryName(entry.name, index);
    const nameBuffer = Buffer.from(fileName, 'utf8');
    const dataBuffer = Buffer.from(String(entry.base64 || ''), 'base64');
    const checksum = crc32(dataBuffer);
    const size = dataBuffer.length;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBuffer.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuffer, dataBuffer);

    records.push({
      fileName,
      nameBuffer,
      checksum,
      size,
      offset,
    });

    offset += localHeader.length + nameBuffer.length + dataBuffer.length;
  });

  let centralDirectorySize = 0;
  records.forEach((record) => {
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(record.checksum, 16);
    centralHeader.writeUInt32LE(record.size, 20);
    centralHeader.writeUInt32LE(record.size, 24);
    centralHeader.writeUInt16LE(record.nameBuffer.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(record.offset, 42);

    centralChunks.push(centralHeader, record.nameBuffer);
    centralDirectorySize += centralHeader.length + record.nameBuffer.length;
  });

  const endOfCentralDirectory = Buffer.alloc(22);
  endOfCentralDirectory.writeUInt32LE(0x06054b50, 0);
  endOfCentralDirectory.writeUInt16LE(0, 4);
  endOfCentralDirectory.writeUInt16LE(0, 6);
  endOfCentralDirectory.writeUInt16LE(records.length, 8);
  endOfCentralDirectory.writeUInt16LE(records.length, 10);
  endOfCentralDirectory.writeUInt32LE(centralDirectorySize, 12);
  endOfCentralDirectory.writeUInt32LE(offset, 16);
  endOfCentralDirectory.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, endOfCentralDirectory]);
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

  ipcMain.handle('dashboard:saveImageReportBundle', async (_, files, suggestedName) => {
    return saveImageReportBundleToZip(files, suggestedName);
  });

  ipcMain.handle('dashboard:generateImageReportBundleOffscreen', async (_, options) => {
    const workerWindow = await createHiddenExportWindow();

    try {
      const encodedOptions = JSON.stringify(options || {});
      const evaluation = `window.__farmdsCaptureReportBundle(${encodedOptions})`;
      const result = await workerWindow.webContents.executeJavaScript(evaluation, true);

      if (!result || !Array.isArray(result.entries) || result.entries.length === 0) {
        throw new Error('Offscreen export worker did not return chart images.');
      }

      return saveImageReportBundleToZip(result.entries, result.suggestedName);
    } finally {
      if (!workerWindow.isDestroyed()) {
        workerWindow.destroy();
      }
    }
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
