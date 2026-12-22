import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      loadProject: () => Promise<string | null>
      saveProject: (json: string) => Promise<boolean>
      exportPng: (dataUrl: string) => Promise<boolean>
      exportPngs: (dataUrls: string[]) => Promise<boolean>
      listStickers: () => Promise<{ name: string; dataUrl: string }[]>
      openStickerDir: () => Promise<string>
      importStickers: () => Promise<number>
      saveSticker: (name: string, dataUrl: string) => Promise<boolean>
    }
  }
}
