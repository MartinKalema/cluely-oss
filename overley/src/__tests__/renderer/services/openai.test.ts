import { OpenAIService } from "../../../renderer/services/openai";

// Mock the chat.completions.create method
const mockCreate = jest.fn();

// Create a mock class to replace the OpenAI constructor
const mockOpenAIInstance = {
  chat: {
    completions: {
      create: mockCreate,
    },
  },
};

// Mock the OpenAI module before importing it
jest.mock("openai", () => {
  // Create a mock constructor function
  function MockOpenAI() {
    return mockOpenAIInstance;
  }

  // Set the default export to be our mock constructor
  return MockOpenAI;
});

describe("OpenAIService", () => {
  const mockApiKey = "test-api-key";
  let openAIService: OpenAIService;

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Create a new instance of OpenAIService for each test
    openAIService = new OpenAIService(mockApiKey);
  });

  describe("constructor", () => {
    it("should throw an error if no API key is provided", () => {
      expect(() => new OpenAIService("")).toThrow("OpenAI API key is required");
    });

    it("should create an instance with a valid API key", () => {
      // Just verify that the service was instantiated successfully
      expect(openAIService).toBeInstanceOf(OpenAIService);

      // We don't need to verify the exact mock constructor call
      // since we're really just testing the OpenAIService behavior
    });
  });

  describe("analyzeCode", () => {
    const mockImageBase64 = "mockBase64String";
    const mockResponse = {
      choices: [
        {
          message: {
            content: "Mock analysis result",
          },
        },
      ],
      usage: { total_tokens: 100 },
    };

    it("should analyze code successfully", async () => {
      // Set up the mock to return our mock response
      mockCreate.mockResolvedValue(mockResponse);

      // Call the method
      const result = await openAIService.analyzeCode(mockImageBase64);

      // Check that the OpenAI API was called correctly
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: "gpt-4.1-2025-04-14",
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: "user",
              content: expect.arrayContaining([
                expect.objectContaining({ type: "text" }),
                expect.objectContaining({
                  type: "image_url",
                  image_url: {
                    url: `data:image/png;base64,${mockImageBase64}`,
                  },
                }),
              ]),
            }),
          ]),
        }),
      );

      // Verify the result
      expect(result).toEqual({
        content: "Mock analysis result",
        usage: { total_tokens: 100 },
      });
    });

    it("should handle OpenAI API errors with status codes", async () => {
      // Mock different error scenarios
      const testCases = [
        {
          error: { status: 401, message: "Unauthorized" },
          expectedError: "Invalid API key. Please check your OpenAI API key.",
        },
        {
          error: { status: 429, message: "Too many requests" },
          expectedError: "Rate limit exceeded. Please try again later.",
        },
        {
          error: { status: 400, message: "Bad request" },
          expectedError: "Invalid request. The model might not support vision.",
        },
        {
          error: { message: "Unknown error" },
          expectedError: "Failed to analyze code: Unknown error",
        },
      ];

      for (const testCase of testCases) {
        mockCreate.mockRejectedValue(testCase.error);

        await expect(
          openAIService.analyzeCode(mockImageBase64),
        ).rejects.toThrow(testCase.expectedError);
      }
    });

    it("should handle non-object errors", async () => {
      // Mock a string error
      mockCreate.mockRejectedValue("String error");

      await expect(openAIService.analyzeCode(mockImageBase64)).rejects.toThrow(
        "Failed to analyze code: Unknown error",
      );
    });
  });

  describe("askFollowUp", () => {
    const mockQuestion = "What is the time complexity?";
    const mockContext = "Previous analysis context";
    const mockResponse = {
      choices: [
        {
          message: {
            content: "The time complexity is O(n)",
          },
        },
      ],
      usage: { total_tokens: 50 },
    };

    it("should process follow-up questions successfully", async () => {
      // Set up the mock to return our mock response
      mockCreate.mockResolvedValue(mockResponse);

      // Call the method
      const result = await openAIService.askFollowUp(mockQuestion, mockContext);

      // Check that the OpenAI API was called correctly
      expect(mockCreate).toHaveBeenCalledWith({
        model: "gpt-4.1-2025-04-14",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful coding assistant. Answer questions about the previously analyzed code.",
          },
          {
            role: "assistant",
            content: mockContext,
          },
          {
            role: "user",
            content: mockQuestion,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      });

      // Verify the result
      expect(result).toEqual({
        content: "The time complexity is O(n)",
        usage: { total_tokens: 50 },
      });
    });

    it("should handle OpenAI API errors with status codes", async () => {
      // Mock different error scenarios
      const testCases = [
        {
          error: { status: 401, message: "Unauthorized" },
          expectedError: "Invalid API key. Please check your OpenAI API key.",
        },
        {
          error: { status: 429, message: "Too many requests" },
          expectedError: "Rate limit exceeded. Please try again later.",
        },
        {
          error: { status: 400, message: "Bad request" },
          expectedError: "Invalid request to OpenAI API.",
        },
        {
          error: new Error("Standard error"),
          expectedError: "Failed to process follow-up question: Standard error",
        },
      ];

      for (const testCase of testCases) {
        mockCreate.mockRejectedValue(testCase.error);

        await expect(
          openAIService.askFollowUp(mockQuestion, mockContext),
        ).rejects.toThrow(testCase.expectedError);
      }
    });

    it("should handle unknown errors", async () => {
      mockCreate.mockRejectedValue(null);

      await expect(
        openAIService.askFollowUp(mockQuestion, mockContext),
      ).rejects.toThrow("Failed to process follow-up question: Unknown error");
    });
  });
});
