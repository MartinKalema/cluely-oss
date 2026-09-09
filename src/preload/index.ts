import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
import { ScreenshotData, ScreenshotErrorData } from "../shared/types";

// Type definitions
export interface ElectronAPI {
  // Renderer to Main
  captureScreenshot: (requestId?: string) => void;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  reloadWindow: () => void;
  registerGlobalShortcut: (accelerator: string) => void;
  unregisterGlobalShortcut: (accelerator: string) => void;

  // Main to Renderer listeners
  onNewScreenshot: (callback: (data: ScreenshotData) => void) => () => void;
  onScreenshotError: (
    callback: (error: ScreenshotErrorData) => void,
  ) => () => void;
  onGlobalShortcut: (
    callback: (data: { accelerator: string }) => void,
  ) => () => void;

  // Cleanup
  removeAllListeners: () => void;
}

// Expose protected methods
contextBridge.exposeInMainWorld("electronAPI", {
  // Renderer to Main
  captureScreenshot: (requestId?: string) =>
    ipcRenderer.send("capture-screenshot", { requestId }),
  setIgnoreMouseEvents: (ignore: boolean) =>
    ipcRenderer.send("set-ignore-mouse-events", { ignore }),
  reloadWindow: () => ipcRenderer.send("reload-window"),
  registerGlobalShortcut: (accelerator: string) =>
    ipcRenderer.send("register-global-shortcut", { accelerator }),
  unregisterGlobalShortcut: (accelerator: string) =>
    ipcRenderer.send("unregister-global-shortcut", { accelerator }),

  // Main to Renderer
  onNewScreenshot: (callback: (data: ScreenshotData) => void) => {
    const listener = (_: IpcRendererEvent, data: ScreenshotData) =>
      callback(data);
    ipcRenderer.on("new-screenshot", listener);
    return () => ipcRenderer.removeListener("new-screenshot", listener);
  },
  onScreenshotError: (callback: (error: ScreenshotErrorData) => void) => {
    const listener = (_: IpcRendererEvent, error: ScreenshotErrorData) =>
      callback(error);
    ipcRenderer.on("screenshot-error", listener);
    return () => ipcRenderer.removeListener("screenshot-error", listener);
  },
  onGlobalShortcut: (callback: (data: { accelerator: string }) => void) => {
    const listener = (_: IpcRendererEvent, data: { accelerator: string }) =>
      callback(data);
    ipcRenderer.on("global-shortcut-triggered", listener);
    return () =>
      ipcRenderer.removeListener("global-shortcut-triggered", listener);
  },

  // Cleanup
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners("new-screenshot");
    ipcRenderer.removeAllListeners("screenshot-error");
    ipcRenderer.removeAllListeners("global-shortcut-triggered");
  },
} as ElectronAPI);
