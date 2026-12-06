import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'llm' | 'fallback';
}

const QUICK_PROMPTS = ['What is LBW?', 'What is a Powerplay?', 'How do points work?'];

export function YourUmpiChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Howzat! I'm Your Umpi. Ask me about any cricket rule—like LBW, Free Hit, or Powerplay—or how Guess_It points work!",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.askUmpi(trimmed, historyForApi);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          source: res.source,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your Umpi is momentarily unavailable.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  return (
    <section
      aria-label="Your Umpi cricket rules chatbot"
      className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4 flex flex-col"
    >
      {/* Dark Espresso Header */}
      <div className="rounded-xs bg-[#403631] px-3.5 py-2.5 text-[#F8F3EA] flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-[11px] text-[#E7DDCE]">
            ★
          </span>
          <div>
            <h2 className="font-heading text-xs sm:text-sm font-extrabold uppercase tracking-[0.1em]">
              Your Umpi
            </h2>
            <p className="text-[10px] text-[#C8B79E]">Cricket &amp; Room Rules Guide</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-xs border border-[#E7DDCE]/30 bg-[#6B5B50]/60 px-2 py-0.5 font-heading text-[9px] font-bold uppercase tracking-wider text-[#F8F3EA]">
          <Sparkles className="h-3 w-3" />
          AI Umpire
        </span>
      </div>

      {/* Quick-Ask Chips */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => void sendQuestion(q)}
            className="rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-wide text-[#403631] hover:bg-[#DFD2BF] disabled:opacity-50 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Dotted Parchment Chat Log */}
      <div
        ref={scrollRef}
        className="mt-2.5 h-60 overflow-y-auto rounded-xs border border-dotted border-[#403631]/40 bg-[#F5F0E8] p-3 space-y-2.5"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-xs px-3 py-2 text-xs leading-relaxed shadow-xs ${
                msg.role === 'user'
                  ? 'bg-[#403631] text-[#F8F3EA]'
                  : 'border border-[#B6A58F] bg-[#FBF8F3] text-[#403A36]'
              }`}
            >
              {msg.role === 'assistant' && (
                <span className="block font-heading text-[9px] font-extrabold uppercase tracking-wider text-[#6B5B50] mb-0.5">
                  Your Umpi
                </span>
              )}
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-xs border border-[#B6A58F] bg-[#FBF8F3] px-3 py-2 text-xs italic text-[#6B5B50]">
              Your Umpi is checking the rulebook...
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-[11px] font-semibold text-[#9E3328]">
          {error}
        </p>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mt-2.5 flex items-center gap-2">
        <input
          type="text"
          maxLength={400}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask e.g. What is LBW?"
          aria-label="Ask Your Umpi a cricket rule question"
          className="h-9 flex-1 rounded-xs border border-[#B6A58F] bg-[#FBF8F3] px-3 text-xs sm:text-sm text-[#403A36] placeholder:italic placeholder:font-serif placeholder:text-[#8A7B6D] focus:border-[#403631] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Ask Your Umpi"
          className="retro-scallop flex h-9 w-9 shrink-0 items-center justify-center bg-[#403631] text-[#F8F3EA] transition hover:bg-[#52453E] disabled:opacity-45 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
