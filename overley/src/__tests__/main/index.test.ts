import path from "path";

// We need to use jest.doMock instead of jest.mock here to control the order of mocks
jest.doMock("electron", () => {
  // Use import instead of require
  const { EventEmitter } = jest.requireActual("events");
  const mockApp = new EventEmitter();
  mockApp.whenReady = jest.fn().mockResolvedValue(undefined);
  mockApp.on = jest.fn((event: string, callback: () => void) => {
    EventEmitter.prototype.on.call(mockApp, event, callback);
    return mockApp;
  });
  mockApp.quit = jest.fn();
  mockApp.requestSingleInstanceLock = jest.fn().mockReturnValue(true);
  mockApp.dock = {
    hide: jest.fn(),
    show: jest.fn(),
  };

  // Create Menu mock with buildFromTemplate method
  const Menu = {
    buildFromTemplate: jest.fn().mockReturnValue({
      popup: jest.fn(),
      closePopup: jest.fn(),
      items: [],
    }),
    setApplicationMenu: jest.fn(),
  };

  // Create BrowserWindow constructor mock with static methods
  const BrowserWindowMock = jest.fn().mockImplementation(() => ({
    loadURL: jest.fn().mockResolvedValue(undefined),
    loadFile: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
    show: jest.fn(),
    webContents: {
      on: jest.fn(),
    },
  }));

  // Add static methods to BrowserWindow constructor
  (BrowserWindowMock as any).getAllWindows = jest.fn().mockReturnValue([]);
  (BrowserWindowMock as any).getFocusedWindow = jest.fn();

  // Create the mock object
  const electronMock = {
    app: mockApp,
    BrowserWindow: BrowserWindowMock,
    ipcMain: new EventEmitter(),
    Menu: Menu,
  };

  // Support namespace imports like electron_1.X
  (electronMock as any).electron_1 = electronMock;
  // Support default import
  (electronMock as any).default = electronMock;

  return electronMock;
});

// Mock the module imports before requiring the main file
jest.mock("../../main/window", () => ({
  WindowManager: jest.fn().mockImplementation(() => ({
    createWindow: jest.fn().mockReturnValue({
      webContents: {
        send: jest.fn(),
        on: jest.fn(),
      },
      loadURL: jest.fn().mockResolvedValue(undefined),
      loadFile: jest.fn().mockResolvedValue(undefined),
      on: jest.fn(),
      show: jest.fn(),
    }),
    moveToPrimaryDisplay: jest.fn(),
  })),
}));

// Mock Vite environment variables directly
// These are normally provided by Vite at build time
(global as any).MAIN_WINDOW_VITE_DEV_SERVER_URL = "http://localhost:3000";
(global as any).MAIN_WINDOW_VITE_NAME = "main_window";

jest.mock("../../main/ipc", () => ({
  setupIpcHandlers: jest.fn(),
}));

jest.mock("../../main/shortcuts", () => ({
  setupShortcutHandlers: jest.fn(),
}));

