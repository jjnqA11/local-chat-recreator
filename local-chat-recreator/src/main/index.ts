import { app, ipcMain, dialog, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { promises as fs } from 'fs'

const projectFile = () => join(app.getPath('userData'), 'project.json')

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  const stickerDir = (): string => join(app.getPath('userData'), 'stickers')
  const EXT = /\.(png|webp|jpe?g|gif|webm)$/i
  const MIME: Record<string, string> = {
    png: 'image/png',
    webp: 'image/webp',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webm: 'video/webm'
  }

  ipcMain.handle('stickers:list', async () => {
    const dir = stickerDir()
    await fs.mkdir(dir, { recursive: true })
    const names = (await fs.readdir(dir, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && EXT.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    return Promise.all(names.map(async (name) => {
      const buf = await fs.readFile(join(dir, name))
      const ext = name.split('.').pop()!.toLowerCase()
      return { name, dataUrl: `data:${MIME[ext]};base64,${buf.toString('base64')}` }
    }))
  })

  ipcMain.handle('stickers:open', async () => {
    const dir = stickerDir()
    await fs.mkdir(dir, { recursive: true })
    await shell.openPath(dir)
    return dir
  })

  ipcMain.handle('stickers:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Ảnh / sticker', extensions: ['png', 'webp', 'jpg', 'jpeg', 'gif', 'webm'] }]
    })
    if (canceled) return 0
    const dir = stickerDir()
    await fs.mkdir(dir, { recursive: true })
    for (const p of filePaths) {
      const name = p.split(/[\\\\/]/).pop()!
      if (EXT.test(name)) await fs.copyFile(p, join(dir, name))
    }
    return filePaths.length
  })

  ipcMain.handle('stickers:save', async (_e, name: string, dataUrl: string) => {
    const dir = stickerDir()
    await fs.mkdir(dir, { recursive: true })
    const mime = dataUrl.slice(5, dataUrl.indexOf(';'))
    const ext = Object.keys(MIME).find((k) => MIME[k] === mime) ?? 'png'
    let safe = name.replace(/[\\\\/:*?"<>|]/g, '_')
    if (!EXT.test(safe)) safe += '.' + ext
    const file = join(dir, safe)
    try {
      await fs.access(file)
    } catch {
      await fs.writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'))
    }
    return true
  })

  ipcMain.handle('project:load', async () => {
    try {
      return await fs.readFile(projectFile(), 'utf-8')
    } catch {
      return null
    }
  })

  ipcMain.handle('project:save', async (_e, json: string) => {
    await fs.writeFile(projectFile(), json, 'utf-8')
    return true
  })

  ipcMain.handle('export:png', async (_e, dataUrl: string) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      defaultPath: 'doan-chat.png',
      filters: [{ name: 'PNG', extensions: ['png'] }]
    })
    if (canceled || !filePath) return false
    await fs.writeFile(filePath, Buffer.from(dataUrl.split(',')[1], 'base64'))
    return true
  })
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })
  ipcMain.handle('export:pngs', async (_e, dataUrls: string[]) => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory']
    })
    if (canceled || !filePaths[0]) return false
    for (let i = 0; i < dataUrls.length; i++) {
      const name = `chat-${String(i + 1).padStart(2, '0')}.png`
      await fs.writeFile(join(filePaths[0], name), Buffer.from(dataUrls[i].split(',')[1], 'base64'))
    }
    return true
  })
  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
