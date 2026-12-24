import { createContext } from 'react';
import type { AuthCapabilities, AuthUser } from '@/types/auth';

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  capabilities: AuthCapabilities;
  profileAvatarUrl: string | null;
  profileBio: string;
  getAccessToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: { bio?: string; avatarFile?: File }) => Promise<{ error?: string }>;
  removeAvatar: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (name: string, email: string, password: string) => Promise<{ error?: string }>;
  signInSocial: (provider: 'google' | 'github') => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
