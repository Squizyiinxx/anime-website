import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getNeonAuthClient, getNeonAuthJwt } from '@/lib/authClient';
import { showAlertModal, showToast } from '@/lib/alerts';
import { AuthContext, type AuthContextValue } from './authContext';
import type { AuthCapabilities, AuthUser } from '@/types/auth';

const LOCAL_USERS_KEY = 'animexx_local_users_v1';
const LOCAL_SESSION_KEY = 'animexx_local_session_v1';

interface LocalUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}

const RAW_AUTH_URL = (import.meta.env.VITE_NEON_AUTH_URL ?? '').trim();
const RAW_REALTIME_URL = (import.meta.env.VITE_NEON_REALTIME_URL ?? '').trim();
const VALID_AUTH_URL = /^https?:\/\//.test(RAW_AUTH_URL) ? RAW_AUTH_URL : null;
const VALID_REALTIME_URL = /^wss?:\/\//.test(RAW_REALTIME_URL) ? RAW_REALTIME_URL : null;

const DEFAULT_CAPABILITIES: AuthCapabilities = {
  mode: VALID_AUTH_URL ? 'neon-auth' : 'local',
  authUrl: VALID_AUTH_URL,
  realtimeUrl: VALID_REALTIME_URL,
  functionUrls: { userhub: null },
  storageEnabled: false,
  providers: {
    google: Boolean(VALID_AUTH_URL),
    github: false,
  },
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function extractAuthErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const maybeMsg = (err as { message?: unknown }).message;
    if (typeof maybeMsg === 'string' && maybeMsg.trim()) {
      return maybeMsg;
    }
  }
  return fallback;
}

async function hashPassword(password: string, email: string): Promise<string> {
  const data = new TextEncoder().encode(`${email.toLowerCase()}::${password}`);
  const buf = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadLocalUsers(): LocalUserRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: LocalUserRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore quota errors
  }
}

