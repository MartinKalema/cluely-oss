import { globalShortcut, ipcMain, BrowserWindow } from "electron";
import { canSendToRenderer, isTrustedIpcSender } from "./security";

export function setupShortcutHandlers(window: BrowserWindow) {
  const registered = new Set<string>();
  const getAccelerator = (payload: unknown): string | null => {
    if (payload === null || typeof payload !== "object") return null;
    const { accelerator } = payload as { accelerator?: unknown };
    return typeof accelerator === "string" &&
      accelerator.length > 0 &&
      accelerator.length <= 128
      ? accelerator
      : null;
  };

  const registerHandler = (event: Electron.IpcMainEvent, payload: unknown) => {
    if (!isTrustedIpcSender(event, window)) return;
    const accelerator = getAccelerator(payload);
    if (!accelerator || registered.has(accelerator)) return;
    try {
      if (
        globalShortcut.register(accelerator, () => {
          if (canSendToRenderer(window)) {
            window.webContents.send("global-shortcut-triggered", {
              accelerator,
            });
          }
        })
      ) {
        registered.add(accelerator);
      } else {
        console.error(`Failed to register global shortcut: ${accelerator}`);
      }
    } catch (error: unknown) {
      console.error(
        `Failed to register global shortcut: ${accelerator}`,
        error,
      );
    }
  };
  ipcMain.on("register-global-shortcut", registerHandler);

  const unregisterHandler = (
    event: Electron.IpcMainEvent,
    payload: unknown,
  ) => {
    if (!isTrustedIpcSender(event, window)) return;
    const accelerator = getAccelerator(payload);
    if (accelerator && registered.delete(accelerator)) {
      globalShortcut.unregister(accelerator);
    }
  };
  ipcMain.on("unregister-global-shortcut", unregisterHandler);

  // Cleanup on app quit
  const cleanup = () => {
    for (const accelerator of registered)
      globalShortcut.unregister(accelerator);
    registered.clear();
  };
  process.once("exit", cleanup);
  window.once("closed", () => {
    cleanup();
    process.removeListener("exit", cleanup);
    ipcMain.removeListener("register-global-shortcut", registerHandler);
    ipcMain.removeListener("unregister-global-shortcut", unregisterHandler);
  });
}
