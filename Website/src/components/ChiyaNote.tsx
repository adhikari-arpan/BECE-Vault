import { useEffect, useState } from 'react';
import { VenetianMask } from 'lucide-react';
import { useAccount } from '@/content/account';

/** Formspree form that emails notes from the tip jar to the BECE Vault team. */
const FORMSPREE_URL = 'https://formspree.io/f/xvkrzglv';

export type ChiyaNoteState = ReturnType<typeof useChiyaNote>;

/**
 * The note that goes with a chiya: written on the payment (QR) step and sent when they press
 * "Done, chiya sent!". With no message typed, a short "Sent 3 chiyas." is sent instead, so every
 * chiya reaches the team. It can carry their name or stay anonymous.
 */
export function useChiyaNote() {
  const { profile, user } = useAccount();
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState(() => profile?.name || user?.name || '');
  const [trap, setTrap] = useState(''); // filled only by bots
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // Signed in: "Sent by" shows their name, also when the account finishes loading after this opened.
  const accountName = profile?.name || user?.name || '';
  useEffect(() => {
    if (accountName) setName((n) => n || accountName);
  }, [accountName]);

  const send = async (cups: number, amount: string, method: string) => {
    const typed = message.trim();
    const chiyas = `${cups} ${cups === 1 ? 'chiya' : 'chiyas'}`;
    setStatus('sending');
    try {
      const res = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `${typed ? 'Chiya note' : 'Chiya'} for BECE Vault: ${chiyas}`,
          name: anonymous || !name.trim() ? 'Anonymous' : name.trim().slice(0, 80),
          message: typed ? typed.slice(0, 2000) : `Sent ${chiyas}.`,
          cups: `${cups} ${cups === 1 ? 'cup' : 'cups'} of chiya`,
          amount,
          paid_with: method,
          _gotcha: trap,
        }),
      });
      setStatus(res.ok ? 'sent' : 'error');
      if (res.ok) setMessage(''); // ready for the next chiya
    } catch {
      setStatus('error');
    }
  };

  return { message, setMessage, anonymous, setAnonymous, name, setName, trap, setTrap, status, typed: message.trim() !== '', send };
}

/** The note on the QR step, written like a short message: who it's to, the message, who it's from. */
export function ChiyaNoteFields({ note, cups }: { note: ChiyaNoteState; cups: number }) {
  return (
    <div className="chiya-note" aria-label="Note for the BECE Vault team">
      <p className="chiya-note-to">To the <strong>BECE Vault</strong> team, with <strong>{cups} {cups === 1 ? 'cup' : 'cups'} of chiya</strong> <small>(optional)</small></p>
      <textarea
        id="chiya-note-message"
        value={note.message}
        onChange={(e) => note.setMessage(e.target.value)}
        maxLength={2000}
        rows={2}
        placeholder="Write a little note… what helped, a hello, or what we should add next."
        aria-label="Your note"
      />
      <div className="chiya-note-foot">
        <span className="chiya-note-from">
          <span className="chiya-note-from-label">Sent by</span>
          {note.anonymous
            ? <span className="chiya-note-anon-name">Anonymous</span>
            : <input className="chiya-note-name" value={note.name} onChange={(e) => note.setName(e.target.value)} maxLength={80} placeholder="your name" autoComplete="name" aria-label="Your name" />}
          <button type="button" className={`chiya-note-anon ${note.anonymous ? 'is-on' : ''}`} aria-pressed={note.anonymous} onClick={() => note.setAnonymous(!note.anonymous)} title="Send without your name">
            <VenetianMask size={13} /> Anonymous
          </button>
        </span>
      </div>
      <input className="chiya-note-trap" tabIndex={-1} autoComplete="off" value={note.trap} onChange={(e) => note.setTrap(e.target.value)} aria-hidden="true" name="_gotcha" />
    </div>
  );
}
