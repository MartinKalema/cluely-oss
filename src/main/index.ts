import { app, BrowserWindow, Menu } from "electron";
import path from "path";
import fs from "fs";
import { WindowManager } from "./window";
import { setupIpcHandlers } from "./ipc";
import { setupShortcutHandlers } from "./shortcuts";

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string;
declare const MAIN_WINDOW_VITE_NAME: string;

// Set environment variable for debugging
process.env.ELECTRON_IS_DEV = MAIN_WINDOW_VITE_DEV_SERVER_URL ? "1" : "0";

console.log("Starting Electron app...");
console.log("Dev server URL:", MAIN_WINDOW_VITE_DEV_SERVER_URL);
console.log("Window name:", MAIN_WINDOW_VITE_NAME);

// Hide dock icon on macOS (following Cluely)
if (process.platform === "darwin") {
  app.dock?.hide();
}

// Single instance lock on Windows
if (process.platform === "win32") {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    process.exit(0);
  }
}

const windowManager = new WindowManager();
// Init

const createWindow = () => {
  console.log("Creating main window...");
  const mainWindow = windowManager.createWindow();

  // Setup IPC and shortcuts
  setupIpcHandlers(mainWindow);
  setupShortcutHandlers(mainWindow);

  // Setup application menu (following Cluely)
  const menuTemplate = Menu.buildFromTemplate([
    { role: "editMenu" },
    {
      role: "viewMenu",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom", enabled: false },
        { role: "zoomIn", enabled: false },
        { role: "zoomOut", enabled: false },
      ],
    },
  ]);
  Menu.setApplicationMenu(menuTemplate);

  // Load the app
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    console.log("Loading dev server:", MAIN_WINDOW_VITE_DEV_SERVER_URL);
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL).catch((err) => {
      console.error("Failed to load dev server:", err);
    });

    mainWindow.webContents.on("did-finish-load", () => {
      console.log("Dev server loaded successfully");
    });
  } else {
    // Fix the production path
    const indexPath = path.join(
      __dirname,
      `../../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`,
    );
    console.log("Loading production build from:", indexPath);

    // Check if file exists
    if (!fs.existsSync(indexPath)) {
      console.error("Index file not found at:", indexPath);
      console.error(
        "Directory contents:",
        fs.readdirSync(path.dirname(indexPath)),
      );
    }

    mainWindow.loadFile(indexPath).catch((err) => {
      console.error("Failed to load production build:", err);
    });
  }
};

app.whenReady().then(() => {
  console.log("App is ready");
  createWindow();
});

app.on("window-all-closed", () => {
  console.log("All windows closed");
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  console.log("App activated");
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
  // Re-hide dock on macOS
  if (process.platform === "darwin") {
    app.dock?.hide();
  }
});

// Log any unhandled errors
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});
