import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Analytics } from '@vercel/analytics/react';
import { MotionConfig } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { RecommendationChatDrawer } from '../components/movies/RecommendationChatDrawer';
import { LoginModal } from '../components/user/LoginModal';
import { FirebaseAuthProvider } from '../hooks/useAuth';
import { RecommendationChatProvider } from '../hooks/useRecommendationChat';
import { initWebVitals, isAnalyticsEnabled } from '../services/analyticsService';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  const analyticsActive = isAnalyticsEnabled();

  useEffect(() => {
    initWebVitals();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <FirebaseAuthProvider>
            <BrowserRouter>
              <RecommendationChatProvider>
                {children}
                <LoginModal />
                <RecommendationChatDrawer />
                {analyticsActive && (
                  <Analytics
                    debug={false}
                    beforeSend={(event) => {
                      if (!isAnalyticsEnabled()) return null;
                      try {
                        const url = new URL(event.url, window.location.origin);
                        url.search = '';
                        return { ...event, url: url.toString() };
                      } catch {
                        return event;
                      }
                    }}
                  />
                )}
              </RecommendationChatProvider>
            </BrowserRouter>
          </FirebaseAuthProvider>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
