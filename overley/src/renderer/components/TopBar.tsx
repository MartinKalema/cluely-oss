import { useCallback } from "react";

interface TopBarProps {
  onHide: () => void;
  onStartStop: () => void;
  onRefresh: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isAnalysisPanelVisible: boolean;
  horizontalOffset: number;
  verticalOffset: number;
}

export function TopBar({
  onHide,
  onStartStop,
  onRefresh,
  onMoveLeft,
  onMoveRight,
  onMoveUp,
  onMoveDown,
  isAnalysisPanelVisible,
  horizontalOffset,
  verticalOffset,
}: TopBarProps) {
  const handleMouseEnter = useCallback(() => {
    window.electronAPI.setIgnoreMouseEvents(false);
  }, []);

  const handleMouseLeave = useCallback(() => {
    window.electronAPI.setIgnoreMouseEvents(true);
  }, []);

  return (
    <div
      className="fixed top-4 left-4 right-4 flex justify-center pointer-events-none transition-transform duration-200 ease-out"
      style={{
        transform: `translate(${horizontalOffset}px, ${verticalOffset}px)`,
      }}
    >
      <div className="bg-gray-900/70 backdrop-blur-sm rounded-full px-1.5 py-1.5 flex items-center gap-6 shadow-xl border border-gray-800">
        <button
          onClick={onStartStop}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto pl-2.5"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">
            {isAnalysisPanelVisible ? "Stop" : "Start"}
          </span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-xs">
              ⮐
            </kbd>
          </div>
        </button>

        <button
          onClick={onRefresh}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Start Over</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              R
            </kbd>
          </div>
        </button>

        <button
          onClick={onHide}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Hide Panel</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              \
            </kbd>
          </div>
        </button>

        <button
          onClick={onMoveLeft}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Left</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              ←
            </kbd>
          </div>
        </button>

        <button
          onClick={onMoveRight}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Right</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              →
            </kbd>
          </div>
        </button>

        <button
          onClick={onMoveUp}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Up</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-xs">
              ⌥
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              ↑
            </kbd>
          </div>
        </button>

        <button
          onClick={onMoveDown}
          className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors pointer-events-auto"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Down</span>
          <div className="flex gap-1">
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-lg">
              ⌘
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-xs">
              ⌥
            </kbd>
            <kbd className="w-6 h-6 flex items-center justify-center bg-gray-800 rounded-md border border-gray-700 text-sm">
              ↓
            </kbd>
          </div>
        </button>

        <button
          onClick={() => window.close()}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-full transition-colors pointer-events-auto flex items-center justify-center"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <span className="text-xs font-mono">Quit</span>
        </button>
      </div>
    </div>
  );
}
