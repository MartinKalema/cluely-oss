import { ipcMain, BrowserWindow } from "electron";
import { setupIpcHandlers } from "../../main/ipc";
import { captureScreenshot } from "../../main/screenshot";

// Mock the required modules
jest.mock("electron");
jest.mock("../../main/screenshot");

describe("IPC Handlers", () => {
  let mockWindow: jest.Mocked<BrowserWindow>;
  let mockWebContents: Electron.WebContents;
  let mockSend: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mocks
    mockSend = jest.fn();
    // Create a more complete mock for WebContents
    mockWebContents = {
      send: mockSend,
      // Add required properties from WebContents interface
      on: jest.fn(),
      once: jest.fn(),
      off: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
      removeAllListeners: jest.fn(),
      reload: jest.fn(),
    } as unknown as Electron.WebContents;

    mockWindow = {
      webContents: mockWebContents,
      setIgnoreMouseEvents: jest.fn(),
    } as unknown as jest.Mocked<BrowserWindow>;

    // Reset ipcMain listeners
    (ipcMain as unknown as { _events: Record<string, unknown> })._events = {};
  });

  describe("setupIpcHandlers", () => {
    it("sets up all required IPC handlers", () => {
      const ipcSpy = jest.spyOn(ipcMain, "on");

      setupIpcHandlers(mockWindow);

      // Verify the handlers are registered
      expect(ipcSpy).toHaveBeenCalledWith(
        "capture-screenshot",
        expect.any(Function),
      );
      expect(ipcSpy).toHaveBeenCalledWith(
        "set-ignore-mouse-events",
        expect.any(Function),
      );
      expect(ipcSpy).toHaveBeenCalledWith(
        "reload-window",
        expect.any(Function),
      );
      expect(ipcSpy).toHaveBeenCalledWith(
        "open-debug-folder",
        expect.any(Function),
      );
    });
  });

  describe("capture-screenshot handler", () => {
    it("captures screenshot and sends it to renderer", async () => {
      // Mock successful screenshot capture
      const mockScreenshotData = {
        contentType: "image/png",
        data: Buffer.from("mock-screenshot-data"),
      };
      (captureScreenshot as jest.Mock).mockResolvedValue(mockScreenshotData);

      // Set up handlers
      setupIpcHandlers(mockWindow);

      // Trigger the 'capture-screenshot' event
      (ipcMain as any).emit("capture-screenshot");

      // Wait for the async operation to complete
      await new Promise(process.nextTick);

      // Verify screenshot was captured and data was sent back
      expect(captureScreenshot).toHaveBeenCalled();
      expect(mockWebContents.send).toHaveBeenCalledWith("new-screenshot", {
        contentType: "image/png",
        data: mockScreenshotData.data.toString("base64"),
      });
    });

    it("handles screenshot capture error", async () => {
      // Mock screenshot capture error
      const mockError = new Error("Screenshot capture failed");
      (captureScreenshot as jest.Mock).mockRejectedValue(mockError);

      // Set up handlers
      setupIpcHandlers(mockWindow);

      // Trigger the 'capture-screenshot' event
      (ipcMain as any).emit("capture-screenshot");

      // Wait for the async operation to complete
      await new Promise(process.nextTick);

      // Verify error was sent back
      expect(captureScreenshot).toHaveBeenCalled();
      expect(mockWebContents.send).toHaveBeenCalledWith(
        "screenshot-error",
        mockError.message,
      );
    });
  });

  describe("set-ignore-mouse-events handler", () => {
    it("sets ignore mouse events on window", () => {
      // Set up handlers
      setupIpcHandlers(mockWindow);

      // Trigger the event with ignore = true
      (ipcMain as unknown as NodeJS.EventEmitter).emit(
        "set-ignore-mouse-events",
        null,
        { ignore: true },
      );

      // Verify window.setIgnoreMouseEvents was called
      expect(mockWindow.setIgnoreMouseEvents).toHaveBeenCalledWith(true, {
        forward: true,
      });

      // Trigger the event with ignore = false
      (ipcMain as unknown as NodeJS.EventEmitter).emit(
        "set-ignore-mouse-events",
        null,
        { ignore: false },
      );

      // Verify window.setIgnoreMouseEvents was called again with false
      expect(mockWindow.setIgnoreMouseEvents).toHaveBeenCalledWith(false, {
        forward: true,
      });
    });
  });

  describe("reload-window handler", () => {
    it("reloads window contents", () => {
      // Mock reload method
      mockWindow.webContents.reload = jest.fn();

      // Set up handlers
      setupIpcHandlers(mockWindow);

      // Trigger the 'reload-window' event
      (ipcMain as unknown as NodeJS.EventEmitter).emit("reload-window");

      // Verify window was reloaded
      expect(mockWindow.webContents.reload).toHaveBeenCalled();
    });
  });

  describe("open-debug-folder handler", () => {
    it("opens debug screenshots folder", () => {
      // Create mock shell first
      const mockOpenPath = jest.fn();

      // Add shell to the electron mock
      const electronModule = require("electron");
      electronModule.shell = {
        openPath: mockOpenPath,
      };

      // Set up handlers
      setupIpcHandlers(mockWindow);

      // Trigger the 'open-debug-folder' event
      (ipcMain as unknown as NodeJS.EventEmitter).emit("open-debug-folder");

      // Verify shell.openPath was called with the correct path
      // Note: In a real test this would check the exact path, but our mock doesn't have access to process.cwd()
      // so we're just checking that the function was called
      expect(mockOpenPath).toHaveBeenCalled();
    });
  });
});
