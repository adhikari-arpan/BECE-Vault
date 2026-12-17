import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Calculator, CheckCircle2, Download, ExternalLink, FileUp, GraduationCap, HardDrive, Info, Loader2, Plus, RotateCcw, Trash2, TriangleAlert, X } from 'lucide-react';
import { Link } from '@/components/Link';
import { PageHero } from '@/components/PageHero';
import { CgpaUploadDialog } from '@/components/CgpaUploadDialog';
import { ElectiveInput } from '@/components/ElectiveInput';
import { electiveNames } from '@/content/notes';
import { DEANS_LIST_GPA, DISTINCTION_CGPA, GRADES, GRADING_SOURCE, MIN_CGPA, formatGpa, gradeCgpaRange, gradePoint, gradeRange, overallGrade, cgpaToPercentage } from '@/content/grades';
import { cleanEntries, computeResults, curriculumFor, emptyEntry, hasEntries, isElectiveSlot, type Entries, type SemesterEntry } from '@/content/cgpa';
import { useBatchStructure, setStructure, useStructure, type Structure } from '@/content/structure';
import {
  MODE_LABELS, cleanCustom, parseBatch, termFor, customToCurriculum, emptyCustomSemester, hasCustomData, newCustomCourse, parseCredits,
  type CgpaMode, type CustomData, type CustomSemester,
} from '@/content/cgpaCustom';
import { saveBlob } from '@/content/watermark';
import { openCookieSettings, useConsent } from '@/content/consent';
import { cgpaStore, useCgpaVersion } from '@/content/cgpaSync';
import { openSignIn, useAccount } from '@/content/account';
import './CgpaView.css';

/** Grades are kept separately per curriculum (course codes differ between orders), and for Custom. */
const storageKey = (mode: CgpaMode) => (mode === 'custom' ? 'bece-cgpa-custom-v1' : mode === '2025' ? 'bece-cgpa-2025-v1' : 'bece-cgpa-v1');
/** Whether the calculator was last on Custom (the two curriculum orders follow the site-wide switch). */
const MODE_KEY = 'bece-notes:cgpa-mode';
/** The student's batch year (e.g. 2023), shared by all modes. */
const BATCH_KEY = 'bece-notes:cgpa-batch';

function loadCustom(): CustomData {
  try {
    return cleanCustom(JSON.parse(cgpaStore.get(storageKey('custom')) ?? '{}'));
  } catch {
    return {};
  }
}

function loadEntries(structure: Structure): Entries {
  try {
    return cleanEntries(JSON.parse(cgpaStore.get(storageKey(structure)) ?? '{}'), curriculumFor(structure));
  } catch {
    return {};
  }
}

type Notice = { tone: 'ok' | 'error'; text: string };
/** A message to show after switching curriculum to load a report (the calculator remounts). */
let pendingNotice: Notice | null = null;

/**
 * The calculator follows the chosen curriculum (the site-wide switch), or Custom, where students add
 * their own subjects. Switching starts a fresh calculator with that mode's saved grades.
 */
export function CgpaView() {
  const structure = useStructure();
  const [custom, setCustom] = useState(() => cgpaStore.get(MODE_KEY) === 'custom');
  const mode: CgpaMode = custom ? 'custom' : structure;
  const choose = useCallback((next: CgpaMode) => {
    cgpaStore.set(MODE_KEY, next === 'custom' ? 'custom' : 'curriculum');
    setCustom(next === 'custom');
    if (next !== 'custom') setStructure(next);
  }, []);
  const version = useCgpaVersion();
  return <CgpaCalculator key={`${mode}-${version}`} mode={mode} onMode={choose} />;
}

/** "Before 2025 batch | 2025 batch onwards | Custom" — styled like the site's curriculum switch. */
function ModeToggle({ mode, onMode }: { mode: CgpaMode; onMode: (m: CgpaMode) => void }) {
  // A signed-in student with a batch only gets their batch's subjects and Custom.
  const batchStructure = useBatchStructure();
  const modes = (Object.keys(MODE_LABELS) as CgpaMode[]).filter((m) => !batchStructure || m === batchStructure || m === 'custom');
  return (
    <div className="structure-toggle" role="radiogroup" aria-label="Which subjects to use">
      {modes.map((m) => (
        <button key={m} role="radio" aria-checked={mode === m} onClick={() => onMode(m)}>{MODE_LABELS[m]}</button>
      ))}
    </div>
  );
}

