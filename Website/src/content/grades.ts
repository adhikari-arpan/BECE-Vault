/**
 * Pokhara University undergraduate grading, from https://pu.edu.np/examination/academic-system/
 * Final score = 0.5 × internal + 0.5 × external; both must be at least 45% to pass.
 */
export const GRADES = [
  { letter: 'A', point: 4.0, min: 90, remark: 'Excellent' },
  { letter: 'A-', point: 3.7, min: 85, remark: 'Excellent' },
  { letter: 'B+', point: 3.3, min: 80, remark: 'Good' },
  { letter: 'B', point: 3.0, min: 75, remark: 'Good' },
  { letter: 'B-', point: 2.7, min: 70, remark: 'Good' },
  { letter: 'C+', point: 2.3, min: 65, remark: 'Fair' },
  { letter: 'C', point: 2.0, min: 60, remark: 'Fair' },
  { letter: 'C-', point: 1.7, min: 55, remark: 'Fair' },
  { letter: 'D+', point: 1.3, min: 50, remark: 'Satisfactory' },
  { letter: 'D', point: 1.0, min: 45, remark: 'Minimum for credit' },
  { letter: 'F', point: 0.0, min: 0, remark: 'Fail' },
] as const;

export type Letter = (typeof GRADES)[number]['letter'];

export const gradePoint = (letter: string): number | undefined => GRADES.find((g) => g.letter === letter)?.point;

/** The final-score range a grade covers, short: "90+", "85–89", "<45". */
export function gradeRange(index: number) {
  const g = GRADES[index];
  if (index === 0) return `${g.min}+`;
  if (g.letter === 'F') return `<${GRADES[index - 1].min}`;
  return `${g.min}–${GRADES[index - 1].min - 1}`;
}

/** The CGPA (or SGPA) range that works out to a grade, matching overallGrade: "4.00", "3.70 – 3.99", "Below 1.00". */
export function gradeCgpaRange(index: number) {
  const g = GRADES[index];
  if (index === 0) return g.point.toFixed(2);
  const top = GRADES[index - 1].point;
  if (g.letter === 'F') return `Below ${top.toFixed(2)}`;
  return `${g.point.toFixed(2)} – ${(top - 0.01).toFixed(2)}`;
}

/** Where the rules above come from, and when they were checked. */
export const GRADING_SOURCE = {
  url: 'https://pu.edu.np/examination/academic-system/',
  title: 'Pokhara University — Academic System',
  retrieved: 'September 29, 2026',
};

/** PU thresholds for undergraduates. */
export const MIN_CGPA = 2.0;
export const DISTINCTION_CGPA = 3.6;
export const DEANS_LIST_GPA = 3.7;

/**
 * The letter grade a CGPA works out to on PU's grade-point scale: the highest grade whose point it
 * reaches (3.45 → B+, since B+ is 3.3 and A- is 3.7). Rounded to two decimals first, as transcripts are.
 */
export function overallGrade(cgpa: number) {
  const value = Math.round(cgpa * 100) / 100;
  return GRADES.find((g) => value >= g.point) ?? GRADES[GRADES.length - 1];
}

/**
 * Pokhara University's official CGPA → percentage table ("CGPA – Percentage Conversion Table",
 * approved by the 13th Academic Council meeting, elaborated by the 21st; scan at
 * /images/pu-cgpa-percentage-table.jpg). It covers CGPA 2.00 (60%) to 4.00 (90% and above). The table
 * lands on a whole percentage at fixed CGPA marks and fills in between with these steps per 0.01:
 * +0.17% where marks are 0.06 apart, and the 0.12/0.24/0.36/0.48/0.61/0.73/0.86 pattern where they are
 * 0.08 apart. Built from that rule; it matches every printed row of the table.
 */
export const PERCENTAGE_TABLE: ReadonlyMap<number, number> = (() => {
  const six = [0, 0.17, 0.34, 0.51, 0.68, 0.85];
  const eight = [0, 0.12, 0.24, 0.36, 0.48, 0.61, 0.73, 0.86];
  // [first CGPA (in hundredths), its percentage, step pattern, how many whole percentages]
  const ranges: [number, number, number[], number][] = [[200, 60, six, 5], [230, 65, eight, 5], [270, 70, six, 10], [330, 80, eight, 5], [370, 85, six, 5]];
  const table = new Map<number, number>();
  for (const [from, percent, steps, count] of ranges) {
    for (let i = 0; i < count; i++) {
      const start = from + i * steps.length;
      steps.forEach((step, k) => table.set(start + k, Math.round((percent + i + step) * 100) / 100));
    }
  }
  table.set(400, 90);
  return table;
})();

/** The percentage PU gives for a CGPA (rounded to two decimals first), or null below 2.00, where the table starts. */
export function cgpaToPercentage(cgpa: number): number | null {
  return PERCENTAGE_TABLE.get(Math.round(cgpa * 100)) ?? null;
}

/** Where the conversion comes from. */
export const PERCENTAGE_SOURCE = {
  title: 'Pokhara University CGPA – Percentage Conversion Table',
  note: 'Approved by the 13th Academic Council Meeting, elaborated by the 21st Academic Council Meeting',
  image: '/images/pu-cgpa-percentage-table.jpg',
};

/** Σ(credit × grade point) ÷ Σ credits, or null when nothing is graded yet. */
export function gpa(items: { credits: number; point: number }[]) {
  const credits = items.reduce((sum, i) => sum + i.credits, 0);
  if (!credits) return null;
  return items.reduce((sum, i) => sum + i.credits * i.point, 0) / credits;
}

/** GPAs are shown to two decimals, the way PU transcripts print them. */
export const formatGpa = (value: number | null) => (value === null ? '—' : value.toFixed(2));
