import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { trackConciergeEvent } from '../services/analyticsService';
import { apiRequest } from '../services/apiClient';
import type { ChatMessage, RecommendationChatResponse } from '../types/catalog';
import { useAuth } from './useAuth';

interface RecommendationChatContextValue {
  isOpen: boolean;
  openChat: (initialPrompt?: string) => void;
  closeChat: () => void;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  resetChat: () => void;
}

const RecommendationChatContext = createContext<RecommendationChatContextValue | null>(null);

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Tell me what kind of mood, pacing, or story you are in the mood for tonight, and I will curate movies or TV series from the Cineva catalog.',
  followUpSuggestions: [
    'Gripping late-night thriller',
    'Slow-burn K-Drama mystery',
    'Warm family comedy with music',
    'Upcoming sci-fi epics',
  ],
};

export function RecommendationChatProvider({ children }: { children: ReactNode }) {
  const { preferredLanguage } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isLoading) return;

      const userMsg: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        text,
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setIsLoading(true);
      setError(null);

      // Exclude static welcome prompt if it was the only initial message, or keep valid turns
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-14)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      try {
        const res = await apiRequest<RecommendationChatResponse>('/api/recommendations/chat', {
          method: 'POST',
          body: JSON.stringify({
            messages: apiMessages,
            preferredLanguage,
          }),
        });

        const modelMsg: ChatMessage = {
          id: `model_${Date.now()}`,
          role: 'model',
          text: res.reply,
          recommendations: res.recommendations,
          followUpSuggestions: res.followUpSuggestions,
        };
        setMessages((prev) => [...prev, modelMsg]);
        trackConciergeEvent({
          action: 'prompt_sent',
          recommendationsCount: res.recommendations.length,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch recommendations right now. Please try again.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages, preferredLanguage]
  );

  const openChat = useCallback(
    (initialPrompt?: string) => {
      setIsOpen(true);
      trackConciergeEvent({ action: 'open' });
      if (initialPrompt && initialPrompt.trim()) {
        void sendMessage(initialPrompt);
      }
    },
    [sendMessage]
  );

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const resetChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
  }, []);

  return (
    <RecommendationChatContext.Provider
      value={{
        isOpen,
        openChat,
        closeChat,
        messages,
        isLoading,
        error,
        sendMessage,
        resetChat,
      }}
    >
      {children}
    </RecommendationChatContext.Provider>
  );
}

export function useRecommendationChat(): RecommendationChatContextValue {
  const ctx = useContext(RecommendationChatContext);
  if (!ctx) {
    throw new Error('useRecommendationChat must be used inside RecommendationChatProvider');
  }
  return ctx;
}
