import { useState, type FormEvent } from 'react';
import { Check, Save } from 'lucide-react';
import { BATCHES, COLLEGES, saveProfile, type CollegeKey, type Profile } from '@/content/account';
import { semesters } from '@/content/notes';

const COURSE_SEMESTERS = semesters.filter((s) => /^\d+$/.test(s.id));

/**
 * Name, batch, college and semester, all required: on /account ("Edit profile"), and as the first step
 * of a new account (`setup`, see ProfilePrompt.tsx).
 */
export function ProfileForm({ profile, onDone, setup = false }: { profile: Profile; onDone?: () => void; setup?: boolean }) {
  const [name, setName] = useState(profile.name);
  const [batch, setBatch] = useState(profile.batch ? String(profile.batch) : '');
  const [semester, setSemester] = useState(profile.semester ?? '');
  const [college, setCollege] = useState<string>(profile.college ?? '');
  const [collegeOther, setCollegeOther] = useState(profile.collegeOther ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    // The browser's "required" accepts spaces alone.
    if (!name.trim() || (college === 'other' && !collegeOther.trim())) {
      setError(name.trim() ? 'Please type your college’s name.' : 'Please type your name.');
      return;
    }
    setSaving(true);
    setSaved(false);
    try {
      await saveProfile({ name, batch: batch ? Number(batch) : null, college: (college || null) as CollegeKey | null, collegeOther, semester: semester || null });
      setSaved(true);
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="acc-panel account-profile" onSubmit={(e) => void submit(e)} onChange={() => setSaved(false)}>
      <h3>{setup ? 'One last step: your details' : 'Your profile'}</h3>
      {setup && <p>Fill these in to finish your account. They set your curriculum and your home page. Only you can see them; we count batches, colleges and semesters, never names.</p>}
      <label className="account-field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" required />
      </label>
      <div className="account-field-row">
        <label className="account-field account-field-batch">
          <span>Batch (year you joined)</span>
          <select value={batch} onChange={(e) => setBatch(e.target.value)} required>
            <option value="">Choose…</option>
            {BATCHES.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="account-field">
          <span>College</span>
          <select value={college} onChange={(e) => setCollege(e.target.value)} required>
            <option value="">Choose…</option>
            {COLLEGES.map((c) => <option key={c.key} value={c.key}>{c.place ? `${c.name} · ${c.place}` : c.name}</option>)}
          </select>
        </label>
      </div>
      <label className="account-field">
        <span>Current semester <small>(the home page shows its subjects)</small></span>
        <select value={semester} onChange={(e) => setSemester(e.target.value)} required>
          <option value="">Choose…</option>
          {COURSE_SEMESTERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          <option value="done">Graduated</option>
        </select>
      </label>
      {college === 'other' && (
        <label className="account-field">
          <span>Your college’s name</span>
          <input value={collegeOther} onChange={(e) => setCollegeOther(e.target.value)} maxLength={100} placeholder="e.g. Your college, City" required />
        </label>
      )}
      <div className="account-actions">
        <button type="submit" className="account-google" disabled={saving}>
          {saved ? <Check size={16} /> : <Save size={16} />} {saving ? 'Saving…' : saved ? 'Saved' : setup ? 'Save and continue' : 'Save profile'}
        </button>
        {onDone && <button type="button" className="account-secondary" onClick={onDone}>Cancel</button>}
      </div>
      {error && <p className="account-error" role="alert">{error}</p>}
    </form>
  );
}
