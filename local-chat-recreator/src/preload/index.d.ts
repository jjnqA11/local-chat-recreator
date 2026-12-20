import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      loadProject: () => Promise<string | null>
      saveProject: (json: string) => Promise<boolean>
      exportPng: (dataUrl: string) => Promise<boolean>
      exportPngs: (dataUrls: string[]) => Promise<boolean>
    }
  }
}