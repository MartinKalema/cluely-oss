import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { OpenAIService } from "./services/openai";
import "./styles/index.css";

// @ts-expect-error - Vite replaces import.meta.env in the renderer build.
const openai = new OpenAIService(import.meta.env.VITE_OPENAI_API_KEY);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App openai={openai} />
  </React.StrictMode>,
);
