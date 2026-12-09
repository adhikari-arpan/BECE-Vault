import { useEffect, useState, type FormEvent } from 'react';
import { Check, Send, VenetianMask } from 'lucide-react';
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
  // Signed in: "Sent by" shows their name, also when the account finishes loading after this opened.
  const accountName = profile?.name || user?.name || '';
  useEffect(() => {
    if (accountName) setName((n) => n || accountName);
  }, [accountName]);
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
    <form className="chiya-note" onSubmit={(e) => void submit(e)} aria-label="Leave a note for the BECE Vault team">
      {/* Reads like a short letter: who it's to, the message, then who it's from. */}
      <p className="chiya-note-to">To the <strong>BECE Vault</strong> team, with <strong>{cups} {cups === 1 ? 'cup' : 'cups'} of chiya</strong></p>
      <textarea
        id="chiya-note-message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Write a little note… what helped, a hello, or what we should add next."
        aria-label="Your note"
      />
      <div className="chiya-note-foot">
        <span className="chiya-note-from">
          <span className="chiya-note-from-label">Sent by</span>
          {anonymous
            ? <span className="chiya-note-anon-name">Anonymous</span>
            : <input className="chiya-note-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="your name" autoComplete="name" aria-label="Your name" />}
          <button type="button" className={`chiya-note-anon ${anonymous ? 'is-on' : ''}`} aria-pressed={anonymous} onClick={() => setAnonymous((a) => !a)} title="Send without your name">
            <VenetianMask size={13} /> Anonymous
          </button>
        </span>
        <button type="submit" className="chiya-note-send" disabled={!message.trim() || state === 'sending'} aria-label="Send note" title="Send note">
          {state === 'sending' ? 'Sending…' : <><Send size={15} /> Send</>}
        </button>
      </div>
      <input className="chiya-note-trap" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} aria-hidden="true" name="_gotcha" />
      {state === 'error' && <p className="chiya-note-error" role="alert">Couldn’t send your note. Please try again.</p>}
    </form>
  );
}
