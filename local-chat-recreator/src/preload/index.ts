import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  loadProject: (): Promise<string | null> => ipcRenderer.invoke('project:load'),
  saveProject: (json: string): Promise<boolean> => ipcRenderer.invoke('project:save', json),
  exportPng: (dataUrl: string): Promise<boolean> => ipcRenderer.invoke('export:png', dataUrl),
  exportPngs: (dataUrls: string[]): Promise<boolean> => ipcRenderer.invoke('export:pngs', dataUrls),
  listStickers: (): Promise<{ name: string; dataUrl: string }[]> => ipcRenderer.invoke('stickers:list'),
  openStickerDir: (): Promise<string> => ipcRenderer.invoke('stickers:open'),
  importStickers: (): Promise<number> => ipcRenderer.invoke('stickers:import'),
  saveSticker: (name: string, dataUrl: string): Promise<boolean> =>
    ipcRenderer.invoke('stickers:save', name, dataUrl)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
