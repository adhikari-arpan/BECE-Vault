/**
 * Questions students actually have while using the site (batch order, past papers, CGPA, sharing
 * papers, accounts). Shown on the home page, and also published as FAQPage structured data and in
 * llms-full.txt so assistants can answer them; keep every answer true to what the site does.
 */

export const SITE_NAME = 'BECE Vault';
export const SITE_HOST = 'notes.arpanadhikari7.com.np';

export const SITE_FAQS: { q: string; a: string }[] = [
  {
    q: 'Do I need an account to read or download notes?',
    a: 'No. Every note, past paper and syllabus can be read in the browser or downloaded for free without signing in. An account is optional: signing in with Google lets you star subjects and files, see your semester on the home page, mark past papers solved, keep your CGPA and pick up where you left off on any device.',
  },
  {
    q: 'Should I choose "Before 2025 batch" or "2025 batch onwards"?',
    a: 'Pick the one that matches the year you joined BECE. Pokhara University reordered some subjects across semesters for the 2025 intake, so the same subject can sit in a different semester. Notes, past questions, the syllabus and the CGPA calculator all follow your choice. If you sign in and add your batch, the site picks the right one for you.',
  },
  {
    q: 'How do I find past questions for one subject?',
    a: `Open Past Questions (${SITE_HOST}/past-questions), choose your semester, then pick the subject. Papers are sorted newest first, and you can filter them by year. Each subject page also links straight to its past papers.`,
  },
  {
    q: 'Can I study from my phone?',
    a: 'Yes. The site works on any phone browser: notes and past papers open right on the page with zoom and page search, and each file has a download button to keep it for offline study.',
  },
  {
    q: 'How is CGPA calculated at Pokhara University?',
    a: `Each subject's grade point is multiplied by its credit hours, and the total is divided by the total credits: that gives your SGPA for a semester and your CGPA across semesters. The CGPA calculator (${SITE_HOST}/cgpa-calculator) already knows every subject's credits, and the full grading rules are explained at ${SITE_HOST}/pu-grading-system.`,
  },
  {
    q: 'Are these official Pokhara University notes?',
    a: 'No. They are notes, question collections and lab reports shared by students and teachers, plus past exam papers. Always check the official syllabus for your batch, which the site lists unit by unit for every subject.',
  },
  {
    q: 'I have a past paper or notes that are missing. How do I share them?',
    a: `Send a past paper at ${SITE_HOST}/send-paper: pick the subject, year and term and add the PDF, no GitHub account needed. Notes and lab reports can be added through GitHub (${SITE_HOST}/contributing). Contributors are credited on the site.`,
  },
  {
    q: 'I found a mistake or a broken file. Where do I report it?',
    a: `Use the feedback form at ${SITE_HOST}/feedback. No email is needed and you can stay anonymous.`,
  },
];
