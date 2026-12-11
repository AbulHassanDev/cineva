import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Film, RotateCcw, Send, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useRecommendationChat } from '../../hooks/useRecommendationChat';
import { trackConciergeEvent } from '../../services/analyticsService';
import { formatLanguageLabel, getDetailPath } from '../../utils/media';
import { ArtworkImage } from '../common/ArtworkImage';
import { Button } from '../common/Button';
import { WatchlistButton } from '../user/WatchlistButton';

export function RecommendationChatDrawer() {
  const { isOpen, closeChat, messages, isLoading, error, sendMessage, resetChat } =
    useRecommendationChat();
  const [input, setInput] = useState('');
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeChat();
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, closeChat]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput('');
    void sendMessage(text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concierge-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={closeChat}
    >
      <div
        className="w-full max-w-lg h-full bg-[#111319] border-l border-[#292D37] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#292D37] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="concierge-title" className="text-lg font-semibold text-white truncate">
              Mood Concierge
            </h2>
            <p className="text-xs text-[#A4A8B5] truncate">
              Conversational movie and TV recommendations
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={resetChat}
              aria-label="Reset conversation"
              title="Reset conversation"
              className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#A4A8B5] hover:text-white hover:bg-[#191C24] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close Mood Concierge"
              className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#A4A8B5] hover:text-white hover:bg-[#191C24] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-3 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-[12px] px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#FF5A36] text-white'
                    : 'bg-[#191C24] border border-[#292D37] text-white'
                }`}
              >
                {msg.text}
              </div>

              {/* Curated Title Cards */}
              {msg.recommendations && msg.recommendations.length > 0 && (
                <div className="w-full space-y-2.5">
                  {msg.recommendations.map((rec, idx) => {
                    const matched = rec.matchedTitle;
                    const targetHref = matched
                      ? getDetailPath(matched.id, matched.type)
                      : `/search?q=${encodeURIComponent(rec.title)}`;

                    return (
                      <div
                        key={`${msg.id}_rec_${idx}`}
                        className="rounded-[12px] bg-[#191C24] border border-[#292D37] p-3 flex items-start gap-3.5"
                      >
                        <Link
                          to={targetHref}
                          onClick={() => {
                            trackConciergeEvent({ action: 'recommendation_click' });
                            closeChat();
                          }}
                          className="w-16 aspect-[2/3] rounded-[8px] overflow-hidden bg-[#111319] border border-[#292D37] shrink-0"
                        >
                          {matched ? (
                            <ArtworkImage
                              src={matched.posterPath}
                              fallbackId={matched.id}
                              kind="poster"
                              alt={`${matched.title} poster`}
                              titleText={matched.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#A4A8B5]">
                              <Film className="w-5 h-5 text-[#FF5A36]" aria-hidden="true" />
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={targetHref}
                              onClick={() => {
                                trackConciergeEvent({ action: 'recommendation_click' });
                                closeChat();
                              }}
                              className="text-sm font-semibold text-white hover:text-[#FF5A36] transition-colors inline-flex items-center gap-1 min-w-0"
                            >
                              <span className="truncate">{rec.title}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                            {matched && (
                              <div className="shrink-0">
                                <WatchlistButton title={matched} variant="icon" />
                              </div>
                            )}
                          </div>

                          <p className="text-xs text-[#A4A8B5] tabular-nums">
                            {rec.type === 'tv' ? 'TV Series' : 'Movie'} · {rec.year}
                            {matched && typeof matched.rating === 'number' && matched.rating > 0 && (
                              <>
                                {' · '}
                                <span className="inline-flex items-center gap-0.5 text-white">
                                  <Star
                                    className="w-3 h-3 text-[#FF5A36] fill-[#FF5A36]"
                                    aria-hidden="true"
                                  />
                                  {matched.rating.toFixed(1)}
                                </span>
                              </>
                            )}
                            {matched && ` · ${formatLanguageLabel(matched.originalLanguage)}`}
                          </p>

                          <p className="text-xs text-[#A4A8B5] leading-relaxed">{rec.reason}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Clickable Follow-up Prompts */}
              {msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {msg.followUpSuggestions.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessage(prompt)}
                      className="px-3 py-1.5 rounded-[8px] bg-[#191C24] border border-[#292D37] text-xs font-medium text-[#A4A8B5] hover:text-white hover:border-[#FF5A36] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start">
              <div className="rounded-[12px] bg-[#191C24] border border-[#292D37] px-4 py-3 text-sm text-[#A4A8B5]">
                Finding matching titles...
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-[10px] bg-red-500/10 border border-red-500/30 p-3.5 text-xs text-red-300 space-y-2"
            >
              <p>{error}</p>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[#292D37] bg-[#08090D] flex items-center gap-2.5 shrink-0"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={600}
            placeholder="Describe a mood, genre, or vibe..."
            aria-label="Describe a mood, genre, or vibe for recommendations"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[10px] bg-[#111319] border border-[#292D37] text-sm text-white placeholder-[#A4A8B5] focus:border-[#FF5A36] focus:outline-none"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isLoading || !input.trim()}
            aria-label="Send recommendation request"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
