import { render, screen, fireEvent } from "@testing-library/react";
import { TopBar } from "../../../renderer/components/TopBar";

// Mock the window.electronAPI
const mockSetIgnoreMouseEvents = jest.fn();

beforeEach(() => {
  // Clear all mock functions
  jest.clearAllMocks();

  // Setup the window.electronAPI mock
  Object.defineProperty(window, "electronAPI", {
    value: {
      setIgnoreMouseEvents: mockSetIgnoreMouseEvents,
    },
    configurable: true,
  });

  // Mock window.close
  window.close = jest.fn();
});

describe("TopBar", () => {
  // Mock props
  const mockProps = {
    onHide: jest.fn(),
    onStartStop: jest.fn(),
    onRefresh: jest.fn(),
    onMoveLeft: jest.fn(),
    onMoveRight: jest.fn(),
    onMoveUp: jest.fn(),
    onMoveDown: jest.fn(),
    isAnalysisPanelVisible: false,
    horizontalOffset: 0,
    verticalOffset: 0,
  };

  it("renders with the correct button text based on isAnalysisPanelVisible", () => {
    // First render with panel not visible
    const { rerender } = render(<TopBar {...mockProps} />);

    // Should display "Start" when isAnalysisPanelVisible is false
    expect(screen.getByText("Start")).toBeInTheDocument();

    // Re-render with panel visible
    rerender(<TopBar {...mockProps} isAnalysisPanelVisible={true} />);

    // Should display "Stop" when isAnalysisPanelVisible is true
    expect(screen.getByText("Stop")).toBeInTheDocument();
  });

  it("calls onStartStop when the start/stop button is clicked", () => {
    render(<TopBar {...mockProps} />);

    // Click the start/stop button
    fireEvent.click(screen.getByText("Start").closest("button")!);

    // Check if onStartStop was called
    expect(mockProps.onStartStop).toHaveBeenCalledTimes(1);
  });

  it("calls onHide when the hide button is clicked", () => {
    render(<TopBar {...mockProps} />);

    // Click the hide button
    fireEvent.click(screen.getByText("Hide Panel").closest("button")!);

    // Check if onHide was called
    expect(mockProps.onHide).toHaveBeenCalledTimes(1);
  });

  it("calls onRefresh when Start Over is clicked", () => {
    render(<TopBar {...mockProps} />);
    fireEvent.click(screen.getByText("Start Over"));
    expect(mockProps.onRefresh).toHaveBeenCalledTimes(1);
  });

  it("calls onMoveLeft when the left button is clicked", () => {
    render(<TopBar {...mockProps} />);

    // Click the left button
    fireEvent.click(screen.getByText("Left").closest("button")!);

    // Check if onMoveLeft was called
    expect(mockProps.onMoveLeft).toHaveBeenCalledTimes(1);
  });

  it("calls onMoveRight when the right button is clicked", () => {
    render(<TopBar {...mockProps} />);

    // Click the right button
    fireEvent.click(screen.getByText("Right").closest("button")!);

    // Check if onMoveRight was called
    expect(mockProps.onMoveRight).toHaveBeenCalledTimes(1);
  });

  it("calls window.close when the quit button is clicked", () => {
    render(<TopBar {...mockProps} />);

    // Click the quit button
    fireEvent.click(screen.getByText("Quit"));

    // Check if window.close was called
    expect(window.close).toHaveBeenCalledTimes(1);
  });

  it("enables mouse events when mouse enters buttons", () => {
    render(<TopBar {...mockProps} />);

    // Get the start/stop button
    const startButton = screen.getByText("Start").closest("button")!;

    // Trigger mouse enter
    fireEvent.mouseEnter(startButton);

    // Check if setIgnoreMouseEvents was called with false
    expect(mockSetIgnoreMouseEvents).toHaveBeenCalledWith(false);
  });

  it("disables mouse events when mouse leaves buttons", () => {
    render(<TopBar {...mockProps} />);

    // Get the start/stop button
    const startButton = screen.getByText("Start").closest("button")!;

    // Trigger mouse leave
    fireEvent.mouseLeave(startButton);

    // Check if setIgnoreMouseEvents was called with true
    expect(mockSetIgnoreMouseEvents).toHaveBeenCalledWith(true);
  });

  it("applies the horizontal offset correctly", () => {
    const offset = 100;
    const { container } = render(
      <TopBar {...mockProps} horizontalOffset={offset} />,
    );

    // Get the main div element
    const mainDiv = container.firstChild as HTMLElement;

    // Check that the transform style includes the horizontal offset
    // Note: verticalOffset is 0 in this test
    expect(mainDiv.style.transform).toBe(`translate(${offset}px, 0px)`);
  });
});
