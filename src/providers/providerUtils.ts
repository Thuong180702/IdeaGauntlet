import { hasApiKey, getApiKey, getBaseUrl, getModel } from "../utils/env.js";
import { OpenAICompatibleProvider } from "./openaiCompatibleProvider.js";
import { OllamaProvider } from "./ollamaProvider.js";
import { ClaudeProvider } from "./claudeProvider.js";
import type { LLMProvider } from "../core/types.js";

export type ProviderResolution = {
  provider: LLMProvider;
  source: "flags" | "env" | "ollama" | "claude" | "groq" | "openai" | "gemini";
};

export function resolveProvider(options?: {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  ollama?: boolean;
  provider?: string;
}): ProviderResolution | null {
  const selectedProvider = options?.provider || process.env.IDEAGAUNTLET_PROVIDER;

  if (selectedProvider === "claude" || (options?.apiKey && options.apiKey.startsWith("sk-ant-"))) {
    const key = options?.apiKey || process.env.ANTHROPIC_API_KEY || process.env.IDEAGAUNTLET_API_KEY;
    if (key) {
      return {
        provider: new ClaudeProvider({
          apiKey: key,
          model: options?.model || process.env.IDEAGAUNTLET_MODEL || "claude-sonnet-5",
        }),
        source: "claude",
      };
    }
  }

  if (selectedProvider === "groq" || (options?.apiKey && options.apiKey.startsWith("gsk_"))) {
    const key = options?.apiKey || process.env.GROQ_API_KEY || process.env.IDEAGAUNTLET_API_KEY;
    if (key) {
      return {
        provider: new OpenAICompatibleProvider({
          apiKey: key,
          baseUrl: options?.baseUrl || "https://api.groq.com/openai/v1",
          model: options?.model || process.env.IDEAGAUNTLET_MODEL || "llama-3.3-70b-versatile",
        }),
        source: "groq",
      };
    }
  }

  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: new ClaudeProvider({
        apiKey: process.env.ANTHROPIC_API_KEY,
        model: options?.model || process.env.IDEAGAUNTLET_MODEL || "claude-sonnet-5",
      }),
      source: "claude",
    };
  }

  if (process.env.GROQ_API_KEY) {
    return {
      provider: new OpenAICompatibleProvider({
        apiKey: process.env.GROQ_API_KEY,
        baseUrl: "https://api.groq.com/openai/v1",
        model: options?.model || process.env.IDEAGAUNTLET_MODEL || "llama-3.3-70b-versatile",
      }),
      source: "groq",
    };
  }

  if (options?.apiKey) {
    return {
      provider: new OpenAICompatibleProvider({
        apiKey: options.apiKey,
        baseUrl: options.baseUrl,
        model: options.model,
      }),
      source: "flags",
    };
  }

  if (hasApiKey()) {
    const envKey = getApiKey()!;
    if (envKey.startsWith("sk-ant-")) {
      return {
        provider: new ClaudeProvider({
          apiKey: envKey,
          model: options?.model ?? getModel() ?? "claude-sonnet-5",
        }),
        source: "claude",
      };
    } else if (envKey.startsWith("gsk_")) {
      return {
        provider: new OpenAICompatibleProvider({
          apiKey: envKey,
          baseUrl: "https://api.groq.com/openai/v1",
          model: options?.model ?? getModel() ?? "llama-3.3-70b-versatile",
        }),
        source: "groq",
      };
    }
    
    return {
      provider: new OpenAICompatibleProvider({
        apiKey: envKey,
        baseUrl: options?.baseUrl ?? getBaseUrl(),
        model: options?.model ?? getModel(),
      }),
      source: "env",
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      provider: new OpenAICompatibleProvider({
        apiKey: process.env.OPENAI_API_KEY,
        baseUrl: options?.baseUrl ?? process.env.IDEAGAUNTLET_BASE_URL ?? "https://api.openai.com/v1",
        model: options?.model ?? process.env.IDEAGAUNTLET_MODEL ?? "gpt-4o-mini",
      }),
      source: "openai",
    };
  }

  if (process.env.GEMINI_API_KEY) {
    return {
      provider: new OpenAICompatibleProvider({
        apiKey: process.env.GEMINI_API_KEY,
        baseUrl:
          options?.baseUrl ??
          process.env.IDEAGAUNTLET_BASE_URL ??
          "https://generativelanguage.googleapis.com/v1beta/openai",
        model: options?.model ?? process.env.IDEAGAUNTLET_MODEL ?? "gemini-2.5-flash",
      }),
      source: "gemini",
    };
  }

  if (options?.ollama) {
    return {
      provider: new OllamaProvider(options.model),
      source: "ollama",
    };
  }

  return null;
}

export function getProvider(options?: {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  ollama?: boolean;
  provider?: string;
}): LLMProvider {
  const resolved = resolveProvider(options);
  if (!resolved) throw new NoProviderError();
  return resolved.provider;
}

export function formatNoProviderError(): string {
  return [
    "No provider configured for direct CLI analysis.",
    "",
    "Fastest start — one command (Anthropic):",
    '  ANTHROPIC_API_KEY=sk-ant-... npx idea-gauntlet quick "your idea"',
    "",
    "Or configure a provider once, then run normally:",
    "  - ANTHROPIC_API_KEY (sk-ant-…), OPENAI_API_KEY, GEMINI_API_KEY, or GROQ_API_KEY (gsk_…)",
    "  - IDEAGAUNTLET_API_KEY + IDEAGAUNTLET_BASE_URL + IDEAGAUNTLET_MODEL (any OpenAI-compatible)",
    "  - --ollama --model <local-model>  (free, local — needs Ollama running)",
    "",
    "Using IdeaGauntlet inside Antigravity, Claude Code, Codex, or Cursor? No key needed — just ask:",
    '  Use IdeaGauntlet court mode to stress-test this idea: ...',
  ].join("\n");
}

export class NoProviderError extends Error {
  constructor() {
    super(formatNoProviderError());
    this.name = "NoProviderError";
  }
}
