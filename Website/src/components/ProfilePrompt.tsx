import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Logo } from '@/components/Logo';
import { Link } from '@/components/Link';
import { ProfileForm } from '@/components/ProfileForm';
import { deleteAccount, signOut, type Profile } from '@/content/account';
import './SignInDialog.css';
import './AccountView.css';

/**
 * "Finish setting up your account": name, batch, college and semester, needed before carrying on signed
 * in (see ProfileGate.tsx). There's no ✕ and Esc does nothing; the ways out are saving, signing out or
 * deleting the account. Saving completes the profile, which closes it.
 */
export function ProfilePrompt({ profile }: { profile: Profile }) {
  const card = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // The page behind can't be used or scrolled meanwhile (this window is drawn outside #root).
    const root = document.getElementById('root');
    root?.setAttribute('inert', '');
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    card.current?.focus();
    return () => {
      root?.removeAttribute('inert');
      document.body.style.overflow = overflow;
    };
  }, []);

  const leave = async (action: () => Promise<void>, failed: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch {
      setError(failed);
      setBusy(false);
    }
  };

  return createPortal(
    <div className="signin-backdrop">
      <div className="signin-card profile-prompt" role="dialog" aria-modal="true" aria-label="Finish setting up your account" tabIndex={-1} ref={card}>
        <div className="signin-logo"><Logo /></div>
        <ProfileForm profile={profile} setup />
        {error && <p className="signin-error" role="alert">{error}</p>}
        <p className="signin-note">
          Not now? <button type="button" disabled={busy} onClick={() => void leave(signOut, 'Couldn’t sign out. Please try again.')}>Sign out</button> or{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() => window.confirm('Delete your BECE Vault account? This can’t be undone.') && void leave(deleteAccount, 'Couldn’t delete your account. Please try again.')}
          >
            delete this account
          </button>. <Link to="/privacy">Privacy policy</Link>
        </p>
      </div>
    </div>,
    document.body,
  );
}
