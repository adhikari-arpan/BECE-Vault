import { useAccount } from '@/content/account';
import { pastQuestionCollections, pastQuestionsPath } from '@/content/notes';

/** Every semester's papers, also for a signed-in student (for them plain /past-questions opens their own semester). */
export const ALL_PAST_QUESTIONS = `${pastQuestionsPath()}?all=1`;

/** Signed in with a semester: that semester's past questions page. Otherwise (signed out, graduated) null. */
export function useMyPastQuestions(): string | null {
  const { status, profile } = useAccount();
  if (status !== 'signed-in' || !profile?.semester) return null;
  const mine = pastQuestionCollections.find((c) => c.semester.id === profile.semester);
  return mine ? pastQuestionsPath(mine.semester) : null;
}

/** Where "all semesters" links go: the plain address for visitors and search engines. */
export function useAllPastQuestionsPath() {
  return useAccount().status === 'signed-out' ? pastQuestionsPath() : ALL_PAST_QUESTIONS;
}
