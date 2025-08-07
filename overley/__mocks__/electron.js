"use strict";

// This is a mock for the electron module
// It provides mock implementations of Electron APIs used in main process tests

const EventEmitter = require("events");

class MockBrowserWindow extends EventEmitter {
  constructor(opts) {
    super();
    this.options = opts || {};
    this.webContents = new MockWebContents();
  }

  loadURL() {
    return Promise.resolve();
  }

  loadFile() {
    return Promise.resolve();
  }

  setContentProtection() {}
  setVisibleOnAllWorkspaces() {}
  setResizable() {}
  setAlwaysOnTop() {}
  setPosition() {}
  setSize() {}
  setIgnoreMouseEvents() {}
  show() {}
  isDestroyed() {
    return false;
  }
}

class MockWebContents extends EventEmitter {
  constructor() {
    super();
    this.session = new EventEmitter();
  }

  send(channel, ...args) {}
  setBackgroundThrottling() {}
  setWindowOpenHandler() {}
  reload() {}
}

class MockDisplay {
  constructor() {
    this.id = 1;
    this.bounds = { x: 0, y: 0, width: 1920, height: 1080 };
    this.workArea = { x: 0, y: 0, width: 1920, height: 1080 };
    this.scaleFactor = 1;
    this.size = { width: 1920, height: 1080 };
  }
}

class MockApp extends EventEmitter {
  constructor() {
    super();
    this.dock = {
      hide: jest.fn(),
      show: jest.fn(),
    };
  }

  whenReady() {
    return Promise.resolve();
  }

  requestSingleInstanceLock() {
    return true;
  }

  quit() {}

  getPath(name) {
    return `/mock/path/${name}`;
  }
}

const mockSystemPreferences = {
  getMediaAccessStatus: jest.fn().mockReturnValue("granted"),
};

const mockDesktopCapturer = {
  getSources: jest.fn().mockResolvedValue([
    {
      id: "screen:1",
      name: "Entire Screen",
      thumbnail: {
        toPNG: () => Buffer.from("mock-png-data"),
        toJPEG: () => Buffer.from("mock-jpeg-data"),
      },
      display_id: 1,
    },
  ]),
};

const mockScreen = {
  getPrimaryDisplay: jest.fn().mockReturnValue(new MockDisplay()),
  getAllDisplays: jest.fn().mockReturnValue([new MockDisplay()]),
  getDisplayNearestPoint: jest.fn().mockReturnValue(new MockDisplay()),
  getDisplayMatching: jest.fn().mockReturnValue(new MockDisplay()),
};

const mockIpcMain = new EventEmitter();
mockIpcMain.handle = jest.fn((channel, listener) => {});
mockIpcMain.handleOnce = jest.fn((channel, listener) => {});
mockIpcMain.on = jest.fn((channel, listener) => {
  EventEmitter.prototype.on.call(mockIpcMain, channel, listener);
  return mockIpcMain;
});

const mockGlobalShortcut = {
  register: jest.fn().mockReturnValue(true),
  unregister: jest.fn(),
  unregisterAll: jest.fn(),
  isRegistered: jest.fn().mockReturnValue(false),
};

const mockShell = {
  openExternal: jest.fn().mockResolvedValue(true),
  openPath: jest.fn().mockResolvedValue({ success: true }),
};

const mockDialog = {
  showMessageBox: jest.fn().mockResolvedValue({ response: 1 }),
  showSaveDialog: jest
    .fn()
    .mockResolvedValue({ filePath: "/mock/path/file.txt" }),
  showOpenDialog: jest
    .fn()
    .mockResolvedValue({ filePaths: ["/mock/path/file.txt"] }),
};

const mockNativeImage = {
  createFromPath: jest.fn().mockReturnValue({
    toPNG: () => Buffer.from("mock-png-data"),
    toJPEG: () => Buffer.from("mock-jpeg-data"),
    resize: () => ({
      toPNG: () => Buffer.from("mock-resized-png-data"),
      toJPEG: () => Buffer.from("mock-resized-jpeg-data"),
    }),
  }),
  createFromBuffer: jest.fn().mockReturnValue({
    toPNG: () => Buffer.from("mock-png-data"),
    toJPEG: () => Buffer.from("mock-jpeg-data"),
  }),
};

const mockMenu = {
  buildFromTemplate: jest.fn().mockReturnValue({
    popup: jest.fn(),
    closePopup: jest.fn(),
    items: [],
  }),
  setApplicationMenu: jest.fn(),
};

// Create BrowserWindow as a Jest mock function that returns a MockBrowserWindow instance
const BrowserWindowMock = jest
  .fn()
  .mockImplementation((opts) => new MockBrowserWindow(opts));
// Add static methods that would be on the BrowserWindow class
BrowserWindowMock.getFocusedWindow = jest.fn();
BrowserWindowMock.getAllWindows = jest.fn().mockReturnValue([]);

// Create proper Menu mock that includes all required methods
const Menu = {
  buildFromTemplate: jest.fn().mockReturnValue({
    popup: jest.fn(),
    closePopup: jest.fn(),
    items: [],
  }),
  setApplicationMenu: jest.fn(),
};

// Create the module.exports object with all our mocks
const electronMock = {
  app: new MockApp(),
  BrowserWindow: BrowserWindowMock,
  dialog: mockDialog,
  globalShortcut: mockGlobalShortcut,
  ipcMain: mockIpcMain,
  nativeImage: mockNativeImage,
  screen: mockScreen,
  shell: mockShell,
  systemPreferences: mockSystemPreferences,
  desktopCapturer: mockDesktopCapturer,
  Menu: Menu,
};

// Make all exports available as properties on the default export
// This supports namespace imports like: import * as electron from 'electron'
electronMock.default = electronMock;

// Support transpiled namespace references (e.g., electron_1.Menu)
electronMock.electron_1 = electronMock;

module.exports = electronMock;
