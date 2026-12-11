import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { RecommendationChatDrawer } from '../components/movies/RecommendationChatDrawer';
import { LoginModal } from '../components/user/LoginModal';
import { FirebaseAuthProvider } from '../hooks/useAuth';
import { RecommendationChatProvider } from '../hooks/useRecommendationChat';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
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
              </RecommendationChatProvider>
            </BrowserRouter>
          </FirebaseAuthProvider>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
