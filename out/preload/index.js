let electron = require("electron");
let _electron_toolkit_preload = require("@electron-toolkit/preload");
// src/preload/index.ts
var api = {
	loadProject: () => electron.ipcRenderer.invoke("project:load"),
	saveProject: (json) => electron.ipcRenderer.invoke("project:save", json),
	exportPng: (dataUrl) => electron.ipcRenderer.invoke("export:png", dataUrl),
	exportPngs: (dataUrls) => electron.ipcRenderer.invoke("export:pngs", dataUrls),
	listStickers: () => electron.ipcRenderer.invoke("stickers:list"),
	openStickerDir: () => electron.ipcRenderer.invoke("stickers:open"),
	importStickers: () => electron.ipcRenderer.invoke("stickers:import"),
	saveSticker: (name, dataUrl) => electron.ipcRenderer.invoke("stickers:save", name, dataUrl)
};
if (process.contextIsolated) try {
	electron.contextBridge.exposeInMainWorld("electron", _electron_toolkit_preload.electronAPI);
	electron.contextBridge.exposeInMainWorld("api", api);
} catch (error) {
	console.error(error);
}
else {
	window.electron = _electron_toolkit_preload.electronAPI;
	window.api = api;
}
