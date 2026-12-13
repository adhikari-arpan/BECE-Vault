import { useEffect } from 'react';
import { Calculator, CheckCircle2, Clock, Cloud, GraduationCap, Star, X, type LucideIcon } from 'lucide-react';
import { openSignIn, useAccount } from '@/content/account';
import { NUDGE_TEXT, hideSignInNudge, scheduleRandomNudge, useSignInNudge, type NudgeKind } from '@/content/signInNudge';
import { useConsent } from '@/content/consent';
import { useTipJar } from '@/content/tipJar';

const ICONS: Record<NudgeKind, LucideIcon> = { progress: Cloud, subjects: Star, semester: GraduationCap, solved: CheckCircle2, cgpa: Calculator, recent: Clock };

/** A small sign-in note, bottom-left: after a few files opened, or now and then about one feature. */
export function SignInNudge() {
  const kind = useSignInNudge();
  const { status, dialogOpen } = useAccount();
  const { bannerOpen } = useConsent();
  const tip = useTipJar();

  useEffect(() => scheduleRandomNudge(), []);

  // Never on top of the cookie banner, the chiya note or the sign-in window.
  if (!kind || status !== 'signed-out' || dialogOpen || bannerOpen || tip.nudge || tip.open) return null;
  const Icon = ICONS[kind];
  const { title, text } = NUDGE_TEXT[kind];
  return (
    <div className="signin-nudge" role="status">
      <span className="signin-nudge-icon"><Icon size={18} /></span>
      <p><strong>{title}</strong>{text}</p>
      <button type="button" className="signin-nudge-cta" onClick={() => { hideSignInNudge(false); openSignIn(); }}>Sign in</button>
      <button type="button" className="signin-nudge-close" onClick={() => hideSignInNudge(true)} aria-label="Dismiss"><X size={15} /></button>
      {/* Fills over 10 s, then the note goes away (paused while hovered or focused). Not a "dismiss":
          it can come back on another day. */}
      <span key={kind} className="signin-nudge-timer" aria-hidden="true" onAnimationEnd={() => hideSignInNudge(false)} />
    </div>
  );
}
