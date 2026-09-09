import React from "react";
import { render, cleanup } from "@testing-library/react";
import { useKeyboardShortcuts } from "../../../renderer/hooks/useKeyboardShortcuts";

// Mock the window.electronAPI
const mockRegisterGlobalShortcut = jest.fn();
const mockUnregisterGlobalShortcut = jest.fn();
const mockOnGlobalShortcut = jest.fn();

type ShortcutData = { accelerator: string };
const shortcutListeners = new Set<(data: ShortcutData) => void>();
const shortcutCallback = (data: ShortcutData) => {
  [...shortcutListeners].forEach((callback) => callback(data));
};

// Create a test component that uses our hook
function TestComponent({
  onToggleVisibility,
  onRefresh,
  onStartStop,
  onMoveLeft,
  onMoveRight,
  onScrollUp,
  onScrollDown,
}: {
  onToggleVisibility: () => void;
  onRefresh: () => void;
  onStartStop: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onScrollUp?: () => void;
  onScrollDown?: () => void;
}) {
  useKeyboardShortcuts(
    onToggleVisibility,
    onRefresh,
    onStartStop,
    onMoveLeft,
    onMoveRight,
    onScrollUp,
    onScrollDown,
  );
  return <div data-testid="hook-test">Hook Test Component</div>;
}

// Setup our mock window.electronAPI
beforeEach(() => {
  // Clear all mock functions
  jest.clearAllMocks();

  // Reset the callback
  shortcutListeners.clear();

  // Mock the onGlobalShortcut to capture the callback for testing
  mockOnGlobalShortcut.mockImplementation((callback) => {
    shortcutListeners.add(callback);
    return () => shortcutListeners.delete(callback);
  });

  // Setup the window.electronAPI mock
  Object.defineProperty(window, "electronAPI", {
    value: {
      registerGlobalShortcut: mockRegisterGlobalShortcut,
      unregisterGlobalShortcut: mockUnregisterGlobalShortcut,
      onGlobalShortcut: mockOnGlobalShortcut,
    },
    configurable: true,
  });
});

describe("useKeyboardShortcuts", () => {
  // Mock callbacks for the hook
  const onToggleVisibility = jest.fn();
  const onRefresh = jest.fn();
  const onStartStop = jest.fn();
  const onMoveLeft = jest.fn();
  const onMoveRight = jest.fn();
  const onScrollUp = jest.fn();
  const onScrollDown = jest.fn();

  it("should register all shortcuts on mount", () => {
    render(
      <TestComponent
        onToggleVisibility={onToggleVisibility}
        onRefresh={onRefresh}
        onStartStop={onStartStop}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onScrollUp={onScrollUp}
        onScrollDown={onScrollDown}
      />,
    );

    // Check that registerGlobalShortcut was called for each shortcut
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+\\",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+R",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Enter",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+,",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+.",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Left",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Right",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Up",
    );
    expect(mockRegisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Down",
    );

    // Check that onGlobalShortcut was called to set up the listener
    expect(mockOnGlobalShortcut).toHaveBeenCalledTimes(1);
  });

  it("should unregister shortcuts on unmount", () => {
    render(
      <TestComponent
        onToggleVisibility={onToggleVisibility}
        onRefresh={onRefresh}
        onStartStop={onStartStop}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onScrollUp={onScrollUp}
        onScrollDown={onScrollDown}
      />,
    );

    // Unmount to trigger cleanup
    cleanup();
    expect(shortcutListeners.size).toBe(0);

    // Check that unregisterGlobalShortcut was called for each shortcut
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+\\",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+R",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Enter",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+,",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+.",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Left",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Right",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Up",
    );
    expect(mockUnregisterGlobalShortcut).toHaveBeenCalledWith(
      "CommandOrControl+Down",
    );
  });

  it("removes stale listeners when handlers change", () => {
    const oldRefresh = jest.fn();
    const newRefresh = jest.fn();
    const props = { onToggleVisibility, onStartStop, onMoveLeft, onMoveRight };
    const { rerender } = render(
      <TestComponent {...props} onRefresh={oldRefresh} />,
    );

    rerender(<TestComponent {...props} onRefresh={newRefresh} />);
    shortcutCallback({ accelerator: "CommandOrControl+R" });

    expect(shortcutListeners.size).toBe(1);
    expect(oldRefresh).not.toHaveBeenCalled();
    expect(newRefresh).toHaveBeenCalledTimes(1);
  });

  it("keeps one listener through the Strict Mode effect lifecycle", () => {
    render(
      <React.StrictMode>
        <TestComponent
          onToggleVisibility={onToggleVisibility}
          onRefresh={onRefresh}
          onStartStop={onStartStop}
          onMoveLeft={onMoveLeft}
          onMoveRight={onMoveRight}
        />
      </React.StrictMode>,
    );

    shortcutCallback({ accelerator: "CommandOrControl+R" });
    expect(shortcutListeners.size).toBe(1);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("should call the correct callback when a shortcut is triggered", () => {
    render(
      <TestComponent
        onToggleVisibility={onToggleVisibility}
        onRefresh={onRefresh}
        onStartStop={onStartStop}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onScrollUp={onScrollUp}
        onScrollDown={onScrollDown}
      />,
    );

    // Simulate shortcut triggers
    shortcutCallback({ accelerator: "CommandOrControl+\\" });
    expect(onToggleVisibility).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+R" });
    expect(onRefresh).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+Enter" });
    expect(onStartStop).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+," });
    expect(onMoveLeft).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+." });
    expect(onMoveRight).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+Left" });
    expect(onMoveLeft).toHaveBeenCalledTimes(2); // Called twice (once for each shortcut)

    shortcutCallback({ accelerator: "CommandOrControl+Right" });
    expect(onMoveRight).toHaveBeenCalledTimes(2); // Called twice (once for each shortcut)

    shortcutCallback({ accelerator: "CommandOrControl+Up" });
    expect(onScrollUp).toHaveBeenCalledTimes(1);

    shortcutCallback({ accelerator: "CommandOrControl+Down" });
    expect(onScrollDown).toHaveBeenCalledTimes(1);
  });

  it("should handle optional scroll callbacks being undefined", () => {
    render(
      <TestComponent
        onToggleVisibility={onToggleVisibility}
        onRefresh={onRefresh}
        onStartStop={onStartStop}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        // No scroll callbacks provided
      />,
    );

    // Should not throw errors when triggered
    expect(() => {
      shortcutCallback({ accelerator: "CommandOrControl+Up" });
      shortcutCallback({ accelerator: "CommandOrControl+Down" });
    }).not.toThrow();
  });
});
