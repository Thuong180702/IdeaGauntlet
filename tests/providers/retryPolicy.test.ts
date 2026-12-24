import { describe, it, expect, vi, afterEach } from "vitest";
import { OpenAICompatibleProvider } from "../../src/providers/openaiCompatibleProvider.js";
import { ClaudeProvider } from "../../src/providers/claudeProvider.js";
import { OllamaProvider } from "../../src/providers/ollamaProvider.js";
import type { LLMProvider } from "../../src/core/types.js";

const providers: Array<[string, LLMProvider]> = [
  ["openai-compatible", new OpenAICompatibleProvider({ apiKey: "k", baseUrl: "http://x/v1", model: "m" })],
  ["claude", new ClaudeProvider({ apiKey: "k", model: "m" })],
  ["ollama", new OllamaProvider("m")],
];
const retry = { maxRetries: 2, baseDelayMs: 1, maxDelayMs: 2 };

/** Stub the network boundary only; the providers' own retry loop is what runs. */
function respondWith(status: number) {
  const fetchMock = vi.fn(async () => new Response("nope", { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe.each(providers)("%s retry policy", (_name, provider) => {
  it("fails at once on a rejected key", async () => {
    const fetchMock = respondWith(401);
    await expect(provider.complete("hi", { retry })).rejects.toThrow(/401/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("still retries a temporary server error", async () => {
    const fetchMock = respondWith(503);
    await expect(provider.complete("hi", { retry })).rejects.toThrow(/503/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
