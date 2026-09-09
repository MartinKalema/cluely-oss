import {
  desktopCapturer,
  screen,
  systemPreferences,
  shell,
  dialog,
} from "electron";
import fs from "fs";
import { captureScreenshot } from "../../main/screenshot";

jest.mock("electron");
jest.mock("fs");

function source(displayId: string, name: string, png: string) {
  return {
    id: `screen:${displayId}`,
    display_id: displayId,
    name,
    thumbnail: { toPNG: jest.fn(() => Buffer.from(png)) },
  };
}

describe("Screenshot Module", () => {
  const originalPlatform = process.platform;

  beforeEach(() => {
    jest.clearAllMocks();
    (fs.existsSync as jest.Mock).mockReturnValue(true);
    (fs.mkdirSync as jest.Mock).mockImplementation(() => {});
    (fs.writeFileSync as jest.Mock).mockImplementation(() => {});
    (screen.getPrimaryDisplay as jest.Mock).mockReturnValue({
      id: 1,
      size: { width: 1920, height: 1080 },
      scaleFactor: 2,
    });
    (systemPreferences.getMediaAccessStatus as jest.Mock).mockReturnValue(
      "granted",
    );
    (desktopCapturer.getSources as jest.Mock).mockResolvedValue([
      source("1", "Entire Screen", "mock-png-data"),
    ]);
  });

  afterEach(() => {
    Object.defineProperty(process, "platform", { value: originalPlatform });
  });

  describe("captureScreenshot", () => {
    it("captures the primary screen at its native resolution", async () => {
      const result = await captureScreenshot();

      expect(desktopCapturer.getSources).toHaveBeenCalledWith({
        types: ["screen"],
        thumbnailSize: { width: 3840, height: 2160 },
      });
      expect(result).toEqual({
        contentType: "image/png",
        data: Buffer.from("mock-png-data"),
      });
    });

    it("captures without filesystem access even when writes would fail", async () => {
      const failFilesystemAccess = () => {
        throw new Error("EACCES: permission denied");
      };
      (fs.existsSync as jest.Mock).mockImplementation(failFilesystemAccess);
      (fs.mkdirSync as jest.Mock).mockImplementation(failFilesystemAccess);
      (fs.writeFileSync as jest.Mock).mockImplementation(failFilesystemAccess);

      await expect(captureScreenshot()).resolves.toEqual({
        contentType: "image/png",
        data: Buffer.from("mock-png-data"),
      });
      expect(fs.existsSync).not.toHaveBeenCalled();
      expect(fs.mkdirSync).not.toHaveBeenCalled();
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it("throws when screen permission is denied on macOS", async () => {
      Object.defineProperty(process, "platform", { value: "darwin" });
      (systemPreferences.getMediaAccessStatus as jest.Mock).mockReturnValue(
        "denied",
      );
      (dialog.showMessageBox as jest.Mock).mockResolvedValue({ response: 1 });

      await expect(captureScreenshot()).rejects.toThrow(
        "Screen recording permission denied",
      );
      expect(dialog.showMessageBox).toHaveBeenCalled();
      expect(desktopCapturer.getSources).not.toHaveBeenCalled();
    });

    it("opens system preferences when the user requests it", async () => {
      Object.defineProperty(process, "platform", { value: "darwin" });
      (systemPreferences.getMediaAccessStatus as jest.Mock).mockReturnValue(
        "denied",
      );
      (dialog.showMessageBox as jest.Mock).mockResolvedValue({ response: 0 });

      await expect(captureScreenshot()).rejects.toThrow(
        "Screen recording permission denied",
      );
      expect(shell.openExternal).toHaveBeenCalledWith(
        expect.stringContaining("systempreferences"),
      );
    });

    it("throws when no screen sources are available", async () => {
      (desktopCapturer.getSources as jest.Mock).mockResolvedValue([]);

      await expect(captureScreenshot()).rejects.toThrow(
        "No screen sources available",
      );
    });

    it("matches the primary display ID despite misleading names and ordering", async () => {
      const secondarySource = source("2", "Entire Screen", "secondary-png");
      const otherSource = source("3", "Screen 1", "other-png");
      const primarySource = source("1", "Monitor principal", "primary-png");
      (desktopCapturer.getSources as jest.Mock).mockResolvedValue([
        secondarySource,
        otherSource,
        primarySource,
      ]);

      const result = await captureScreenshot();

      expect(result.data.toString()).toBe("primary-png");
      expect(secondarySource.thumbnail.toPNG).not.toHaveBeenCalled();
      expect(otherSource.thumbnail.toPNG).not.toHaveBeenCalled();
    });

    it("accepts a single source when the platform omits display metadata", async () => {
      (desktopCapturer.getSources as jest.Mock).mockResolvedValue([
        source("", "Screen", "single-screen-png"),
      ]);

      const result = await captureScreenshot();

      expect(result.data.toString()).toBe("single-screen-png");
    });

    it("does not capture another monitor when the primary source is missing", async () => {
      const secondarySource = source("2", "Screen 1", "secondary-png");
      (desktopCapturer.getSources as jest.Mock).mockResolvedValue([
        secondarySource,
      ]);

      await expect(captureScreenshot()).rejects.toThrow(
        "Primary display screen source is unavailable",
      );
      expect(secondarySource.thumbnail.toPNG).not.toHaveBeenCalled();
    });

    it("rejects ambiguous sources without display metadata", async () => {
      const sources = [
        source("", "Screen 1", "first-png"),
        source("", "Screen 2", "second-png"),
      ];
      (desktopCapturer.getSources as jest.Mock).mockResolvedValue(sources);

      await expect(captureScreenshot()).rejects.toThrow(
        "Primary display screen source is unavailable",
      );
      for (const screenSource of sources) {
        expect(screenSource.thumbnail.toPNG).not.toHaveBeenCalled();
      }
    });
  });
});
