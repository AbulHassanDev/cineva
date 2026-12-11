import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { AboutPage } from '../pages/AboutPage';
import { AdminPage } from '../pages/AdminPage';
import { CategoryPage } from '../pages/CategoryPage';
import { DetailsPage } from '../pages/DetailsPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { MoviesPage } from '../pages/MoviesPage';
import { MyListPage } from '../pages/MyListPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SearchPage } from '../pages/SearchPage';
import { SeriesPage } from '../pages/SeriesPage';
import { TermsPage } from '../pages/TermsPage';
import { WatchPage } from '../pages/WatchPage';

export function AppRouter() {
  return (
    <MainLayout>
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
    </MainLayout>
  );
}
