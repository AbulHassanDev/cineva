import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';

export function LoginModal() {
  const { loginModalOpen, closeLoginModal, signInWithGoogle, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loginModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLoginModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loginModalOpen, closeLoginModal]);

  if (!loginModalOpen) return null;

  const handleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      // Error surfaced via authError state
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={closeLoginModal}
    >
      <div
        className="w-full max-w-md rounded-[14px] bg-[#111319] border border-[#292D37] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="login-modal-title" className="text-xl font-semibold text-white">
              Sign in to Cineva
            </h2>
            <p className="mt-1.5 text-sm text-[#A4A8B5]">
              Save movies and series to your personal watchlist and sync preferences across sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={closeLoginModal}
            aria-label="Close sign in dialog"
            className="p-2 rounded-[8px] text-[#A4A8B5] hover:text-white hover:bg-[#191C24] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-[8px] bg-red-500/10 border border-red-500/30 text-xs text-red-300"
          >
            {authError}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={submitting}
            onClick={() => void handleSignIn()}
          >
            {submitting ? 'Connecting to Google...' : 'Continue with Google'}
          </Button>
          <Button variant="ghost" size="md" className="w-full" onClick={closeLoginModal}>
            Continue browsing as guest
          </Button>
        </div>
      </div>
    </div>
  );
}
