import { create } from 'zustand';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

type AuthStatus = 'loading' | 'ready' | 'unconfigured';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  initAuth: () => void;
  setUser: (user: AuthUser | null) => void;
}

const toAuthUser = (user: User): AuthUser => ({
  uid: user.uid,
  email: user.email ?? '',
  emailVerified: user.emailVerified,
});

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',

  /** Subscribes once; sets 'unconfigured' when Firebase env vars are missing. */
  initAuth: () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      set({ status: 'unconfigured' });
      return;
    }
    onAuthStateChanged(auth, (user) => {
      set({ user: user ? toAuthUser(user) : null, status: 'ready' });
    });
  },

  setUser: (user) => set({ user }),
}));
