let electron = require("electron");
let path = require("path");
let _electron_toolkit_utils = require("@electron-toolkit/utils");
let fs = require("fs");
// resources/icon.png?asset
var icon_default = (0, path.join)(__dirname, "../../resources/icon.png");
// src/main/index.ts
var projectFile = () => (0, path.join)(electron.app.getPath("userData"), "project.json");
function createWindow() {
	const mainWindow = new electron.BrowserWindow({
		width: 900,
		height: 670,
		show: false,
		autoHideMenuBar: true,
		...process.platform === "linux" ? { icon: icon_default } : {},
		webPreferences: {
			preload: (0, path.join)(__dirname, "../preload/index.js"),
			sandbox: false
		}
	});
	mainWindow.on("ready-to-show", () => {
		mainWindow.show();
	});
	mainWindow.webContents.setWindowOpenHandler((details) => {
		electron.shell.openExternal(details.url);
		return { action: "deny" };
	});
	if (_electron_toolkit_utils.is.dev && process.env["ELECTRON_RENDERER_URL"]) mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
	else mainWindow.loadFile((0, path.join)(__dirname, "../renderer/index.html"));
}
electron.app.whenReady().then(() => {
	const stickerDir = () => (0, path.join)(electron.app.getPath("userData"), "stickers");
	const EXT = /\.(png|webp|jpe?g|gif|webm)$/i;
	const MIME = {
		png: "image/png",
		webp: "image/webp",
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		gif: "image/gif",
		webm: "video/webm"
	};
	electron.ipcMain.handle("stickers:list", async () => {
		const dir = stickerDir();
		await fs.promises.mkdir(dir, { recursive: true });
		const names = (await fs.promises.readdir(dir, { withFileTypes: true })).filter((entry) => entry.isFile() && EXT.test(entry.name)).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, void 0, { numeric: true }));
		return Promise.all(names.map(async (name) => {
			const buf = await fs.promises.readFile((0, path.join)(dir, name));
			const ext = name.split(".").pop().toLowerCase();
			return {
				name,
				dataUrl: `data:${MIME[ext]};base64,${buf.toString("base64")}`
			};
		}));
	});
	electron.ipcMain.handle("stickers:open", async () => {
		const dir = stickerDir();
		await fs.promises.mkdir(dir, { recursive: true });
		await electron.shell.openPath(dir);
		return dir;
	});
	electron.ipcMain.handle("stickers:import", async () => {
		const { canceled, filePaths } = await electron.dialog.showOpenDialog({
			properties: ["openFile", "multiSelections"],
			filters: [{
				name: "Ảnh / sticker",
				extensions: [
					"png",
					"webp",
					"jpg",
					"jpeg",
					"gif",
					"webm"
				]
			}]
		});
		if (canceled) return 0;
		const dir = stickerDir();
		await fs.promises.mkdir(dir, { recursive: true });
		for (const p of filePaths) {
			const name = p.split(/[\\\\/]/).pop();
			if (EXT.test(name)) await fs.promises.copyFile(p, (0, path.join)(dir, name));
		}
		return filePaths.length;
	});
	electron.ipcMain.handle("stickers:save", async (_e, name, dataUrl) => {
		const dir = stickerDir();
		await fs.promises.mkdir(dir, { recursive: true });
		const mime = dataUrl.slice(5, dataUrl.indexOf(";"));
		const ext = Object.keys(MIME).find((k) => MIME[k] === mime) ?? "png";
		let safe = name.replace(/[\\\\/:*?"<>|]/g, "_");
		if (!EXT.test(safe)) safe += "." + ext;
		const file = (0, path.join)(dir, safe);
		try {
			await fs.promises.access(file);
		} catch {
			await fs.promises.writeFile(file, Buffer.from(dataUrl.split(",")[1], "base64"));
		}
		return true;
	});
	electron.ipcMain.handle("project:load", async () => {
		try {
			return await fs.promises.readFile(projectFile(), "utf-8");
		} catch {
			return null;
		}
	});
	electron.ipcMain.handle("project:save", async (_e, json) => {
		await fs.promises.writeFile(projectFile(), json, "utf-8");
		return true;
	});
	electron.ipcMain.handle("export:png", async (_e, dataUrl) => {
		const { canceled, filePath } = await electron.dialog.showSaveDialog({
			defaultPath: "doan-chat.png",
			filters: [{
				name: "PNG",
				extensions: ["png"]
			}]
		});
		if (canceled || !filePath) return false;
		await fs.promises.writeFile(filePath, Buffer.from(dataUrl.split(",")[1], "base64"));
		return true;
	});
	_electron_toolkit_utils.electronApp.setAppUserModelId("com.electron");
	electron.app.on("browser-window-created", (_, window) => {
		_electron_toolkit_utils.optimizer.watchWindowShortcuts(window);
	});
	electron.ipcMain.handle("export:pngs", async (_e, dataUrls) => {
		const { canceled, filePaths } = await electron.dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] });
		if (canceled || !filePaths[0]) return false;
		for (let i = 0; i < dataUrls.length; i++) {
			const name = `chat-${String(i + 1).padStart(2, "0")}.png`;
			await fs.promises.writeFile((0, path.join)(filePaths[0], name), Buffer.from(dataUrls[i].split(",")[1], "base64"));
		}
		return true;
	});
	electron.ipcMain.on("ping", () => console.log("pong"));
	createWindow();
	electron.app.on("activate", function() {
		if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
	});
});
electron.app.on("window-all-closed", () => {
	if (process.platform !== "darwin") electron.app.quit();
});
