import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  AtSign,
  Ban,
  Bell,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Film,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  User as UserIcon,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COUNTRIES, getCountryByCode } from '../data/countries';
import {
  PrivacyAudience,
  SettingsCategoryId,
  TextSizeOption,
  ThemeMode,
  VideoVisibility,
} from '../types';
import { formatDuration, formatTimeAgo } from '../utils/formatters';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';
import {
  COMMUNITY_GUIDELINES,
  HELP_CENTER_FAQS,
  MAX_OFFLINE_VIDEOS_ALLOWED,
  SETTINGS_SEARCH_INDEX,
} from '../utils/settingsDefaults';
import { FanotokMark, UserAvatar } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { OfflineVideosView } from './OfflineVideosView';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

const ToggleRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ title, description, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-zinc-800/80 cursor-pointer hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
    <div className="min-w-0">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">{description}</p>
    </div>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="accent-[#FF3B5C] w-4 h-4 shrink-0"
    />
  </label>
);

const SelectRow: React.FC<{
  title: string;
  description: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}> = ({ title, description, value, options, onChange }) => (
  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-zinc-800/80">
    <div className="min-w-0">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">{description}</p>
    </div>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold shrink-0 max-w-[155px]"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </div>
);

export const SettingsPrivacyView: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    theme,
    themeMode,
    setThemeMode,
    currentUser,
    users,
    videos,
    reports,
    hiddenVideoIds,
    settings,
    settingsInitialCategory,
    offlineVideos,
    offlineStorageUsedMb,
    updateProfile,
    updatePrivacy,
    updateNotificationPrefs,
    updateSettingsSection,
    changePassword,
    logout,
    deactivateOwnAccount,
    deleteOwnAccount,
    requestAccountVerification,
    resetForYouFeed,
    unhideVideo,
    blockUser,
    unblockUser,
    muteUser,
    unmuteUser,
    toggleRestrictUser,
    updateVideoPermissions,
    approvePendingTag,
    removePendingTag,
    revokeDevice,
    toggleTrustedDevice,
    signOutOtherSessions,
    submitSupportProblem,
    switchDemoUser,
    setShowAdminDashboard,
    getUserById,
    pushToast,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId | null>(settingsInitialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // Category local states
  const [personalDisplay, setPersonalDisplay] = useState(currentUser?.displayName || '');
  const [personalUsername, setPersonalUsername] = useState(currentUser?.username || '');
  const [personalEmail, setPersonalEmail] = useState(currentUser?.email || '');
  const [personalPhone, setPersonalPhone] = useState(currentUser?.phoneNumber || '');
  const [personalBio, setPersonalBio] = useState(currentUser?.bio || '');
  const [personalCountry, setPersonalCountry] = useState(currentUser?.countryCode || 'US');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [commentKeywordInput, setCommentKeywordInput] = useState('');
  const [feedKeywordInput, setFeedKeywordInput] = useState('');
  const [isRefreshingFeed, setIsRefreshingFeed] = useState(false);
  const [blockSearch, setBlockSearch] = useState('');
  const [problemCat, setProblemCat] = useState('Playback & Video');
  const [problemDesc, setProblemDesc] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [supportTab, setSupportTab] = useState<'report' | 'history' | 'faq' | 'guidelines' | 'about'>('report');

  useEffect(() => {
    if (settingsInitialCategory) {
      setActiveCategory(settingsInitialCategory);
    }
  }, [settingsInitialCategory]);

  useEffect(() => {
    if (currentUser) {
      setPersonalDisplay(currentUser.displayName);
      setPersonalUsername(currentUser.username);
      setPersonalEmail(currentUser.email);
      setPersonalPhone(currentUser.phoneNumber || '');
      setPersonalBio(currentUser.bio);
      setPersonalCountry(currentUser.countryCode || 'US');
    }
  }, [currentUser]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SETTINGS_SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [searchQuery]);

  if (!currentUser) return null;

  const audienceOptions: { value: PrivacyAudience; label: string }[] = [
    { value: 'everyone', label: 'Everyone' },
    { value: 'following', label: 'People I Follow' },
    { value: 'no_one', label: 'No One' },
  ];

  const myVideos = videos.filter((v) => v.creatorId === currentUser.id);
  const myReports = reports.filter((r) => r.reporterId === currentUser.id);
  const country = getCountryByCode(currentUser.countryCode);

  const CATEGORY_GROUPS: {
    heading: string;
    items: {
      id: SettingsCategoryId;
      label: string;
      summary: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
      badge?: string;
    }[];
  }[] = [
    {
      heading: 'Account & Security',
      items: [
        {
          id: 'account',
          label: '1. Account',
          summary: `@${currentUser.username} · ${country.flag} ${country.name}`,
          icon: UserIcon,
        },
        {
          id: 'privacy',
          label: '2. Privacy',
          summary: currentUser.privacy.isPrivateAccount ? 'Private account' : 'Public account',
          icon: Lock,
        },
        {
          id: 'security',
          label: '3. Security',
          summary: settings.security.twoStepEnabled ? '2FA On' : '2FA Off · Password & devices',
          icon: ShieldCheck,
        },
      ],
    },
    {
      heading: 'Interactions & Safety',
      items: [
        {
          id: 'notifications',
          label: '4. Notifications',
          summary: currentUser.notifications.pushEnabled ? 'Push alerts enabled' : 'Paused',
          icon: Bell,
        },
        {
          id: 'direct_messages',
          label: '5. Direct Messages',
          summary: `From ${currentUser.privacy.whoCanMessage.replace('_', ' ')}`,
          icon: MessageCircle,
        },
        {
          id: 'comments',
          label: '6. Comments',
          summary: settings.comments.filterUnwantedComments ? 'Keyword filter active' : 'Standard',
          icon: MessageSquare,
        },
        {
          id: 'mentions_tags',
          label: '9. Mentions and Tags',
          summary: settings.mentionsAndTags.reviewTagsBeforeDisplay ? 'Manual tag review' : 'Auto display',
          icon: AtSign,
        },
        {
          id: 'block_mute',
          label: '10. Block and Mute',
          summary: `${currentUser.blockedUsers.length} blocked · ${currentUser.mutedUsers.length} muted`,
          icon: Ban,
        },
      ],
    },
    {
      heading: 'Content, Video & Offline Storage',
      items: [
        {
          id: 'content_preferences',
          label: '7. Content Preferences',
          summary: settings.contentPreferences.restrictedMode ? 'Restricted Mode On' : 'For You & keyword filters',
          icon: Sliders,
        },
        {
          id: 'video_settings',
          label: '8. Video Settings',
          summary: `Default: ${settings.videoSettings.defaultVisibility}`,
          icon: Film,
        },
        {
          id: 'offline_videos',
          label: 'Offline Videos',
          summary: `${offlineVideos.length} / ${settings.offline.maxVideos} saved · ${offlineStorageUsedMb} MB`,
          icon: Download,
          badge: `Max ${MAX_OFFLINE_VIDEOS_ALLOWED}`,
        },
      ],
    },
    {
      heading: 'Wellbeing, Display & Accessibility',
      items: [
        {
          id: 'screen_time',
          label: '11. Screen Time',
          summary:
            settings.screenTime.dailyLimitMinutes > 0
              ? `${Math.round(settings.screenTime.todaySeconds / 60)}m / ${settings.screenTime.dailyLimitMinutes}m today`
              : `${Math.round(settings.screenTime.todaySeconds / 60)}m today`,
          icon: Clock,
        },
        {
          id: 'display',
          label: '12. Display',
          summary: `${themeMode === 'system' ? `System (${theme})` : themeMode} · Text ${settings.display.textSize}`,
          icon: Monitor,
        },
        {
          id: 'language',
          label: '13. Language',
          summary: SUPPORTED_LANGUAGES.find((l) => l.code === currentUser.preferredLanguage)?.label || 'English',
          icon: Globe,
        },
        {
          id: 'accessibility',
          label: '14. Accessibility',
          summary: settings.accessibility.captionsEnabled ? 'Captions On' : 'Captions Off',
          icon: Accessibility,
        },
      ],
    },
    {
      heading: 'Support & About',
      items: [
        {
          id: 'help_support',
          label: '15. Help and Support',
          summary: 'Report problem, FAQs, Guidelines & About FANOTOK',
          icon: HelpCircle,
        },
      ],
    },
  ];

  const categoryTitles: Record<SettingsCategoryId, string> = {
    account: '1. Account',
    privacy: '2. Privacy',
    security: '3. Security',
    notifications: '4. Notifications',
    direct_messages: '5. Direct Messages',
    comments: '6. Comments',
    content_preferences: '7. Content Preferences',
    video_settings: '8. Video Settings',
    mentions_tags: '9. Mentions and Tags',
    block_mute: '10. Block and Mute',
    screen_time: '11. Screen Time',
    display: '12. Display',
    language: '13. Language',
    accessibility: '14. Accessibility',
    help_support: '15. Help and Support',
    offline_videos: 'Offline Videos',
  };

  if (activeCategory === 'offline_videos') {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-0 md:p-4">
        <div className="w-full h-full md:h-[90vh] md:max-w-2xl md:rounded-3xl overflow-hidden bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 shadow-2xl">
          <OfflineVideosView onBack={() => setActiveCategory(null)} />
        </div>
      </div>
    );
  }

  const handleSaveAccountInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({
      displayName: personalDisplay,
      username: personalUsername,
      email: personalEmail.trim(),
      phoneNumber: personalPhone.trim() || undefined,
      bio: personalBio,
      countryCode: personalCountry,
    });
    if (!res.ok && res.error) {
      pushToast('Update failed', res.error, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-0 md:p-4">
      <div className="w-full h-full md:h-[90vh] md:max-w-2xl md:rounded-3xl overflow-hidden bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col">
        {/* Top Sticky Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216]">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeCategory ? (
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
                aria-label="Back to Settings overview"
              >
                <ArrowLeft size={19} />
              </button>
            ) : (
              <FanotokMark size={24} />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-display font-bold truncate">
                {activeCategory ? categoryTitles[activeCategory] : 'Settings and Privacy'}
              </h2>
              {!activeCategory && (
                <p className="text-[11px] text-zinc-500">15 categories · Offline Videos (max 600)</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
            aria-label="Close Settings"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search Bar on Main Overview */}
        {!activeCategory && (
          <div className="shrink-0 px-4 py-3 bg-white dark:bg-[#121216] border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 60+ settings (e.g. offline, 2FA, screen time, captions)..."
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 pb-20">
          {/* Search Results View */}
          {!activeCategory && searchQuery.trim() !== '' && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide px-1">
                Matching Settings ({searchResults.length})
              </p>
              {searchResults.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
                  No settings found matching "{searchQuery}".
                </div>
              ) : (
                searchResults.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(entry.category);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 hover:border-[#FF3B5C] text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#FF3B5C]">{entry.categoryLabel}</p>
                      <p className="text-sm font-bold truncate">{entry.title}</p>
                      <p className="text-xs text-zinc-500 truncate">{entry.description}</p>
                    </div>
                    <ChevronRight size={17} className="text-zinc-400 shrink-0" />
                  </button>
                ))
              )}
            </div>
          )}

          {/* Main Overview Categories */}
          {!activeCategory && searchQuery.trim() === '' && (
            <>
              {/* Featured Offline Videos Banner */}
              <button
                type="button"
                onClick={() => setActiveCategory('offline_videos')}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#FF3B5C] to-[#FF7A00] text-white text-left flex items-center justify-between gap-3 shadow-lg hover:opacity-95 transition-opacity"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                    <Download size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-display font-bold">Offline Videos</p>
                      <span className="px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-mono-nums font-bold">
                        {offlineVideos.length} / {settings.offline.maxVideos}
                      </span>
                    </div>
                    <p className="text-xs text-white/90 truncate">
                      Watch saved videos offline · Choose 30 to 600 video limit · {offlineStorageUsedMb} MB used
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} className="shrink-0" />
              </button>

              {CATEGORY_GROUPS.map((group) => (
                <div key={group.heading} className="space-y-2">
                  <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider px-1">
                    {group.heading}
                  </h3>
                  <div className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveCategory(item.id)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold truncate">{item.label}</p>
                                {item.badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#FF3B5C]/15 text-[#FF3B5C] text-[10px] font-bold">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-500 truncate">{item.summary}</p>
                            </div>
                          </div>
                          <ChevronRight size={17} className="text-zinc-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Admin Panel & Quick Sample Account Switcher */}
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setShowAdminDashboard(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#FF3B5C]/15 text-[#FF3B5C] text-sm font-semibold"
                >
                  <Shield size={16} /> Open Admin Dashboard
                </button>
              )}

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <p className="text-xs font-semibold text-zinc-500">Switch Sample Account (Frontend Testing)</p>
                <div className="flex flex-wrap gap-2">
                  {users.slice(0, 6).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        switchDemoUser(u.id);
                        onClose();
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        u.id === currentUser.id
                          ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                          : 'border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {getCountryByCode(u.countryCode).flag} @{u.username}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm font-bold text-rose-500 hover:bg-rose-500/10"
              >
                <LogOut size={16} /> Log out (@{currentUser.username})
              </button>
            </>
          )}

          {/* 1. ACCOUNT */}
          {activeCategory === 'account' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSaveAccountInfo}
                className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3"
              >
                <h3 className="text-sm font-bold">Personal Information & Contact</h3>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Display Name</label>
                  <input
                    type="text"
                    required
                    value={personalDisplay}
                    onChange={(e) => setPersonalDisplay(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Username</label>
                    <input
                      type="text"
                      required
                      value={personalUsername}
                      onChange={(e) => setPersonalUsername(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Country / Region</label>
                    <CountrySelector
                      value={personalCountry}
                      onChange={(c) => setPersonalCountry(c.code)}
                      showDialCode={false}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    Email Address {currentUser.emailVerified ? '· Verified' : '· Unverified (Preview)'}
                  </label>
                  <input
                    type="email"
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    International Phone Number {currentUser.phoneVerified ? '· Verified' : ''}
                  </label>
                  <input
                    type="tel"
                    value={personalPhone}
                    onChange={(e) => setPersonalPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm font-mono-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Bio</label>
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={personalBio}
                    onChange={(e) => setPersonalBio(e.target.value)}
                    className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
                >
                  Save Account Details
                </button>
              </form>

              <button
                type="button"
                onClick={() => setActiveCategory('security')}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-left"
              >
                <div className="flex items-center gap-3">
                  <KeyRound size={18} className="text-[#FF3B5C]" />
                  <div>
                    <p className="text-sm font-semibold">Password Management</p>
                    <p className="text-xs text-zinc-500">Change password & manage two-step verification</p>
                  </div>
                </div>
                <ChevronRight size={17} className="text-zinc-400" />
              </button>

              {/* Account Verification */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold">Account Verification</p>
                    <p className="text-xs text-zinc-500">
                      {currentUser.isVerified
                        ? 'Your FANOTOK account has a Verified Badge.'
                        : settings.account.verificationRequested
                        ? 'Verification request queued for future Firebase review.'
                        : 'Apply for creator or public figure verification.'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      currentUser.isVerified
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : settings.account.verificationRequested
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {currentUser.isVerified
                      ? 'Verified'
                      : settings.account.verificationRequested
                      ? 'Pending'
                      : 'Not verified'}
                  </span>
                </div>
                {!currentUser.isVerified && !settings.account.verificationRequested && (
                  <div className="flex flex-wrap gap-2">
                    {(['creator', 'public_figure', 'brand'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => requestAccountVerification(cat)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-[#FF3B5C] hover:text-white text-xs font-semibold capitalize transition-colors"
                      >
                        Request as {cat.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Deactivate & Delete Account */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide">Account Lifecycle</p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDialog({
                        title: 'Deactivate FANOTOK Account?',
                        description:
                          'Your profile and videos will be temporarily hidden until you sign back in.',
                        confirmLabel: 'Deactivate Account',
                        onConfirm: deactivateOwnAccount,
                      })
                    }
                    className="px-4 py-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-semibold"
                  >
                    Deactivate Account
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDialog({
                        title: 'Permanently Delete Account?',
                        description:
                          'This erases your profile, videos, and local data permanently. This cannot be undone.',
                        confirmLabel: 'Delete Permanently',
                        danger: true,
                        onConfirm: deleteOwnAccount,
                      })
                    }
                    className="px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Trash2 size={14} /> Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. PRIVACY */}
          {activeCategory === 'privacy' && (
            <div className="space-y-3">
              <ToggleRow
                title="Private account"
                description="With a private account, only approved followers can view your videos and likes"
                checked={currentUser.privacy.isPrivateAccount}
                onChange={(checked) => updatePrivacy({ isPrivateAccount: checked })}
              />
              <ToggleRow
                title="Show country on profile"
                description={`Display ${country.flag} ${country.name} publicly on your profile`}
                checked={currentUser.privacy.showCountryOnProfile}
                onChange={(checked) => updatePrivacy({ showCountryOnProfile: checked })}
              />
              <SelectRow
                title="Who can follow me"
                description="Allow anyone to follow instantly or require approval"
                value={currentUser.privacy.whoCanFollow}
                options={[
                  { value: 'everyone', label: 'Everyone' },
                  { value: 'approval_required', label: 'Require Approval' },
                ]}
                onChange={(v) => {
                  const approval = v === 'approval_required';
                  updatePrivacy({
                    whoCanFollow: v as 'everyone' | 'approval_required',
                    isPrivateAccount: approval ? true : currentUser.privacy.isPrivateAccount,
                  });
                }}
              />
              <SelectRow
                title="Who can see my followers"
                description="Control who can open your Followers list"
                value={currentUser.privacy.whoCanSeeFollowers}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanSeeFollowers: v as PrivacyAudience })}
              />
              <SelectRow
                title="Who can see my following"
                description="Control who can view accounts you follow"
                value={currentUser.privacy.whoCanSeeFollowing}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanSeeFollowing: v as PrivacyAudience })}
              />
              <SelectRow
                title="Who can see liked videos"
                description="Keep your Liked tab private or share with followers"
                value={currentUser.privacy.whoCanSeeLikedVideos}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanSeeLikedVideos: v as PrivacyAudience })}
              />
              <SelectRow
                title="Who can view my profile"
                description="Limit profile access to everyone, followers, or nobody"
                value={currentUser.privacy.whoCanViewProfile}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanViewProfile: v as PrivacyAudience })}
              />
              <ToggleRow
                title="Profile view history"
                description="See who viewed your profile in the last 30 days (mutual when enabled)"
                checked={currentUser.privacy.profileViewHistoryEnabled}
                onChange={(checked) => updatePrivacy({ profileViewHistoryEnabled: checked })}
              />

              {currentUser.privacy.profileViewHistoryEnabled && (
                <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                    <Eye size={13} /> Recent Profile Views ({settings.profileViewHistory.length})
                  </p>
                  {settings.profileViewHistory.map((pv) => {
                    const viewer = getUserById(pv.viewerId);
                    if (!viewer) return null;
                    return (
                      <div key={pv.id} className="flex items-center justify-between text-xs py-1">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar src={viewer.avatarUrl} name={viewer.displayName} color={viewer.avatarColor} size="xs" />
                          <span className="font-semibold">@{viewer.username}</span>
                        </div>
                        <span className="text-zinc-400">{formatTimeAgo(pv.viewedAt)} ago</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. SECURITY */}
          {activeCategory === 'security' && (
            <div className="space-y-4">
              <ToggleRow
                title="Two-step verification (2FA)"
                description="Protect your account with an extra verification step during sign-in"
                checked={settings.security.twoStepEnabled}
                onChange={(checked) => {
                  updateSettingsSection('security', { twoStepEnabled: checked });
                  pushToast(checked ? '2-step verification enabled' : '2-step verification disabled');
                }}
              />

              {settings.security.twoStepEnabled && (
                <SelectRow
                  title="2FA verification method"
                  description="Choose your preferred second-factor challenge"
                  value={settings.security.twoStepMethod}
                  options={[
                    { value: 'authenticator', label: 'Authenticator App' },
                    { value: 'sms', label: 'SMS Code' },
                    { value: 'email', label: 'Email Code' },
                  ]}
                  onChange={(v) =>
                    updateSettingsSection('security', {
                      twoStepMethod: v as 'sms' | 'authenticator' | 'email',
                    })
                  }
                />
              )}

              <ToggleRow
                title="Security alerts"
                description="Get immediate warnings about new device logins or unusual activity"
                checked={settings.security.securityAlertsEnabled}
                onChange={(checked) => updateSettingsSection('security', { securityAlertsEnabled: checked })}
              />

              {/* Change Password */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = changePassword(curPass, newPass);
                  if (!res.ok && res.error) pushToast('Password update failed', res.error, 'error');
                  else {
                    setCurPass('');
                    setNewPass('');
                  }
                }}
                className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2.5"
              >
                <p className="text-sm font-bold">Change Password</p>
                <input
                  type="password"
                  required
                  value={curPass}
                  onChange={(e) => setCurPass(e.target.value)}
                  placeholder="Current password"
                  className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                />
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                >
                  Update Password
                </button>
              </form>

              {/* Manage Devices & Trusted Devices */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">Manage & Trusted Devices</p>
                  {settings.security.devices.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Sign out other devices?',
                          description: 'All devices except this session will need to sign in again.',
                          confirmLabel: 'Sign Out All Others',
                          onConfirm: signOutOtherSessions,
                        })
                      }
                      className="text-xs font-semibold text-rose-500 hover:underline"
                    >
                      Sign out others
                    </button>
                  )}
                </div>
                {settings.security.devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Smartphone size={16} className="text-zinc-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          {dev.name} {dev.isCurrent && <span className="text-emerald-500">(This device)</span>}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {dev.platform} · Active {formatTimeAgo(dev.lastActive)} ago
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleTrustedDevice(dev.id)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                          dev.isTrusted
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {dev.isTrusted ? 'Trusted' : 'Trust'}
                      </button>
                      {!dev.isCurrent && (
                        <button
                          type="button"
                          onClick={() => revokeDevice(dev.id)}
                          className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-500 text-[11px] font-semibold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Login Activity */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <p className="text-sm font-bold">Login Activity</p>
                {settings.security.loginActivity.map((act) => (
                  <div key={act.id} className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800">
                    <div>
                      <p className="font-semibold">{act.deviceName}</p>
                      <p className="text-zinc-500">
                        {act.location} · {act.ipMasked}
                      </p>
                    </div>
                    <span className="text-zinc-400">
                      {act.isCurrent ? 'Active now' : `${formatTimeAgo(act.timestamp)} ago`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. NOTIFICATIONS */}
          {activeCategory === 'notifications' && (
            <div className="space-y-3">
              <ToggleRow
                title="Push notifications"
                description="Master toggle for real-time in-app and device push alerts"
                checked={currentUser.notifications.pushEnabled}
                onChange={(checked) => updateNotificationPrefs({ pushEnabled: checked })}
              />
              <ToggleRow
                title="Email notifications"
                description="Weekly creator digest, security notices, and verification emails"
                checked={currentUser.notifications.emailEnabled}
                onChange={(checked) => updateNotificationPrefs({ emailEnabled: checked })}
              />
              <ToggleRow
                title="Notification sound chime"
                description="Play subtle audio feedback when receiving alerts or liking"
                checked={currentUser.notifications.soundEnabled}
                onChange={(checked) => updateNotificationPrefs({ soundEnabled: checked })}
              />
              <ToggleRow
                title="Like notifications"
                description="Notify when creators or followers like your videos"
                checked={currentUser.notifications.likes}
                onChange={(checked) => updateNotificationPrefs({ likes: checked })}
              />
              <ToggleRow
                title="Comment notifications"
                description="Notify on new comments and replies to your threads"
                checked={currentUser.notifications.comments}
                onChange={(checked) => updateNotificationPrefs({ comments: checked })}
              />
              <ToggleRow
                title="New follower notifications"
                description="Notify when someone follows you or sends a follow request"
                checked={currentUser.notifications.followers}
                onChange={(checked) => updateNotificationPrefs({ followers: checked })}
              />
              <ToggleRow
                title="Mentions and tags"
                description="Notify when another user @mentions or tags your profile"
                checked={currentUser.notifications.mentions}
                onChange={(checked) => updateNotificationPrefs({ mentions: checked })}
              />
              <ToggleRow
                title="Repost notifications"
                description="Notify when your videos are reposted or shared"
                checked={currentUser.notifications.reposts}
                onChange={(checked) => updateNotificationPrefs({ reposts: checked })}
              />
              <ToggleRow
                title="Message notifications"
                description="Notify for direct messages, voice notes, and group chats"
                checked={currentUser.notifications.messages}
                onChange={(checked) => updateNotificationPrefs({ messages: checked })}
              />
            </div>
          )}

          {/* 5. DIRECT MESSAGES */}
          {activeCategory === 'direct_messages' && (
            <div className="space-y-3">
              <SelectRow
                title="Who can message me"
                description="Choose who is permitted to start direct conversations with you"
                value={currentUser.privacy.whoCanMessage}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanMessage: v as PrivacyAudience })}
              />
              <ToggleRow
                title="Message requests"
                description="Place messages from people you don't follow into a separate Requests tab"
                checked={settings.directMessages.allowMessageRequests}
                onChange={(checked) => updateSettingsSection('directMessages', { allowMessageRequests: checked })}
              />
              <ToggleRow
                title="Read receipts"
                description="Let chat participants see when you've read their messages"
                checked={settings.directMessages.readReceipts}
                onChange={(checked) => updateSettingsSection('directMessages', { readReceipts: checked })}
              />
              <ToggleRow
                title="Typing status"
                description="Show live typing indicators while composing in Inbox"
                checked={settings.directMessages.typingStatus}
                onChange={(checked) => updateSettingsSection('directMessages', { typingStatus: checked })}
              />
              <SelectRow
                title="Group invitations"
                description="Control who can add you into new FANOTOK group chats"
                value={settings.directMessages.groupInvitations}
                options={audienceOptions}
                onChange={(v) =>
                  updateSettingsSection('directMessages', { groupInvitations: v as PrivacyAudience })
                }
              />
              <button
                type="button"
                onClick={() => setActiveCategory('block_mute')}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-left"
              >
                <div>
                  <p className="text-sm font-semibold">Blocked users</p>
                  <p className="text-xs text-zinc-500">
                    {currentUser.blockedUsers.length} account(s) blocked from messaging you
                  </p>
                </div>
                <ChevronRight size={17} className="text-zinc-400" />
              </button>
            </div>
          )}

          {/* 6. COMMENTS */}
          {activeCategory === 'comments' && (
            <div className="space-y-3">
              <SelectRow
                title="Who can comment"
                description="Choose who can leave comments on your uploaded videos"
                value={currentUser.privacy.whoCanComment}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanComment: v as PrivacyAudience })}
              />
              <ToggleRow
                title="Filter unwanted comments"
                description="Automatically hide spam, promotional links, and flagged comments"
                checked={settings.comments.filterUnwantedComments}
                onChange={(checked) => updateSettingsSection('comments', { filterUnwantedComments: checked })}
              />
              <ToggleRow
                title="Allow replies"
                description="Allow users to reply inside comment threads on your videos"
                checked={settings.comments.allowReplies}
                onChange={(checked) => updateSettingsSection('comments', { allowReplies: checked })}
              />
              <ToggleRow
                title="Comment notifications"
                description="Receive alerts when someone comments or replies on your videos"
                checked={currentUser.notifications.comments}
                onChange={(checked) => updateNotificationPrefs({ comments: checked })}
              />

              {/* Filter Keywords */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <p className="text-sm font-bold">Filter keywords</p>
                  <p className="text-xs text-zinc-500">
                    Comments containing any of these words will be hidden automatically
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const kw = commentKeywordInput.trim().toLowerCase();
                    if (!kw) return;
                    if (!settings.comments.filterKeywords.includes(kw)) {
                      updateSettingsSection('comments', {
                        filterKeywords: [...settings.comments.filterKeywords, kw],
                      });
                    }
                    setCommentKeywordInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={commentKeywordInput}
                    onChange={(e) => setCommentKeywordInput(e.target.value)}
                    placeholder="Add keyword to hide..."
                    className="flex-1 h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-10 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus size={14} /> Add
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {settings.comments.filterKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-medium"
                    >
                      {kw}
                      <button
                        type="button"
                        onClick={() =>
                          updateSettingsSection('comments', {
                            filterKeywords: settings.comments.filterKeywords.filter((k) => k !== kw),
                          })
                        }
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. CONTENT PREFERENCES */}
          {activeCategory === 'content_preferences' && (
            <div className="space-y-3">
              {/* Refresh For You Feed */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Refresh your For You feed</p>
                  <p className="text-xs text-zinc-500">
                    Start fresh by clearing hidden video overrides and resetting feed sorting
                    {settings.contentPreferences.lastFeedRefreshAt &&
                      ` · Last refreshed ${formatTimeAgo(settings.contentPreferences.lastFeedRefreshAt)} ago`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isRefreshingFeed}
                  onClick={() =>
                    setConfirmDialog({
                      title: 'Refresh For You feed?',
                      description:
                        'This restores hidden videos and refreshes your For You feed discovery order.',
                      confirmLabel: 'Refresh Feed',
                      onConfirm: () => {
                        setIsRefreshingFeed(true);
                        window.setTimeout(() => {
                          resetForYouFeed();
                          setIsRefreshingFeed(false);
                        }, 450);
                      },
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold shrink-0 inline-flex items-center gap-1.5"
                >
                  <RefreshCw size={13} className={isRefreshingFeed ? 'animate-spin' : ''} />
                  {isRefreshingFeed ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {/* Filter Feed Keywords */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <p className="text-sm font-bold">Filter video keywords</p>
                  <p className="text-xs text-zinc-500">
                    Videos with captions or hashtags matching these keywords are removed from your For You feed
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const kw = feedKeywordInput.trim().toLowerCase().replace(/^#/, '');
                    if (!kw) return;
                    if (!settings.contentPreferences.filterKeywords.includes(kw)) {
                      updateSettingsSection('contentPreferences', {
                        filterKeywords: [...settings.contentPreferences.filterKeywords, kw],
                      });
                    }
                    setFeedKeywordInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={feedKeywordInput}
                    onChange={(e) => setFeedKeywordInput(e.target.value)}
                    placeholder="Add keyword or hashtag..."
                    className="flex-1 h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-10 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
                  >
                    Filter
                  </button>
                </form>
                {settings.contentPreferences.filterKeywords.length === 0 ? (
                  <p className="text-xs text-zinc-400">No feed keywords filtered.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {settings.contentPreferences.filterKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-medium"
                      >
                        #{kw}
                        <button
                          type="button"
                          onClick={() =>
                            updateSettingsSection('contentPreferences', {
                              filterKeywords: settings.contentPreferences.filterKeywords.filter((k) => k !== kw),
                            })
                          }
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <ToggleRow
                title="Restricted content preferences"
                description="Limit videos tagged as mature or sensitive across For You & Discover"
                checked={settings.contentPreferences.restrictedMode}
                onChange={(checked) => updateSettingsSection('contentPreferences', { restrictedMode: checked })}
              />

              <button
                type="button"
                onClick={() => setActiveCategory('block_mute')}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-left"
              >
                <div>
                  <p className="text-sm font-semibold">Muted accounts</p>
                  <p className="text-xs text-zinc-500">
                    {currentUser.mutedUsers.length} muted creator(s) hidden from your feeds
                  </p>
                </div>
                <ChevronRight size={17} className="text-zinc-400" />
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('language')}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-left"
              >
                <div>
                  <p className="text-sm font-semibold">Language preferences</p>
                  <p className="text-xs text-zinc-500">
                    {settings.language.preferredVideoLanguages.length} preferred video languages selected
                  </p>
                </div>
                <ChevronRight size={17} className="text-zinc-400" />
              </button>
            </div>
          )}

          {/* 8. VIDEO SETTINGS */}
          {activeCategory === 'video_settings' && (
            <div className="space-y-3">
              <SelectRow
                title="Who can download my videos"
                description="Account-wide download and offline-save permission for your uploads"
                value={currentUser.privacy.whoCanDownload}
                options={[
                  { value: 'everyone', label: 'Everyone' },
                  { value: 'following', label: 'Followers Only' },
                  { value: 'off', label: 'Off' },
                ]}
                onChange={(v) => updatePrivacy({ whoCanDownload: v as 'everyone' | 'following' | 'off' })}
              />
              <ToggleRow
                title="Allow downloads (default for new uploads)"
                description="Automatically enable downloads & offline saving on new posts"
                checked={settings.videoSettings.defaultAllowDownload}
                onChange={(checked) => updateSettingsSection('videoSettings', { defaultAllowDownload: checked })}
              />
              <ToggleRow
                title="Allow reposts (default)"
                description="Let viewers repost your newly published videos to their feeds"
                checked={settings.videoSettings.defaultAllowRepost}
                onChange={(checked) => updateSettingsSection('videoSettings', { defaultAllowRepost: checked })}
              />
              <ToggleRow
                title="Allow comments (default)"
                description="Enable comments automatically on new video uploads"
                checked={settings.videoSettings.defaultAllowComments}
                onChange={(checked) => updateSettingsSection('videoSettings', { defaultAllowComments: checked })}
              />
              <ToggleRow
                title="Allow sharing"
                description="Allow viewers to copy links or forward your videos in chats"
                checked={settings.videoSettings.defaultAllowSharing}
                onChange={(checked) => updateSettingsSection('videoSettings', { defaultAllowSharing: checked })}
              />
              <SelectRow
                title="Default video visibility"
                description="Audience pre-selected in Create Studio when uploading"
                value={settings.videoSettings.defaultVisibility}
                options={[
                  { value: 'public', label: 'Public' },
                  { value: 'followers', label: 'Followers Only' },
                  { value: 'private', label: 'Private' },
                ]}
                onChange={(v) => updateSettingsSection('videoSettings', { defaultVisibility: v as VideoVisibility })}
              />

              {/* Manage Per-Video Permissions */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <p className="text-sm font-bold">Manage video permissions ({myVideos.length})</p>
                  <p className="text-xs text-zinc-500">
                    Update download, comment, repost, and visibility rules on your existing videos
                  </p>
                </div>
                {myVideos.length === 0 ? (
                  <p className="text-xs text-zinc-400">You have not published any videos yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {myVideos.map((v) => (
                      <div
                        key={v.id}
                        className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={v.posterUrl}
                            alt={v.caption}
                            referrerPolicy="no-referrer"
                            className="w-10 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate">{v.caption}</p>
                            <p className="text-[11px] text-zinc-500">{formatDuration(v.durationSec)}</p>
                          </div>
                          <select
                            value={v.visibility}
                            onChange={(e) =>
                              updateVideoPermissions(v.id, { visibility: e.target.value as VideoVisibility })
                            }
                            className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold"
                          >
                            <option value="public">Public</option>
                            <option value="followers">Followers</option>
                            <option value="private">Private</option>
                          </select>
                        </div>
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={v.allowDownload}
                              onChange={(e) => updateVideoPermissions(v.id, { allowDownload: e.target.checked })}
                              className="accent-[#FF3B5C]"
                            />
                            Downloads
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={v.allowComments}
                              onChange={(e) => updateVideoPermissions(v.id, { allowComments: e.target.checked })}
                              className="accent-[#FF3B5C]"
                            />
                            Comments
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={v.allowRepost}
                              onChange={(e) => updateVideoPermissions(v.id, { allowRepost: e.target.checked })}
                              className="accent-[#FF3B5C]"
                            />
                            Reposts
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. MENTIONS AND TAGS */}
          {activeCategory === 'mentions_tags' && (
            <div className="space-y-3">
              <SelectRow
                title="Who can mention me"
                description="Control who can type @username to mention you"
                value={currentUser.privacy.whoCanMention}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanMention: v as PrivacyAudience })}
              />
              <SelectRow
                title="Who can tag me"
                description="Control who can tag your account in video posts"
                value={currentUser.privacy.whoCanTag}
                options={audienceOptions}
                onChange={(v) => updatePrivacy({ whoCanTag: v as PrivacyAudience })}
              />
              <ToggleRow
                title="Review tags before showing"
                description="Manually approve tagged videos before they link to your profile"
                checked={settings.mentionsAndTags.reviewTagsBeforeDisplay}
                onChange={(checked) =>
                  updateSettingsSection('mentionsAndTags', { reviewTagsBeforeDisplay: checked })
                }
              />
              <ToggleRow
                title="Mention notifications"
                description="Get alerted when creators mention or tag you"
                checked={currentUser.notifications.mentions}
                onChange={(checked) => updateNotificationPrefs({ mentions: checked })}
              />

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <p className="text-sm font-bold">
                  Pending Tag Reviews ({settings.mentionsAndTags.pendingTaggedVideoIds.length})
                </p>
                {settings.mentionsAndTags.pendingTaggedVideoIds.length === 0 ? (
                  <p className="text-xs text-zinc-400">No pending tagged videos to review.</p>
                ) : (
                  settings.mentionsAndTags.pendingTaggedVideoIds.map((vid) => {
                    const v = videos.find((x) => x.id === vid);
                    if (!v) return null;
                    const c = getUserById(v.creatorId);
                    return (
                      <div key={vid} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={v.posterUrl} alt={v.caption} referrerPolicy="no-referrer" className="w-10 h-12 rounded-lg object-cover shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">@{c?.username || 'creator'}</p>
                            <p className="text-[11px] text-zinc-500 truncate">{v.caption}</p>
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => approvePendingTag(vid)}
                            className="px-2.5 py-1 rounded-lg bg-[#FF3B5C] text-white text-[11px] font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => removePendingTag(vid)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-[11px] font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 10. BLOCK AND MUTE */}
          {activeCategory === 'block_mute' && (
            <div className="space-y-4">
              {/* Blocked Accounts */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <h4 className="text-sm font-bold">Blocked Accounts ({currentUser.blockedUsers.length})</h4>
                {currentUser.blockedUsers.length === 0 ? (
                  <p className="text-xs text-zinc-500">No blocked users.</p>
                ) : (
                  <div className="space-y-2">
                    {currentUser.blockedUsers.map((bid) => {
                      const bu = getUserById(bid);
                      if (!bu) return null;
                      return (
                        <div key={bid} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                          <span className="text-xs font-semibold">@{bu.username}</span>
                          <button
                            type="button"
                            onClick={() => unblockUser(bid)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold"
                          >
                            Unblock
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Muted Accounts */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <h4 className="text-sm font-bold">Muted Accounts ({currentUser.mutedUsers.length})</h4>
                {currentUser.mutedUsers.length === 0 ? (
                  <p className="text-xs text-zinc-500">No muted users.</p>
                ) : (
                  <div className="space-y-2">
                    {currentUser.mutedUsers.map((mid) => {
                      const mu = getUserById(mid);
                      if (!mu) return null;
                      return (
                        <div key={mid} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                          <span className="text-xs font-semibold">@{mu.username}</span>
                          <button
                            type="button"
                            onClick={() => unmuteUser(mid)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold"
                          >
                            Unmute
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hidden Content */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <h4 className="text-sm font-bold">Hidden Content ({hiddenVideoIds.length})</h4>
                {hiddenVideoIds.length === 0 ? (
                  <p className="text-xs text-zinc-500">No hidden videos.</p>
                ) : (
                  <div className="space-y-2">
                    {hiddenVideoIds.map((vid) => {
                      const v = videos.find((x) => x.id === vid);
                      if (!v) return null;
                      return (
                        <div key={vid} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                          <span className="text-xs truncate">{v.caption}</span>
                          <button
                            type="button"
                            onClick={() => unhideVideo(vid)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold shrink-0"
                          >
                            Unhide
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Manage Restrictions */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <h4 className="text-sm font-bold">Manage Restrictions</h4>
                  <p className="text-xs text-zinc-500">
                    Search accounts to block, mute, or restrict interactions
                  </p>
                </div>
                <input
                  type="text"
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder="Search creators..."
                  className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs"
                />
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {users
                    .filter(
                      (u) =>
                        u.id !== currentUser.id &&
                        (!blockSearch.trim() ||
                          u.username.toLowerCase().includes(blockSearch.toLowerCase()) ||
                          u.displayName.toLowerCase().includes(blockSearch.toLowerCase()))
                    )
                    .slice(0, 6)
                    .map((u) => {
                      const isBlocked = currentUser.blockedUsers.includes(u.id);
                      const isMutedU = currentUser.mutedUsers.includes(u.id);
                      const isRestricted = settings.blockAndMute.restrictedUserIds.includes(u.id);
                      return (
                        <div key={u.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                          <span className="text-xs font-semibold truncate">@{u.username}</span>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleRestrictUser(u.id)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                                isRestricted ? 'bg-amber-500/20 text-amber-500' : 'bg-zinc-200 dark:bg-zinc-800'
                              }`}
                            >
                              {isRestricted ? 'Restricted' : 'Restrict'}
                            </button>
                            <button
                              type="button"
                              onClick={() => (isMutedU ? unmuteUser(u.id) : muteUser(u.id))}
                              className="px-2 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-[11px] font-semibold"
                            >
                              {isMutedU ? 'Unmute' : 'Mute'}
                            </button>
                            <button
                              type="button"
                              onClick={() => (isBlocked ? unblockUser(u.id) : blockUser(u.id))}
                              className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-semibold"
                            >
                              {isBlocked ? 'Unblock' : 'Block'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* 11. SCREEN TIME */}
          {activeCategory === 'screen_time' && (
            <div className="space-y-4">
              {/* Screen Time Dashboard */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wide">
                      Screen Time Dashboard
                    </p>
                    <p className="text-2xl font-display font-bold font-mono-nums mt-0.5">
                      {Math.floor(settings.screenTime.todaySeconds / 60)}m{' '}
                      <span className="text-sm font-normal text-zinc-500">today</span>
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
                    {settings.screenTime.dailyLimitMinutes > 0
                      ? `Goal: ${settings.screenTime.dailyLimitMinutes}m/day`
                      : 'No daily limit'}
                  </span>
                </div>

                {/* 7-day chart */}
                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'].map((day, idx) => {
                    const mins = settings.screenTime.weeklyMinutes[idx] || 0;
                    const maxM = Math.max(60, ...settings.screenTime.weeklyMinutes);
                    const hPct = Math.max(8, Math.round((mins / maxM) * 100));
                    return (
                      <div key={day} className="flex flex-col items-center gap-1 h-full justify-end">
                        <span className="text-[10px] font-mono-nums text-zinc-400">{mins}m</span>
                        <div className="w-full max-w-[26px] flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-lg transition-all ${
                              idx === 6 ? 'bg-[#FF3B5C]' : 'bg-zinc-300 dark:bg-zinc-700'
                            }`}
                            style={{ height: `${hPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500 font-medium">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <SelectRow
                title="Daily screen time"
                description="Get a gentle reminder when you reach your daily watch-time goal"
                value={String(settings.screenTime.dailyLimitMinutes)}
                options={[
                  { value: '0', label: 'Off' },
                  { value: '30', label: '30 minutes' },
                  { value: '45', label: '45 minutes' },
                  { value: '60', label: '60 minutes' },
                  { value: '90', label: '90 minutes' },
                  { value: '120', label: '120 minutes' },
                ]}
                onChange={(v) => updateSettingsSection('screenTime', { dailyLimitMinutes: Number(v) })}
              />

              <SelectRow
                title="Break reminders"
                description="Schedule periodic pause prompts during long sessions"
                value={String(settings.screenTime.breakReminderMinutes)}
                options={[
                  { value: '0', label: 'Off' },
                  { value: '15', label: 'Every 15 mins' },
                  { value: '30', label: 'Every 30 mins' },
                  { value: '60', label: 'Every 60 mins' },
                ]}
                onChange={(v) => updateSettingsSection('screenTime', { breakReminderMinutes: Number(v) })}
              />

              <ToggleRow
                title="Sleep reminders"
                description="Mute notifications and remind you to wind down during sleep hours"
                checked={settings.screenTime.sleepReminderEnabled}
                onChange={(checked) => updateSettingsSection('screenTime', { sleepReminderEnabled: checked })}
              />

              {settings.screenTime.sleepReminderEnabled && (
                <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Bedtime starts</label>
                    <input
                      type="time"
                      value={settings.screenTime.sleepStartTime}
                      onChange={(e) => updateSettingsSection('screenTime', { sleepStartTime: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-mono-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Wake up</label>
                    <input
                      type="time"
                      value={settings.screenTime.sleepEndTime}
                      onChange={(e) => updateSettingsSection('screenTime', { sleepEndTime: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-mono-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 12. DISPLAY */}
          {activeCategory === 'display' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <p className="text-sm font-bold">Theme Appearance</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'dark', label: 'Dark mode', icon: Moon },
                      { key: 'light', label: 'Light mode', icon: Sun },
                      { key: 'system', label: 'System default', icon: Monitor },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = themeMode === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setThemeMode(opt.key as ThemeMode)}
                        className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900'
                        }`}
                      >
                        <Icon size={18} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <p className="text-sm font-bold">Text size</p>
                  <p className="text-xs text-zinc-500">Adjust reading scale across FANOTOK screens</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as TextSizeOption[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateSettingsSection('display', { textSize: sz })}
                      className={`py-2.5 rounded-xl border text-xs font-semibold capitalize ${
                        settings.display.textSize === sz
                          ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <ToggleRow
                title="Video autoplay"
                description="Automatically start playing active videos when swiping through feeds"
                checked={settings.display.videoAutoplay}
                onChange={(checked) => updateSettingsSection('display', { videoAutoplay: checked })}
              />
            </div>
          )}

          {/* 13. LANGUAGE */}
          {activeCategory === 'language' && (
            <div className="space-y-4">
              <SelectRow
                title="App language"
                description="Interface language for navigation, buttons, and RTL layout"
                value={currentUser.preferredLanguage || 'en'}
                options={SUPPORTED_LANGUAGES.map((l) => ({
                  value: l.code,
                  label: `${l.label} (${l.nativeLabel})`,
                }))}
                onChange={(val) => updateProfile({ preferredLanguage: val })}
              />

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div>
                  <p className="text-sm font-bold">Preferred video languages</p>
                  <p className="text-xs text-zinc-500">
                    Choose languages you want prioritized in For You and Discover
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const selected = settings.language.preferredVideoLanguages.includes(lang.code);
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          const next = selected
                            ? settings.language.preferredVideoLanguages.filter((c) => c !== lang.code)
                            : [...settings.language.preferredVideoLanguages, lang.code];
                          updateSettingsSection('language', {
                            preferredVideoLanguages: next.length > 0 ? next : ['en'],
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          selected
                            ? 'border-[#FF3B5C] bg-[#FF3B5C]/15 text-[#FF3B5C]'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900'
                        }`}
                      >
                        {lang.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ToggleRow
                title="Translation preferences"
                description="Show auto-translation support for captions and comments"
                checked={settings.language.autoTranslateCaptions}
                onChange={(checked) => updateSettingsSection('language', { autoTranslateCaptions: checked })}
              />

              {settings.language.autoTranslateCaptions && (
                <SelectRow
                  title="Translate captions into"
                  description="Target language for translated video descriptions"
                  value={settings.language.translateToLanguage}
                  options={SUPPORTED_LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
                  onChange={(v) => updateSettingsSection('language', { translateToLanguage: v })}
                />
              )}
            </div>
          )}

          {/* 14. ACCESSIBILITY */}
          {activeCategory === 'accessibility' && (
            <div className="space-y-3">
              <ToggleRow
                title="Captions"
                description="Show crisp closed-caption overlays on active videos and offline playback"
                checked={settings.accessibility.captionsEnabled}
                onChange={(checked) => updateSettingsSection('accessibility', { captionsEnabled: checked })}
              />
              <ToggleRow
                title="Reduced animations"
                description="Reduce motion effects, zoom transitions, and kinetic bounce animations"
                checked={settings.accessibility.reducedAnimations}
                onChange={(checked) => updateSettingsSection('accessibility', { reducedAnimations: checked })}
              />
              <ToggleRow
                title="Screen reader support"
                description="Enable high-visibility keyboard focus rings and descriptive announcements"
                checked={settings.accessibility.screenReaderSupport}
                onChange={(checked) => updateSettingsSection('accessibility', { screenReaderSupport: checked })}
              />
              <ToggleRow
                title="High contrast video controls"
                description="Strengthen backdrop contrast behind player icons and labels"
                checked={settings.accessibility.highContrastControls}
                onChange={(checked) => updateSettingsSection('accessibility', { highContrastControls: checked })}
              />
              <ToggleRow
                title="Photosensitive video warnings"
                description="Display safety notices before flashing or high-strobe clips"
                checked={settings.accessibility.photosensitiveWarning}
                onChange={(checked) => updateSettingsSection('accessibility', { photosensitiveWarning: checked })}
              />
            </div>
          )}

          {/* 15. HELP AND SUPPORT */}
          {activeCategory === 'help_support' && (
            <div className="space-y-4">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { key: 'report', label: 'Report a Problem' },
                    { key: 'history', label: `History (${myReports.length})` },
                    { key: 'faq', label: 'Help Center' },
                    { key: 'guidelines', label: 'Guidelines' },
                    { key: 'about', label: 'About FANOTOK' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSupportTab(t.key)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                      supportTab === t.key
                        ? 'bg-[#FF3B5C] text-white'
                        : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {supportTab === 'report' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!problemDesc.trim()) return;
                    submitSupportProblem(problemCat, problemDesc);
                    setProblemDesc('');
                    setSupportTab('history');
                  }}
                  className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3"
                >
                  <p className="text-sm font-bold">Report a problem</p>
                  <select
                    value={problemCat}
                    onChange={(e) => setProblemCat(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-medium"
                  >
                    <option value="Playback & Video">Playback & Video</option>
                    <option value="Offline Downloads">Offline Downloads</option>
                    <option value="Account & Login">Account & Login</option>
                    <option value="Privacy & Safety">Privacy & Safety</option>
                    <option value="Other Feedback">Other Feedback</option>
                  </select>
                  <textarea
                    rows={4}
                    required
                    value={problemDesc}
                    onChange={(e) => setProblemDesc(e.target.value)}
                    placeholder="Describe what happened so we can help..."
                    className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
                  >
                    Submit Problem Report
                  </button>
                </form>
              )}

              {supportTab === 'history' && (
                <div className="space-y-2.5">
                  {myReports.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
                      You have not submitted any reports yet.
                    </div>
                  ) : (
                    myReports.map((r) => (
                      <div
                        key={r.id}
                        className="p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-xs space-y-1"
                      >
                        <div className="flex justify-between font-bold">
                          <span>
                            {r.targetType} · {r.reason}
                          </span>
                          <span className="capitalize text-amber-500">{r.status}</span>
                        </div>
                        {r.details && <p className="text-zinc-500">{r.details}</p>}
                        <p className="text-[11px] text-zinc-400">{formatTimeAgo(r.createdAt)} ago</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {supportTab === 'faq' && (
                <div className="space-y-2">
                  {HELP_CENTER_FAQS.map((faq, i) => (
                    <div
                      key={faq.q}
                      className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                        className="w-full flex items-center justify-between gap-3 p-4 text-left text-xs sm:text-sm font-semibold"
                      >
                        <span>{faq.q}</span>
                        <ChevronRight
                          size={16}
                          className={`shrink-0 transition-transform ${expandedFaq === i ? 'rotate-90' : ''}`}
                        />
                      </button>
                      {expandedFaq === i && (
                        <div className="px-4 pb-4 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {supportTab === 'guidelines' && (
                <div className="space-y-2.5">
                  {COMMUNITY_GUIDELINES.map((g) => (
                    <div
                      key={g.title}
                      className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-1"
                    >
                      <p className="text-sm font-bold flex items-center gap-1.5">
                        <UserCheck size={15} className="text-[#FF3B5C]" /> {g.title}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{g.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {supportTab === 'about' && (
                <div className="p-5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3 text-center">
                  <div className="flex justify-center">
                    <FanotokMark size={44} />
                  </div>
                  <div>
                    <h4 className="text-lg font-display font-extrabold">FANOTOK</h4>
                    <p className="text-xs text-zinc-500">Short Video Social Media Platform · Version 2.4.0 (Web/Android Preview)</p>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                    Built with original FANOTOK branding, global creator profiles across {COUNTRIES.length}+ countries,
                    15-category Settings & Privacy, and Offline Videos supporting up to 600 saved clips.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmDialog.danger ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'
                }`}
              >
                <AlertTriangle size={19} />
              </div>
              <div>
                <h4 className="text-sm font-bold">{confirmDialog.title}</h4>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{confirmDialog.description}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  fn();
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold ${
                  confirmDialog.danger ? 'bg-rose-600' : 'bg-[#FF3B5C]'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
