import { BrowserWindow, screen, shell } from "electron";
import path from "path";
import { getSafeExternalUrl, isTrustedRendererUrl } from "./security";

// Check if we're in development mode
const isDev =
  process.env.NODE_ENV === "development" || process.env.ELECTRON_IS_DEV === "1";

export class WindowManager {
  private window: BrowserWindow | null = null;

  createWindow(): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      return this.window;
    }

    // Fix the preload path
    const preloadPath = path.join(__dirname, "index.js");

    console.log("Creating window with settings:");
    console.log("- isDev:", isDev);
    console.log("- __dirname:", __dirname);
    console.log("- preloadPath:", preloadPath);

    // Match Cluely's exact window configuration
    this.window = new BrowserWindow({
      show: process.platform === "win32", // Show immediately on Windows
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
      webPreferences: {
        preload: preloadPath,
        sandbox: false,
        contextIsolation: true,
        nodeIntegration: false,
        devTools: true,
      },
    });

    this.setupWindow();
    return this.window;
  }

  private setupWindow() {
    if (!this.window) return;

    // Match Cluely's setup exactly
    this.window.setContentProtection(true);
    this.window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    this.window.setResizable(false);

    // Windows-specific settings
    if (process.platform === "win32") {
      this.window.setAlwaysOnTop(true, "screen-saver", 1);
      this.window.webContents.setBackgroundThrottling(false);
    }

    // Set initial position and size
    this.moveToPrimaryDisplay();

    // Start with mouse events ignored
    this.setIgnoreMouseEvents(true);

    // Show when ready
    this.window.once("ready-to-show", () => {
      console.log("Window is ready to show");
      this.window?.show();
    });

    const openExternalLink = (url: string) => {
      const externalUrl = getSafeExternalUrl(url);
      if (externalUrl) {
        void shell.openExternal(externalUrl).catch((error: unknown) => {
          console.error("Failed to open external link:", error);
        });
      }
    };

    // Keep the preload bridge attached only to the application document.
    this.window.webContents.on("will-frame-navigate", (event) => {
      if (event.isMainFrame && isTrustedRendererUrl(event.url)) return;
      event.preventDefault();
      if (event.isMainFrame) openExternalLink(event.url);
    });
    this.window.webContents.on("will-redirect", (event) => {
      if (!event.isMainFrame || !isTrustedRendererUrl(event.url)) {
        event.preventDefault();
      }
    });

    this.window.webContents.setWindowOpenHandler(({ url }) => {
      openExternalLink(url);
      return { action: "deny" };
    });

    // Add loading error handlers for debugging
    this.window.webContents.on(
      "did-fail-load",
      (event, errorCode, errorDescription) => {
        console.error("Failed to load:", errorCode, errorDescription);
      },
    );

    this.window.webContents.on("did-finish-load", () => {
      console.log("Window finished loading");
    });

    // Log any console messages from the renderer
    this.window.webContents.on("console-message", (event, level, message) => {
      console.log(`Renderer console: [${level}] ${message}`);
    });
  }

  setIgnoreMouseEvents(ignore: boolean) {
    if (this.window && !this.window.isDestroyed()) {
      this.window.setIgnoreMouseEvents(ignore, { forward: true });
    }
  }

  moveToPrimaryDisplay() {
    if (!this.window) return;
    const display = screen.getPrimaryDisplay();
    this.window.setPosition(display.workArea.x, display.workArea.y);
    this.window.setSize(display.workArea.width, display.workArea.height);
  }

  sendToRenderer(channel: string, data: unknown) {
    if (this.window && !this.window.isDestroyed()) {
      this.window.webContents.send(channel, data);
    }
  }

  reload() {
    if (this.window && !this.window.isDestroyed()) {
      this.window.webContents.reload();
    }
  }

  isDestroyed(): boolean {
    return !this.window || this.window.isDestroyed();
  }
}
