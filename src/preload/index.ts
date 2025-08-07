import { contextBridge, ipcRenderer } from "electron";

// Type definitions
export interface ElectronAPI {
  // Renderer to Main
  captureScreenshot: () => void;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  reloadWindow: () => void;
  registerGlobalShortcut: (accelerator: string) => void;
  unregisterGlobalShortcut: (accelerator: string) => void;

  // Main to Renderer listeners
  onNewScreenshot: (
    callback: (data: { contentType: string; data: string }) => void,
  ) => void;
  onScreenshotError: (callback: (error: string) => void) => void;
  onGlobalShortcut: (callback: (data: { accelerator: string }) => void) => void;

  // Cleanup
  removeAllListeners: () => void;
}

// Expose protected methods
contextBridge.exposeInMainWorld("electronAPI", {
  // Renderer to Main
  captureScreenshot: () => ipcRenderer.send("capture-screenshot"),
  setIgnoreMouseEvents: (ignore: boolean) =>
    ipcRenderer.send("set-ignore-mouse-events", { ignore }),
  reloadWindow: () => ipcRenderer.send("reload-window"),
  registerGlobalShortcut: (accelerator: string) =>
    ipcRenderer.send("register-global-shortcut", { accelerator }),
  unregisterGlobalShortcut: (accelerator: string) =>
    ipcRenderer.send("unregister-global-shortcut", { accelerator }),

  // Main to Renderer
  onNewScreenshot: (callback: (data: any) => void) => {
    ipcRenderer.on("new-screenshot", (_, data) => callback(data));
  },
  onScreenshotError: (callback: (error: string) => void) => {
    ipcRenderer.on("screenshot-error", (_, error) => callback(error));
  },
  onGlobalShortcut: (callback: (data: any) => void) => {
    ipcRenderer.on("global-shortcut-triggered", (_, data) => callback(data));
  },

  // Cleanup
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners("new-screenshot");
    ipcRenderer.removeAllListeners("screenshot-error");
    ipcRenderer.removeAllListeners("global-shortcut-triggered");
  },
} as ElectronAPI);
