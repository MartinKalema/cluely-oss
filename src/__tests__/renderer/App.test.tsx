import { act, fireEvent, render, screen } from "@testing-library/react";
import App from "../../renderer/App";
import type { ElectronAPI } from "../../preload";
import type {
  AnalysisResult,
  ScreenshotData,
  ScreenshotErrorData,
} from "../../shared/types";

const screenshotListeners = new Set<(data: ScreenshotData) => void>();
const errorListeners = new Set<(error: ScreenshotErrorData) => void>();
const shortcutListeners = new Set<(data: { accelerator: string }) => void>();
const captureScreenshot = jest.fn();
const analyzeCode = jest.fn<Promise<AnalysisResult>, [string]>();
const openai = { analyzeCode };

function subscribe<T>(listeners: Set<(value: T) => void>) {
  return (callback: (value: T) => void) => {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  };
}

function deferred() {
  let resolve!: (result: AnalysisResult) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<AnalysisResult>(
    (resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    },
  );
  return { promise, resolve, reject };
}

function currentRequestId(): string {
  return captureScreenshot.mock.calls[
    captureScreenshot.mock.calls.length - 1
  ][0];
}

function sendScreenshot(requestId: string) {
  act(() => {
    screenshotListeners.forEach((listener) =>
      listener({ contentType: "image/png", data: requestId, requestId }),
    );
  });
}

function start() {
  render(<App openai={openai} />);
  fireEvent.click(screen.getByText("Start"));
  return currentRequestId();
}

function refresh() {
  fireEvent.click(screen.getByText("Start Over"));
  return currentRequestId();
}

beforeEach(() => {
  jest.clearAllMocks();
  analyzeCode.mockReset();
  screenshotListeners.clear();
  errorListeners.clear();
  shortcutListeners.clear();
  let sequence = 0;
  Object.defineProperty(crypto, "randomUUID", {
    configurable: true,
    value: () => `request-${++sequence}`,
  });
  const electronAPI: ElectronAPI = {
    captureScreenshot,
    setIgnoreMouseEvents: jest.fn(),
    reloadWindow: jest.fn(),
    registerGlobalShortcut: jest.fn(),
    unregisterGlobalShortcut: jest.fn(),
    onNewScreenshot: subscribe(screenshotListeners),
    onScreenshotError: subscribe(errorListeners),
    onGlobalShortcut: subscribe(shortcutListeners),
    removeAllListeners: jest.fn(),
  };
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: electronAPI,
  });
});

it("captures exactly once for one refresh shortcut after analysis completes", async () => {
  analyzeCode.mockResolvedValue({ content: "Completed answer" });
  const requestId = start();
  await act(async () => sendScreenshot(requestId));
  expect(screen.getByText("Completed answer")).toBeInTheDocument();

  act(() => {
    [...shortcutListeners].forEach((listener) =>
      listener({ accelerator: "CommandOrControl+R" }),
    );
  });

  expect(captureScreenshot).toHaveBeenCalledTimes(2);
  expect(shortcutListeners.size).toBe(1);
  expect(currentRequestId()).not.toBe(requestId);
});

it("keeps the newest answer when an older analysis finishes last", async () => {
  const older = deferred();
  const newer = deferred();
  analyzeCode
    .mockReturnValueOnce(older.promise)
    .mockReturnValueOnce(newer.promise);
  sendScreenshot(start());
  sendScreenshot(refresh());

  await act(async () => newer.resolve({ content: "Newer answer" }));
  await act(async () => older.resolve({ content: "Older answer" }));

  expect(screen.getByText("Newer answer")).toBeInTheDocument();
  expect(screen.queryByText("Older answer")).not.toBeInTheDocument();
});

it("keeps loading after refresh even if an old analysis completes before the new capture", async () => {
  const older = deferred();
  analyzeCode.mockReturnValueOnce(older.promise);
  sendScreenshot(start());
  refresh();

  await act(async () => older.resolve({ content: "Older answer" }));

  expect(screen.getByText("Thinking...")).toBeInTheDocument();
  expect(screen.queryByText("Older answer")).not.toBeInTheDocument();
});

it("ignores stale analysis failures without stopping the current loading state", async () => {
  const older = deferred();
  const newer = deferred();
  analyzeCode
    .mockReturnValueOnce(older.promise)
    .mockReturnValueOnce(newer.promise);
  sendScreenshot(start());
  sendScreenshot(refresh());

  await act(async () => older.reject(new Error("Old analysis failed")));
  expect(screen.getByText("Thinking...")).toBeInTheDocument();
  await act(async () => newer.resolve({ content: "Newer answer" }));

  expect(screen.getByText("Newer answer")).toBeInTheDocument();
  expect(screen.queryByText("Old analysis failed")).not.toBeInTheDocument();
});

it("does not analyze stale screenshots or display stale capture errors", async () => {
  analyzeCode.mockResolvedValue({ content: "Newer answer" });
  const olderId = start();
  const newerId = refresh();

  sendScreenshot(olderId);
  act(() => {
    errorListeners.forEach((listener) =>
      listener({ requestId: olderId, message: "Old capture failed" }),
    );
  });
  expect(analyzeCode).not.toHaveBeenCalled();
  expect(screen.getByText("Thinking...")).toBeInTheDocument();

  await act(async () => sendScreenshot(newerId));
  expect(analyzeCode).toHaveBeenCalledTimes(1);
  expect(analyzeCode).toHaveBeenCalledWith(newerId);
  expect(screen.getByText("Newer answer")).toBeInTheDocument();
});

it("shows an error for the current capture and stops loading", () => {
  const requestId = start();
  act(() => {
    errorListeners.forEach((listener) =>
      listener({ requestId, message: "Current capture failed" }),
    );
  });

  expect(screen.getByText("Current capture failed")).toBeInTheDocument();
  expect(screen.queryByText("Thinking...")).not.toBeInTheDocument();
});

it("unsubscribes only its own listeners on unmount", () => {
  const unrelatedScreenshot = jest.fn();
  screenshotListeners.add(unrelatedScreenshot);
  const { unmount } = render(<App openai={openai} />);

  unmount();

  expect(screenshotListeners).toEqual(new Set([unrelatedScreenshot]));
  expect(errorListeners.size).toBe(0);
  expect(shortcutListeners.size).toBe(0);
  expect(window.electronAPI.removeAllListeners).not.toHaveBeenCalled();
});
