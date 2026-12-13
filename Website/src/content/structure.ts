import { useSyncExternalStore } from 'react';
import { deviceStore } from '@/content/consent';

/**
 * Which curriculum order the visitor follows: the earlier one (batches before 2025, how the notes
 * are organised) or the 2025 one (same subjects, different semesters). Remembered with cookie
 * consent, otherwise for this visit.
 */
export type Structure = 'pre2025' | '2025';

const STORAGE_KEY = 'bece-notes:structure';
const listeners = new Set<() => void>();

export const STRUCTURE_LABELS: Record<Structure, string> = {
  pre2025: 'Before 2025 batch',
  '2025': '2025 batch onwards',
};

/**
 * A signed-in student with a batch always sees their batch's order (set by structureFromBatch.ts), and
 * the switch is hidden except on the Syllabus pages. There, switching is a temporary look at the other
 * order (`override`), cleared when they leave the syllabus.
 */
let batchStructure: Structure | null = null;
let override: Structure | null = null;
const notify = () => listeners.forEach((l) => l());

export function getStructure(): Structure {
  if (batchStructure) return override ?? batchStructure;
  return deviceStore.get(STORAGE_KEY) === '2025' ? '2025' : 'pre2025';
}

export function setStructure(structure: Structure) {
  if (batchStructure) override = structure === batchStructure ? null : structure;
  else deviceStore.set(STORAGE_KEY, structure);
  notify();
}

/** The order for the signed-in student's batch, or null (signed out, or no batch set). */
export function setBatchStructure(structure: Structure | null) {
  if (structure === batchStructure) return;
  batchStructure = structure;
  override = null;
  notify();
}

/** Back to the batch's order after looking at the other one on the Syllabus pages. */
export function clearStructureOverride() {
  if (override === null) return;
  override = null;
  notify();
}

/** Whether the order follows the signed-in student's batch (the switch is then hidden). */
export function useBatchStructure(): Structure | null {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => batchStructure, () => null);
}

export function useStructure(): Structure {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getStructure, getStructure);
}