function CgpaCalculator({ mode, onMode }: { mode: CgpaMode; onMode: (m: CgpaMode) => void }) {
  const isCustom = mode === 'custom';
  const [curriculumEntries, setEntries] = useState<Entries>(() => (isCustom ? {} : loadEntries(mode)));
  const [customData, setCustomData] = useState<CustomData>(() => (isCustom ? loadCustom() : {}));
  const derived = useMemo(() => (isCustom ? customToCurriculum(customData) : null), [isCustom, customData]);
  const sems = derived ? derived.sems : curriculumFor(mode as Structure);
  const entries = derived ? derived.entries : curriculumEntries;
  const { consent } = useConsent();

  // The "Saved" note closes on a click anywhere else or on Esc, not only on its own button.
  useEffect(() => {
    const closeOpen = (e: Event) => {
      document.querySelectorAll<HTMLDetailsElement>('details.cgpa-storage[open]').forEach((d) => {
        if (e instanceof KeyboardEvent ? e.key === 'Escape' : !d.contains(e.target as Node)) d.open = false;
      });
    };
    document.addEventListener('pointerdown', closeOpen);
    document.addEventListener('keydown', closeOpen);
    return () => {
      document.removeEventListener('pointerdown', closeOpen);
      document.removeEventListener('keydown', closeOpen);
    };
  }, []);
  const { status: accountStatus, profile } = useAccount();
  const [batchText, setBatchText] = useState(() => cgpaStore.get(BATCH_KEY) ?? '');
  // Signed in: the batch comes from the profile (set on /account); otherwise from this browser or a loaded report.
  const batch = (accountStatus === 'signed-in' ? profile?.batch : null) ?? parseBatch(batchText);
  useEffect(() => {
    cgpaStore.set(BATCH_KEY, batchText);
  }, [batchText]);

  // Remembered on this device (with cookie consent) so students can come back each semester;
  // without consent the grades last for this visit only.
  useEffect(() => {
    cgpaStore.set(storageKey(mode), JSON.stringify(isCustom ? customData : curriculumEntries));
  }, [curriculumEntries, customData, isCustom, mode]);

  const update = (id: number, change: (entry: SemesterEntry) => SemesterEntry) =>
    setEntries((prev) => ({ ...prev, [id]: change(prev[id] ?? emptyEntry()) }));
  /** Custom mode: change one semester's subjects / typed SGPA. */
  const patchCustom = (id: number, change: (sem: CustomSemester) => CustomSemester) =>
    setCustomData((prev) => ({ ...prev, [id]: change(prev[id] ?? emptyCustomSemester()) }));
  const setSgpa = (id: number, sgpa: string) => (isCustom ? patchCustom(id, (s) => ({ ...s, sgpa })) : update(id, (en) => ({ ...en, sgpa })));

  const { results, counted, cgpa, earned, programCredits, failed, best } = useMemo(() => computeResults(entries, sems), [entries, sems]);

  // PDF report: download what's entered, or upload an earlier report to carry on from it.
  const [busy, setBusy] = useState<'download' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(() => {
    const n = pendingNotice;
    pendingNotice = null;
    return n;
  });
  const [uploadOpen, setUploadOpen] = useState(false);
  const closeUpload = useCallback(() => setUploadOpen(false), []);

  const downloadReport = async () => {
    setBusy('download');
    setNotice(null);
    try {
      const { createReport, reportFileName } = await import('@/content/cgpaReport');
      saveBlob(new Blob([(await createReport(entries, mode, customData, batch)) as BlobPart], { type: 'application/pdf' }), reportFileName());
    } catch {
      setNotice({ tone: 'error', text: 'Couldn’t create the PDF. Please try again.' });
    } finally {
      setBusy(null);
    }
  };

  const loadReport = ({ entries: loaded, generated, structure: reportStructure, custom: loadedCustom, semesters, batch: loadedBatch }: { entries: Entries; generated: Date | null; structure: CgpaMode; custom?: CustomData; semesters: number; batch: number | null }) => {
    setUploadOpen(false);
    if (loadedBatch) {
      setBatchText(String(loadedBatch));
      cgpaStore.set(BATCH_KEY, String(loadedBatch));
    }
    const loadedNotice: Notice = {
      tone: 'ok',
      text: `Loaded ${semesters} ${semesters === 1 ? 'semester' : 'semesters'}${generated ? ` from your report of ${generated.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}. Fill in the rest to see your full CGPA.`,
    };
    if (reportStructure !== mode) {
      // A report made for another mode: save its grades there and switch to it.
      cgpaStore.set(storageKey(reportStructure), JSON.stringify(reportStructure === 'custom' ? loadedCustom ?? {} : loaded));
      pendingNotice = loadedNotice;
      onMode(reportStructure);
      return;
    }
    if (isCustom) setCustomData(loadedCustom ?? {});
    else setEntries(loaded);
    setNotice(loadedNotice);
  };

  // The overall letter grade the CGPA works out to (e.g. 3.45 → B+), coloured by how it stands.
  const grade = cgpa === null ? null : overallGrade(cgpa);
  const standing = cgpa === null || !grade ? null
    : { tone: cgpa >= DISTINCTION_CGPA ? 'great' : cgpa >= MIN_CGPA ? 'ok' : 'low',
        icon: cgpa >= DISTINCTION_CGPA ? <Award size={15} /> : cgpa >= MIN_CGPA ? <GraduationCap size={15} /> : <TriangleAlert size={15} />,
        text: `Overall grade: ${grade.letter}` };

  const hasAnything = isCustom ? hasCustomData(customData) : hasEntries(entries);

  return (
    <>
      <section className="semester-page-header section-wrap pqi-header">
        <PageHero
          share="CGPA calculator for Pokhara University"
          title={<>CGPA <em>Calculator</em></>}
          kicker="Pokhara University · BE Computer Engineering"
          lead={`Your SGPA and CGPA on PU's grading scale, across ${sems.length} semesters and ${programCredits} credits.`}
        />
        <div className="structure-bar">
          <ModeToggle mode={mode} onMode={onMode} />
          {isCustom && <span className="structure-note-inline">Add your own subjects, credits and grades.</span>}
          {/* The report and saving controls, beside the curriculum switch. */}
          <div className="cgpa-intro-actions">
                <button className="cgpa-action cgpa-action-primary" onClick={downloadReport} disabled={!hasAnything || busy !== null} title={hasAnything ? 'Download your grades and CGPA as a PDF' : 'Enter a grade first'}>
                  {busy === 'download' ? <Loader2 size={14} className="spin" /> : <Download size={14} />} Download PDF
                </button>
                <button className="cgpa-action" onClick={() => { setNotice(null); setUploadOpen(true); }} disabled={busy !== null} title="Load a CGPA report PDF downloaded from this page">
                  <FileUp size={14} /> Upload report
                </button>
              {accountStatus === 'signed-in' ? (
                <details className="cgpa-storage">
                  <summary title="Saved to your account"><HardDrive size={13} /> Saved</summary>
                  <p>
                    You're signed in, so your grades are saved to your BECE Vault account and come back on any device where you
                    sign in. Only you can see them. <Link to="/account">Your account</Link>
                  </p>
                </details>
              ) : consent === 'accepted' ? (
                <details className="cgpa-storage">
                  <summary title="Saved in this browser"><HardDrive size={13} /> Saved here</summary>
                  <p>
                    Your grades stay here when you come back on the same device and browser. They don't carry over to other
                    browsers or devices, aren't kept in incognito windows, and are erased if you clear browsing data. Nothing is
                    sent to our servers.
                  </p>
                </details>
              ) : (
                <details className="cgpa-storage cgpa-storage-off">
                  <summary title="Not saved: cookies off"><HardDrive size={13} /> Not saved</summary>
                  <p>
                    Without cookie consent, your grades last only until you close or reload the site. Download the PDF to keep
                    them, or <button className="cgpa-inline-link" onClick={openCookieSettings}>accept cookies</button> to save
                    them in this browser.
                  </p>
                </details>
              )}
              </div>
        </div>
      </section>
      {uploadOpen && <CgpaUploadDialog onClose={closeUpload} onLoaded={loadReport} hasExisting={hasAnything} />}

      <section className="cgpa-layout section-wrap">
        <aside className="cgpa-summary">
          <div className={`cgpa-summary-card ${standing ? `cgpa-summary-${standing.tone}` : ''}`}>
            <GraduationCap className="cgpa-summary-glyph" size={190} strokeWidth={1.2} aria-hidden="true" />
            <span className="cgpa-summary-label"><Calculator size={13} /> Your CGPA</span>
            <div className="cgpa-big">
              <strong className={`cgpa-value ${cgpa === null ? 'cgpa-value-empty' : ''}`}>{formatGpa(cgpa)}</strong>
              <span className="cgpa-scale">OUT OF 4.00</span>
            </div>
            {/* Where the CGPA sits between 0 and 4, with PU's pass and distinction marks. */}
            <div className="cgpa-meter" aria-hidden="true">
              <div className="cgpa-meter-track">
                <span className="cgpa-meter-fill" style={{ width: `${((cgpa ?? 0) / 4) * 100}%` }} />
                <span className="cgpa-meter-mark" style={{ left: `${(MIN_CGPA / 4) * 100}%` }} />
                <span className="cgpa-meter-mark" style={{ left: `${(DISTINCTION_CGPA / 4) * 100}%` }} />
              </div>
              <div className="cgpa-meter-labels">
                <span style={{ left: '0%' }}>0</span>
                <span style={{ left: `${(MIN_CGPA / 4) * 100}%` }}>{MIN_CGPA.toFixed(1)} min</span>
                <span style={{ left: `${(DISTINCTION_CGPA / 4) * 100}%` }}>{DISTINCTION_CGPA.toFixed(1)} dist.</span>
              </div>
            </div>
            {standing
              ? <span className={`cgpa-standing cgpa-standing-${standing.tone}`}>{standing.icon} {standing.text}</span>
              : <span className="cgpa-standing cgpa-standing-none">Pick a grade to start</span>}
            {/* PU's official CGPA → percentage table (explained, with the scan, on the grading guide). */}
            {cgpa !== null && (
              <p className="cgpa-percent">
                {cgpaToPercentage(cgpa) !== null
                  ? <>Percentage <strong>{cgpaToPercentage(cgpa)!.toFixed(2)}%</strong></>
                  : <>Below 2.00: not in PU’s percentage table</>}
                <Link to="/pu-grading-system#cgpa-to-percentage" className="cgpa-percent-info" aria-label="How CGPA is converted to a percentage" title="How it’s converted"><Info size={12} /></Link>
              </p>
            )}

            <dl className="cgpa-stats">
              <div><dt>Credits</dt><dd>{earned}<small>/{programCredits}</small></dd></div>
              <div><dt>Semesters</dt><dd>{counted.length}<small>/{sems.length}</small></dd></div>
              <div><dt>Best SGPA</dt><dd>{formatGpa(best)}</dd></div>
            </dl>

            <ul className="cgpa-sgpa-list" aria-label="SGPA by semester">
              {sems.map((sem, i) => (
                <li key={sem.id} className={results[i].sgpa === null ? 'muted' : ''}>
                  <span>{sem.label}{termFor(batch, sem.id) && <small className="cgpa-sgpa-term"> · {termFor(batch, sem.id)}</small>}</span>
                  <strong>{formatGpa(results[i].sgpa)}</strong>
                </li>
              ))}
            </ul>

            {failed > 0 && (
              <p className="cgpa-warning"><TriangleAlert size={14} /> {failed} failed {failed === 1 ? 'subject counts' : 'subjects count'} as 0.0 until you retake {failed === 1 ? 'it' : 'them'}.</p>
            )}
            {hasAnything && (
              <button className="cgpa-reset" aria-label="Reset all" title="Reset all" onClick={() => window.confirm(isCustom ? 'Clear every subject and grade you entered?' : 'Clear every grade you entered?') && (isCustom ? setCustomData({}) : setEntries({}))}>
                <RotateCcw size={14} /> <span>Reset all</span>
              </button>
            )}
          </div>
        </aside>

        <div className="cgpa-semesters">
          {/* The batch year: sets each semester's term (Fall / Spring) and the subject order. */}
          <div className="cgpa-batch-row">
            {accountStatus === 'signed-in' && profile?.batch ? (
              <span className="cgpa-batch cgpa-batch-profile" tabIndex={0}>
                Batch <b className="cgpa-batch-value">{profile.batch}</b>
                <small className="cgpa-batch-tip" role="tooltip">To update your batch, change it in your profile.</small>
              </span>
            ) : accountStatus === 'signed-in' ? (
              <Link to="/account" className="cgpa-batch-signin">+ Add your batch in your profile</Link>
            ) : (
              <span className="cgpa-batch">
                {batch && <>Batch <b className="cgpa-batch-value">{batch}</b></>}
                <button type="button" className="cgpa-batch-signin" onClick={openSignIn} disabled={accountStatus === 'checking'}>
                  {batch ? 'Sign in to save your batch' : '+ Sign in to add your batch'}
                </button>
              </span>
            )}
            {/* How to use it, plus the report and saving controls, on the same line as the batch. */}
            <p className="cgpa-lead">
            Pick a grade for each subject, or type a semester's <strong>SGPA</strong> directly. Your CGPA updates as you go.
          </p>
          {notice && (
              <p className={`cgpa-notice cgpa-notice-${notice.tone}`} role="status">
                {notice.tone === 'ok' ? <CheckCircle2 size={14} /> : <TriangleAlert size={14} />} {notice.text}
              </p>
            )}
          </div>
          {sems.map((sem, i) => {
            const entry = entries[sem.id] ?? emptyEntry();
            const result = results[i];
            const invalid = entry.sgpa.trim() !== '' && !result.typed;
            return (
              <article key={sem.id} className="cgpa-semester">
                <header className="cgpa-semester-head">
                  <div>
                    <span className="section-kicker">{sem.year}{termFor(batch, sem.id) ? ` · ${termFor(batch, sem.id)}` : ''}</span>
                    <h3>{sem.label}</h3>
                  </div>
                  <label className={`cgpa-sgpa-box ${result.typed ? 'cgpa-sgpa-box-typed' : ''} ${invalid ? 'cgpa-sgpa-box-invalid' : ''} ${result.fromGrades === null ? 'cgpa-sgpa-box-empty' : ''}`}>
                    <span>SGPA</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={4}
                      step={0.01}
                      placeholder={result.fromGrades === null ? '0.00' : formatGpa(result.fromGrades)}
                      value={entry.sgpa}
                      onChange={(e) => setSgpa(sem.id, e.target.value)}
                      aria-label={`${sem.label} SGPA — type it directly, or leave empty to calculate from grades`}
                    />
                    <small>{invalid ? '0 – 4 only' : result.typed ? 'entered directly' : 'or type it directly'}</small>
                  </label>
                </header>

                {result.typed && (
                  <p className="cgpa-typed-note">
                    Using the SGPA you entered ({formatGpa(result.sgpa)}) over {result.totalCredits ? `all ${result.totalCredits}` : 'the semester’s'} credits.{' '}
                    <button onClick={() => setSgpa(sem.id, '')}>Use subject grades instead</button>
                  </p>
                )}
                {isCustom ? (
                  <CustomSubjects
                    semesterLabel={sem.label}
                    data={customData[sem.id] ?? emptyCustomSemester()}
                    dimmed={result.typed}
                    onChange={(change) => patchCustom(sem.id, change)}
                  />
                ) : (
                <div className={`course-table-wrap ${result.typed ? 'cgpa-table-off' : ''}`}>
                    <table className="course-table cgpa-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject</th>
                          <th className="num">Credits</th>
                          <th>Grade</th>
                          <th className="num">Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sem.courses.map((c) => {
                          const grade = entry.grades[c.code] ?? '';
                          const point = gradePoint(grade);
                          return (
                            <tr key={c.code} className={grade === 'F' ? 'cgpa-row-failed' : ''}>
                              <td className="code">{c.code}</td>
                              <td>
                                {isElectiveSlot(c.code) ? (
                                  // Suggests the electives we know, but any subject name can be typed.
                                  <ElectiveInput
                                    options={electiveNames}
                                    value={entry.electives[c.code] ?? ''}
                                    onChange={(value) => update(sem.id, (en) => ({ ...en, electives: { ...en.electives, [c.code]: value } }))}
                                    placeholder={`${c.name}: choose or type your subject`}
                                    aria-label={`Which subject you took for ${c.name}`}
                                  />
                                ) : c.name}
                              </td>
                              <td className="num">{c.credits}</td>
                              <td>
                                <select
                                  className={`cgpa-grade ${grade ? 'cgpa-grade-set' : ''}`}
                                  value={grade}
                                  onChange={(e) => update(sem.id, (en) => ({ ...en, grades: { ...en.grades, [c.code]: e.target.value } }))}
                                  aria-label={`Grade in ${c.name}`}
                                >
                                  <option value="">—</option>
                                  {GRADES.map((g) => <option key={g.letter} value={g.letter}>{g.letter} ({g.point.toFixed(1)})</option>)}
                                </select>
                              </td>
                              <td className="num">{point === undefined ? <span className="muted">—</span> : (point * c.credits).toFixed(1)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                </div>
                )}
                <footer className="cgpa-semester-foot">
                  {result.credits} of {result.totalCredits} credits graded
                </footer>
              </article>
            );
          })}

          <p className="cgpa-term-note">
            <Info size={14} />
            <span>
              Semester terms are dated by when each semester <strong>ends</strong>. A batch starts at the end of its batch
              year, so {batch ? <>batch <strong>{batch}</strong>’s Semester I is <strong>{termFor(batch, 1)}</strong> and Semester II is <strong>{termFor(batch, 2)}</strong></>
                : <>batch 2023’s Semester I is <strong>Fall 2024</strong> and Semester II is <strong>Spring 2024</strong></>}.
            </span>
          </p>

          <article className="cgpa-semester cgpa-info">
            <h3><Info size={17} /> PU grading at a glance</h3>
            <p className="cgpa-guide-link">
              Want the full rules, with worked examples? Read the <Link to="/pu-grading-system">PU grading system guide</Link>.
            </p>
            <div className="cgpa-glance">
              <table className="cgpa-scale-table">
                <thead>
                  <tr><th scope="col">CGPA / SGPA</th><th scope="col">Grade</th><th scope="col">Subject marks</th><th scope="col">Point</th></tr>
                </thead>
                <tbody>
                  {GRADES.map((g, i) => (
                    <tr key={g.letter} className={g.letter === 'F' ? 'fail' : ''}>
                      <td>{gradeCgpaRange(i)}</td>
                      <th scope="row"><span>{g.letter}</span></th>
                      <td>{i === 0 ? `${g.min} – 100%` : g.letter === 'F' ? `Below ${GRADES[i - 1].min}%` : `${gradeRange(i).replace('–', ' – ')}%`}</td>
                      <td>{g.point.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="cgpa-rules">
                <div className="cgpa-formula">
                  <h4>SGPA / CGPA</h4>
                  <p className="cgpa-formula-math">
                    <span className="cgpa-fraction">
                      <span>Sum of (credit × grade point)</span>
                      <span className="cgpa-sr-only"> divided by </span>
                      <span>Sum of credits</span>
                    </span>
                  </p>
                  <p>SGPA covers one semester, CGPA covers all of them.</p>
                </div>
                <div className="cgpa-formula">
                  <h4>Final score of a subject</h4>
                  <p className="cgpa-formula-math">
                    <span className="cgpa-term"><b>50%</b> internal</span> + <span className="cgpa-term"><b>50%</b> external</span>
                  </p>
                  <p>You need at least 45% in each to pass.</p>
                </div>
                <dl className="cgpa-facts">
                  <div><dt>Minimum CGPA</dt><dd><b>{MIN_CGPA.toFixed(2)}</b> to stay and graduate</dd></div>
                  <div><dt>Distinction</dt><dd><b>{DISTINCTION_CGPA.toFixed(2)}</b> or above</dd></div>
                  <div><dt>Dean’s List</dt><dd><b>{DEANS_LIST_GPA.toFixed(2)}</b> or above</dd></div>
                  <div><dt>Fail (F)</dt><dd>Counts as <b>0.0</b> until you retake it</dd></div>
                  <div><dt>CGPA to %</dt><dd><b>2.00</b> = 60%, <b>4.00</b> = 90% · <Link to="/pu-grading-system#cgpa-to-percentage" className="cgpa-facts-link">How it’s converted</Link></dd></div>
                </dl>
              </div>
            </div>
            <p className="cgpa-source">
              Source: <a href={GRADING_SOURCE.url} target="_blank" rel="noreferrer">{GRADING_SOURCE.title} <ExternalLink size={12} /></a>
              {' '}· retrieved {GRADING_SOURCE.retrieved}. PU sets grades by subject marks; the CGPA ranges here follow its grade points. This calculator gives an estimate; your PU transcript is final.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

/** Custom mode: one semester's own subjects — name, credits, grade — with add / remove. */
function CustomSubjects({ semesterLabel, data, dimmed, onChange }: {
  semesterLabel: string;
  data: CustomSemester;
  dimmed: boolean;
  onChange: (change: (sem: CustomSemester) => CustomSemester) => void;
}) {
  const setCourse = (id: string, patch: Partial<CustomSemester['courses'][number]>) =>
    onChange((s) => ({ ...s, courses: s.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const remove = (id: string) => onChange((s) => ({ ...s, courses: s.courses.filter((c) => c.id !== id) }));
  const add = () => onChange((s) => ({ ...s, courses: [...s.courses, newCustomCourse()] }));
  const typedWithoutSubjects = data.sgpa.trim() !== '' && data.courses.length === 0;

  return (
    <div className={`cgpa-custom ${dimmed ? 'cgpa-table-off' : ''}`}>
      {data.courses.length > 0 && (
        <div className="course-table-wrap">
          <table className="course-table cgpa-table cgpa-custom-table">
            <thead>
              <tr><th>Subject</th><th className="num">Credits</th><th>Grade</th><th className="num">Points</th><th aria-label="Remove" /></tr>
            </thead>
            <tbody>
              {data.courses.map((c, i) => {
                const credits = parseCredits(c.credits);
                const point = gradePoint(c.grade);
                return (
                  <tr key={c.id} className={c.grade === 'F' ? 'cgpa-row-failed' : ''}>
                    <td>
                      <input
                        className="cgpa-custom-name"
                        value={c.name}
                        maxLength={80}
                        placeholder={`Subject ${i + 1} name`}
                        onChange={(e) => setCourse(c.id, { name: e.target.value })}
                        aria-label={`${semesterLabel}: subject ${i + 1} name`}
                      />
                    </td>
                    <td className="num">
                      <input
                        className={`cgpa-custom-credits ${c.credits && credits === null ? 'invalid' : ''}`}
                        type="number"
                        inputMode="decimal"
                        min={0.5}
                        max={30}
                        step={0.5}
                        value={c.credits}
                        placeholder="3"
                        onChange={(e) => setCourse(c.id, { credits: e.target.value })}
                        aria-label={`${semesterLabel}: credits for subject ${i + 1}`}
                      />
                    </td>
                    <td>
                      <select
                        className={`cgpa-grade ${c.grade ? 'cgpa-grade-set' : ''}`}
                        value={c.grade}
                        onChange={(e) => setCourse(c.id, { grade: e.target.value })}
                        aria-label={`${semesterLabel}: grade for subject ${i + 1}`}
                      >
                        <option value="">—</option>
                        {GRADES.map((g) => <option key={g.letter} value={g.letter}>{g.letter} ({g.point.toFixed(1)})</option>)}
                      </select>
                    </td>
                    <td className="num">{point === undefined || credits === null ? <span className="muted">—</span> : (point * credits).toFixed(1)}</td>
                    <td className="num">
                      <button className="cgpa-custom-remove" onClick={() => remove(c.id)} aria-label={`Remove subject ${i + 1}`} title="Remove subject">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="cgpa-custom-actions">
        <button className="cgpa-custom-add" onClick={add}><Plus size={14} /> Add subject</button>
        {data.courses.length === 0 && !typedWithoutSubjects && (
          <span className="cgpa-custom-hint">No subjects yet: add them, or type this semester’s SGPA above.</span>
        )}
        {typedWithoutSubjects && (
          <label className="cgpa-custom-semcredits">
            Semester credits
            <input
              type="number"
              inputMode="decimal"
              min={1}
              max={30}
              value={data.credits}
              placeholder="18"
              onChange={(e) => onChange((s) => ({ ...s, credits: e.target.value }))}
              aria-label={`${semesterLabel}: total credits, used with the SGPA you typed`}
            />
            {!parseCredits(data.credits) && <X size={13} className="cgpa-custom-need" aria-label="Needed" />}
          </label>
        )}
      </div>
    </div>
  );
}