function loadLocalSession(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed?.id && parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

function saveLocalSession(user: AuthUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch {
    // Ignore quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<AuthCapabilities>(DEFAULT_CAPABILITIES);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const [profileBio, setProfileBio] = useState('');

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (capabilities.mode !== 'neon-auth') return null;
    return getNeonAuthJwt(capabilities.authUrl);
  }, [capabilities.mode, capabilities.authUrl]);

  const loadExtendedProfile = useCallback(
    async (mode: AuthCapabilities['mode'], authUrl: string | null) => {
      if (mode !== 'neon-auth') {
        setProfileAvatarUrl(null);
        setProfileBio('');
        return;
      }
      const token = await getNeonAuthJwt(authUrl);
      if (!token) return;
      try {
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          avatarUrl?: string | null;
          bio?: string;
        };
        setProfileAvatarUrl(json.avatarUrl ?? null);
        setProfileBio(json.bio ?? '');
      } catch {
        // Ignore profile hydration failure
      }
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const capRes = await fetch('/api/auth/capabilities');
        const capJson: AuthCapabilities = capRes.ok
          ? ((await capRes.json()) as AuthCapabilities)
          : DEFAULT_CAPABILITIES;

        if (!active) return;
        setCapabilities(capJson);

        if (capJson.mode === 'neon-auth') {
          const client = getNeonAuthClient(capJson.authUrl);
          if (client) {
            const sessionRes = await client.getSession();
            if (!active) return;
            const sessionUser = sessionRes.data?.user;
            if (sessionUser) {
              setUser({
                id: sessionUser.id,
                name: sessionUser.name,
                email: sessionUser.email,
                image: sessionUser.image ?? null,
                provider: 'email',
              });
              await loadExtendedProfile(capJson.mode, capJson.authUrl);
            } else {
              setUser(null);
            }
          }
        } else {
          setUser(loadLocalSession());
        }
      } catch {
        if (active) {
          setUser(loadLocalSession());
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [loadExtendedProfile]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await loadExtendedProfile(capabilities.mode, capabilities.authUrl);
  }, [user, capabilities.mode, capabilities.authUrl, loadExtendedProfile]);

  const updateProfile = useCallback(
    async (payload: { bio?: string; avatarFile?: File }): Promise<{ error?: string }> => {
      if (!user) return { error: 'Silakan masuk ke akun terlebih dahulu.' };

      if (capabilities.mode !== 'neon-auth') {
        if (payload.bio !== undefined) setProfileBio(payload.bio);
        showToast('Tentang saya berhasil disimpan.', 'info');
        return {};
      }

      const token = await getAccessToken();
      if (!token) return { error: 'Sesi login sudah berakhir. Silakan masuk kembali.' };

      let avatarBase64: string | undefined;
      let contentType: string | undefined;

      if (payload.avatarFile) {
        if (payload.avatarFile.size > 2 * 1024 * 1024) {
          return { error: 'Ukuran gambar maksimal 2 MB.' };
        }
        avatarBase64 = await readFileAsDataUrl(payload.avatarFile);
        contentType = payload.avatarFile.type || 'image/png';
      }

      try {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            bio: payload.bio,
            avatarBase64,
            contentType,
          }),
        });
        const json = (await res.json()) as {
          error?: string;
          bio?: string;
          avatarUrl?: string | null;
        };
        if (!res.ok) {
          return { error: json.error || 'Gagal memperbarui profil.' };
        }
        if (json.avatarUrl !== undefined) {
          setProfileAvatarUrl(json.avatarUrl);
        }
        if (json.bio !== undefined) {
          setProfileBio(json.bio);
        }
        showToast(
          payload.avatarFile
            ? 'Foto profil berhasil diperbarui!'
            : 'Tentang saya berhasil disimpan!',
          'success'
        );
        return {};
      } catch (err) {
        return { error: extractAuthErrorMessage(err, 'Gagal menghubungi server profil.') };
      }
    },
    [user, capabilities.mode, getAccessToken]
  );

  const removeAvatar = useCallback(async () => {
    if (!user || capabilities.mode !== 'neon-auth') return;
    const token = await getAccessToken();
    if (!token) return;
    try {
      const res = await fetch('/api/profile', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProfileAvatarUrl(null);
        showToast('Foto profil dihapus.', 'info');
      }
    } catch {
      showToast('Gagal menghapus foto profil.', 'error');
    }
  }, [user, capabilities.mode, getAccessToken]);

  const signInEmail = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        return { error: 'Email dan kata sandi wajib diisi.' };
      }

      if (capabilities.mode === 'neon-auth') {
        const client = getNeonAuthClient(capabilities.authUrl);
        if (!client) {
          return { error: 'Layanan masuk sedang tidak tersedia. Coba sebentar lagi.' };
        }
        try {
          const res = await client.signIn.email({
            email: normalizedEmail,
            password,
          });
          if (res.error) {
            return { error: res.error.message || 'Email atau kata sandi salah.' };
          }
          const sessionRes = await client.getSession();
          const u = sessionRes.data?.user ?? res.data?.user;
          if (u) {
            setUser({
              id: u.id,
              name: u.name,
              email: u.email,
              image: u.image ?? null,
              provider: 'email',
            });
            await loadExtendedProfile(capabilities.mode, capabilities.authUrl);
          }
          showToast('Selamat datang kembali!', 'success');
          return {};
        } catch (err) {
          return { error: extractAuthErrorMessage(err, 'Email atau kata sandi salah.') };
        }
      }

      const users = loadLocalUsers();
      const passwordHash = await hashPassword(password, normalizedEmail);
      const found = users.find((u) => u.email === normalizedEmail);
      if (!found || found.passwordHash !== passwordHash) {
        return { error: 'Email atau kata sandi tidak cocok.' };
      }
      const nextUser: AuthUser = {
        id: found.id,
        name: found.name,
        email: found.email,
        provider: 'local',
      };
      saveLocalSession(nextUser);
      setUser(nextUser);
      showToast(`Selamat datang kembali, ${found.name}!`, 'success');
      return {};
    },
    [capabilities.mode, capabilities.authUrl, loadExtendedProfile]
  );

  const signUpEmail = useCallback(
    async (name: string, email: string, password: string): Promise<{ error?: string }> => {
      const cleanName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();
      if (!cleanName || !normalizedEmail || password.length < 6) {
        return { error: 'Nama, email valid, dan kata sandi minimal 6 karakter wajib diisi.' };
      }

      if (capabilities.mode === 'neon-auth') {
        const client = getNeonAuthClient(capabilities.authUrl);
        if (!client) {
          return { error: 'Layanan masuk sedang tidak tersedia. Coba sebentar lagi.' };
        }
        try {
          const res = await client.signUp.email({
            name: cleanName,
            email: normalizedEmail,
            password,
          });
          if (res.error) {
            return { error: res.error.message || 'Gagal mendaftar akun.' };
          }
          const sessionRes = await client.getSession();
          const u = sessionRes.data?.user ?? res.data?.user;
          if (u) {
            setUser({
              id: u.id,
              name: u.name,
              email: u.email,
              image: u.image ?? null,
              provider: 'email',
            });
            await loadExtendedProfile(capabilities.mode, capabilities.authUrl);
          }
          showToast('Akun berhasil dibuat!', 'success');
          return {};
        } catch (err) {
          return { error: extractAuthErrorMessage(err, 'Gagal mendaftar akun.') };
        }
      }

      const users = loadLocalUsers();
      if (users.some((u) => u.email === normalizedEmail)) {
        return { error: 'Email ini sudah terdaftar. Silakan masuk.' };
      }
      const passwordHash = await hashPassword(password, normalizedEmail);
      const newRecord: LocalUserRecord = {
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: cleanName,
        email: normalizedEmail,
        passwordHash,
      };
      saveLocalUsers([newRecord, ...users]);

      const nextUser: AuthUser = {
        id: newRecord.id,
        name: newRecord.name,
        email: newRecord.email,
        provider: 'local',
      };
      saveLocalSession(nextUser);
      setUser(nextUser);
      showToast(`Akun ${cleanName} berhasil dibuat!`, 'success');
      return {};
    },
    [capabilities.mode, capabilities.authUrl, loadExtendedProfile]
  );

  const signInSocial = useCallback(
    async (provider: 'google' | 'github') => {
      const label = provider === 'google' ? 'Google' : 'GitHub';
      if (capabilities.mode !== 'neon-auth') {
        await showAlertModal({
          icon: 'info',
          title: `Masuk lewat ${label} Belum Aktif`,
          text: `Untuk sementara, kamu bisa daftar atau masuk menggunakan Email di form di bawah.`,
        });
        return;
      }

      if (!capabilities.providers[provider]) {
        await showAlertModal({
          icon: 'warning',
          title: `Masuk lewat ${label} Belum Tersedia`,
          text: `Saat ini kamu bisa langsung masuk atau mendaftar pakai Email di form di bawah.`,
        });
        return;
      }

      const client = getNeonAuthClient(capabilities.authUrl);
      if (!client) return;

      await client.signIn.social({
        provider,
        callbackURL: `${window.location.origin}/watchlist`,
      });
    },
    [capabilities]
  );

  const signOut = useCallback(async () => {
    if (capabilities.mode === 'neon-auth') {
      const client = getNeonAuthClient(capabilities.authUrl);
      if (client) {
        await client.signOut().catch(() => {});
      }
    }
    saveLocalSession(null);
    setUser(null);
    setProfileAvatarUrl(null);
    setProfileBio('');
    showToast('Kamu telah keluar dari akun.', 'info');
  }, [capabilities.mode, capabilities.authUrl]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      capabilities,
      profileAvatarUrl,
      profileBio,
      getAccessToken,
      refreshProfile,
      updateProfile,
      removeAvatar,
      signInEmail,
      signUpEmail,
      signInSocial,
      signOut,
    }),
    [
      user,
      isLoading,
      capabilities,
      profileAvatarUrl,
      profileBio,
      getAccessToken,
      refreshProfile,
      updateProfile,
      removeAvatar,
      signInEmail,
      signUpEmail,
      signInSocial,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
