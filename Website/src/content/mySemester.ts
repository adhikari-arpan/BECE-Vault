import { useAccount } from '@/content/account';
import { pastQuestionsPath, semesterPath, semesters } from '@/content/notes';
import { navigate } from '@/content/router';

/** The pages listing every semester. For a signed-in student they open their own semester, unless `?all=1` is added. */
export type SemesterIndex = '/notes' | '/past-questions';
export const allSemestersPath = (index: SemesterIndex) => `${index}?all=1`;

/** Signed in with a semester: their own semester's page under `index`. Otherwise (signed out, graduated) null. */
export function useMySemesterPath(index: SemesterIndex | null): string | null {
  const { status, profile } = useAccount();
  if (!index || status !== 'signed-in' || !profile?.semester) return null;
  const mine = semesters.find((s) => s.id === profile.semester);
  if (!mine) return null;
  return index === '/notes' ? semesterPath(mine) : pastQuestionsPath(mine);
}

/** Where "See all semesters" links go: the plain address for visitors and search engines. */
export function useAllSemestersPath(index: SemesterIndex) {
  return useAccount().status === 'signed-out' ? index : allSemestersPath(index);
}

/** Call when someone starts searching on an index: if sign-in is still loading, stay there instead of moving to their semester. */
export function useStayOnIndex(index: SemesterIndex) {
  const { status } = useAccount();
  return () => {
    if (status === 'checking') navigate(allSemestersPath(index), { replace: true });
  };
}
