import { globalShortcut, ipcMain, BrowserWindow } from "electron";

export function setupShortcutHandlers(window: BrowserWindow) {
  // Dynamic shortcut registration (following Cluely's pattern)
  ipcMain.on(
    "register-global-shortcut",
    (_, { accelerator }: { accelerator: string }) => {
      if (
        !globalShortcut.register(accelerator, () => {
          window.webContents.send("global-shortcut-triggered", { accelerator });
        })
      ) {
        console.error(`Failed to register global shortcut: ${accelerator}`);
      }
    },
  );

  ipcMain.on(
    "unregister-global-shortcut",
    (_, { accelerator }: { accelerator: string }) => {
      globalShortcut.unregister(accelerator);
    },
  );

  // Cleanup on app quit
  process.on("exit", () => {
    globalShortcut.unregisterAll();
  });
}
