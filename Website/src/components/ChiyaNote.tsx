import { useState, type FormEvent } from 'react';
import { Check, Send, UserRound, VenetianMask } from 'lucide-react';
import { useAccount } from '@/content/account';

/** Formspree form that emails notes from the tip jar to the BECE Vault team. */
const FORMSPREE_URL = 'https://formspree.io/f/xvkrzglv';

/**
 * "Leave a note for the BECE Vault team": shown after someone sends chiya. The note can carry
 * their name or stay anonymous; it's sent with the amount and payment method they picked.
 */
export function ChiyaNote({ cups, amount, method }: { cups: number; amount: string; method: string }) {
  const { profile, user } = useAccount();
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState(() => profile?.name || user?.name || '');
  const [trap, setTrap] = useState(''); // filled only by bots
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setState('sending');
    try {
      const res = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `Chiya note for BECE Vault: ${cups} ${cups === 1 ? 'cup' : 'cups'} of chiya`,
          name: anonymous || !name.trim() ? 'Anonymous' : name.trim().slice(0, 80),
          message: message.trim().slice(0, 2000),
          cups: `${cups} ${cups === 1 ? 'cup' : 'cups'} of chiya`,
          amount,
          paid_with: method,
          _gotcha: trap,
        }),
      });
      setState(res.ok ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'sent') {
    return (
      <p className="chiya-note-sent" role="status">
        <Check size={16} /> Your note reached the BECE Vault team. Thank you{!anonymous && name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}!
      </p>
    );
  }

  return (
    <form className="chiya-note" onSubmit={(e) => void submit(e)}>
      <label className="chiya-note-label" htmlFor="chiya-note-message">Leave a note for the BECE Vault team <small>(optional)</small></label>
      <p className="chiya-note-amount">Sent with your <strong>{cups} {cups === 1 ? 'cup' : 'cups'} of chiya ☕</strong> <small>({amount} via {method})</small></p>
      <textarea
        id="chiya-note-message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Say hi, tell us what helped, or suggest what to add next…"
      />
      <div className="chiya-note-who" role="radiogroup" aria-label="How to sign your note">
        <button type="button" role="radio" aria-checked={!anonymous} className={!anonymous ? 'is-on' : ''} onClick={() => setAnonymous(false)}>
          <UserRound size={14} /> Show my name
        </button>
        <button type="button" role="radio" aria-checked={anonymous} className={anonymous ? 'is-on' : ''} onClick={() => setAnonymous(true)}>
          <VenetianMask size={14} /> Stay anonymous
        </button>
      </div>
      {!anonymous && (
        <input className="chiya-note-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Your name" autoComplete="name" aria-label="Your name" />
      )}
      <input className="chiya-note-trap" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} aria-hidden="true" name="_gotcha" />
      <button type="submit" className="tip-secondary chiya-note-send" disabled={!message.trim() || state === 'sending'}>
        <Send size={15} /> {state === 'sending' ? 'Sending…' : 'Send note'}
      </button>
      {state === 'error' && <p className="chiya-note-error" role="alert">Couldn’t send your note. Please try again.</p>}
    </form>
  );
}
