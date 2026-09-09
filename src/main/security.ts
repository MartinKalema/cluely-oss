import type { BrowserWindow, IpcMainEvent } from "electron";
import path from "path";
import { pathToFileURL } from "url";

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

export function getTrustedRendererUrl(): string {
  if (
    typeof MAIN_WINDOW_VITE_DEV_SERVER_URL !== "undefined" &&
    MAIN_WINDOW_VITE_DEV_SERVER_URL
  ) {
    return MAIN_WINDOW_VITE_DEV_SERVER_URL;
  }

  const rendererName =
    typeof MAIN_WINDOW_VITE_NAME === "undefined"
      ? "main_window"
      : MAIN_WINDOW_VITE_NAME;
  return pathToFileURL(
    path.join(__dirname, "../renderer", rendererName, "index.html"),
  ).href;
}

export function isTrustedRendererUrl(url: string): boolean {
  try {
    const actual = new URL(url);
    const expected = new URL(getTrustedRendererUrl());
    // Fragment links keep the same document; other paths and origins do not.
    actual.hash = "";
    expected.hash = "";
    return actual.href === expected.href;
  } catch {
    return false;
  }
}

export function getSafeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.href;
    }
  } catch {
    // Invalid URLs must never be passed to the operating system.
  }
  return null;
}

export function canSendToRenderer(window: BrowserWindow): boolean {
  try {
    return (
      !window.isDestroyed() &&
      !window.webContents.isDestroyed() &&
      isTrustedRendererUrl(window.webContents.mainFrame.url)
    );
  } catch {
    // Frames may be disposed while an asynchronous operation is finishing.
    return false;
  }
}

export function isTrustedIpcSender(
  event: IpcMainEvent,
  window: BrowserWindow,
): boolean {
  return (
    canSendToRenderer(window) &&
    event.sender === window.webContents &&
    event.senderFrame === window.webContents.mainFrame
  );
}
