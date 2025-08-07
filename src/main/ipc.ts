import { ipcMain, BrowserWindow } from "electron";
import { captureScreenshot } from "./screenshot";
import path from "path";

export function setupIpcHandlers(window: BrowserWindow) {
  // Screenshot capture
  ipcMain.on("capture-screenshot", () => {
    captureScreenshot().then(({ contentType, data }) => {
      window.webContents.send("new-screenshot", { 
        contentType, 
        data: data.toString("base64") 
      });
    }).catch((error: any) => {
      console.error("Screenshot capture failed:", error);
      window.webContents.send("screenshot-error", error.message);
    });
  });

  // Mouse events control
  ipcMain.on(
    "set-ignore-mouse-events",
    (_, { ignore }: { ignore: boolean }) => {
      window.setIgnoreMouseEvents(ignore, { forward: true });
    },
  );

  // Window control
  ipcMain.on("reload-window", () => {
    window.webContents.reload();
  });
  
  // Add handler to open debug folder
  ipcMain.on("open-debug-folder", () => {
    const projectRoot = process.cwd();
    const debugDir = path.join(projectRoot, 'debug-screenshots');
    const { shell } = require('electron');
    shell.openPath(debugDir);
  });
}