import { cohereReply, cohereErrorResponse, isCohereConfigured } from "../cohere.js";
import { projectContext } from "../data/projectContext.js";

export function chatStatus(req, res) {
  return res.json({ configured: isCohereConfigured() });
}

export async function chat(req, res) {
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 5 || messages.length % 2 !== 1 ||
      !messages.every((item, i) => item?.role === (i % 2 ? "assistant" : "user") &&
        typeof item.content === "string" && item.content.trim() && item.content.length <= 1200)) {
    return res.status(400).json({ message: "Send a message of up to 1200 characters." });
  }
  try {
    const audience = req.user
      ? `a signed-in ${req.user.role}. Explain the project and give practical instructions appropriate to their role.`
      : "a visitor who has not signed in. Explain the project and how mentors and startups can get started. Chat does not require an account. Explain that registration or login is needed only for workspace actions such as posting jobs or applying. Do not claim the visitor is signed in or has a particular role.";
    const reply = await cohereReply([
      { role: "system", content: `You are the Mentor Token project assistant for ${audience} Answer concisely in plain text.\n\n${projectContext}` },
      ...messages.map(({ role, content }) => ({ role, content }))
    ]);
    return res.json({ reply });
  } catch (error) {
    const failure = cohereErrorResponse(error);
    return res.status(failure.status).json({ message: failure.message, code: failure.code });
  }
}
