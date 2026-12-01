"use client";

import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { workspaceRequest } from "../lib/workspace";

type Message = { role: "user" | "assistant"; content: string };

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export default function Chat({ publicAccess = false }: { publicAccess?: boolean }) {
  const endpoint = publicAccess ? "public/chat" : "chat";
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");
  const [manualOpen, setOpen] = useState<boolean | null>(null);
  const open = manualOpen ?? hash === "#chat";
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState<"checking" | "ready" | "unconfigured" | "error">("checking");
  const [connectionAttempt, setConnectionAttempt] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    workspaceRequest<{ configured: boolean }>(`${endpoint}/status`, "GET", undefined, AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]))
      .then(({ configured }) => {
        if (!controller.signal.aborted) setConnection(configured ? "ready" : "unconfigured");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setConnection("error");
          setError("Cannot connect to chat. Please try again shortly.");
        }
      });
    return () => controller.abort();
  }, [open, connectionAttempt, endpoint]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open, pending]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!input.trim() || pending || connection !== "ready") return;
    const userMessage: Message = { role: "user", content: input.trim() };
    const history = [...messages, userMessage];
    setMessages(history);
    setInput("");
    setPending(true);
    setError("");
    try {
      const recent = history.slice(-5).map(({ role, content }) => ({ role, content: content.slice(0, 1200) }));
      const { reply } = await workspaceRequest<{ reply: string }>(endpoint, "POST", { messages: recent }, AbortSignal.timeout(30000));
      setMessages([...history, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages(messages);
      setInput(userMessage.content);
      setError(err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError") ? "The reply took too long. Please try again." : err instanceof Error ? err.message : "Message failed. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return <aside className="mentor-chat">
    {open && <section id="chat-panel" aria-label="Mentor Token chat">
      <h2>Mentor Token chat</h2>
      <div ref={log} role="log" aria-live="polite">
        {!messages.length && <p>Ask about Mentor Token, finding a mentor, posting a job, or how the project works.</p>}
        {messages.map((m, i) => <p key={i}><strong>{m.role === "user" ? "You" : "Cohere"}</strong><br />{m.content}</p>)}
        {pending && <p>Waiting for Cohere…</p>}
      </div>
      {connection === "checking" && <p role="status">Checking chat availability…</p>}
      {connection === "unconfigured" && <p role="status">Chat has not been enabled yet. Please contact the project administrator.</p>}
      {error && <p role="alert">{error}</p>}
      {(connection === "unconfigured" || connection === "error") && <button type="button" onClick={() => {
        setConnection("checking");
        setError("");
        setConnectionAttempt(attempt => attempt + 1);
      }}>Check again</button>}
      <form onSubmit={send}>
        <input autoFocus aria-label="Chat message" placeholder="Ask a question…" maxLength={1200} value={input} disabled={pending || connection !== "ready"} onChange={e => setInput(e.target.value)} />
        <button disabled={pending || connection !== "ready" || !input.trim()}>Send</button>
      </form>
    </section>}
    <button type="button" aria-expanded={open} aria-controls="chat-panel" onClick={() => {
      setConnection("checking");
      setError("");
      setOpen(!open);
    }}>{open ? "Close chat" : "Chat with Cohere"}</button>
  </aside>;
}
