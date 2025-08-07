import { useState, useEffect, useCallback, useRef } from "react";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { TopBar } from "./components/TopBar";
import { AnalysisPanel } from "./components/AnalysisPanel";
import { OpenAIService } from "./services/openai";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { ScreenshotData, AnalysisResult } from "../shared/types";

// @ts-expect-error - Vite environment variable
const openai = new OpenAIService(import.meta.env.VITE_OPENAI_API_KEY);

function App() {
  const [isOverlayVisible, setIsOverlayVisible] = useState(true); // Controls entire overlay visibility
  const [isAnalysisPanelVisible, setIsAnalysisPanelVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // const [messages, setMessages] = useState<Message[]>([]); // TODO: Implement message history
  const [horizontalOffset, setHorizontalOffset] = useState(0); // In pixels, 0 is center
  const [verticalOffset, setVerticalOffset] = useState(0); // In pixels, 0 is default top position
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Debounce refs to prevent rapid movement
  const moveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastMoveTime = useRef<number>(0);

  // Debounce ref for start/stop to prevent rapid triggers
  const lastStartStopTime = useRef<number>(0);

  // Add a ref to track the analysis panel state
  const isAnalysisPanelVisibleRef = useRef(false);

  // Update the ref whenever state changes
  useEffect(() => {
    isAnalysisPanelVisibleRef.current = isAnalysisPanelVisible;
  }, [isAnalysisPanelVisible]);

  // Handle screenshot capture and analysis
  const handleScreenshot = useCallback(async (data: ScreenshotData) => {
    console.log("Screenshot received:", {
      contentType: data.contentType,
      dataLength: data.data.length,
      dataPreview: data.data.substring(0, 50) + "...",
    });

    setIsLoading(true);
    setError(null);

    try {
      const result = await openai.analyzeCode(data.data);
      setAnalysis(result);

      // TODO: Add to message history when implementing chat functionality
      // const newMessage: Message = {
      //   id: Date.now().toString(),
      //   role: "assistant",
      //   content: result.content,
      //   timestamp: new Date(),
      // };
      // setMessages((prev) => [...prev, newMessage]);
    } catch (err) {
      console.error("Analysis error:", err);
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Toggle visibility of EVERYTHING - TopBar and Analysis Panel (Cmd+\)
  const handleToggleVisibility = useCallback(() => {
    console.log("Toggle overlay visibility");
    setIsOverlayVisible(!isOverlayVisible);
  }, [isOverlayVisible]);

  // Start/Stop analysis (Cmd+Return)
  const handleStartStop = useCallback(() => {
    // Only work if overlay is visible
    if (!isOverlayVisible) {
      console.log("Start/Stop ignored - overlay not visible");
      return;
    }

    const now = Date.now();
    const timeSinceLastTrigger = now - lastStartStopTime.current;

    // Prevent rapid triggers (minimum 500ms between start/stop)
    if (timeSinceLastTrigger < 500) {
      console.log("Start/Stop throttled");
      return;
    }

    lastStartStopTime.current = now;

    // Use the ref to get the current state
    const currentlyVisible = isAnalysisPanelVisibleRef.current;
    console.log("handleStartStop called, currentlyVisible:", currentlyVisible);

    if (!currentlyVisible) {
      // Start analysis
      console.log("Starting analysis...");
      setIsAnalysisPanelVisible(true);

      // Only capture screenshot if we don't have an analysis yet
      if (!analysis) {
        window.electronAPI.captureScreenshot();
      }
    } else {
      // Stop analysis - just hide the panel, don't capture screenshot
      console.log("Stopping analysis...");
      setIsAnalysisPanelVisible(false);
      // Don't clear analysis/error here, keep the last result
    }
  }, [isOverlayVisible, analysis]); // Add analysis to dependencies

  // Move panel left (Cmd+Shift+<)
  const handleMoveLeft = useCallback(() => {
    if (isOverlayVisible) {
      // Only check if overlay is visible, not analysis panel
      const now = Date.now();
      const timeSinceLastMove = now - lastMoveTime.current;

      // Prevent rapid movements (minimum 200ms between moves)
      if (timeSinceLastMove < 200) {
        console.log("Movement throttled");
        return;
      }

      // Clear any pending movement
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }

      // Update last move time
      lastMoveTime.current = now;

      // Move immediately without debounce
      setHorizontalOffset((prev) => {
        const newOffset = Math.max(prev - 100, -1200);
        console.log("Moving left from", prev, "to", newOffset);
        return newOffset;
      });
    }
  }, [isOverlayVisible]);

  // Move panel right (Cmd+Shift+>)
  const handleMoveRight = useCallback(() => {
    if (isOverlayVisible) {
      // Only check if overlay is visible, not analysis panel
      const now = Date.now();
      const timeSinceLastMove = now - lastMoveTime.current;

      // Prevent rapid movements (minimum 200ms between moves)
      if (timeSinceLastMove < 200) {
        console.log("Movement throttled");
        return;
      }

      // Clear any pending movement
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }

      // Update last move time
      lastMoveTime.current = now;

      // Move immediately without debounce
      setHorizontalOffset((prev) => {
        const newOffset = Math.min(prev + 100, 1200);
        console.log("Moving right from", prev, "to", newOffset);
        return newOffset;
      });
    }
  }, [isOverlayVisible]);

  // Refresh (Cmd+R)
  const handleRefresh = useCallback(() => {
    console.log(
      "handleRefresh called, isAnalysisPanelVisible:",
      isAnalysisPanelVisible,
    );
    if (isAnalysisPanelVisible && isOverlayVisible) {
      console.log("Refreshing analysis...");
      setAnalysis(null);
      setError(null);
      window.electronAPI.captureScreenshot();
    }
  }, [isAnalysisPanelVisible, isOverlayVisible]);

  // Ask follow-up (Cmd+Enter) - Not used anymore, remove this
  // const handleAskFollowup = useCallback(async () => {
  //   handleStartStop();
  // }, [handleStartStop]);

  // Hide overlay - hides analysis panel but keeps topbar
  const handleHide = useCallback(() => {
    setIsAnalysisPanelVisible(false);
  }, []);

  // Scroll up (Cmd+↑)
  const handleScrollUp = useCallback(() => {
    if (isAnalysisPanelVisible && scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        top: -100,
        behavior: "smooth",
      });
    }
  }, [isAnalysisPanelVisible]);

  // Scroll down (Cmd+↓)
  const handleScrollDown = useCallback(() => {
    if (isAnalysisPanelVisible && scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        top: 100,
        behavior: "smooth",
      });
    }
  }, [isAnalysisPanelVisible]);

  // Move panel up (Cmd+↑)
  const handleMoveUp = useCallback(() => {
    if (isOverlayVisible) {
      // Only check if overlay is visible, not analysis panel
      const now = Date.now();
      const timeSinceLastMove = now - lastMoveTime.current;

      // Prevent rapid movements (minimum 200ms between moves)
      if (timeSinceLastMove < 200) {
        console.log("Movement throttled");
        return;
      }

      // Clear any pending movement
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }

      // Update last move time
      lastMoveTime.current = now;

      // Move immediately without debounce
      setVerticalOffset((prev) => {
        const newOffset = Math.max(prev - 50, -300);
        console.log("Moving up from", prev, "to", newOffset);
        return newOffset;
      });
    }
  }, [isOverlayVisible]);

  // Move panel down (Cmd+↓)
  const handleMoveDown = useCallback(() => {
    if (isOverlayVisible) {
      // Only check if overlay is visible, not analysis panel
      const now = Date.now();
      const timeSinceLastMove = now - lastMoveTime.current;

      // Prevent rapid movements (minimum 200ms between moves)
      if (timeSinceLastMove < 200) {
        console.log("Movement throttled");
        return;
      }

      // Clear any pending movement
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }

      // Update last move time
      lastMoveTime.current = now;

      // Move immediately without debounce
      setVerticalOffset((prev) => {
        // Increased limit to 800 pixels to allow more downward movement
        const newOffset = Math.min(prev + 50, 800);
        console.log("Moving down from", prev, "to", newOffset);
        return newOffset;
      });
    }
  }, [isOverlayVisible]);

  // Register keyboard shortcuts
  useKeyboardShortcuts(
    handleToggleVisibility,
    handleRefresh,
    handleStartStop, // This is the correct handler for Cmd+Return
    handleMoveLeft,
    handleMoveRight,
    handleScrollUp,
    handleScrollDown,
    handleMoveUp,
    handleMoveDown,
  );

  // Set up IPC listeners
  useEffect(() => {
    window.electronAPI.onNewScreenshot(handleScreenshot);
    window.electronAPI.onScreenshotError((error) => {
      setError(error);
      setIsLoading(false);
    });

    return () => {
      window.electronAPI.removeAllListeners();
    };
  }, [handleScreenshot]);

  // Always ignore mouse events
  useEffect(() => {
    window.electronAPI.setIgnoreMouseEvents(true);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none">
      {isOverlayVisible && (
        <>
          <TopBar
            onHide={handleHide}
            onStartStop={handleStartStop}
            onMoveLeft={handleMoveLeft}
            onMoveRight={handleMoveRight}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            isAnalysisPanelVisible={isAnalysisPanelVisible}
            horizontalOffset={horizontalOffset}
            verticalOffset={verticalOffset}
          />
          {isAnalysisPanelVisible && (
            <>
              {isLoading ? (
                <LoadingOverlay
                  horizontalOffset={horizontalOffset}
                  verticalOffset={verticalOffset}
                />
              ) : (
                <AnalysisPanel
                  analysis={analysis}
                  error={error}
                  horizontalOffset={horizontalOffset}
                  verticalOffset={verticalOffset}
                  scrollContainerRef={scrollContainerRef}
                />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default App;
