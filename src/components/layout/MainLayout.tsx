import { MessageSquare } from 'lucide-react';
import type { ReactNode } from 'react';
import { useRecommendationChat } from '../../hooks/useRecommendationChat';
import { Footer } from './Footer';
import { MobileNavigation } from './MobileNavigation';
import { Navbar } from './Navbar';

export function MainLayout({ children }: { children: ReactNode }) {
  const { openChat } = useRecommendationChat();

  return (
    <div className="min-h-screen flex flex-col bg-[#08090D] text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[8px] focus:bg-[#FF5A36] focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1 w-full">
        {children}
      </main>
      <Footer />
      <MobileNavigation />

      {/* Desktop persistent launcher for Mood Concierge (kept off mobile to respect 15% sticky cap) */}
      <button
        type="button"
        onClick={() => openChat()}
        aria-label="Open Mood Concierge recommendation assistant"
        className="hidden md:inline-flex fixed bottom-6 right-6 z-40 items-center gap-2 px-4 py-3 rounded-[12px] bg-[#FF5A36] hover:bg-[#e84b28] text-white text-sm font-medium shadow-xl shadow-black/40 transition-colors cursor-pointer"
      >
        <MessageSquare className="w-4 h-4" aria-hidden="true" />
        <span>Mood Concierge</span>
      </button>
    </div>
  );
}
