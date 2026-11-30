import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Download,
  Edit3,
  Eye,
  Flag,
  FolderPlus,
  Heart,
  Link2,
  Lock,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Repeat2,
  Settings,
  Share2,
  Shield,
  ShieldAlert,
  Users,
  Video as VideoIcon,
  WifiOff,
  UserMinus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCountryByCode } from '../data/countries';
import { SCENE_IMAGES } from '../data/mockData';
import { User } from '../types';
import { formatCount, formatLocalizedDate, isSafeHttpUrl } from '../utils/formatters';
import { SUPPORTED_LANGUAGES, tLabel } from '../utils/i18n';
import { ModalShell, UserAvatar, VerifiedBadge } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { ReportModal } from './VideoModals';
export { SettingsPrivacyView as SettingsModal } from './SettingsPrivacyView';

export const AuthModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { login, register, resetPassword, users, switchDemoUser, pushToast } = useApp();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [signupStep, setSignupStep] = useState<'form' | 'verify'>('form');

  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [verificationCode, setVerificationCode] = useState('');
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedCountry = getCountryByCode(countryCode);
  const fullPhoneNumber = `${selectedCountry.dialCode}${phoneLocal.replace(/[^\d]/g, '')}`;

  const validateSignupForm = () => {
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
    if (cleanUsername.length < 3) return 'Username must be at least 3 characters.';
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) return 'That username is already taken.';
    if (authMethod === 'email') {
      if (!email.trim() || !email.includes('@')) return 'Please enter a valid email address.';
      if (users.some((u) => u.email && u.email.toLowerCase() === email.trim().toLowerCase())) {
        return 'Email already registered.';
      }
    } else {
      const digits = phoneLocal.replace(/[^\d]/g, '');
      if (digits.length < 6) return 'Please enter a valid phone number.';
      if (users.some((u) => u.phoneNumber && u.phoneNumber.replace(/[\s()-]/g, '') === fullPhoneNumber)) {
        return 'Phone number already registered.';
      }
    }
    if (password.length < 6) return 'Password must be at least 6 characters.';
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setVerifyNotice(null);

    if (mode === 'login') {
      const loginId =
        authMethod === 'phone' && !emailOrUsername.startsWith('+')
          ? `${selectedCountry.dialCode}${emailOrUsername.replace(/[^\d]/g, '')}`
          : emailOrUsername;
      const res = login(loginId, password);
      if (!res.ok) setError(res.error || 'Login failed');
      else onClose();
      return;
    }

    if (mode === 'signup') {
      const validationError = validateSignupForm();
      if (validationError) {
        setError(validationError);
        return;
      }
      setSignupStep('verify');
      return;
    }

    const res = resetPassword(email, password);
    if (!res.ok) setError(res.error || 'Reset failed');
    else setMode('login');
  };

  const handleCompletePreviewRegistration = () => {
    setError(null);
    const res = register({
      username,
      displayName,
      authMethod,
      email: authMethod === 'email' ? email : '',
      phoneNumber: authMethod === 'phone' ? fullPhoneNumber : undefined,
      countryCode,
      preferredLanguage,
      password,
      emailVerified: false,
      phoneVerified: false,
    });
    if (!res.ok) {
      setError(res.error || 'Sign up failed');
      setSignupStep('form');
    } else {
      onClose();
    }
  };

  return (
    <ModalShell
      title={
        mode === 'login'
          ? 'Sign In to FANOTOK'
          : mode === 'signup'
          ? signupStep === 'verify'
            ? authMethod === 'phone'
              ? 'Phone Verification'
              : 'Email Verification'
            : 'Create Global FANOTOK Account'
          : 'Reset Password'
      }
      onClose={onClose}
    >
      <div className="p-5 space-y-4">
        {mode === 'signup' && signupStep === 'verify' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {authMethod === 'phone' ? (
                  <Phone size={16} className="text-[#FF3B5C]" />
                ) : (
                  <Mail size={16} className="text-[#FF3B5C]" />
                )}
                <span>
                  {authMethod === 'phone'
                    ? `${selectedCountry.flag} ${fullPhoneNumber}`
                    : `${selectedCountry.flag} ${email.trim().toLowerCase()}`}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {authMethod === 'phone'
                  ? 'Phone verification UI is ready for Firebase Auth (signInWithPhoneNumber). Live SMS OTP delivery is not connected yet in frontend preview mode.'
                  : 'Email verification UI is ready for Firebase Auth (sendEmailVerification). Live email verification links are not sent yet in frontend preview mode.'}
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-500">
                6-Digit Verification Code (Firebase Auth Required)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter 6-digit code"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-mono-nums tracking-widest focus:outline-none focus:border-[#FF3B5C]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setVerifyNotice(
                      'No live code was sent because Firebase Authentication is not connected yet. Use "Complete Preview Registration" below to test your account.'
                    );
                    pushToast('Firebase Auth not connected', 'SMS/Email verification activates once Firebase is linked.');
                  }}
                  className="px-3.5 h-11 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold shrink-0"
                >
                  Resend
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVerifyNotice(
                    'Verification codes cannot be validated offline without Firebase Auth. Complete registration as an unverified preview account below.'
                  )
                }
                className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Verify Code
              </button>
            </div>

            {verifyNotice && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
                <ShieldAlert size={15} className="shrink-0 mt-0.5" />
                <span>{verifyNotice}</span>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleCompletePreviewRegistration}
                className="w-full h-11 rounded-xl bg-[#FF3B5C] text-white font-semibold text-sm hover:opacity-95"
              >
                Complete Preview Registration (Unverified)
              </button>
              <button
                type="button"
                onClick={() => setSignupStep('form')}
                className="w-full py-2 text-xs text-zinc-500 hover:underline"
              >
                Back to edit details
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium">
                {error}
              </div>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('email');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authMethod === 'email'
                      ? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white'
                      : 'text-zinc-500'
                  }`}
                >
                  <Mail size={13} /> Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('phone');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authMethod === 'phone'
                      ? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white'
                      : 'text-zinc-500'
                  }`}
                >
                  <Phone size={13} /> Phone
                </button>
              </div>
            )}

            {mode === 'login' && (
              <>
                {authMethod === 'phone' ? (
                  <div className="flex gap-2">
                    <CountrySelector
                      value={countryCode}
                      onChange={(c) => setCountryCode(c.code)}
                      compact
                    />
                    <input
                      type="tel"
                      required
                      value={emailOrUsername}
                      onChange={(e) => setEmailOrUsername(e.target.value)}
                      placeholder="Phone number"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    value={emailOrUsername}
                    onChange={(e) => setEmailOrUsername(e.target.value)}
                    placeholder="Username or email"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                  />
                )}
              </>
            )}

            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display Name"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                  />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username (e.g. ayesha.pk)"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    Country / Region (All countries supported)
                  </label>
                  <CountrySelector
                    value={countryCode}
                    onChange={(c) => setCountryCode(c.code)}
                    showDialCode
                  />
                </div>

                {authMethod === 'email' ? (
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                  />
                ) : (
                  <div className="flex gap-2">
                    <CountrySelector
                      value={countryCode}
                      onChange={(c) => setCountryCode(c.code)}
                      compact
                    />
                    <input
                      type="tel"
                      required
                      value={phoneLocal}
                      onChange={(e) => setPhoneLocal(e.target.value)}
                      placeholder="300 1234567"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-mono-nums focus:outline-none focus:border-[#FF3B5C]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    Preferred Language
                  </label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.nativeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {mode === 'forgot' && (
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
            )}

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'forgot' ? 'New password (min 6 chars)' : 'Password (min 6 chars)'}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
            />

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#FF3B5C] text-white font-semibold text-sm hover:opacity-95"
            >
              {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Continue to Verification' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="flex items-center justify-between text-xs text-zinc-500">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('forgot')} className="hover:underline">
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setSignupStep('form');
                  setError(null);
                }}
                className="text-[#FF3B5C] font-semibold"
              >
                Create account
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setSignupStep('form');
                setError(null);
              }}
              className="text-[#FF3B5C] font-semibold"
            >
              Back to Sign In
            </button>
          )}
        </div>

        {/* Quick Sample Account Switcher */}
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Quick Switch Sample Account
          </p>
          <div className="grid grid-cols-2 gap-2">
            {users
              .filter((u) => ['usr_maya', 'usr_zain', 'usr_kenji', 'usr_admin'].includes(u.id))
              .map((u) => {
                const c = getCountryByCode(u.countryCode);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      switchDemoUser(u.id);
                      onClose();
                    }}
                    className="flex items-center gap-2 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-left"
                  >
                    <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {c.flag} @{u.username}
                      </p>
                      <p className="text-[10px] text-zinc-500 truncate">
                        {u.role === 'admin' ? 'Admin' : c.name}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};


