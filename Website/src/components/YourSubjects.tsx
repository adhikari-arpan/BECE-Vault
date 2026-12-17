import { ArrowRight, BookOpen, FileQuestion, FileText, LockKeyhole, Star, Trash2 } from 'lucide-react';
import { Link } from '@/components/Link';
import { clearRecent, isFavorite, toggleFavorite, useAccount, type Profile } from '@/content/account';
import { semesters2025 } from '@/content/curriculum2025';
import { favoriteSubjects } from '@/content/favorites';
import { markedFiles, type IndexedFile } from '@/content/fileIndex';
import { normalizeName, pastQuestionsPath, pastSubjectPath, plural, semesterPath, semesters, subjectPath, type Semester, type Subject } from '@/content/notes';
import { pastQuestionSubjects } from '@/content/pastQuestions';
import { subjectAbbreviation } from '@/content/seo';
import { useStructure, type Structure } from '@/content/structure';

/** A subject with the semester its page is under (in the 2025 order that can be another semester). */
interface Entry { subject: Subject; semester: Semester }

/** The semester's subjects in the student's curriculum order; `elective` when it also has an elective slot. */
function subjectsOf(semester: Semester, structure: Structure): { entries: Entry[]; elective: boolean } {
  if (structure === 'pre2025') {
    const courses = semester.subjects.filter((s) => s.kind === 'course');
    return { entries: courses.filter((s) => !s.electiveSlot).map((subject) => ({ subject, semester })), elective: courses.some((s) => s.electiveSlot) };
  }
  const courses = semesters2025.find((s) => String(s.id) === semester.id)?.courses ?? [];
  return {
    entries: courses.flatMap((c) => (c.subject && c.noteSemester && !c.subject.electiveSlot ? [{ subject: c.subject, semester: c.noteSemester }] : [])),
    elective: courses.some((c) => /^ELEC\b/.test(c.code)),
  };
}

/** "EPP", "DBMS"…: the short name students use, else the initials. */
const initials = (name: string) => name.split(/[\s-]+/).filter((w) => /^[A-Z0-9]/.test(w)).map((w) => (/^[IVX]+$/.test(w) ? w : w[0])).join('').slice(0, 4);

