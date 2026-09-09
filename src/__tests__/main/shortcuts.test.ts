import { globalShortcut, ipcMain, BrowserWindow } from "electron";
import { setupShortcutHandlers } from "../../main/shortcuts";
import { getTrustedRendererUrl } from "../../main/security";

jest.mock("electron");

describe("Shortcuts Module", () => {
  let window: BrowserWindow;
  let frame: { url: string };
  let event: Electron.IpcMainEvent;
  const accelerator = "CommandOrControl+F";
  const register = jest.mocked(globalShortcut.register);

  beforeEach(() => {
    jest.clearAllMocks();
    register.mockReset().mockReturnValue(true);
    ipcMain.removeAllListeners();
    window = new BrowserWindow();
    frame = { url: getTrustedRendererUrl() };
    Object.defineProperties(window.webContents, {
      mainFrame: { value: frame },
      isDestroyed: { value: jest.fn().mockReturnValue(false) },
    });
    event = {
      sender: window.webContents,
      senderFrame: frame,
    } as unknown as Electron.IpcMainEvent;
    setupShortcutHandlers(window);
  });

  afterEach(() => {
    window.emit("closed");
  });

  it("registers each accelerator once and delivers it to the trusted renderer", () => {
    const send = jest.spyOn(window.webContents, "send");
    ipcMain.emit("register-global-shortcut", event, { accelerator });
    ipcMain.emit("register-global-shortcut", event, { accelerator });
    expect(register).toHaveBeenCalledTimes(1);
    register.mock.calls[0][1]();
    expect(send).toHaveBeenCalledWith("global-shortcut-triggered", {
      accelerator,
    });
  });

  it.each(["remote document", "subframe", "other window"])(
    "rejects shortcut registration and removal from a %s",
    (source) => {
      ipcMain.emit("register-global-shortcut", event, { accelerator });
      register.mockClear();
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
      ipcMain.emit("register-global-shortcut", untrustedEvent, {
        accelerator: "CommandOrControl+G",
      });
      ipcMain.emit("unregister-global-shortcut", untrustedEvent, {
        accelerator,
      });
      expect(register).not.toHaveBeenCalled();
      expect(globalShortcut.unregister).not.toHaveBeenCalled();
    },
  );

  it.each([null, undefined, {}, { accelerator: 42 }, { accelerator: "" }])(
    "ignores invalid accelerator payloads: %p",
    (payload) => {
      ipcMain.emit("register-global-shortcut", event, payload);
      expect(register).not.toHaveBeenCalled();
    },
  );

  it("handles an invalid Electron accelerator without throwing", () => {
    register.mockImplementation(() => {
      throw new Error("Invalid accelerator");
    });
    expect(() =>
      ipcMain.emit("register-global-shortcut", event, {
        accelerator: "invalid",
      }),
    ).not.toThrow();
  });

  it("does not send shortcut events after the renderer navigates", () => {
    const send = jest.spyOn(window.webContents, "send");
    ipcMain.emit("register-global-shortcut", event, { accelerator });
    frame.url = "https://untrusted.example/";
    register.mock.calls[0][1]();
    expect(send).not.toHaveBeenCalled();
  });

  it("unregisters only shortcuts owned by this window", () => {
    ipcMain.emit("register-global-shortcut", event, { accelerator });
    ipcMain.emit("unregister-global-shortcut", event, {
      accelerator: "CommandOrControl+G",
    });
    expect(globalShortcut.unregister).not.toHaveBeenCalled();
    ipcMain.emit("unregister-global-shortcut", event, { accelerator });
    expect(globalShortcut.unregister).toHaveBeenCalledWith(accelerator);
  });

  it("releases shortcuts and handlers on window close", () => {
    ipcMain.emit("register-global-shortcut", event, { accelerator });
    window.emit("closed");
    expect(globalShortcut.unregister).toHaveBeenCalledWith(accelerator);
    expect(ipcMain.listenerCount("register-global-shortcut")).toBe(0);
    expect(ipcMain.listenerCount("unregister-global-shortcut")).toBe(0);
  });
});
