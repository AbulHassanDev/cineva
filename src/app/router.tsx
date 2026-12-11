import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { MainLayout } from '../components/layout/MainLayout';
import { HomePage } from '../pages/HomePage';
import { trackPageView } from '../services/analyticsService';

const SearchPage = lazy(() =>
  import('../pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const MoviesPage = lazy(() =>
  import('../pages/MoviesPage').then((m) => ({ default: m.MoviesPage }))
);
const SeriesPage = lazy(() =>
  import('../pages/SeriesPage').then((m) => ({ default: m.SeriesPage }))
);
const CategoryPage = lazy(() =>
  import('../pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const DetailsPage = lazy(() =>
  import('../pages/DetailsPage').then((m) => ({ default: m.DetailsPage }))
);
const WatchPage = lazy(() =>
  import('../pages/WatchPage').then((m) => ({ default: m.WatchPage }))
);
const MyListPage = lazy(() =>
  import('../pages/MyListPage').then((m) => ({ default: m.MyListPage }))
);
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AdminPage = lazy(() =>
  import('../pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AboutPage = lazy(() =>
  import('../pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const PrivacyPage = lazy(() =>
  import('../pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('../pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
      <CardGridSkeleton count={6} />
    </div>
  );
}

function RouteAnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  return null;
}

export function AppRouter() {
  return (
    <MainLayout>
      <RouteAnalyticsTracker />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/movies" element={<MoviesPage />} />
          <Route path="/tv-shows" element={<SeriesPage />} />
          <Route path="/category/:slug" element={<CategoryPage />} />
          <Route path="/title/:id" element={<DetailsPage />} />
          <Route path="/series/:id" element={<DetailsPage />} />
          <Route path="/watch/:id" element={<WatchPage />} />
          <Route path="/my-list" element={<MyListPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </MainLayout>
  );
}
