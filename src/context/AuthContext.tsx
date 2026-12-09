import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleAuthProvider } from '../lib/firebase';
import { emailToInviteId } from '../services/salonService';
import { AccessInvite, UserProfile } from '../types/salon';

const BOOTSTRAP_OWNER_EMAIL = 'iampank3@gmail.com';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  isAdmin: boolean;
  isOwner: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAccess: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveUserProfile = useCallback(async (nextUser: User | null) => {
    setAuthError(null);
    if (!nextUser) {
      setProfile(null);
      setAuthReady(true);
      return;
    }

    try {
      const profileRef = doc(db, 'profiles', nextUser.uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
        return;
      }

      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL
      ) {
        const ownerProfile: UserProfile = {
          uid: nextUser.uid,
          fullName: nextUser.displayName || 'Salon Owner',
          email: nextUser.email,
          role: 'owner',
          isActive: true,
        };
        await setDoc(profileRef, {
          ...ownerProfile,
          createdAt: serverTimestamp(),
        });
        setProfile(ownerProfile);
        return;
      }

      if (nextUser.emailVerified && nextUser.email) {
        const inviteId = await emailToInviteId(nextUser.email);
        try {
          const inviteSnap = await getDoc(doc(db, 'access_invites', inviteId));
          if (inviteSnap.exists()) {
            const invite = inviteSnap.data() as Omit<AccessInvite, 'id'>;
            if (invite.isActive) {
              const claimedProfile: UserProfile = {
                uid: nextUser.uid,
                fullName: invite.fullName || nextUser.displayName || 'Team Member',
                email: nextUser.email.toLowerCase(),
                role: invite.role,
                isActive: true,
                inviteId,
              };
              await setDoc(profileRef, {
                ...claimedProfile,
                createdAt: serverTimestamp(),
              });
              setProfile(claimedProfile);
              return;
            }
          }
        } catch {
          // Non-invited users receive permission-denied on missing invite doc; treat as no invite.
        }
      }

      setProfile(null);
    } catch (err) {
      console.error('Failed loading user profile:', err);
      setProfile(null);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      void resolveUserProfile(nextUser);
    });
    return unsub;
  }, [resolveUserProfile]);

  const refreshAccess = useCallback(async () => {
    await resolveUserProfile(auth.currentUser);
  }, [resolveUserProfile]);

  const extraAdminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
    .split(',')
    .map((e: string) => e.trim().toLowerCase())
    .filter(Boolean);

  const isBootstrappedOwner =
    Boolean(user?.emailVerified) &&
    (user?.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL ||
      extraAdminEmails.includes(user?.email?.toLowerCase() || ''));

  const isOwner =
    isBootstrappedOwner || (Boolean(profile?.isActive) && profile?.role === 'owner');

  const isAdmin =
    isOwner || (Boolean(profile?.isActive) && (profile?.role === 'staff' || profile?.role === 'owner'));

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(msg);
      throw err;
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        isAdmin,
        isOwner,
        authError,
        signInWithGoogle,
        signOut,
        refreshAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