export const ProfileView: React.FC = () => {
  const {
    currentUser,
    users,
    videos,
    collections,
    viewingUserId,
    openUserProfile,
    setActiveVideoId,
    setActiveTab,
    toggleFollow,
    acceptFollowRequest,
    declineFollowRequest,
    removeFollower,
    updateProfile,
    createCollection,
    openOrCreateDirectChat,
    blockUser,
    muteUser,
    settings,
    offlineVideos,
    openSettingsAt,
    setShowSettingsModal,
    setShowAdminDashboard,
    setShowAuthModal,
    getUserById,
    pushToast,
  } = useApp();

  const targetUser: User | null = useMemo(() => {
    if (viewingUserId) return users.find((u) => u.id === viewingUserId) || currentUser;
    return currentUser;
  }, [viewingUserId, users, currentUser]);

  const [profileTab, setProfileTab] = useState<'videos' | 'reposts' | 'liked' | 'saved'>('videos');
  const [showEditModal, setShowEditModal] = useState(false);
  const [followModalMode, setFollowModalMode] = useState<'followers' | 'following' | null>(null);
  const [followSearch, setFollowSearch] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [newColName, setNewColName] = useState('');

  // Edit profile form
  const [editDisplay, setEditDisplay] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editCover, setEditCover] = useState('');
  const [editCountryCode, setEditCountryCode] = useState('US');
  const [editError, setEditError] = useState<string | null>(null);

  if (!targetUser) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-zinc-50 dark:bg-[#09090B]">
        <h2 className="text-xl font-display font-bold">Welcome to FANOTOK</h2>
        <p className="text-sm text-zinc-500 mt-1 max-w-xs">
          Sign in or create a global account to build your profile, post videos, and connect with creators worldwide.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="mt-4 px-6 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === targetUser.id;
  const isFollowing = currentUser ? currentUser.following.includes(targetUser.id) : false;
  const isRequested = currentUser ? targetUser.followRequests.includes(currentUser.id) : false;
  const canViewPrivateContent = isOwnProfile || !targetUser.privacy.isPrivateAccount || isFollowing;

  const targetCountry = getCountryByCode(targetUser.countryCode);
  const viewerLocale = getCountryByCode(currentUser?.countryCode || targetUser.countryCode).locale;
  const viewerLang = currentUser?.preferredLanguage;

  const userVideos = videos.filter((v) => v.creatorId === targetUser.id);
  const totalLikesReceived = userVideos.reduce((acc, v) => acc + v.likes.length, 0);
  const repostedVideos = videos.filter((v) => v.repostedBy.includes(targetUser.id));
  const likedVideos = videos.filter((v) => v.likes.includes(targetUser.id));
  const userCollections = collections.filter((c) => c.userId === targetUser.id);
  const savedVideoIds = Array.from(new Set(userCollections.flatMap((c) => c.videoIds)));
  const savedVideos = videos.filter((v) => savedVideoIds.includes(v.id));

  const activeGridVideos =
    profileTab === 'videos'
      ? userVideos
      : profileTab === 'reposts'
      ? repostedVideos
      : profileTab === 'liked'
      ? likedVideos
      : savedVideos;

  const openEditProfile = () => {
    setEditDisplay(targetUser.displayName);
    setEditUsername(targetUser.username);
    setEditBio(targetUser.bio);
    setEditWebsite(targetUser.website || '');
    setEditAvatar(targetUser.avatarUrl);
    setEditCover(targetUser.coverUrl);
    setEditCountryCode(targetUser.countryCode || 'US');
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({
      displayName: editDisplay,
      username: editUsername,
      bio: editBio,
      website: editWebsite.trim() || undefined,
      avatarUrl: editAvatar,
      coverUrl: editCover,
      countryCode: editCountryCode,
    });
    if (!res.ok) setEditError(res.error || 'Could not update profile');
    else setShowEditModal(false);
  };

  const handleShareProfile = async () => {
    const url = `${window.location.origin}${window.location.pathname}?user=${targetUser.username}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Profile link copied', url, 'success');
    } catch {
      pushToast('Profile link', url);
    }
  };

  const followListIds =
    followModalMode === 'followers' ? targetUser.followers : followModalMode === 'following' ? targetUser.following : [];

  return (
    <div className="w-full h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090B] pb-24 md:pb-10">
      <div className="max-w-4xl mx-auto">
        {/* Cover Banner */}
        <div className="relative h-40 sm:h-52 bg-zinc-900 overflow-hidden md:rounded-b-3xl">
          <img
            src={targetUser.coverUrl || SCENE_IMAGES.cover}
            alt="Profile cover"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
            {!isOwnProfile && currentUser ? (
              <button
                type="button"
                onClick={() => openUserProfile(currentUser.id)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <ArrowLeft size={15} /> My Profile
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              {isOwnProfile && currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setShowAdminDashboard(true)}
                  className="px-3.5 py-2 rounded-full bg-[#FF3B5C] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                >
                  <Shield size={14} /> Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={handleShareProfile}
                className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center"
                aria-label="Share profile"
              >
                <Share2 size={17} />
              </button>
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => openSettingsAt('offline_videos')}
                    className="h-10 px-3 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5"
                    aria-label="Offline Videos"
                  >
                    <Download size={14} />
                    <span className="font-mono-nums">
                      {offlineVideos.length}/{settings.offline.maxVideos}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSettingsAt(null)}
                    className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center"
                    aria-label="Settings and Privacy"
                  >
                    <Settings size={17} />
                  </button>
                </>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowUserMenu((v) => !v)}
                    className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center"
                    aria-label="User actions"
                  >
                    <MoreHorizontal size={17} />
                  </button>
                  {showUserMenu && (
                    <div className="absolute right-0 top-12 z-30 w-44 rounded-xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 shadow-xl p-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          muteUser(targetUser.id);
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        Mute @{targetUser.username}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          blockUser(targetUser.id);
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-rose-500"
                      >
                        Block @{targetUser.username}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowReportModal(true);
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-rose-500 flex items-center gap-1.5"
                      >
                        <Flag size={12} /> Report Account
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Profile Info Header */}
        <div className="px-4 sm:px-6 -mt-10 relative z-10 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="ring-4 ring-zinc-50 dark:ring-[#09090B] rounded-full">
              <UserAvatar
                src={targetUser.avatarUrl}
                name={targetUser.displayName}
                color={targetUser.avatarColor}
                size="xl"
                showOnline={targetUser.privacy.showOnlineStatus && targetUser.isOnline}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              {isOwnProfile ? (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 text-sm font-semibold hover:border-[#FF3B5C]"
                >
                  <Edit3 size={15} /> {tLabel(viewerLang, 'profile.edit')}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => toggleFollow(targetUser.id)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isFollowing
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white'
                        : isRequested
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-[#FF3B5C] text-white'
                    }`}
                  >
                    {isFollowing
                      ? tLabel(viewerLang, 'profile.following')
                      : isRequested
                      ? 'Requested'
                      : tLabel(viewerLang, 'profile.follow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => openOrCreateDirectChat(targetUser.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 text-sm font-semibold"
                  >
                    <MessageCircle size={16} /> Message
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-display font-bold">{targetUser.displayName}</h1>
              {targetUser.isVerified && <VerifiedBadge size={18} />}
              {targetUser.privacy.isPrivateAccount && (
                <Lock size={15} className="text-zinc-400" aria-label="Private account" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
              <span>@{targetUser.username}</span>
              {targetUser.privacy.showCountryOnProfile ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  <span>{targetCountry.flag}</span>
                  <span>{targetCountry.name}</span>
                </span>
              ) : isOwnProfile ? (
                <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                  <Lock size={11} /> Country hidden
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                <Calendar size={12} /> Joined {formatLocalizedDate(targetUser.createdAt, viewerLocale)}
              </span>
            </div>
            <p className="text-sm text-zinc-800 dark:text-zinc-200 mt-2 max-w-xl leading-relaxed">
              {targetUser.bio}
            </p>
            {targetUser.website && isSafeHttpUrl(targetUser.website) && (
              <a
                href={targetUser.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#FF3B5C] hover:underline mt-1.5"
              >
                <Link2 size={13} /> {targetUser.website.replace(/^https?:\/\//, '')}
              </a>
            )}
          </div>

          {/* Follower / Following / Likes Stats */}
          <div className="flex items-center gap-6 pt-1">
            <button
              type="button"
              onClick={() => {
                setFollowSearch('');
                setFollowModalMode('following');
              }}
              className="text-left hover:opacity-80"
            >
              <span className="font-display font-bold font-mono-nums text-base">
                {formatCount(targetUser.following.length, viewerLocale)}
              </span>{' '}
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Following</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFollowSearch('');
                setFollowModalMode('followers');
              }}
              className="text-left hover:opacity-80"
            >
              <span className="font-display font-bold font-mono-nums text-base">
                {formatCount(targetUser.followers.length, viewerLocale)}
              </span>{' '}
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Followers</span>
            </button>
            <div>
              <span className="font-display font-bold font-mono-nums text-base">
                {formatCount(totalLikesReceived, viewerLocale)}
              </span>{' '}
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Likes</span>
            </div>
          </div>

          {/* Pending Follow Requests Banner (for Private Accounts) */}
          {isOwnProfile && targetUser.followRequests.length > 0 && (
            <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                Follow Requests ({targetUser.followRequests.length})
              </p>
              <div className="space-y-2">
                {targetUser.followRequests.map((rid) => {
                  const ru = getUserById(rid);
                  if (!ru) return null;
                  return (
                    <div key={rid} className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openUserProfile(ru.id)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <UserAvatar src={ru.avatarUrl} name={ru.displayName} color={ru.avatarColor} size="sm" />
                        <div>
                          <p className="text-sm font-semibold">{ru.displayName}</p>
                          <p className="text-xs text-zinc-500">@{ru.username}</p>
                        </div>
                      </button>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => declineFollowRequest(rid)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => acceptFollowRequest(rid)}
                          className="px-3 py-1.5 rounded-lg bg-[#FF3B5C] text-white text-xs font-semibold"
                        >
                          Approve
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Profile Content Tabs */}
          <div className="flex items-center border-b border-zinc-200 dark:border-zinc-800 gap-6 overflow-x-auto no-scrollbar">
            {(
              [
                { key: 'videos' as const, label: 'Videos', icon: VideoIcon, count: userVideos.length },
                { key: 'reposts' as const, label: 'Reposts', icon: Repeat2, count: repostedVideos.length },
                { key: 'liked' as const, label: 'Liked', icon: Heart, count: likedVideos.length },
                ...(isOwnProfile
                  ? [{ key: 'saved' as const, label: 'Saved', icon: Bookmark, count: savedVideos.length }]
                  : []),
              ]
            ).map((t) => {
              const Icon = t.icon;
              const active = profileTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setProfileTab(t.key)}
                  className={`flex items-center gap-1.5 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#FF3B5C] text-zinc-900 dark:text-white'
                      : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon size={15} />
                  <span>{t.label}</span>
                  <span className="text-xs font-mono-nums text-zinc-400">{t.count}</span>
                </button>
              );
            })}
          </div>

          {/* Saved Collections Strip */}
          {isOwnProfile && profileTab === 'saved' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-500">Your Collections</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newColName.trim()) return;
                    createCollection(newColName, true);
                    setNewColName('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="New collection..."
                    className="h-9 px-3 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <FolderPlus size={13} /> Add
                  </button>
                </form>
              </div>
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {userCollections.map((c) => (
                  <div
                    key={c.id}
                    className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 shrink-0 min-w-[150px]"
                  >
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      {c.isPrivate && <Lock size={11} className="text-zinc-400" />}
                      {c.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono-nums mt-0.5">{c.videoIds.length} saved</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Offline Videos Quick Card on Saved Tab */}
          {isOwnProfile && profileTab === 'saved' && (
            <button
              type="button"
              onClick={() => openSettingsAt('offline_videos')}
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-[#FF3B5C]/15 to-[#FF7A00]/15 border border-[#FF3B5C]/30 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF3B5C] text-white flex items-center justify-center shrink-0">
                  <WifiOff size={17} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold">Offline Videos ({offlineVideos.length} / {settings.offline.maxVideos})</p>
                  <p className="text-[11px] text-zinc-500">Manage offline collection & storage limit up to 600 videos</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#FF3B5C]">Open →</span>
            </button>
          )}

          {/* Video Grid or Private Gate */}
          {!canViewPrivateContent ||
          (!isOwnProfile &&
            ((targetUser.privacy.whoCanViewProfile === 'no_one') ||
              (targetUser.privacy.whoCanViewProfile === 'following' && !targetUser.following.includes(currentUser?.id || '')))) ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2">
              <Lock size={28} className="mx-auto text-zinc-400" />
              <p className="text-base font-display font-semibold">This profile is restricted</p>
              <p className="text-xs text-zinc-500">
                Follow @{targetUser.username} or check privacy permissions to view their content.
              </p>
            </div>
          ) : profileTab === 'liked' &&
            !isOwnProfile &&
            (targetUser.privacy.whoCanSeeLikedVideos === 'no_one' ||
              (targetUser.privacy.whoCanSeeLikedVideos === 'following' &&
                !targetUser.following.includes(currentUser?.id || ''))) ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2">
              <Lock size={26} className="mx-auto text-zinc-400" />
              <p className="text-sm font-semibold">This user's liked videos are private</p>
            </div>
          ) : activeGridVideos.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500">
              No videos in {profileTab} yet.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
              {activeGridVideos.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setActiveVideoId(v.id);
                    setActiveTab('home');
                  }}
                  className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-zinc-900 text-left"
                >
                  <img
                    src={v.posterUrl}
                    alt={v.caption}
                    referrerPolicy="no-referrer"
                    style={v.visualFilter ? { filter: v.visualFilter } : undefined}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-white text-[11px] font-mono-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye size={12} /> {formatCount(v.views, viewerLocale)}
                    </span>
                    {v.visibility !== 'public' && <Lock size={11} />}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <ModalShell title="Edit Profile" onClose={() => setShowEditModal(false)}>
          <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-medium">{editError}</div>
            )}

            <div className="flex items-center gap-4">
              <UserAvatar src={editAvatar} name={editDisplay} size="lg" />
              <div className="space-y-1.5">
                <label className="inline-block px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold cursor-pointer">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const r = new FileReader();
                        r.onload = () => typeof r.result === 'string' && setEditAvatar(r.result);
                        r.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <div className="flex gap-1.5">
                  {Object.values(SCENE_IMAGES)
                    .slice(0, 5)
                    .map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setEditAvatar(url)}
                        className={`w-7 h-7 rounded-full overflow-hidden border-2 ${
                          editAvatar === url ? 'border-[#FF3B5C]' : 'border-transparent'
                        }`}
                      >
                        <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Display Name</label>
              <input
                type="text"
                required
                value={editDisplay}
                onChange={(e) => setEditDisplay(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Username</label>
              <input
                type="text"
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Bio</label>
              <textarea
                rows={3}
                maxLength={160}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Country / Region</label>
              <CountrySelector
                value={editCountryCode}
                onChange={(c) => setEditCountryCode(c.code)}
                showDialCode={false}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Website</label>
              <input
                type="url"
                value={editWebsite}
                onChange={(e) => setEditWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold">
                Save Changes
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Followers / Following Modal */}
      {followModalMode && (
        <ModalShell
          title={followModalMode === 'followers' ? 'Followers' : 'Following'}
          onClose={() => setFollowModalMode(null)}
        >
          <div className="p-4 space-y-3">
            {!isOwnProfile &&
            ((followModalMode === 'followers' &&
              (targetUser.privacy.whoCanSeeFollowers === 'no_one' ||
                (targetUser.privacy.whoCanSeeFollowers === 'following' &&
                  !targetUser.following.includes(currentUser?.id || '')))) ||
              (followModalMode === 'following' &&
                (targetUser.privacy.whoCanSeeFollowing === 'no_one' ||
                  (targetUser.privacy.whoCanSeeFollowing === 'following' &&
                    !targetUser.following.includes(currentUser?.id || ''))))) ? (
              <div className="py-10 text-center space-y-2">
                <Lock size={26} className="mx-auto text-zinc-400" />
                <p className="text-sm font-semibold">This list is private</p>
                <p className="text-xs text-zinc-500">
                  @{targetUser.username} restricted who can view their {followModalMode}.
                </p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={followSearch}
                  onChange={(e) => setFollowSearch(e.target.value)}
                  placeholder="Search users..."
                  className="w-full h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
                />
                {followListIds.length === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    <Users size={24} className="mx-auto mb-2 text-zinc-400" />
                    No users yet.
                  </div>
                ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {followListIds
                  .map((id) => getUserById(id))
                  .filter(
                    (u): u is User =>
                      Boolean(u) &&
                      (u!.username.includes(followSearch.toLowerCase()) ||
                        u!.displayName.toLowerCase().includes(followSearch.toLowerCase()))
                  )
                  .map((u) => {
                    const iFollow = currentUser?.following.includes(u.id);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
                        <button
                          type="button"
                          onClick={() => {
                            setFollowModalMode(null);
                            openUserProfile(u.id);
                          }}
                          className="flex items-center gap-3 min-w-0 text-left"
                        >
                          <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{u.displayName}</p>
                            <p className="text-xs text-zinc-500 truncate">@{u.username}</p>
                          </div>
                        </button>
                        <div className="flex items-center gap-2">
                          {isOwnProfile && followModalMode === 'followers' && (
                            <button
                              type="button"
                              onClick={() => removeFollower(u.id)}
                              className="p-2 rounded-lg text-zinc-400 hover:text-rose-500"
                              title="Remove follower"
                            >
                              <UserMinus size={15} />
                            </button>
                          )}
                          {currentUser && currentUser.id !== u.id && (
                            <button
                              type="button"
                              onClick={() => toggleFollow(u.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                iFollow
                                  ? 'bg-zinc-200 dark:bg-zinc-800'
                                  : 'bg-[#FF3B5C] text-white'
                              }`}
                            >
                              {iFollow ? 'Following' : 'Follow'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
              </>
            )}
          </div>
        </ModalShell>
      )}

      {showReportModal && (
        <ReportModal
          targetType="user"
          targetId={targetUser.id}
          targetOwnerId={targetUser.id}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
};
