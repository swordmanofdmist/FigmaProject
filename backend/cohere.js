export class CohereError extends Error {
  constructor(code, status, message) {
    super(message);
    this.name = "CohereError";
    this.code = code;
    this.status = status;
  }
}

export const isCohereConfigured = () => Boolean(process.env.COHERE_API_KEY?.trim());

export function cohereErrorResponse(error) {
  // Never forward provider response bodies, credentials or network diagnostics to the client.
  return error instanceof CohereError ? error : new CohereError("COHERE_UNAVAILABLE", 502, "Cohere is unavailable. Please try again shortly.");
}

export async function cohereReply(messages) {
  const key = process.env.COHERE_API_KEY?.trim();
  if (!key) throw new CohereError("COHERE_NOT_CONFIGURED", 503, "Cohere has not been enabled yet. Please contact the project administrator.");

  try {
    const response = await fetch("https://api.cohere.com/v2/chat", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model: process.env.COHERE_MODEL?.trim() || "command-a-03-2025", stream: false, max_tokens: 500, messages })
    });
    if (response.status === 401 || response.status === 403) throw new CohereError("COHERE_INVALID_KEY", 503, "Cohere rejected the server's API key or access permissions. Please contact the project administrator.");
    if (response.status === 402) throw new CohereError("COHERE_BILLING_LIMIT", 503, "The Cohere account has reached its billing limit. Please contact the project administrator.");
    if (response.status === 404) throw new CohereError("COHERE_MODEL_UNAVAILABLE", 503, "The configured Cohere model is unavailable for this account. Please contact the project administrator.");
    if (response.status === 429) throw new CohereError("COHERE_RATE_LIMIT", 429, "Cohere's usage limit was reached. Please wait before trying again; if it persists, ask the administrator to check the account quota.");
    if (!response.ok) throw new Error("Provider unavailable");
    const data = await response.json();
    const blocks = data.message?.content;
    const text = Array.isArray(blocks) ? blocks.filter(block => block?.type === "text" && typeof block.text === "string").map(block => block.text).join("\n").trim() : "";
    if (!text) throw new Error("Empty response");
    return text;
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") throw new CohereError("COHERE_TIMEOUT", 504, "Cohere took too long to respond. Please try again.");
    throw cohereErrorResponse(error);
  }
}
