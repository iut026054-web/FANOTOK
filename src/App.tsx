import React, { useEffect } from 'react';
import {
  Clock,
  Compass,
  Home,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Shield,
  Sun,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboard } from './components/AdminDashboard';
import { FanotokMark, ToastStack, UserAvatar } from './components/BrandLogo';
import { CreateStudio } from './components/CreateStudio';
import { DiscoverView } from './components/DiscoverView';
import { FriendsView } from './components/FriendsView';
import { InboxView } from './components/InboxView';
import { AuthModal, ProfileView } from './components/ProfileView';
import { SettingsPrivacyView } from './components/SettingsPrivacyView';
import { VideoFeed } from './components/VideoFeed';
import { NavTab } from './types';
import { getLanguageOption, tLabel } from './utils/i18n';

const AppShell: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    currentUser,
    settings,
    unreadMessagesCount,
    unreadNotificationsCount,
    showAdminDashboard,
    setShowAdminDashboard,
    showSettingsModal,
    setShowSettingsModal,
    openSettingsAt,
    showAuthModal,
    setShowAuthModal,
    openUserProfile,
    openHashtagPage,
  } = useApp();

  const [dismissedScreenBanner, setDismissedScreenBanner] = React.useState(false);
  const dailyLimitMins = settings.screenTime.dailyLimitMinutes;
  const todayMins = Math.floor(settings.screenTime.todaySeconds / 60);
  const showScreenTimeAlert = !dismissedScreenBanner && dailyLimitMins > 0 && todayMins >= dailyLimitMins;

  const langCode = currentUser?.preferredLanguage;

  useEffect(() => {
    const langOpt = getLanguageOption(langCode);
    document.documentElement.dir = langOpt.dir;
    document.documentElement.lang = langOpt.code;
  }, [langCode]);

  const totalInboxBadge = unreadMessagesCount + unreadNotificationsCount;

  const mobileNavItems: { key: NavTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { key: 'home', label: tLabel(langCode, 'nav.home'), icon: Home },
    { key: 'friends', label: tLabel(langCode, 'nav.friends'), icon: Users },
    { key: 'create', label: tLabel(langCode, 'nav.create'), icon: Plus },
    { key: 'inbox', label: tLabel(langCode, 'nav.inbox'), icon: MessageSquare },
    { key: 'profile', label: tLabel(langCode, 'nav.profile'), icon: UserIcon },
  ];

  const desktopNavItems: { key: NavTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { key: 'home', label: tLabel(langCode, 'nav.home'), icon: Home },
    { key: 'friends', label: tLabel(langCode, 'nav.friends'), icon: Users },
    { key: 'discover', label: tLabel(langCode, 'nav.discover'), icon: Compass },
    { key: 'create', label: tLabel(langCode, 'nav.create'), icon: Plus },
    { key: 'inbox', label: tLabel(langCode, 'nav.inbox'), icon: MessageSquare },
    { key: 'profile', label: tLabel(langCode, 'nav.profile'), icon: UserIcon },
  ];

  const handleNavClick = (tab: NavTab) => {
    if (tab === 'discover') {
      openHashtagPage('');
    }
    if (tab === 'profile' && currentUser) {
      openUserProfile(currentUser.id);
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="w-screen h-[100dvh] overflow-hidden flex flex-col md:flex-row bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex w-60 lg:w-64 shrink-0 flex-col justify-between border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] p-4">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 px-2 py-1 text-left"
          >
            <FanotokMark size={30} />
            <span className="font-display font-extrabold text-xl tracking-tight">FANOTOK</span>
          </button>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              const isCreate = item.key === 'create';

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isCreate
                      ? 'bg-[#FF3B5C] text-white hover:opacity-95 my-2'
                      : isActive
                      ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </span>
                  {item.key === 'inbox' && totalInboxBadge > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3B5C] text-white text-[11px] font-mono-nums flex items-center justify-center">
                      {totalInboxBadge}
                    </span>
                  )}
                </button>
              );
            })}

            {currentUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowAdminDashboard(true)}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
              >
                <Shield size={19} />
                <span>Admin Panel</span>
              </button>
            )}
          </nav>
        </div>

        {/* Bottom Desktop Controls: Theme, Settings & Account */}
        <div className="space-y-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          {currentUser && (
            <button
              type="button"
              onClick={() => openSettingsAt(null)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold"
            >
              <span className="flex items-center gap-2.5">
                <Settings size={16} />
                <span>Settings & Privacy</span>
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold"
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} className="text-amber-500" />}
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => openUserProfile(currentUser.id)}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
            >
              <UserAvatar
                src={currentUser.avatarUrl}
                name={currentUser.displayName}
                color={currentUser.avatarColor}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{currentUser.displayName}</p>
                <p className="text-[11px] text-zinc-500 truncate">@{currentUser.username}</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
            >
              Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 h-full overflow-hidden relative">
        {activeTab === 'home' && <VideoFeed />}
        {activeTab === 'friends' && <FriendsView />}
        {activeTab === 'discover' && <DiscoverView />}
        {activeTab === 'create' && <CreateStudio />}
        {activeTab === 'inbox' && <InboxView />}
        {activeTab === 'profile' && <ProfileView />}
      </div>

      {/* Mobile Bottom Navigation Bar (Black bar, White icons & labels, 5 Tabs) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-5 items-center bg-black border-t border-white/15 text-white px-1"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;

          if (item.key === 'create') {
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick('create')}
                className="flex flex-col items-center justify-center min-h-[44px] active:scale-95 transition-transform"
                aria-label="Create video"
              >
                <span className="relative inline-flex items-center justify-center w-12 h-8 rounded-xl bg-gradient-to-r from-[#25F4EE] via-[#FF3B5C] to-[#FF7A00] p-[2px] shadow-lg">
                  <span className="w-full h-full rounded-[10px] bg-white text-black flex items-center justify-center">
                    <Plus size={20} strokeWidth={3} />
                  </span>
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.key)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-all duration-150 ${
                isActive ? 'text-white' : 'text-white/65 hover:text-white/90'
              }`}
            >
              {/* Selected Tab Indicator */}
              <span
                className={`absolute top-0 w-7 h-[2.5px] rounded-full transition-all duration-200 ${
                  isActive ? 'bg-[#FF3B5C] opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                }`}
              />
              <div className="relative flex items-center justify-center">
                <Icon
                  size={21}
                  className={isActive ? 'text-white scale-105 transition-transform' : 'text-white/70'}
                />
                {item.key === 'inbox' && totalInboxBadge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3B5C] text-white text-[10px] font-mono-nums font-bold flex items-center justify-center">
                    {totalInboxBadge > 99 ? '99+' : totalInboxBadge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap ${
                  isActive ? 'font-bold text-white' : 'font-medium text-white/70'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Screen Time Daily Goal Reminder */}
      {showScreenTimeAlert && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[65] w-[92%] max-w-md px-3.5 py-2.5 rounded-2xl bg-zinc-900/95 text-white border border-amber-500/40 shadow-2xl flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Clock size={16} className="text-amber-400 shrink-0" />
            <span className="truncate">
              Daily screen time goal reached ({todayMins}m / {dailyLimitMins}m). Time for a break?
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openSettingsAt('screen_time')}
              className="px-2 py-1 rounded-lg bg-amber-500 text-black font-semibold"
            >
              Manage
            </button>
            <button
              type="button"
              onClick={() => setDismissedScreenBanner(true)}
              className="p-1 text-zinc-400 hover:text-white"
              aria-label="Dismiss reminder"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Global Overlays */}
      <ToastStack />
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      {showSettingsModal && <SettingsPrivacyView onClose={() => setShowSettingsModal(false)} />}
      {showAdminDashboard && <AdminDashboard />}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
