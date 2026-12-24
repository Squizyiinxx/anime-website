export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  provider?: 'email' | 'google' | 'github' | 'local';
}

export interface AuthCapabilities {
  mode: 'neon-auth' | 'local';
  authUrl: string | null;
  realtimeUrl: string | null;
  functionUrls: {
    userhub: string | null;
  };
  storageEnabled: boolean;
  providers: {
    google: boolean;
    github: boolean;
  };
}
