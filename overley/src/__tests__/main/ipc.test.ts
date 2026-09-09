import { ipcMain, BrowserWindow } from "electron";
import { setupIpcHandlers } from "../../main/ipc";
import { captureScreenshot } from "../../main/screenshot";
import { getTrustedRendererUrl } from "../../main/security";

jest.mock("electron");
jest.mock("../../main/screenshot");

describe("IPC Handlers", () => {
  let window: BrowserWindow;
  let frame: { url: string };
  let event: Electron.IpcMainEvent;
  let send: jest.SpyInstance;
  const capture = jest.mocked(captureScreenshot);
  const screenshot = {
    contentType: "image/png",
    data: Buffer.from("screenshot"),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    ipcMain.removeAllListeners();
    window = new BrowserWindow();
    frame = { url: getTrustedRendererUrl() };
    Object.defineProperties(window.webContents, {
      mainFrame: { value: frame, configurable: true },
      isDestroyed: { value: jest.fn().mockReturnValue(false) },
    });
    event = {
      sender: window.webContents,
      senderFrame: frame,
    } as unknown as Electron.IpcMainEvent;
    send = jest.spyOn(window.webContents, "send");
    capture.mockReset().mockResolvedValue(screenshot);
    setupIpcHandlers(window);
  });

  afterEach(() => {
    window.emit("closed");
  });

  const flushCapture = () =>
    new Promise<void>((resolve) => process.nextTick(resolve));

  it("returns the screenshot with its request ID", async () => {
    ipcMain.emit("capture-screenshot", event, { requestId: "capture-1" });
    await flushCapture();
    expect(capture).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("new-screenshot", {
      contentType: "image/png",
      data: screenshot.data.toString("base64"),
      requestId: "capture-1",
    });
  });

  it("accepts legacy capture calls without a request ID", async () => {
    ipcMain.emit("capture-screenshot", event);
    await flushCapture();
    expect(send).toHaveBeenCalledWith(
      "new-screenshot",
      expect.objectContaining({ data: screenshot.data.toString("base64") }),
    );
  });

  it("returns correlated capture errors", async () => {
    capture.mockRejectedValue(new Error("No screen sources available"));
    ipcMain.emit("capture-screenshot", event, { requestId: "capture-2" });
    await flushCapture();
    expect(send).toHaveBeenCalledWith("screenshot-error", {
      message: "No screen sources available",
      requestId: "capture-2",
    });
  });

  it("returns correlated permission guidance", async () => {
    capture.mockRejectedValue(new Error("Screen recording permission denied"));
    ipcMain.emit("capture-screenshot", event, {
      requestId: "permission-request",
    });
    await flushCapture();
    expect(send).toHaveBeenCalledWith("screenshot-error", {
      message:
        "Screen Recording permission is required. Grant access in System Settings, then restart the app.",
      requestId: "permission-request",
    });
  });

  it.each([
    null,
    "request",
    { requestId: 123 },
    { requestId: "x".repeat(129) },
  ])("rejects invalid capture arguments: %p", async (payload) => {
    ipcMain.emit("capture-screenshot", event, payload);
    await flushCapture();
    expect(capture).not.toHaveBeenCalled();
  });

  it.each(["remote document", "subframe", "other window"])(
    "rejects all privileged IPC from a %s",
    async (source) => {
      let untrustedEvent = event;
      if (source === "remote document")
        frame.url = "https://untrusted.example/";
      if (source === "subframe")
        untrustedEvent = {
          ...event,
          senderFrame: { url: frame.url },
        } as Electron.IpcMainEvent;
      if (source === "other window")
        untrustedEvent = { ...event, sender: new BrowserWindow().webContents };
      const setIgnore = jest.spyOn(window, "setIgnoreMouseEvents");
      const reload = jest.spyOn(window.webContents, "reload");
      ipcMain.emit("capture-screenshot", untrustedEvent, {
        requestId: "untrusted",
      });
      ipcMain.emit("set-ignore-mouse-events", untrustedEvent, {
        ignore: false,
      });
      ipcMain.emit("reload-window", untrustedEvent);
      await flushCapture();
      expect(capture).not.toHaveBeenCalled();
      expect(setIgnore).not.toHaveBeenCalled();
      expect(reload).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
    },
  );

  it.each(["navigation", "frame replacement", "window close"])(
    "drops screenshot results after %s",
    async (change) => {
      let resolveCapture!: (value: typeof screenshot) => void;
      capture.mockReturnValue(
        new Promise((resolve) => {
          resolveCapture = resolve;
        }),
      );
      ipcMain.emit("capture-screenshot", event, { requestId: "old" });
      if (change === "navigation") frame.url = "https://untrusted.example/";
      if (change === "frame replacement")
        Object.defineProperty(window.webContents, "mainFrame", {
          value: { url: frame.url },
        });
      if (change === "window close")
        jest.spyOn(window, "isDestroyed").mockReturnValue(true);
      resolveCapture(screenshot);
      await flushCapture();
      expect(send).not.toHaveBeenCalled();
    },
  );

  it("drops errors after the renderer navigates", async () => {
    capture.mockRejectedValue(new Error("capture failed"));
    ipcMain.emit("capture-screenshot", event, { requestId: "old" });
    frame.url = "https://untrusted.example/";
    await flushCapture();
    expect(send).not.toHaveBeenCalled();
  });

  it("accepts valid mouse settings and rejects malformed ones", () => {
    const setIgnore = jest.spyOn(window, "setIgnoreMouseEvents");
    for (const payload of [undefined, null, { ignore: "false" }]) {
      ipcMain.emit("set-ignore-mouse-events", event, payload);
    }
    expect(setIgnore).not.toHaveBeenCalled();
    ipcMain.emit("set-ignore-mouse-events", event, { ignore: false });
    expect(setIgnore).toHaveBeenCalledWith(false, { forward: true });
  });

  it("reloads only the trusted window", () => {
    const reload = jest.spyOn(window.webContents, "reload");
    ipcMain.emit("reload-window", event);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("removes handlers when its window closes", () => {
    window.emit("closed");
    expect(ipcMain.listenerCount("capture-screenshot")).toBe(0);
    expect(ipcMain.listenerCount("set-ignore-mouse-events")).toBe(0);
    expect(ipcMain.listenerCount("reload-window")).toBe(0);
  });
});