/** Home page, signed in only: the student's semester, starred subjects and recent files. Google and signed-out visitors never see it. */
export function YourSubjects() {
  const { status, profile } = useAccount();
  const structure = useStructure();
  if (status !== 'signed-in' || !profile) return null;

  const mySemester = semesters.find((s) => s.id === profile.semester);
  const { entries, elective } = mySemester ? subjectsOf(mySemester, structure) : { entries: [], elective: false };
  const inSemester = new Set(entries.map((e) => e.subject.id));
  // Starred subjects of the current semester are already among its cards.
  const starred = favoriteSubjects(profile).filter((e) => !inSemester.has(e.subject.id));
  const recent = markedFiles(profile.recent).slice(0, 3);
  const starredFiles = markedFiles(profile.starredFiles);
  const firstName = profile.name.trim().split(/\s+/)[0];
  const about = [mySemester?.label ?? (profile.semester === 'done' ? 'Graduated' : ''), profile.batch ? `Batch ${profile.batch}` : ''].filter(Boolean).join(' · ');

  return (
    <section className="yours section-wrap" aria-labelledby="yours-title">
      {/* The section's name, sitting on its dotted border. */}
      <span className="yours-name"><LockKeyhole size={14} aria-hidden="true" /> Your Vault</span>
      <div className="yours-head">
        <div>
          {about && <span className="section-kicker">{about}</span>}
          <h2 id="yours-title">Welcome back{firstName && <>, <em>{firstName}</em></>}</h2>
        </div>
        {mySemester && (
          <div className="yours-go">
            <Link to={semesterPath(mySemester)}><BookOpen size={15} /> {mySemester.label} notes</Link>
            <Link to={pastQuestionsPath(mySemester)}><FileQuestion size={15} /> {mySemester.label} past questions</Link>
          </div>
        )}
      </div>

      <div className={`yours-layout ${recent.length || starredFiles.length ? 'has-side' : ''}`}>
        <div className="yours-main">
          {mySemester && entries.length > 0 && (
            <div className="yours-block">
              <div className="yours-block-head">
                <h3>Jump into a subject</h3>
              </div>
              <div className="yours-cards">
                {entries.map((e) => <SubjectCard key={e.subject.id} {...e} profile={profile} structure={structure} />)}
                {elective && (
                  <Link to="/electives" className="yours-card yours-card-elective">
                    <span className="yours-code">EL</span>
                    <strong>Your elective</strong>
                    <span className="yours-meta">Browse all electives <ArrowRight size={13} /></span>
                  </Link>
                )}
              </div>
            </div>
          )}
          {starred.length > 0 && (
            <div className="yours-block">
              <div className="yours-block-head"><h3>Starred subjects</h3></div>
              <div className="yours-cards">
                {starred.map((e) => <SubjectCard key={e.subject.id} {...e} profile={profile} structure={structure} showSemester />)}
              </div>
            </div>
          )}
          {entries.length === 0 && starred.length === 0 && (
            <p className="yours-hint">Star the subjects you study and they’ll be waiting here. <Link to="/notes">Browse subjects</Link></p>
          )}
        </div>

        {(recent.length > 0 || starredFiles.length > 0) && (
          <aside className="yours-side">
            {recent.length > 0 && (
              <div className="yours-block">
                <div className="yours-block-head">
                  <h3>Pick up where you left off</h3>
                  <button type="button" className="yours-clear" onClick={() => void clearRecent()} aria-label="Clear recent files" title="Clear recent files"><Trash2 size={15} /></button>
                </div>
                <FileRows files={recent} />
              </div>
            )}
            {starredFiles.length > 0 && (
              <div className="yours-block">
                <div className="yours-block-head">
                  <h3>Starred files</h3>
                  {starredFiles.length > 4 && <Link to="/account">See all {starredFiles.length}</Link>}
                </div>
                <FileRows files={starredFiles.slice(0, 4)} />
              </div>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}

/** One subject: the whole card opens its notes; the star and the past papers link work on their own. */
function SubjectCard({ subject, semester, profile, structure, showSemester = false }: Entry & { profile: Profile; structure: Structure; showSemester?: boolean }) {
  const key = normalizeName(subject.name);
  // Papers are filed under the subject's own (before-2025) semester, which is the one its page is under.
  const papers = pastQuestionSubjects(semester, 'pre2025').find((p) => normalizeName(p.name) === key);
  const on = isFavorite(profile, subject.id);
  const star = on ? `Remove ${subject.name} from your starred subjects` : `Star ${subject.name}`;
  return (
    <div className="yours-card">
      <span className="yours-code" aria-hidden="true">{papers?.short ?? subjectAbbreviation(subject.name) ?? initials(subject.name)}</span>
      <button type="button" className={`yours-star ${on ? 'is-on' : ''}`} onClick={() => void toggleFavorite(subject.id)} aria-pressed={on} aria-label={star} title={star}>
        <Star size={16} fill={on ? 'currentColor' : 'none'} />
      </button>
      <Link to={subjectPath(semester, subject)} className="yours-card-link"><strong>{subject.name}</strong></Link>
      <span className="yours-meta">
        {showSemester && structure === 'pre2025' && <span>{semester.label}</span>}
        <span>{subject.files.length ? plural(subject.files.length, 'note') : 'No notes'}</span>
        {papers && papers.papers > 0 && <Link to={pastSubjectPath(papers.home, papers.name)}>{plural(papers.papers, 'past paper')}</Link>}
      </span>
    </div>
  );
}

function FileRows({ files }: { files: IndexedFile[] }) {
  return (
    <ul className="yours-files">
      {files.map((f) => (
        <li key={f.key}>
          <Link to={f.href}>
            <span className="yours-file-icon">{f.kind === 'paper' ? <FileQuestion size={16} /> : <FileText size={16} />}</span>
            <span><strong>{f.title}</strong>{/* Just the subject: the semester would push it onto a second line. */}<small>{f.where.split(' · ')[0]}</small></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
