import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { MobileNavigation } from './MobileNavigation';
import { Navbar } from './Navbar';

export function MainLayout({ children }: { children: ReactNode }) {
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
    </div>
  );
}
