import { lazy, Suspense } from 'react';
import { isProfileComplete, useAccount } from '@/content/account';

const ProfilePrompt = lazy(() => import('@/components/ProfilePrompt').then((m) => ({ default: m.ProfilePrompt })));

/**
 * Signed in with details missing: asks for them on every page except the privacy policy, which people
 * must be able to read first. Only once the saved profile has really loaded, so a connection problem
 * never asks someone for details they've already given.
 */
export function ProfileGate({ page }: { page: string }) {
  const { status, profile, profileLoaded } = useAccount();
  if (status !== 'signed-in' || !profile || !profileLoaded || isProfileComplete(profile) || page === 'privacy') return null;
  return <Suspense fallback={null}><ProfilePrompt profile={profile} /></Suspense>;
}
