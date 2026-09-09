import { useEffect, useCallback } from "react";

// Keyboard shortcuts matching Cluely
const SHORTCUTS = {
  TOGGLE_VISIBILITY: "CommandOrControl+\\", // Show/Hide everything
  REFRESH: "CommandOrControl+R", // Refresh
  START_STOP: "CommandOrControl+Enter", // Start/Stop analysis
  MOVE_LEFT: "CommandOrControl+,", // Move left - without Shift
  MOVE_RIGHT: "CommandOrControl+.", // Move right - without Shift
  MOVE_UP: "CommandOrControl+Alt+Up", // Move up - with Alt to avoid conflict with scroll
  MOVE_DOWN: "CommandOrControl+Alt+Down", // Move down - with Alt to avoid conflict with scroll
  MOVE_LEFT_ALT: "CommandOrControl+Left", // Alternative: arrow key
  MOVE_RIGHT_ALT: "CommandOrControl+Right", // Alternative: arrow key
  MOVE_UP_ALT: "CommandOrControl+Alt+K", // Alternative: WASD-like with Alt
  MOVE_DOWN_ALT: "CommandOrControl+Alt+J", // Alternative: WASD-like with Alt
  SCROLL_UP: "CommandOrControl+Up", // Scroll up
  SCROLL_DOWN: "CommandOrControl+Down", // Scroll down
} as const;

export function useKeyboardShortcuts(
  onToggleVisibility: () => void,
  onRefresh: () => void,
  onStartStop: () => void,
  onMoveLeft: () => void,
  onMoveRight: () => void,
  onScrollUp?: () => void,
  onScrollDown?: () => void,
  onMoveUp?: () => void,
  onMoveDown?: () => void,
) {
  const handleShortcut = useCallback(
    (data: { accelerator: string }) => {
      console.log("Shortcut triggered:", data.accelerator);

      switch (data.accelerator) {
        case SHORTCUTS.TOGGLE_VISIBILITY:
          console.log("Toggle visibility");
          onToggleVisibility();
          break;
        case SHORTCUTS.REFRESH:
          console.log("Refresh");
          onRefresh();
          break;
        case SHORTCUTS.START_STOP:
          console.log("Start/Stop");
          onStartStop();
          break;
        case SHORTCUTS.MOVE_LEFT:
        case SHORTCUTS.MOVE_LEFT_ALT:
          console.log("Moving left");
          onMoveLeft();
          break;
        case SHORTCUTS.MOVE_RIGHT:
        case SHORTCUTS.MOVE_RIGHT_ALT:
          console.log("Moving right");
          onMoveRight();
          break;
        case SHORTCUTS.SCROLL_UP:
          console.log("Scrolling up");
          onScrollUp?.();
          break;
        case SHORTCUTS.SCROLL_DOWN:
          console.log("Scrolling down");
          onScrollDown?.();
          break;
        case SHORTCUTS.MOVE_UP:
        case SHORTCUTS.MOVE_UP_ALT:
          console.log("Moving up");
          onMoveUp?.();
          break;
        case SHORTCUTS.MOVE_DOWN:
        case SHORTCUTS.MOVE_DOWN_ALT:
          console.log("Moving down");
          onMoveDown?.();
          break;
      }
    },
    [
      onToggleVisibility,
      onRefresh,
      onStartStop,
      onMoveLeft,
      onMoveRight,
      onScrollUp,
      onScrollDown,
      onMoveUp,
      onMoveDown,
    ],
  );

  useEffect(() => {
    console.log("Registering keyboard shortcuts from renderer...");

    // Register all shortcuts
    Object.values(SHORTCUTS).forEach((shortcut) => {
      console.log(`Requesting registration of: ${shortcut}`);
      window.electronAPI.registerGlobalShortcut(shortcut);
    });

    // Listen for shortcut triggers
    const unsubscribe = window.electronAPI.onGlobalShortcut(handleShortcut);

    // Cleanup on unmount
    return () => {
      unsubscribe();
      Object.values(SHORTCUTS).forEach((shortcut) => {
        window.electronAPI.unregisterGlobalShortcut(shortcut);
      });
    };
  }, [handleShortcut]);
}
