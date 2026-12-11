import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { updatePageMeta } from '../utils/seo';

export function LoginPage() {
  const { user, signInWithGoogle, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    updatePageMeta({
      title: 'Sign In – Cineva',
      description: 'Sign in with Google to save titles to your Cineva watchlist and manage preferences.',
      canonicalPath: '/login',
      robots: 'noindex, nofollow',
    });
  }, []);

  useEffect(() => {
    if (user) {
      navigate('/profile', { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate('/my-list');
    } catch {
      // Handled by context authError
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="rounded-[14px] bg-[#111319] border border-[#292D37] p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Sign in to Cineva</h1>
          <p className="mt-2 text-sm text-[#A4A8B5] leading-relaxed">
            Use your Google account to create a personal watchlist, set regional language defaults,
            and sync across devices. Guests can continue browsing without an account.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-[8px] bg-red-500/10 border border-red-500/30 text-xs text-red-300"
          >
            {authError}
          </div>
        )}

        <div className="space-y-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={submitting}
            onClick={() => void handleLogin()}
          >
            {submitting ? 'Signing in...' : 'Continue with Google'}
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => navigate('/')}
          >
            Browse as guest
          </Button>
        </div>
      </div>
    </div>
  );
}
