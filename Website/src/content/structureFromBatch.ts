import { getAccount, subscribeAccount } from '@/content/account';
import { setBatchStructure } from '@/content/structure';

/**
 * A signed-in student's batch decides the curriculum order shown in Notes, Past Questions, semester
 * pages and the CGPA calculator: before 2025 → "Before 2025 batch", 2025 or later → "2025 batch
 * onwards". The switch is then hidden (only the Syllabus pages keep it). Signed out, or with no batch
 * set, the visitor's own choice applies as before.
 */
function sync() {
  const { status, profile } = getAccount();
  const batch = status === 'signed-in' ? profile?.batch : undefined;
  setBatchStructure(batch ? (batch >= 2025 ? '2025' : 'pre2025') : null);
}

if (typeof window !== 'undefined') {
  subscribeAccount(sync);
  sync();
}