// Only import the main module after all mocks are set up
// We're using a dynamic import to ensure mocks are applied before the module is loaded
describe("Main Process Index", () => {
  // Define a type for the mock app
  interface MockApp {
    whenReady: jest.Mock;
    on: jest.Mock;
    quit: jest.Mock;
    emit: (event: string, ...args: unknown[]) => boolean;
    removeAllListeners: () => void;
  }

  let mockApp: MockApp;
  let setupIpcHandlers: jest.Mock;
  let setupShortcutHandlers: jest.Mock;
  let WindowManager: jest.Mock;
  let createWindow: jest.Mock;

  // Mock global process.env to avoid actual environment changes
  const originalProcessEnv = process.env;
  const originalPlatform = process.platform;
  beforeEach(() => {
    process.env = { ...originalProcessEnv };
    (global as any).MAIN_WINDOW_VITE_DEV_SERVER_URL = "http://localhost:3000";
  });

  afterEach(() => {
    process.env = originalProcessEnv;
    Object.defineProperty(process, "platform", { value: originalPlatform });
  });

  beforeEach(async () => {
    jest.resetModules();

    // Get references to all mocks before importing the module under test
    const electron = await import("electron");
    mockApp = electron.app as unknown as MockApp;
    const mocks = await Promise.all([
      import("../../main/ipc"),
      import("../../main/shortcuts"),
      import("../../main/window"),
    ]);
    setupIpcHandlers = mocks[0].setupIpcHandlers as jest.Mock;
    setupShortcutHandlers = mocks[1].setupShortcutHandlers as jest.Mock;
    WindowManager = mocks[2].WindowManager as jest.Mock;

    // Reset WindowManager implementation with a fresh mock
    const windowManagerInstance = {
      createWindow: jest.fn().mockReturnValue({
        webContents: {
          send: jest.fn(),
          on: jest.fn(),
        },
        loadURL: jest.fn().mockResolvedValue(undefined),
        loadFile: jest.fn().mockResolvedValue(undefined),
        on: jest.fn(),
        show: jest.fn(),
      }),
      moveToPrimaryDisplay: jest.fn(),
    };

    // Reset WindowManager implementation
    WindowManager.mockImplementation(() => windowManagerInstance);

    // Access the createWindow mock directly from our instance
    createWindow = windowManagerInstance.createWindow;

    // Clear all mocks and event listeners
    jest.clearAllMocks();
    mockApp.removeAllListeners();
  });

  it("initializes app when ready event is triggered", async () => {
    // Import the main module (which will register event handlers)
    await import("../../main/index");

    // Trigger the ready event
    mockApp.emit("ready");

    // Wait for any promises to resolve
    await new Promise(process.nextTick);

    // Check if window was created
    expect(WindowManager).toHaveBeenCalled();
    expect(createWindow).toHaveBeenCalled();

    // Check if handlers were set up
    expect(setupIpcHandlers).toHaveBeenCalled();
    expect(setupShortcutHandlers).toHaveBeenCalled();
  });

  it("loads the development renderer URL", async () => {
    await import("../../main/index");
    await new Promise(process.nextTick);

    const mainWindow = createWindow.mock.results[0].value;
    expect(mainWindow.loadURL).toHaveBeenCalledWith("http://localhost:3000");
    expect(mainWindow.loadFile).not.toHaveBeenCalled();
  });

  it("loads the production renderer beside the main build directory", async () => {
    (global as any).MAIN_WINDOW_VITE_DEV_SERVER_URL = undefined;

    await import("../../main/index");
    await new Promise(process.nextTick);

    const mainWindow = createWindow.mock.results[0].value;
    expect(mainWindow.loadFile).toHaveBeenCalledWith(
      path.resolve(__dirname, "../../renderer/main_window/index.html"),
    );
    expect(mainWindow.loadURL).not.toHaveBeenCalled();
  });

  it("quits the app when all windows are closed (not on macOS)", async () => {
    // Mock platform as something other than macOS
    Object.defineProperty(process, "platform", { value: "win32" });

    // Import the main module
    await import("../../main/index");

    // Trigger the window-all-closed event
    mockApp.emit("window-all-closed");

    // Verify app.quit was called
    expect(mockApp.quit).toHaveBeenCalled();

    // Restore platform
    Object.defineProperty(process, "platform", { value: process.platform });
  });

  it("does not quit on window-all-closed on macOS", async () => {
    // Mock platform as macOS
    Object.defineProperty(process, "platform", { value: "darwin" });

    // Import the main module
    await import("../../main/index");

    // Trigger the window-all-closed event
    mockApp.emit("window-all-closed");

    // Verify app.quit was NOT called
    expect(mockApp.quit).not.toHaveBeenCalled();

    // Restore platform
    Object.defineProperty(process, "platform", { value: process.platform });
  });

  it("re-creates window on activate event if no window exists (macOS)", async () => {
    // Mock platform as macOS
    Object.defineProperty(process, "platform", { value: "darwin" });

    // Import the main module
    await import("../../main/index");

    // Reset mocks before testing activate behavior
    jest.clearAllMocks();

    // Trigger the activate event
    mockApp.emit("activate");

    // Verify window was created
    expect(createWindow).toHaveBeenCalled();

    // Restore platform
    Object.defineProperty(process, "platform", { value: process.platform });
  });

  it("handles unhandled promise rejections in development mode", async () => {
    // Mock development environment
    process.env.NODE_ENV = "development";
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();

    // Import the main module
    await import("../../main/index");

    // Trigger unhandledRejection event
    const mockError = new Error("Test error");
    // Use type assertion to bypass TypeScript's strict checking of event names
    (process as NodeJS.EventEmitter).emit("unhandledRejection", mockError);

    // Verify error was logged - the actual format is "Unhandled Rejection at: [undefined] reason: [Error]"
    expect(consoleSpy).toHaveBeenCalledWith(
      "Unhandled Rejection at:",
      undefined,
      "reason:",
      mockError,
    );

    // Restore console.error
    consoleSpy.mockRestore();

    // Restore env
    delete process.env.NODE_ENV;
  });
});
