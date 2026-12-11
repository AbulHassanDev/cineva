import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { updatePageMeta } from '../utils/seo';

export function NotFoundPage() {
  useEffect(() => {
    updatePageMeta({
      title: 'Page Not Found – Cineva',
      description: 'The requested page could not be found on Cineva.',
      robots: 'noindex, nofollow',
    });
  }, []);

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="font-mono text-sm text-[#FF5A36]">404</p>
      <h1 className="text-3xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-[#A4A8B5]">
        The movie, series, or collection route you requested does not exist or has been moved.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link to="/">
          <Button variant="primary" size="md">
            Back to Home
          </Button>
        </Link>
        <Link to="/search">
          <Button variant="secondary" size="md">
            Search Catalog
          </Button>
        </Link>
      </div>
    </div>
  );
}
