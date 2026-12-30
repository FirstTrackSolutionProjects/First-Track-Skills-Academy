import { useEffect, useRef, useState } from "react";
import { FaArrowUp, FaComments, FaTimes, FaRobot } from "react-icons/fa";

const API_BASE = (import.meta.env.VITE_CHATBOT_API_URL || import.meta.env.VITE_APP_BACKEND_URL || import.meta.env.VITE_APP_API_URL || "").replace(/\/+$/, "");
const starterQuestions = ["Which courses do you offer?", "How can I enroll?", "What are the course fees?"];

export default function AcademyChatbot() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hi! I’m the First Track Academy assistant. Ask me about courses, admission, fees, batches, or documents." },
  ]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [messages, open, busy]);

  const sendMessage = async (text = draft) => {
    const message = text.trim();
    if (!message || busy) return;
    const nextMessages = [...messages, { role: "user", text: message }];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: nextMessages.slice(-9, -1) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Assistant is unavailable right now.");
      setMessages((current) => [...current, { role: "assistant", text: payload.reply }]);
    } catch {
      setMessages((current) => [...current, {
        role: "assistant",
        text: "I couldn’t connect just now. Please try again, or contact our team on WhatsApp from the footer.",
      }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[90] font-sans">
      {open && (
        <section aria-label="First Track Academy assistant" className="mb-3 flex h-[min(620px,calc(100vh-110px))] w-[min(390px,calc(100vw-28px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center gap-3 bg-slate-900 px-4 py-4 text-white">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-orange-500 text-white"><FaRobot size={19} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold">Academy Assistant</h2>
              <p className="text-xs text-slate-300">Courses and enrollment help</p>
            </div>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button>
          </header>

          <div ref={listRef} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {messages.map((item, index) => (
              <div key={`${item.role}-${index}`} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${item.role === "user" ? "rounded-br-md bg-orange-500 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700"}`}>{item.text}</p>
              </div>
            ))}
            {busy && <div className="w-fit rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">Thinking…</div>}
            {messages.length === 1 && !busy && <div className="flex flex-wrap gap-2 pt-1">{starterQuestions.map((question) => <button key={question} type="button" onClick={() => sendMessage(question)} className="rounded-full border border-orange-200 bg-white px-3 py-2 text-left text-xs font-medium text-orange-700 hover:bg-orange-50">{question}</button>)}</div>}
          </div>

          <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
            <input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} placeholder="Ask about courses or admission…" aria-label="Your message" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            <button type="submit" disabled={!draft.trim() || busy} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-500 text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"><FaArrowUp /></button>
          </form>
        </section>
      )}
      <button type="button" aria-expanded={open} aria-label={open ? "Close Academy Assistant" : "Open Academy Assistant"} onClick={() => setOpen((value) => !value)} className="ml-auto flex h-14 items-center gap-3 rounded-full bg-orange-500 px-5 text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-orange-600">
        {open ? <FaTimes size={18} /> : <FaComments size={19} />}
        <span className="font-semibold">{open ? "Close" : "Ask us"}</span>
      </button>
    </div>
  );
}
