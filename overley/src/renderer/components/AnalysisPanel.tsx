import { useCallback, useState, RefObject } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AnalysisResult } from "../../shared/types";

interface AnalysisPanelProps {
  analysis: AnalysisResult | null;
  error: string | null;
  horizontalOffset: number;
  verticalOffset: number;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
}

export function AnalysisPanel({
  analysis,
  error,
  horizontalOffset,
  verticalOffset,
  scrollContainerRef,
}: AnalysisPanelProps) {
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);

  const handleMouseEnter = useCallback(() => {
    window.electronAPI.setIgnoreMouseEvents(false);
  }, []);

  const handleMouseLeave = useCallback(() => {
    window.electronAPI.setIgnoreMouseEvents(true);
  }, []);

  const handleCopyCode = useCallback(async (code: string, index: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeIndex(index);

      // Reset after 2 seconds
      setTimeout(() => {
        setCopiedCodeIndex(null);
      }, 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  }, []);

  let codeBlockIndex = 0;

  return (
    <div
      className="fixed top-24 left-1/2 -translate-x-1/2 w-[600px] max-h-[70vh] pointer-events-none transition-transform duration-200 ease-out"
      style={{
        transform: `translate(calc(-50% + ${horizontalOffset}px), ${verticalOffset}px)`,
      }}
    >
      <div className="bg-gray-900/60 backdrop-blur-sm rounded-lg shadow-2xl overflow-hidden border border-gray-800">
        {/* Content - only scrollbar area captures events */}
        <div
          className="relative p-4 max-h-[60vh] overflow-y-auto text-sm"
          ref={scrollContainerRef}
        >
          {/* Scrollbar capture area */}
          <div
            className="absolute top-0 right-0 w-4 h-full pointer-events-auto"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          />

          {/* Content area - no pointer events */}
          <div className="pr-4">
            {error ? (
              <div className="text-red-400 p-3 bg-red-900/20 rounded-md">
                <p className="font-semibold mb-1 text-sm">Error</p>
                <p className="text-xs">{error}</p>
              </div>
            ) : analysis ? (
              <div className="prose prose-sm max-w-none prose-p:text-sm prose-headings:text-sm">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || "");
                      const isInline =
                        !match &&
                        node?.position?.start.line === node?.position?.end.line;

                      if (isInline) {
                        return (
                          <code
                            className="bg-gray-800/50 px-1 py-0.5 rounded text-xs"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      } else {
                        const currentIndex = codeBlockIndex++;
                        const codeString = String(children).replace(/\n$/, "");
                        const isCopied = copiedCodeIndex === currentIndex;
                        const language = match ? match[1] : "";

                        // Only show copy button for programming language code blocks (python, javascript, etc.)
                        const showCopyButton =
                          language &&
                          [
                            "python",
                            "javascript",
                            "typescript",
                            "java",
                            "cpp",
                            "c",
                            "go",
                            "rust",
                            "swift",
                            "kotlin",
                          ].includes(language.toLowerCase());

                        return (
                          <div className="relative group">
                            <pre className="bg-gray-800/50 p-2 rounded-md overflow-x-auto">
                              <code
                                className="text-xs text-gray-300"
                                {...props}
                              >
                                {children}
                              </code>
                            </pre>
                            {showCopyButton && (
                              <button
                                onClick={() =>
                                  handleCopyCode(codeString, currentIndex)
                                }
                                className={`absolute top-2 right-2 ${
                                  isCopied ? "text-green-400" : "text-gray-400"
                                } hover:text-white transition-all duration-200 p-1.5 bg-gray-900/80 rounded pointer-events-auto`}
                                onMouseEnter={handleMouseEnter}
                                onMouseLeave={handleMouseLeave}
                                title={isCopied ? "Copied!" : "Copy code"}
                              >
                                {isCopied ? (
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                ) : (
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                    />
                                  </svg>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      }
                    },
                    h1: ({ children }) => (
                      <h1 className="text-base font-bold mb-2 mt-3 text-white">
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="text-sm font-semibold mb-1.5 mt-2.5 text-white">
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="text-sm font-medium mb-1 mt-2 text-white">
                        {children}
                      </h3>
                    ),
                    p: ({ children }) => (
                      <p className="mb-2 leading-relaxed text-gray-300 text-sm">
                        {children}
                      </p>
                    ),
                    ul: ({ children }) => (
                      <ul className="mb-2 space-y-0.5 list-disc list-inside text-gray-300 text-sm">
                        {children}
                      </ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="mb-2 space-y-0.5 list-decimal list-inside text-gray-300 text-sm">
                        {children}
                      </ol>
                    ),
                    li: ({ children }) => (
                      <li className="ml-3 text-gray-300 text-sm">{children}</li>
                    ),
                    strong: ({ children }) => (
                      <strong className="font-semibold text-white">
                        {children}
                      </strong>
                    ),
                  }}
                >
                  {analysis.content}
                </ReactMarkdown>
              </div>
            ) : null}
          </div>
        </div>

        {/* No footer needed anymore since scroll buttons were removed */}
      </div>
    </div>
  );
}
