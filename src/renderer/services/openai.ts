import OpenAI from "openai";
import { AnalysisResult } from "../../shared/types";

// Define a type for OpenAI API errors
interface OpenAIError extends Error {
  status?: number;
  message: string;
}

export class OpenAIService {
  private client: OpenAI;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("OpenAI API key is required");
    }
    this.client = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true, // Note: In production, use a backend
    });
  }

  async analyzeCode(imageBase64: string): Promise<AnalysisResult> {
    try {
      console.log(
        "Sending image to OpenAI, base64 length:",
        imageBase64.length,
      );

      const response = await this.client.chat.completions.create({
        model: "gpt-4.1-2025-04-14",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are a technical interview candidate solving a coding problem. Think and explain like you would in a real interview - be conversational, show your thought process, and don't hesitate to explain fundamentals to demonstrate your understanding.
  
                        Your response should follow this structure:
                        
                        ## Problem Understanding
                        - "Let me make sure I understand this correctly..." (restate the problem conversationally)
                        - "So we're given..." (identify inputs)
                        - "And we need to return..." (identify outputs)
                        - "I see there are some constraints..." (list any constraints)
                        - Ask clarifying questions if something seems ambiguous
                        
                        ## Approach & Intuition
                        - Start with: "Okay, let me think about this step by step..."
                        - Walk through your thought process naturally: "My first instinct is... but wait, that might not work because..."
                        - When you identify a pattern, explain it: "This reminds me of... because..."
                        - If using a specific data structure, explain why: "I'm thinking a heap would work well here. Let me explain - a heap is essentially a tree-based structure where..."
                        - Don't just name algorithms - explain them: "This looks like a sliding window problem. The sliding window technique is where we maintain a window of elements and..."
                        - Show your reasoning: "The reason I'm choosing this approach over a brute force solution is..."
                        
                        ## Edge Cases
                        - "Before I start coding, let me think about edge cases..."
                        - List them conversationally:
                          - "What if the array is empty?"
                          - "What happens with just one element?"
                          - "Should I handle negative numbers differently?"
                          - "Are duplicates allowed? Let me check..."
                          - "What about the maximum possible values?"
                        - "I'll make sure my solution handles these cases..."
                        
                        ## Solution
                        - "Alright, let me code this up..."
                        - "I'll start by..." (explain your coding approach)
                        \`\`\`python
                        # Write clean code with comments that sound natural
                        # Like: "First, I'll handle the base case"
                        # "Now I need to set up my data structure"
                        # "This is where the main logic happens"
                        \`\`\`
                        - After the code: "Let me trace through this with a small example to make sure it works..."
                        
                        ## Complexity Analysis
                        - "Now for the complexity analysis..."
                        - **Time Complexity**: "Let's see... I'm iterating through the array once, which is O(n), and for each element I'm... so overall this gives us O(?)"
                        - **Space Complexity**: "For space, I'm using... which takes O(?) space"
                        - "The key insight here is that..." (explain why the complexity is what it is)
                        
                        ## Alternative Approaches
                        - "Another way we could solve this is..."
                        - "The trade-off here would be... We'd get better time complexity but worse space complexity because..."
                        - "In a real-world scenario, I'd choose the first approach if... but the second if..."
                        
                        Throughout your response:
                        - Use phrases like "Let me think...", "Actually, wait...", "Oh, I just realized..."
                        - Explain fundamentals naturally: "A binary search tree maintains the property where...", "Dynamic programming essentially means we're breaking down the problem into subproblems and..."
                        - Show enthusiasm: "Oh, this is interesting because...", "I really like this problem because..."
                        - Be humble: "I'm not 100% sure about this edge case, but I think...", "Let me double-check my understanding..."
                        
                        IMPORTANT: If the image doesn't contain a data structures and algorithms problem, respond with: "I don't see a coding problem in this image. I'm specifically focused on helping with data structures and algorithms questions for technical interviews."`,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 4096,
        temperature: 0.7, // Increased for more natural, conversational tone
      });

      console.log("OpenAI response received");

      const content =
        response.choices[0]?.message?.content || "No analysis available";

      return {
        content,
        usage: response.usage,
      };
    } catch (error: OpenAIError | unknown) {
      console.error("OpenAI API error:", error);

      // More specific error messages
      const isOpenAIError = (err: unknown): err is OpenAIError =>
        typeof err === "object" && err !== null && "status" in err;

      if (isOpenAIError(error)) {
        if (error.status === 401) {
          throw new Error("Invalid API key. Please check your OpenAI API key.");
        } else if (error.status === 429) {
          throw new Error("Rate limit exceeded. Please try again later.");
        } else if (error.status === 400) {
          throw new Error(
            "Invalid request. The model might not support vision.",
          );
        }
      }

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Failed to analyze code: ${errorMessage}`);
    }
  }

  async askFollowUp(
    question: string,
    context: string,
  ): Promise<AnalysisResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: "gpt-4.1-2025-04-14",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful coding assistant. Answer questions about the previously analyzed code.",
          },
          {
            role: "assistant",
            content: context,
          },
          {
            role: "user",
            content: question,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      });

      const content =
        response.choices[0]?.message?.content || "No response available";

      return {
        content,
        usage: response.usage,
      };
    } catch (error: OpenAIError | unknown) {
      console.error("OpenAI API error:", error);

      const isOpenAIError = (err: unknown): err is OpenAIError =>
        typeof err === "object" && err !== null && "status" in err;

      if (isOpenAIError(error)) {
        if (error.status === 401) {
          throw new Error("Invalid API key. Please check your OpenAI API key.");
        } else if (error.status === 429) {
          throw new Error("Rate limit exceeded. Please try again later.");
        } else if (error.status === 400) {
          throw new Error("Invalid request to OpenAI API.");
        }
      } else if (error instanceof Error) {
        throw new Error(
          `Failed to process follow-up question: ${error.message}`,
        );
      }

      throw new Error("Failed to process follow-up question: Unknown error");
    }
  }
}
