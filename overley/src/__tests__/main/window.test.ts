import { BrowserWindow, screen, shell } from "electron";
import { WindowManager } from "../../main/window";
import { getTrustedRendererUrl } from "../../main/security";

// Mock the required modules
jest.mock("electron");

describe("WindowManager", () => {
  let windowManager: WindowManager;

  beforeEach(() => {
    jest.clearAllMocks();
    windowManager = new WindowManager();
  });

  describe("createWindow", () => {
    it("creates a new BrowserWindow with correct settings", () => {
      const window = windowManager.createWindow();

      // Verify BrowserWindow was created with the right options
      expect(BrowserWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          alwaysOnTop: true,
          transparent: true,
          frame: false,
          roundedCorners: false,
          hasShadow: false,
          fullscreenable: false,
          minimizable: false,
          resizable: false,
          hiddenInMissionControl: true,
          skipTaskbar: true,
          webPreferences: expect.objectContaining({
            sandbox: false,
            contextIsolation: true,
            nodeIntegration: false,
            devTools: true,
          }),
        }),
      );

      // Verify the window is returned
      expect(window).toBeDefined();
    });

    it("returns existing window if window exists and is not destroyed", () => {
      // Create a window first
      const firstWindow = windowManager.createWindow();

      // Call createWindow again
      const secondWindow = windowManager.createWindow();

      // Should return the same window instance and not create a new one
      expect(secondWindow).toBe(firstWindow);
      expect(BrowserWindow).toHaveBeenCalledTimes(1);
    });
  });

  describe("setIgnoreMouseEvents", () => {
    it("calls setIgnoreMouseEvents on the window", () => {
      const window = windowManager.createWindow();
      const mockSetIgnoreMouseEvents = jest.fn();

      // Mock the window's setIgnoreMouseEvents method
      Object.defineProperty(window, "setIgnoreMouseEvents", {
        value: mockSetIgnoreMouseEvents,
      });

      windowManager.setIgnoreMouseEvents(true);

      expect(mockSetIgnoreMouseEvents).toHaveBeenCalledWith(true, {
        forward: true,
      });
    });

    it("does not throw if window is destroyed", () => {
      const window = windowManager.createWindow();

      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, "isDestroyed", {
        value: jest.fn().mockReturnValue(true),
      });

      expect(() => {
        windowManager.setIgnoreMouseEvents(true);
      }).not.toThrow();
    });
  });

  describe("moveToPrimaryDisplay", () => {
    it("positions window correctly on primary display", () => {
      const window = windowManager.createWindow();
      const mockSetPosition = jest.fn();
      const mockSetSize = jest.fn();

      // Mock the methods
      Object.defineProperty(window, "setPosition", { value: mockSetPosition });
      Object.defineProperty(window, "setSize", { value: mockSetSize });

      // Mock the primary display
      const mockDisplay = {
        workArea: { x: 100, y: 200, width: 1920, height: 1080 },
      };
      (screen.getPrimaryDisplay as jest.Mock).mockReturnValue(mockDisplay);

      windowManager.moveToPrimaryDisplay();

      expect(screen.getPrimaryDisplay).toHaveBeenCalled();
      expect(mockSetPosition).toHaveBeenCalledWith(100, 200);
      expect(mockSetSize).toHaveBeenCalledWith(1920, 1080);
    });
  });

  describe("sendToRenderer", () => {
    it("sends message to renderer process", () => {
      const window = windowManager.createWindow();
      const mockSend = jest.fn();

      // Mock the webContents.send method
      Object.defineProperty(window.webContents, "send", { value: mockSend });

      const channel = "test-channel";
      const data = { foo: "bar" };
      windowManager.sendToRenderer(channel, data);

      expect(mockSend).toHaveBeenCalledWith(channel, data);
    });

    it("does not throw if window is destroyed", () => {
      const window = windowManager.createWindow();

      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, "isDestroyed", {
        value: jest.fn().mockReturnValue(true),
      });

      expect(() => {
        windowManager.sendToRenderer("channel", {});
      }).not.toThrow();
    });
  });

  describe("reload", () => {
    it("reloads webContents", () => {
      const window = windowManager.createWindow();
      const mockReload = jest.fn();

      // Mock the webContents.reload method
      Object.defineProperty(window.webContents, "reload", {
        value: mockReload,
      });

      windowManager.reload();

      expect(mockReload).toHaveBeenCalled();
    });
  });

  describe("isDestroyed", () => {
    it("returns true when window is null", () => {
      // Set window to null
      Object.defineProperty(windowManager, "window", {
        value: null,
        writable: true,
      });

      expect(windowManager.isDestroyed()).toBe(true);
    });

    it("returns true when window is destroyed", () => {
      const window = windowManager.createWindow();

      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, "isDestroyed", {
        value: jest.fn().mockReturnValue(true),
      });

      expect(windowManager.isDestroyed()).toBe(true);
    });

    it("returns false when window exists and is not destroyed", () => {
      const window = windowManager.createWindow();

      // Mock the window's isDestroyed method to return false
      Object.defineProperty(window, "isDestroyed", {
        value: jest.fn().mockReturnValue(false),
      });

      expect(windowManager.isDestroyed()).toBe(false);
    });
  });

  describe("navigation security", () => {
    it("keeps external main-frame links out of the app and opens safe links in the browser", () => {
      const window = windowManager.createWindow();
      const event = {
        url: "https://example.com/docs",
        isMainFrame: true,
        preventDefault: jest.fn(),
      };
      window.webContents.emit("will-frame-navigate", event);
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(shell.openExternal).toHaveBeenCalledWith(event.url);
    });

    it("allows reloading the trusted application document", () => {
      const window = windowManager.createWindow();
      const event = {
        url: getTrustedRendererUrl(),
        isMainFrame: true,
        preventDefault: jest.fn(),
      };
      window.webContents.emit("will-frame-navigate", event);
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it.each(["file:///tmp/other.html", "custom:launch", "javascript:alert(1)"])(
      "blocks unsafe main-frame navigation without opening the URL: %s",
      (url) => {
        const window = windowManager.createWindow();
        const event = { url, isMainFrame: true, preventDefault: jest.fn() };
        window.webContents.emit("will-frame-navigate", event);
        expect(event.preventDefault).toHaveBeenCalled();
        expect(shell.openExternal).not.toHaveBeenCalled();
      },
    );

    it("blocks subframe navigation without launching a browser", () => {
      const window = windowManager.createWindow();
      for (const url of ["https://example.com/", getTrustedRendererUrl()]) {
        const event = { url, isMainFrame: false, preventDefault: jest.fn() };
        window.webContents.emit("will-frame-navigate", event);
        expect(event.preventDefault).toHaveBeenCalled();
      }
      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it("blocks redirects away from the trusted document", () => {
      const window = windowManager.createWindow();
      const event = {
        url: "https://example.com/",
        isMainFrame: true,
        preventDefault: jest.fn(),
      };
      window.webContents.emit("will-redirect", event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it("denies all popup windows and opens only web URLs externally", () => {
      const webContentsPrototype = Object.getPrototypeOf(
        new BrowserWindow().webContents,
      ) as Electron.WebContents;
      const handlerSpy = jest.spyOn(
        webContentsPrototype,
        "setWindowOpenHandler",
      );
      try {
        windowManager.createWindow();
        const handler = handlerSpy.mock.calls[0][0];
        expect(
          handler({ url: "file:///tmp/other.html" } as Electron.HandlerDetails),
        ).toEqual({ action: "deny" });
        expect(shell.openExternal).not.toHaveBeenCalled();
        expect(
          handler({ url: "https://example.com/" } as Electron.HandlerDetails),
        ).toEqual({ action: "deny" });
        expect(shell.openExternal).toHaveBeenCalledWith("https://example.com/");
      } finally {
        handlerSpy.mockRestore();
      }
    });
  });
});
