import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { SalonLogo } from '../../components/common/SalonLogo';

export const AdminLogin: React.FC = () => {
  const { user, isAdmin, authError, signInWithGoogle, signOut, refreshAccess } = useAuth();
  const { settings } = useSalon();
  const { navigate } = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      // handled in AuthContext
    } finally {
      setSigningIn(false);
    }
  };

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await refreshAccess();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="admin-portal admin-noir-bg min-h-screen flex items-center justify-center p-6">
      <div className="admin-card max-w-md w-full rounded-sm p-8 sm:p-10">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs text-[#B7A18D] hover:text-white mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {settings.salonName}
        </button>

        <div className="pb-6 border-b border-[#B7A18D]/15 mb-6">
          <div className="flex items-center gap-2 text-[#B7A18D] text-[11px] font-medium tracking-[0.2em] uppercase mb-3">
            <Lock className="w-3 h-3" />
            <span>Atelier Management</span>
          </div>
          <h1>
            <SalonLogo
              salonName={settings.salonName}
              logoUrl={settings.logoUrl}
              variant="login"
            />
          </h1>
          <p className="text-xs text-[#A39B95] mt-2">Owner &amp; Staff Operations Portal</p>
        </div>

        <p className="text-sm text-[#C7C0BA] leading-relaxed">
          Sign in with your authorized Google account to manage appointments, stylists, services, payments, and live website content.
        </p>

        {authError && (
          <div className="mt-5 p-3.5 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/60 text-xs text-[#F3D7E0]">
            {authError}
          </div>
        )}

        {user && !isAdmin && (
          <div className="mt-5 p-4 rounded-sm bg-[#713B4C]/18 border border-[#713B4C]/55 text-[#EFE7E1] text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-semibold text-[#B7A18D]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Access Not Authorized
            </div>
            <p className="text-[#D4CBC3] leading-relaxed">
              Signed in as <strong className="text-white">{user.email}</strong>, which does not currently have owner or staff permissions for {settings.salonName}. Ask the salon owner to grant access to this Google email in Settings.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={checking}
                onClick={handleRecheck}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {checking ? 'Checking...' : 'Recheck Access'}
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                className="px-4 py-2 rounded-sm bg-[#090909] hover:border-[#B7A18D] border border-[#B7A18D]/30 text-[#F4F1EE] text-xs font-medium transition-colors cursor-pointer"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          </div>
        )}

        {!user && (
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="mt-7 w-full py-3.5 px-5 rounded-sm admin-btn-primary text-xs uppercase tracking-[0.18em] font-semibold disabled:opacity-50 cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>
        )}
      </div>
    </div>
  );
};
