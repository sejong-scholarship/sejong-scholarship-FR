import { ApiError, apiRequest } from './client';
import { assertNoClientOnly } from '../profile/form';
import type { Profile } from '../profile/types';

// ME-2 · ME-3: 본문·응답은 프로필 객체 그대로 (감싸지 않음)

export const profileKey = ['me', 'profile'] as const;

/** 프로필이 아직 없으면(404) null */
export async function fetchProfile(): Promise<Profile | null> {
  try {
    return await apiRequest<Profile>('GET', '/me/profile', { auth: true });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export async function saveProfile(profile: Profile): Promise<Profile> {
  assertNoClientOnly(profile);
  return apiRequest<Profile>('PUT', '/me/profile', {
    auth: true,
    body: profile,
  });
}
