/**
 * Page titles and descriptions in the words students actually search for ("DBMS notes pdf pokhara
 * university"). Plain functions with no site imports, so the app and the prerender step share them.
 */

/** The short names subjects are searched by. Compared on the lowercase subject name. */
const ABBREVIATIONS: Record<string, string> = {
  'database management system': 'DBMS',
  'operating systems': 'OS',
  'data structure & algorithm': 'DSA',
  'object oriented programming in c++': 'OOP',
  'artificial intelligence': 'AI',
  'machine learning': 'ML',
  'natural language processing': 'NLP',
  'software engineering': 'SE',
  'computer networks': 'CN',
  'computer graphics': 'CG',
  'compiler design': 'CD',
  'theory of computation': 'TOC',
  'digital signal analysis & processing': 'DSAP',
  'image processing & pattern recognition': 'IPPR',
  'simulation & modeling': 'SM',
  'computer architecture': 'COA',
  'numerical methods': 'NM',
  'microprocessor & assembly language programming': 'Microprocessor',
  'electronic devices & circuits': 'EDC',
  'basic electrical engineering': 'BEE',
  'embedded system': 'ES',
};

/** The short name a subject is searched by (DBMS, OS…), if it has one. */
export const subjectAbbreviation = (name: string): string | undefined => ABBREVIATIONS[name.toLowerCase()];

const withAbbreviation = (name: string) => {
  const short = ABBREVIATIONS[name.toLowerCase()];
  return short ? `${name} (${short})` : name;
};
const codeOf = (code: string) => (/^(ELEC|SYLLABUS|RESOURCES)\b/.test(code) ? '' : code);

/** Search results show about 60 characters of a title; longer ones are cut off with "…". */
export const TITLE_MAX = 60;
/** The first candidate that fits in TITLE_MAX characters (most complete first), else the shortest. */
export const fitTitle = (...candidates: string[]) =>
  candidates.find((t) => t.length <= TITLE_MAX) ?? candidates.reduce((a, b) => (b.length < a.length ? b : a));

const BRAND = 'BECE Vault';

export const SITE_SEO_TITLE = 'BECE Vault – Computer Engineering Notes, Pokhara University';

/** Subject or past-paper titles: full name and short name, dropping parts until it fits. */
function subjectTitle(name: string, kind: string, semester: string) {
  const short = ABBREVIATIONS[name.toLowerCase()];
  return fitTitle(
    `${withAbbreviation(name)} ${kind} – ${semester}, Pokhara University`,
    `${name} ${kind} – ${semester}, Pokhara University`,
    `${withAbbreviation(name)} ${kind} – ${semester}, PU BECE`,
    `${name} ${kind} – ${semester}, PU BECE`,
    ...(short && short.length < name.length ? [`${short} ${kind} – ${semester}, PU BECE`] : []),
    `${name} ${kind}, PU BECE`,
    `${name} ${kind}`,
  );
}

export const subjectNotesTitle = (name: string, semester: string) => subjectTitle(name, 'Notes', semester);

/** The grey text in search results: subject, code, then its first units. */
export function subjectNotesDescription(name: string, code: string, semester: string, units: readonly (readonly [string, number?])[] = [], fallback = 'Lecture notes, handwritten notes, lab works and past questions.') {
  const c = codeOf(code);
  const topics = units.map((u) => u[0]).filter((u) => u !== 'Introduction').slice(0, 5).join(', ');
  return `Free ${withAbbreviation(name)}${c ? ` ${c}` : ''} notes PDF for ${semester}, Pokhara University BE Computer Engineering. ${topics ? `Unit-wise: ${topics}.` : fallback}`;
}

export const subjectPapersTitle = (name: string, semester: string) => subjectTitle(name, 'Past Questions', semester);

/** A semester's notes page, e.g. "Semester 3 (III) Notes, Pokhara University | BECE Vault". */
export const semesterNotesTitle = (semester: string) =>
  fitTitle(`${semester} Notes, Pokhara University | ${BRAND}`, `${semester} Notes, Pokhara University BECE`, `${semester} Notes | ${BRAND}`);

/** A semester's past papers page. */
export const semesterPapersTitle = (semester: string) =>
  fitTitle(`${semester} Past Questions, Pokhara University BECE`, `${semester} Past Questions, PU | ${BRAND}`, `${semester} Past Questions | ${BRAND}`);

/** A semester's syllabus page, e.g. "Semester VII Syllabus – PU BE Computer | BECE Vault". */
export const semesterSyllabusTitle = (semester: string) =>
  fitTitle(`${semester} Syllabus – PU BE Computer | ${BRAND}`, `${semester} Syllabus | ${BRAND}`);

/** Titles of the single pages, by their address (also used by the app when moving between pages). */
export const STATIC_TITLES: Record<string, string> = {
  about: `About | ${BRAND}`,
  contributors: `Contributors | ${BRAND}`,
  contributing: `Contribute | ${BRAND}`,
  'send-paper': `Send a Past Paper | ${BRAND}`,
  privacy: `Privacy Policy | ${BRAND}`,
  feedback: `Website Feedback | ${BRAND}`,
  'past-questions': `Past Questions – Pokhara University BECE | ${BRAND}`,
  'pokhara-university': `Pokhara University (PU) – About | ${BRAND}`,
  'be-computer-engineering': `BE Computer Engineering at Pokhara University | ${BRAND}`,
  notes: `Semester-Wise BECE Notes – Pokhara University | ${BRAND}`,
  'cgpa-calculator': `CGPA Calculator – Pokhara University BECE | ${BRAND}`,
  'pu-grading-system': `Pokhara University Grading, SGPA & CGPA Guide | ${BRAND}`,
  syllabus: `BE Computer Syllabus – Pokhara University | ${BRAND}`,
  analytics: `Site Analytics | ${BRAND}`,
  sponsor: `Sponsor ${BRAND}`,
  account: `Your Account | ${BRAND}`,
};

export const subjectPapersDescription = (name: string, semester: string, count: number) =>
  `${count} past exam ${count === 1 ? 'paper' : 'papers'} for ${withAbbreviation(name)}, ${semester}, Pokhara University BE Computer Engineering, sorted by year. Free to read and download.`;
