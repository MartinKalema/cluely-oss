import { contextBridge, ipcRenderer } from "electron";
import type { ElectronAPI } from "../../preload";
import "../../preload";

jest.mock("electron", () => {
  const { EventEmitter } =
    jest.requireActual<typeof import("events")>("events");
  return {
    contextBridge: { exposeInMainWorld: jest.fn() },
    ipcRenderer: Object.assign(new EventEmitter(), { send: jest.fn() }),
  };
});

const electronAPI = (contextBridge.exposeInMainWorld as jest.Mock).mock
  .calls[0][1] as ElectronAPI;

afterEach(() => {
  ipcRenderer.removeAllListeners();
  jest.clearAllMocks();
});

it("removes only the subscribed shortcut listener", () => {
  const first = jest.fn();
  const second = jest.fn();
  const unsubscribe = electronAPI.onGlobalShortcut(first);
  electronAPI.onGlobalShortcut(second);

  unsubscribe();
  ipcRenderer.emit(
    "global-shortcut-triggered",
    {},
    {
      accelerator: "CommandOrControl+R",
    },
  );

  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledWith({ accelerator: "CommandOrControl+R" });
});

it("passes screenshot request ids through the bridge", () => {
  electronAPI.captureScreenshot("latest-request");
  expect(ipcRenderer.send).toHaveBeenCalledWith("capture-screenshot", {
    requestId: "latest-request",
  });
  const onScreenshot = jest.fn();
  const onError = jest.fn();
  const unsubscribeScreenshot = electronAPI.onNewScreenshot(onScreenshot);
  const unsubscribeError = electronAPI.onScreenshotError(onError);
  const screenshot = {
    contentType: "image/png",
    data: "image",
    requestId: "latest-request",
  };
  const error = { message: "Capture failed", requestId: "latest-request" };

  ipcRenderer.emit("new-screenshot", {}, screenshot);
  ipcRenderer.emit("screenshot-error", {}, error);
  expect(onScreenshot).toHaveBeenCalledWith(screenshot);
  expect(onError).toHaveBeenCalledWith(error);

  unsubscribeScreenshot();
  unsubscribeError();
  ipcRenderer.emit("new-screenshot", {}, screenshot);
  ipcRenderer.emit("screenshot-error", {}, error);
  expect(onScreenshot).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledTimes(1);
});
