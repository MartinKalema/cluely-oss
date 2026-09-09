import { ipcMain, BrowserWindow } from "electron";
import { captureScreenshot } from "./screenshot";
import { isTrustedIpcSender } from "./security";

export function setupIpcHandlers(window: BrowserWindow) {
  // Screenshot capture
  const captureHandler = (event: Electron.IpcMainEvent, payload?: unknown) => {
    if (!isTrustedIpcSender(event, window)) return;
    if (
      payload !== undefined &&
      (payload === null ||
        typeof payload !== "object" ||
        Array.isArray(payload))
    )
      return;
    const requestId = (payload as { requestId?: unknown } | undefined)
      ?.requestId;
    if (
      requestId !== undefined &&
      (typeof requestId !== "string" || requestId.length > 128)
    )
      return;

    void captureScreenshot()
      .then(({ contentType, data }) => {
        // The requesting frame can disappear or navigate during capture.
        if (!isTrustedIpcSender(event, window)) return;
        window.webContents.send("new-screenshot", {
          contentType,
          data: data.toString("base64"),
          requestId,
        });
      })
      .catch((error: unknown) => {
        console.error("Screenshot capture failed:", error);
        if (!isTrustedIpcSender(event, window)) return;
        const message =
          error instanceof Error ? error.message : "Screenshot capture failed";
        window.webContents.send("screenshot-error", {
          message:
            message === "Screen recording permission denied"
              ? "Screen Recording permission is required. Grant access in System Settings, then restart the app."
              : message,
          requestId,
        });
      });
  };
  ipcMain.on("capture-screenshot", captureHandler);

  const mouseHandler = (event: Electron.IpcMainEvent, payload: unknown) => {
    if (!isTrustedIpcSender(event, window)) return;
    if (payload === null || typeof payload !== "object") return;
    const { ignore } = payload as { ignore?: unknown };
    if (typeof ignore !== "boolean") return;
    window.setIgnoreMouseEvents(ignore, { forward: true });
  };
  ipcMain.on("set-ignore-mouse-events", mouseHandler);

  const reloadHandler = (event: Electron.IpcMainEvent) => {
    if (isTrustedIpcSender(event, window)) window.webContents.reload();
  };
  ipcMain.on("reload-window", reloadHandler);

  window.once("closed", () => {
    ipcMain.removeListener("capture-screenshot", captureHandler);
    ipcMain.removeListener("set-ignore-mouse-events", mouseHandler);
    ipcMain.removeListener("reload-window", reloadHandler);
  });
}
