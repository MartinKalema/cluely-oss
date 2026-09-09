import {
  desktopCapturer,
  screen,
  systemPreferences,
  shell,
  dialog,
} from "electron";

// Check if we have screen recording permission on macOS
async function checkScreenPermission(): Promise<boolean> {
  if (process.platform !== "darwin") {
    return true; // Not macOS, no permission needed
  }

  const status = systemPreferences.getMediaAccessStatus("screen");
  console.log("Screen recording permission status:", status);

  if (status === "denied") {
    // Permission was explicitly denied
    const { response } = await dialog.showMessageBox({
      type: "warning",
      title: "Screen Recording Permission Required",
      message:
        "Overley needs Screen Recording permission to capture screenshots.",
      detail:
        "Please grant permission in System Preferences > Security & Privacy > Privacy > Screen Recording, then restart the app.",
      buttons: ["Open System Preferences", "Cancel"],
      defaultId: 0,
    });

    if (response === 0) {
      // Open System Preferences to the Screen Recording section
      shell.openExternal(
        "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
      );
    }
    return false;
  }

  if (status === "not-determined") {
    // Permission hasn't been requested yet
    // Calling desktopCapturer.getSources will trigger the permission prompt
    try {
      await desktopCapturer.getSources({ types: ["screen"] });
      // Check status again after prompting
      const newStatus = systemPreferences.getMediaAccessStatus("screen");
      return newStatus === "granted";
    } catch (error) {
      console.error("Error requesting screen permission:", error);
      return false;
    }
  }

  return status === "granted";
}

export async function captureScreenshot(): Promise<{
  data: Buffer;
  contentType: string;
}> {
  try {
    console.log("Attempting to capture screenshot...");

    // Check for screen recording permission first
    const hasPermission = await checkScreenPermission();
    if (!hasPermission) {
      throw new Error("Screen recording permission denied");
    }

    // Get the primary display size
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.size;

    // Use desktopCapturer with proper thumbnail size
    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: {
        width: width * primaryDisplay.scaleFactor,
        height: height * primaryDisplay.scaleFactor,
      },
    });

    if (sources.length === 0) {
      throw new Error("No screen sources available");
    }

    // Names and source ordering do not identify the primary monitor.
    const primarySource =
      sources.find(
        (source) => source.display_id === String(primaryDisplay.id),
      ) ??
      (sources.length === 1 && !sources[0].display_id ? sources[0] : undefined);

    if (!primarySource) {
      throw new Error("Primary display screen source is unavailable");
    }

    console.log("Capturing from source:", primarySource.name);

    // Convert NativeImage to Buffer
    const image = primarySource.thumbnail;
    const data = image.toPNG();
    console.log("Screenshot captured, size:", data.length);

    return {
      data,
      contentType: "image/png",
    };
  } catch (error) {
    console.error("Screenshot capture failed:", error);

    throw error;
  }
}
