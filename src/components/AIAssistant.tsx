import { useEffect, useRef, useState, FormEvent } from 'react';
import {
  Bot,
  Minus,
  Send,
  Trash2,
  X,
  ExternalLink,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { personalProfile } from '../data/portfolioData';
import { useFocusTrap } from '../utils/focusTrap';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

const INTRO_MESSAGE: ChatMessage = {
  id: 'intro',
  role: 'model',
  text: "Hi! I'm Bilal's AI assistant. I can help you explore his services, creative work, skills, and ways to get in touch. What would you like to know?",
};

const SUGGESTED_QUESTIONS = [
  'Who is Bilal Barech?',
  'What services does he offer?',
  'Can he design a logo?',
  'Does he provide SEO services?',
  'How do I contact him?',
];

function formatAssistantMessage(text: string) {
  const tokenRegex =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+|BRIX\.PIXELL@GMAIL\.COM)/gi;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    const mdLinkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/i);
    if (mdLinkMatch) {
      return (
        <a
          key={idx}
          href={mdLinkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#8EB8CC]/60 underline-offset-2 text-[#8EB8CC] hover:text-[#F3F9FF]"
        >
          {mdLinkMatch[1]}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F3F9FF]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//i.test(part)) {
      const cleanUrl = part.replace(/[.,!?;:]+$/, '');
      const trailing = part.slice(cleanUrl.length);
      return (
        <span key={idx}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#8EB8CC]/60 underline-offset-2 text-[#8EB8CC] hover:text-[#F3F9FF]"
          >
            {cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }
    if (part.toUpperCase() === 'BRIX.PIXELL@GMAIL.COM') {
      return (
        <a
          key={idx}
          href={`mailto:${personalProfile.email}`}
          className="underline decoration-[#8EB8CC]/60 underline-offset-2 text-[#8EB8CC] hover:text-[#F3F9FF]"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INTRO_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiAvailable, setApiAvailable] = useState<boolean | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(dialogRef, open && !minimized);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open, minimized]);

  useEffect(() => {
    if (!open || apiAvailable === true) return;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setApiAvailable(Boolean(data?.aiConfigured));
      })
      .catch(() => {
        setApiAvailable(false);
      });
  }, [open, apiAvailable]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const apiPayload = nextHistory
      .filter((m) => m.id !== 'intro' && !m.isError)
      .map((m) => ({ role: m.role, text: m.text }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiPayload }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || typeof data?.reply !== 'string') {
        const errMessage =
          typeof data?.message === 'string'
            ? data.message
            : 'Bilal’s AI Assistant is temporarily unavailable. Please reach out directly via WhatsApp or email.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text: errMessage,
            isError: true,
          },
        ]);
        if (response.status === 503) setApiAvailable(false);
        return;
      }

      setApiAvailable(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: 'Network error while reaching the assistant. You can message Bilal directly on WhatsApp or via the contact form.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    setMessages([INTRO_MESSAGE]);
  };

  return (
    <div className="fixed right-3 bottom-3 z-50 sm:right-5 sm:bottom-5">
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          aria-label="Open Bilal's AI Assistant"
          title="Bilal's AI Assistant"
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#8EB8CC]/65 bg-[#101923]/95 px-3 text-xs font-semibold text-[#F3F9FF] shadow-lg transition-colors hover:border-[#F3F9FF] hover:text-[#8EB8CC] sm:h-11 sm:px-3.5"
        >
          <Bot className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
          <span className="hidden whitespace-nowrap sm:inline">Bilal&apos;s AI Assistant</span>
        </button>
      ) : (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label="Bilal's AI Assistant chat"
          className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/45 bg-[#EDF5FC] text-[#0E1620] shadow-2xl sm:w-[390px]"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#A8C2D1]/25 bg-[#101923] px-4 py-3 text-[#F3F9FF]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#1B2A3A] text-[#8EB8CC]">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="font-display text-xs font-bold text-[#F3F9FF]">
                  Bilal&apos;s AI Assistant
                </p>
                <p className="text-[11px] text-[#C8DCEB]">
                  {apiAvailable === false ? 'Direct contact fallback' : 'Ask about services & work'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear chat history"
                title="Clear chat"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#C8DCEB] transition-colors hover:bg-[#1B2A3A] hover:text-[#8EB8CC]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
                title={minimized ? 'Expand' : 'Minimize'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#C8DCEB] transition-colors hover:bg-[#1B2A3A] hover:text-[#8EB8CC]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#C8DCEB] transition-colors hover:bg-[#1B2A3A] hover:text-[#8EB8CC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages List */}
              <div className="flex min-h-[180px] max-h-[340px] flex-1 flex-col gap-3 overflow-y-auto bg-[#EDF5FC] p-4">
                {apiAvailable === false && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#A8C2D1]/35 bg-[#101923] p-3 text-xs text-[#C8DCEB]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8EB8CC]" />
                    <div>
                      <p className="font-semibold text-[#F3F9FF]">AI Assistant Offline</p>
                      <p className="mt-1 leading-relaxed">
                        The live AI service is currently unavailable. Please message Bilal directly on WhatsApp or email.
                      </p>
                    </div>
                  </div>
                )}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#1D5EA8] font-medium text-[#F3F9FF]'
                          : msg.isError
                            ? 'border border-[#D96B84] bg-[#D96B84]/15 text-[#0E1620]'
                            : 'border border-[#A8C2D1]/35 bg-[#101923] text-[#F3F9FF]'
                      }`}
                    >
                      {msg.role === 'model' && !msg.isError
                        ? formatAssistantMessage(msg.text)
                        : msg.text}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[#A8C2D1]/35 bg-[#101923] px-3.5 py-2.5 text-xs text-[#F3F9FF]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8EB8CC]" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>

              {/* Suggested Questions */}
              {messages.length <= 2 && (
                <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-[#1D5EA8]/20 bg-[#EDF5FC] px-4 py-2.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(q)}
                      className="min-h-[36px] rounded-lg border border-[#1D5EA8]/35 bg-[#F7FBFF] px-3 py-1.5 text-[11px] font-medium text-[#0E1620] transition-colors hover:border-[#1D5EA8] hover:bg-[#1D5EA8] hover:text-[#F3F9FF] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Direct WhatsApp Option Bar */}
              <div className="flex items-center justify-between border-t border-[#A8C2D1]/25 bg-[#101923] px-4 py-2 text-[11px] text-[#F3F9FF]">
                <span className="text-[#C8DCEB]">Ready to start a project?</span>
                <a
                  href={personalProfile.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#8EB8CC] transition-colors hover:text-[#F3F9FF]"
                >
                  <span>WhatsApp Bilal</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* Input Form */}
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-[#1D5EA8]/20 bg-[#EDF5FC] p-3"
              >
                <label htmlFor="ai-assistant-input" className="sr-only">
                  Ask Bilal&apos;s AI Assistant
                </label>
                <input
                  id="ai-assistant-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about services, skills, or contact..."
                  maxLength={500}
                  disabled={loading}
                  className="min-h-[40px] flex-1 rounded-lg border border-[#1D5EA8]/35 bg-[#F7FBFF] px-3 py-2 text-xs text-[#0E1620] placeholder-[#0E1620]/50 focus:border-[#1D5EA8] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#8EB8CC] text-[#0E1620] transition-colors hover:bg-[#1D5EA8] hover:text-[#F3F9FF] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
