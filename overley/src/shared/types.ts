export interface ScreenshotData {
  contentType: string;
  data: string; // base64
  requestId?: string;
}

export interface ScreenshotErrorData {
  message: string;
  requestId?: string;
}

export interface AnalysisResult {
  content: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}
