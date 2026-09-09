import { act, render, screen } from "@testing-library/react";
import { LoadingOverlay } from "../../../renderer/components/LoadingOverlay";

describe("LoadingOverlay", () => {
  it("renders with the loading message", () => {
    render(<LoadingOverlay horizontalOffset={0} verticalOffset={0} />);

    // Check that the loading message is in the document
    expect(screen.getByText("Thinking...")).toBeInTheDocument();
  });

  it("applies the horizontal offset correctly", () => {
    const offset = 100;
    const { container } = render(
      <LoadingOverlay horizontalOffset={offset} verticalOffset={0} />,
    );

    // Get the main div element
    const mainDiv = container.firstChild as HTMLElement;

    // Check that the transform style includes both horizontal and vertical offsets
    expect(mainDiv.style.transform).toBe(
      `translate(calc(-50% + ${offset}px), 0px)`,
    );
  });

  it("animates the title and stops the animation on unmount", () => {
    jest.useFakeTimers();
    try {
      const { unmount } = render(
        <LoadingOverlay horizontalOffset={0} verticalOffset={0} />,
      );
      const title = screen.getByRole("heading", { name: "Overley" });
      const initialTransform = title.style.transform;
      act(() => jest.advanceTimersByTime(100));
      expect(title.style.transform).not.toBe(initialTransform);
      unmount();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it("has appropriate styling classes", () => {
    const { container } = render(
      <LoadingOverlay horizontalOffset={0} verticalOffset={0} />,
    );

    // Check for key styling classes
    const mainDiv = container.firstChild as HTMLElement;
    expect(mainDiv.className).toContain("fixed");
    expect(mainDiv.className).toContain("pointer-events-none");

    // Check the inner div with the loading content
    const innerDiv = container.querySelector(".bg-gray-900\\/70");
    expect(innerDiv).toBeInTheDocument();
    expect(innerDiv).toHaveClass("backdrop-blur-sm");
    expect(innerDiv).toHaveClass("rounded-lg");
  });
});
