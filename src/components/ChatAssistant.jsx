import { useState } from 'react';
import { FiMessageCircle, FiSend, FiX } from 'react-icons/fi';
import { apiRequest } from '../lib/api';

const welcomeMessage = {
  id: 'welcome',
  question: '',
  answerEnglish: 'Namaste! Ask me about HimShakti products, ingredients, flavors, pack sizes, or prices.',
  answerHindi: 'नमस्ते! HimShakti के उत्पादों, सामग्री, स्वाद, पैक साइज़ या कीमतों के बारे में पूछें।',
};

export default function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([welcomeMessage]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const askQuestion = async (event) => {
    event?.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isLoading) return;

    setQuestion('');
    setError('');
    setIsLoading(true);

    try {
      const response = await apiRequest('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ question: trimmedQuestion }),
      });
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-answer`, question: trimmedQuestion, ...response.data },
      ]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 md:bottom-7 md:right-7">
      {isOpen ? (
        <section
          aria-label="HimShakti AI assistant"
          className="mb-4 flex h-[min(620px,calc(100vh-110px))] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-[28px] border border-white/70 bg-[#fffdf8] shadow-2xl"
        >
          <header className="flex items-center justify-between bg-primary px-5 py-4 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-white/70">HimShakti AI</p>
              <h2 className="mt-1 text-lg font-semibold">Product Assistant</h2>
              <p className="text-xs text-white/75">English + हिंदी</p>
            </div>
            <button
              aria-label="Close assistant"
              className="rounded-full p-2 transition hover:bg-white/15"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              <FiX className="text-xl" />
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto bg-mist/45 p-4">
            {messages.map((message) => (
              <div key={message.id} className="space-y-2">
                {message.question ? (
                  <div className="ml-8 rounded-2xl rounded-br-md bg-accent px-4 py-3 text-sm text-white">
                    {message.question}
                  </div>
                ) : null}
                <div className="mr-3 rounded-2xl rounded-bl-md border border-primary/8 bg-white px-4 py-3 text-sm leading-6 text-ink/80 shadow-sm">
                  <p>{message.answerEnglish}</p>
                  <div className="my-3 border-t border-primary/10" />
                  <p lang="hi">{message.answerHindi}</p>
                </div>
              </div>
            ))}
            {isLoading ? (
              <div className="mr-16 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-ink/60 shadow-sm">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
                Thinking… / सोच रहा हूँ…
              </div>
            ) : null}
            {error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700" role="alert">
                {error}
              </div>
            ) : null}
          </div>

          <form className="border-t border-primary/10 bg-white p-3" onSubmit={askQuestion}>
            <div className="flex items-end gap-2 rounded-2xl border border-primary/15 bg-mist px-3 py-2 focus-within:border-primary/35">
              <textarea
                aria-label="Ask HimShakti assistant"
                className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none placeholder:text-ink/45"
                disabled={isLoading}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    askQuestion(event);
                  }
                }}
                placeholder="Ask about cookies… / पूछें…"
                value={question}
              />
              <button
                aria-label="Send question"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!question.trim() || isLoading}
                type="submit"
              >
                <FiSend />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-ink/50">AI answers are based on the HimShakti catalog.</p>
          </form>
        </section>
      ) : null}

      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close HimShakti AI assistant' : 'Open HimShakti AI assistant'}
        className="ml-auto flex items-center gap-3 rounded-full bg-accent px-5 py-4 text-sm font-semibold text-white shadow-xl shadow-accent/25 transition hover:-translate-y-1"
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        {isOpen ? <FiX className="text-xl" /> : <FiMessageCircle className="text-xl" />}
        <span className="hidden sm:inline">{isOpen ? 'Close' : 'Ask HimShakti AI'}</span>
      </button>
    </div>
  );
}
