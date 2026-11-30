import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_COLLECTIONS,
  INITIAL_COMMENTS,
  INITIAL_CONVERSATIONS,
  INITIAL_HASHTAGS,
  INITIAL_MESSAGES,
  INITIAL_MUSIC_TRACKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPORTS,
  INITIAL_STORIES,
  INITIAL_USERS,
  INITIAL_VIDEOS,
  SCENE_IMAGES,
} from '../data/mockData';
import {
  AppNotification,
  AppSettingsState,
  ChatMessage,
  Conversation,
  DownloadQuality,
  FeedMode,
  FeedPageCursor,
  HashtagRecord,
  MessageAttachmentType,
  ModerationReport,
  MusicTrack,
  NavTab,
  NotificationPreferences,
  NotificationType,
  OfflineDownloadTask,
  OfflineVideoItem,
  OfflineVideoLimit,
  PrivacySettings,
  ReportReason,
  ReportTargetType,
  SavedCollection,
  SettingsCategoryId,
  StoryItem,
  ThemeMode,
  ToastItem,
  User,
  VideoComment,
  VideoPost,
  VideoVisibility,
} from '../types';
import { getCountryByCode } from '../data/countries';
import { audioEngine } from '../utils/audioEngine';
import { extractHashtags, extractMentions } from '../utils/formatters';
import {
  createDefaultAppSettings,
  MAX_OFFLINE_VIDEOS_ALLOWED,
  mergeAppSettings,
  QUALITY_PRESETS,
} from '../utils/settingsDefaults';

interface AppContextValue {
  // Theme & Navigation
  theme: 'dark' | 'light';
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  feedMode: FeedMode;
  setFeedMode: (mode: FeedMode) => void;
  activeVideoId: string | null;
  setActiveVideoId: (id: string | null) => void;
  pendingCommentsVideoId: string | null;
  setPendingCommentsVideoId: (id: string | null) => void;
  viewingUserId: string | null;
  openUserProfile: (userId: string) => void;
  viewingHashtag: string | null;
  openHashtagPage: (tag: string) => void;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  showAdminDashboard: boolean;
  setShowAdminDashboard: (open: boolean) => void;
  showSettingsModal: boolean;
  setShowSettingsModal: (open: boolean) => void;
  settingsInitialCategory: SettingsCategoryId | null;
  openSettingsAt: (category?: SettingsCategoryId | null) => void;
  showAuthModal: boolean;
  setShowAuthModal: (open: boolean) => void;

  // Data
  users: User[];
  currentUser: User | null;
  videos: VideoPost[];
  visibleFeedVideos: VideoPost[];
  paginatedFeedVideos: VideoPost[];
  feedCursor: FeedPageCursor;
  isLoadingMoreFeed: boolean;
  loadMoreFeedVideos: () => void;
  comments: VideoComment[];
  musicTracks: MusicTrack[];
  collections: SavedCollection[];
  stories: StoryItem[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  reports: ModerationReport[];
  hashtags: HashtagRecord[];
  hiddenVideoIds: string[];
  recentSearches: string[];
  toasts: ToastItem[];
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;

  // Helpers
  getUserById: (id: string) => User | undefined;
  getUserByUsername: (username: string) => User | undefined;
  getTrackById: (id: string) => MusicTrack;
  isVideoSavedByCurrentUser: (videoId: string) => boolean;
  pushToast: (title: string, subtitle?: string, variant?: ToastItem['variant']) => void;
  addRecentSearch: (term: string) => void;
  removeRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  // Auth Actions
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  register: (params: {
    username: string;
    displayName: string;
    authMethod: 'email' | 'phone';
    email?: string;
    phoneNumber?: string;
    countryCode: string;
    preferredLanguage?: string;
    password: string;
    emailVerified?: boolean;
    phoneVerified?: boolean;
  }) => {
    ok: boolean;
    error?: string;
  };
  resetPassword: (email: string, newPassword: string) => { ok: boolean; error?: string };
  changePassword: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string };
  logout: () => void;
  deleteOwnAccount: () => void;
  switchDemoUser: (userId: string) => void;

  // Video & Interaction Actions
  publishVideo: (payload: {
    caption: string;
    mediaType: 'video' | 'motion-reel';
    videoUrl?: string;
    posterUrl: string;
    musicId: string;
    customAudioName?: string;
    durationSec: number;
    trimStart: number;
    trimEnd: number;
    visibility: VideoVisibility;
    allowDownload: boolean;
    allowComments: boolean;
    allowRepost: boolean;
    taggedUserIds: string[];
  }) => VideoPost | null;
  deleteVideo: (videoId: string) => void;
  incrementVideoView: (videoId: string) => void;
  toggleLikeVideo: (videoId: string) => void;
  toggleRepostVideo: (videoId: string) => void;
  toggleSaveVideo: (videoId: string, collectionId?: string) => void;
  createCollection: (name: string, isPrivate: boolean, initialVideoId?: string) => void;
  recordVideoShare: (videoId: string, channelLabel?: string) => void;
  hideVideo: (videoId: string) => void;

  // Comment Actions
  addComment: (videoId: string, text: string) => { ok: boolean; error?: string };
  replyToComment: (
    commentId: string,
    text: string,
    replyToReplyId?: string,
    replyToUsername?: string
  ) => { ok: boolean; error?: string };
  toggleLikeComment: (commentId: string, replyId?: string) => void;
  toggleCreatorHeartComment: (commentId: string, replyId?: string) => void;
  togglePinComment: (commentId: string) => void;
  deleteComment: (commentId: string, replyId?: string) => void;

  // Profile & Follow Actions
  updateProfile: (
    patch: Partial<
      Pick<
        User,
        | 'displayName'
        | 'username'
        | 'email'
        | 'phoneNumber'
        | 'bio'
        | 'website'
        | 'avatarUrl'
        | 'coverUrl'
        | 'countryCode'
        | 'preferredLanguage'
      >
    >
  ) => {
    ok: boolean;
    error?: string;
  };
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  toggleFollow: (targetUserId: string) => void;
  acceptFollowRequest: (requesterId: string) => void;
  declineFollowRequest: (requesterId: string) => void;
  removeFollower: (followerId: string) => void;

  // Complete Settings & Privacy + Offline Videos (Max 600)
  settings: AppSettingsState;
  updateSettingsSection: <K extends keyof AppSettingsState>(
    section: K,
    patch: Partial<AppSettingsState[K]>
  ) => void;
  deactivateOwnAccount: () => void;
  requestAccountVerification: (category: 'creator' | 'public_figure' | 'brand') => void;
  resetForYouFeed: () => void;
  unhideVideo: (videoId: string) => void;
  toggleRestrictUser: (targetUserId: string) => void;
  updateVideoPermissions: (
    videoId: string,
    patch: Partial<Pick<VideoPost, 'allowDownload' | 'allowComments' | 'allowRepost' | 'visibility'>>
  ) => void;
  approvePendingTag: (videoId: string) => void;
  removePendingTag: (videoId: string) => void;
  revokeDevice: (deviceId: string) => void;
  toggleTrustedDevice: (deviceId: string) => void;
  signOutOtherSessions: () => void;
  submitSupportProblem: (category: string, description: string) => void;

  offlineVideos: OfflineVideoItem[];
  offlineTasks: OfflineDownloadTask[];
  offlineStorageUsedMb: number;
  offlineStorageFreeMb: number;
  isOfflineVideoSaved: (videoId: string) => boolean;
  setOfflineLimit: (limit: OfflineVideoLimit) => void;
  saveVideoOffline: (videoId: string, options?: { simulateFailure?: boolean; qualityOverride?: DownloadQuality }) => void;
  retryOfflineDownload: (taskId: string) => void;
  cancelOfflineDownload: (taskId: string) => void;
  removeOfflineVideo: (videoId: string) => void;
  clearAllOfflineVideos: () => void;

  // Safety Actions
  blockUser: (targetUserId: string) => void;
  unblockUser: (targetUserId: string) => void;
  muteUser: (targetUserId: string) => void;
  unmuteUser: (targetUserId: string) => void;
  submitReport: (params: {
    targetType: ReportTargetType;
    targetId: string;
    targetOwnerId?: string;
    reason: ReportReason;
    details: string;
  }) => void;

  // Messaging Actions
  openOrCreateDirectChat: (targetUserId: string) => string | null;
  createGroupChat: (groupName: string, memberIds: string[]) => string | null;
  sendMessage: (params: {
    conversationId: string;
    type?: MessageAttachmentType;
    text: string;
    mediaUrl?: string;
    voiceDurationSec?: number;
    sharedVideoId?: string;
    replyToMessageId?: string;
    forwardedFrom?: string;
  }) => void;
  toggleMessageReaction: (messageId: string, emoji: string) => void;
  editMessage: (messageId: string, newText: string) => void;
  deleteMessage: (messageId: string) => void;
  markConversationRead: (conversationId: string) => void;
  acceptMessageRequest: (conversationId: string) => void;
  declineMessageRequest: (conversationId: string) => void;
  setTypingInConversation: (conversationId: string, isTyping: boolean) => void;

  // Story Actions
  createStory: (params: {
    mediaType: StoryItem['mediaType'];
    mediaUrl?: string;
    bgGradient?: string;
    caption: string;
  }) => StoryItem | null;
  markStoryViewed: (storyId: string) => void;
  toggleLikeStory: (storyId: string) => void;
  deleteStory: (storyId: string) => void;

  // Notification Actions
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (scope?: 'activity' | 'followers' | 'system') => void;
  clearNotifications: (scope?: 'activity' | 'followers' | 'system') => void;

  // Admin Actions
  adminUpdateReport: (reportId: string, status: 'resolved' | 'dismissed', note: string, removeTarget?: boolean) => void;
  adminSetUserStatus: (userId: string, status: User['status']) => void;
  adminToggleVerified: (userId: string) => void;
  adminToggleUserRole: (userId: string) => void;
  adminRemoveVideo: (videoId: string) => void;
  adminToggleHashtagFlag: (tag: string, field: 'featured' | 'blocked') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'fanotok_state_v6';
const PREV_STORAGE_KEY_V5 = 'fanotok_state_v5';
const PREV_STORAGE_KEY = 'fanotok_state_v4';
const LEGACY_STORAGE_KEY = 'fanotok_state_v3';
const FEED_BATCH_SIZE = 6;

interface PersistedState {
  theme: 'dark' | 'light';
  users: User[];
  currentUserId: string | null;
  videos: VideoPost[];
  comments: VideoComment[];
  collections: SavedCollection[];
  stories: StoryItem[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  reports: ModerationReport[];
  hashtags: HashtagRecord[];
  hiddenVideoIds: string[];
  recentSearches: string[];
  settings: AppSettingsState;
  offlineVideos: OfflineVideoItem[];
}

function hydrateUsers(rawUsers: User[]): User[] {
  return rawUsers.map((u) => {
    const rawPrivacy = u.privacy as Partial<PrivacySettings> | undefined;
    const rawNotifs = u.notifications as Partial<NotificationPreferences> | undefined;
    return {
      ...u,
      privacy: {
        isPrivateAccount: false,
        showCountryOnProfile: true,
        whoCanFollow: 'everyone',
        whoCanSeeFollowers: 'everyone',
        whoCanSeeFollowing: 'everyone',
        whoCanSeeLikedVideos: 'everyone',
        whoCanViewProfile: 'everyone',
        profileViewHistoryEnabled: true,
        whoCanMessage: 'everyone',
        whoCanComment: 'everyone',
        whoCanDownload: 'everyone',
        whoCanMention: 'everyone',
        whoCanTag: 'everyone',
        showOnlineStatus: true,
        showLastSeen: true,
        ...rawPrivacy,
      },
      notifications: {
        pushEnabled: true,
        emailEnabled: false,
        soundEnabled: true,
        likes: true,
        comments: true,
        followers: true,
        mentions: true,
        reposts: true,
        messages: true,
        ...rawNotifs,
      },
    };
  });
}

function hydrateCommentsAndCounts(
  rawComments: VideoComment[] | undefined,
  rawVideos: VideoPost[],
  isMigratingFromLegacy: boolean
): { comments: VideoComment[]; videos: VideoPost[] } {
  if (!rawComments) {
    return { comments: INITIAL_COMMENTS, videos: rawVideos };
  }
  if (!isMigratingFromLegacy) {
    return { comments: rawComments, videos: rawVideos };
  }

  // Merge new sample comments & enrichments on migration so existing users keep their data + see new features
  const initialMap = new Map(INITIAL_COMMENTS.map((c) => [c.id, c]));
  const mergedComments = rawComments.map((c) => {
    const seed = initialMap.get(c.id);
    if (!seed) return c;
    const existingReplyIds = new Set(c.replies.map((r) => r.id));
    const missingReplies = seed.replies.filter((r) => !existingReplyIds.has(r.id));
    return {
      ...c,
      isPinned: c.isPinned ?? seed.isPinned,
      pinnedAt: c.pinnedAt ?? seed.pinnedAt,
      creatorHearted: c.creatorHearted ?? seed.creatorHearted,
      replies: [...c.replies, ...missingReplies],
    };
  });
  const existingIds = new Set(mergedComments.map((c) => c.id));
  INITIAL_COMMENTS.forEach((seed) => {
    if (!existingIds.has(seed.id)) {
      mergedComments.push(seed);
    }
  });

  const countByVideo = new Map<string, number>();
  mergedComments.forEach((c) => {
    countByVideo.set(c.videoId, (countByVideo.get(c.videoId) || 0) + 1 + c.replies.length);
  });

  const syncedVideos = rawVideos.map((v) => {
    const actual = countByVideo.get(v.id);
    if (actual !== undefined && actual > v.commentsCount) {
      return { ...v, commentsCount: actual };
    }
    return v;
  });

  return { comments: mergedComments, videos: syncedVideos };
}

function loadInitialState(): PersistedState {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    const legacyRaw = !currentRaw
      ? localStorage.getItem(PREV_STORAGE_KEY_V5) ||
        localStorage.getItem(PREV_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY)
      : null;
    const raw = currentRaw || legacyRaw;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.users && parsed.videos) {
        const mergedSettings = mergeAppSettings(parsed.settings);
        if (parsed.theme && !parsed.settings?.display?.themeMode) {
          mergedSettings.display.themeMode = parsed.theme;
        }
        const isMigrating = !currentRaw;
        const { comments: hydratedComments, videos: syncedVideos } = hydrateCommentsAndCounts(
          parsed.comments,
          parsed.videos,
          isMigrating
        );
        let hydratedNotifications = parsed.notifications || INITIAL_NOTIFICATIONS;
        if (isMigrating && parsed.notifications) {
          const existingNtfIds = new Set(parsed.notifications.map((n) => n.id));
          const newSampleNtfs = INITIAL_NOTIFICATIONS.filter((n) => !existingNtfIds.has(n.id));
          hydratedNotifications = [...newSampleNtfs, ...parsed.notifications];
        }
        let hydratedMessages = parsed.messages || INITIAL_MESSAGES;
        if (isMigrating && parsed.messages) {
          const existingMsgIds = new Set(parsed.messages.map((m) => m.id));
          const newSampleMsgs = INITIAL_MESSAGES.filter((m) => !existingMsgIds.has(m.id));
          hydratedMessages = [...parsed.messages, ...newSampleMsgs];
        }
        return {
          theme: parsed.theme || 'dark',
          users: hydrateUsers(parsed.users),
          currentUserId: parsed.currentUserId !== undefined ? parsed.currentUserId : 'usr_maya',
          videos: syncedVideos,
          comments: hydratedComments,
          collections: parsed.collections || INITIAL_COLLECTIONS,
          stories: parsed.stories || INITIAL_STORIES,
          conversations: parsed.conversations || INITIAL_CONVERSATIONS,
          messages: hydratedMessages,
          notifications: hydratedNotifications,
          reports: parsed.reports || INITIAL_REPORTS,
          hashtags: parsed.hashtags || INITIAL_HASHTAGS,
          hiddenVideoIds: parsed.hiddenVideoIds || [],
          recentSearches: parsed.recentSearches || ['skateboarding', 'matcha', 'maya.lin'],
          settings: mergedSettings,
          offlineVideos: parsed.offlineVideos || [],
        };
      }
    }
  } catch {
    // fallback to clean sample state
  }
  return {
    theme: 'dark',
    users: INITIAL_USERS,
    currentUserId: 'usr_maya',
    videos: INITIAL_VIDEOS,
    comments: INITIAL_COMMENTS,
    collections: INITIAL_COLLECTIONS,
    stories: INITIAL_STORIES,
    conversations: INITIAL_CONVERSATIONS,
    messages: INITIAL_MESSAGES,
    notifications: INITIAL_NOTIFICATIONS,
    reports: INITIAL_REPORTS,
    hashtags: INITIAL_HASHTAGS,
    hiddenVideoIds: [],
    recentSearches: ['skateboarding', 'matcha', 'maya.lin'],
    settings: createDefaultAppSettings(),
    offlineVideos: [],
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [users, setUsers] = useState<User[]>(initial.users);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initial.currentUserId);
  const [videos, setVideos] = useState<VideoPost[]>(initial.videos);
  const [comments, setComments] = useState<VideoComment[]>(initial.comments);
  const [collections, setCollections] = useState<SavedCollection[]>(initial.collections);
  const [stories, setStories] = useState<StoryItem[]>(initial.stories);
  const [conversations, setConversations] = useState<Conversation[]>(initial.conversations);
  const [messages, setMessages] = useState<ChatMessage[]>(initial.messages);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [reports, setReports] = useState<ModerationReport[]>(initial.reports);
  const [hashtags, setHashtags] = useState<HashtagRecord[]>(initial.hashtags);
  const [hiddenVideoIds, setHiddenVideoIds] = useState<string[]>(initial.hiddenVideoIds);
  const [recentSearches, setRecentSearches] = useState<string[]>(initial.recentSearches);
  const [settings, setSettings] = useState<AppSettingsState>(initial.settings);
  const [offlineVideos, setOfflineVideos] = useState<OfflineVideoItem[]>(initial.offlineVideos);
  const [offlineTasks, setOfflineTasks] = useState<OfflineDownloadTask[]>([]);

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  const themeMode = settings.display.themeMode;
  const theme: 'dark' | 'light' = themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [feedMode, setFeedMode] = useState<FeedMode>('for_you');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [pendingCommentsVideoId, setPendingCommentsVideoId] = useState<string | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [viewingHashtag, setViewingHashtag] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsInitialCategory, setSettingsInitialCategory] = useState<SettingsCategoryId | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [loadedFeedCount, setLoadedFeedCount] = useState<number>(FEED_BATCH_SIZE);
  const [isLoadingMoreFeed, setIsLoadingMoreFeed] = useState(false);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  // Listen to OS color-scheme changes for System default mode
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Sync Tailwind dark mode + textSize + accessibility attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-text-size', settings.display.textSize);
    root.setAttribute('data-reduced-motion', String(settings.accessibility.reducedAnimations));
    root.setAttribute('data-screen-reader', String(settings.accessibility.screenReaderSupport));
  }, [theme, settings.display.textSize, settings.accessibility.reducedAnimations, settings.accessibility.screenReaderSupport]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      const sanitizedVideos = videos.map((v) => ({
        ...v,
        videoUrl: v.videoUrl?.startsWith('blob:') ? undefined : v.videoUrl,
      }));
      const sanitizedOffline = offlineVideos.map((ov) => ({
        ...ov,
        videoUrl: ov.videoUrl?.startsWith('blob:') ? undefined : ov.videoUrl,
      }));
      const stateToSave: PersistedState = {
        theme,
        users,
        currentUserId,
        videos: sanitizedVideos,
        comments,
        collections,
        stories: stories.map((s) => ({
          ...s,
          mediaUrl: s.mediaUrl?.startsWith('blob:') ? undefined : s.mediaUrl,
        })),
        conversations,
        messages: messages.map((m) => ({
          ...m,
          mediaUrl: m.mediaUrl?.startsWith('blob:') ? undefined : m.mediaUrl,
        })),
        notifications,
        reports,
        hashtags,
        hiddenVideoIds,
        recentSearches,
        settings,
        offlineVideos: sanitizedOffline,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    theme,
    users,
    currentUserId,
    videos,
    comments,
    collections,
    stories,
    conversations,
    messages,
    notifications,
    reports,
    hashtags,
    hiddenVideoIds,
    recentSearches,
    settings,
    offlineVideos,
  ]);

  // Deep-link parsing (?video=..., ?user=..., ?tag=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('video');
    const uParam = params.get('user');
    const tParam = params.get('tag');
    if (vParam && videos.some((v) => v.id === vParam)) {
      setActiveVideoId(vParam);
      setActiveTab('home');
    } else if (uParam) {
      const found = users.find((u) => u.username === uParam || u.id === uParam);
      if (found) {
        setViewingUserId(found.id);
        setActiveTab('profile');
      }
    } else if (tParam) {
      setViewingHashtag(tParam.toLowerCase());
      setActiveTab('discover');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pushToast = (title: string, subtitle?: string, variant: ToastItem['variant'] = 'info') => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setSettings((prev) => ({
      ...prev,
      display: { ...prev.display, themeMode: mode },
    }));
  };

  const toggleTheme = () => setThemeMode(theme === 'dark' ? 'light' : 'dark');

  const openSettingsAt = (category: SettingsCategoryId | null = null) => {
    setSettingsInitialCategory(category);
    setShowSettingsModal(true);
  };

  // Live screen-time tracker (updates every 15s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSettings((prev) => {
        const nextSec = prev.screenTime.todaySeconds + 15;
        const nextWeekly = [...prev.screenTime.weeklyMinutes];
        nextWeekly[nextWeekly.length - 1] = Math.round(nextSec / 60);
        return {
          ...prev,
          screenTime: {
            ...prev.screenTime,
            todaySeconds: nextSec,
            weeklyMinutes: nextWeekly,
          },
        };
      });
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const getUserById = (id: string) => users.find((u) => u.id === id);
  const getUserByUsername = (username: string) =>
    users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  const getTrackById = (id: string) =>
    INITIAL_MUSIC_TRACKS.find((t) => t.id === id) || INITIAL_MUSIC_TRACKS[0];

  const isVideoSavedByCurrentUser = (videoId: string) => {
    if (!currentUser) return false;
    return collections.some((c) => c.userId === currentUser.id && c.videoIds.includes(videoId));
  };

  const dispatchNotification = (params: {
    recipientId: string;
    actorId: string;
    type: NotificationType;
    videoId?: string;
    commentId?: string;
    conversationId?: string;
    previewText?: string;
  }) => {
    if (params.recipientId === params.actorId) return;
    const recipient = users.find((u) => u.id === params.recipientId);
    if (!recipient) return;
    const prefs = recipient.notifications;
    if (params.type === 'like' && !prefs.likes) return;
    if (
      (params.type === 'comment' ||
        params.type === 'reply' ||
        params.type === 'comment_like' ||
        params.type === 'creator_heart') &&
      !prefs.comments
    )
      return;
    if ((params.type === 'follow' || params.type === 'follow_request') && !prefs.followers) return;
    if ((params.type === 'mention' || params.type === 'tag') && !prefs.mentions) return;
    if ((params.type === 'repost' || params.type === 'share') && !prefs.reposts) return;
    if ((params.type === 'message' || params.type === 'message_reply') && !prefs.messages) return;

    const item: AppNotification = {
      id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...params,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [item, ...prev]);

    if (currentUser && params.recipientId === currentUser.id && currentUser.notifications.soundEnabled) {
      audioEngine.playChime('notification');
    }
  };

  const visibleFeedVideos = useMemo(() => {
    const blocked = new Set(currentUser?.blockedUsers || []);
    const muted = new Set(currentUser?.mutedUsers || []);
    const hidden = new Set(hiddenVideoIds);
    const filteredKeywords = settings.contentPreferences.filterKeywords.map((k) => k.toLowerCase());

    return videos.filter((v) => {
      if (hidden.has(v.id)) return false;
      if (blocked.has(v.creatorId) || muted.has(v.creatorId)) return false;
      const creator = users.find((u) => u.id === v.creatorId);
      if (!creator || creator.status === 'banned' || creator.status === 'suspended') return false;

      if (filteredKeywords.length > 0) {
        const haystack = `${v.caption} ${v.hashtags.join(' ')}`.toLowerCase();
        if (filteredKeywords.some((kw) => haystack.includes(kw))) return false;
      }

      if (settings.contentPreferences.restrictedMode) {
        const restrictedTags = ['nsfw', '18+', 'mature', 'gore', 'explicit'];
        if (v.hashtags.some((h) => restrictedTags.includes(h.toLowerCase()))) return false;
      }

      const isOwn = currentUser?.id === v.creatorId;
      const isFollowingCreator = currentUser ? currentUser.following.includes(v.creatorId) : false;

      if (v.visibility === 'private' && !isOwn) return false;
      if (v.visibility === 'followers' && !isOwn && !isFollowingCreator) return false;
      if (creator.privacy.isPrivateAccount && !isOwn && !isFollowingCreator) return false;

      if (feedMode === 'following') {
        const repostedByFollowed = currentUser
          ? v.repostedBy.some((uid) => currentUser.following.includes(uid))
          : false;
        return isFollowingCreator || isOwn || repostedByFollowed;
      }

      if (feedMode === 'stem') {
        const stemTags = ['stem', 'science', 'tech', 'modularsynth', 'sounddesign', 'physics', 'chemistry', 'math', 'acoustics', 'architecture', 'engineering', 'coding', 'diy', 'gear'];
        return v.category === 'stem' || v.hashtags.some((h) => stemTags.includes(h));
      }

      if (feedMode === 'community') {
        const communityTags = ['community', 'craft', 'slowliving', 'streetfood', 'art', 'pottery', 'ceramics', 'chai', 'travel', 'culture', 'meetup', 'handmade'];
        return v.category === 'community' || v.hashtags.some((h) => communityTags.includes(h));
      }

      return true;
    });
  }, [videos, users, currentUser, hiddenVideoIds, feedMode, settings.contentPreferences.filterKeywords, settings.contentPreferences.restrictedMode]);

  // Reset batch size cleanly when switching feed mode
  useEffect(() => {
    setLoadedFeedCount(FEED_BATCH_SIZE);
  }, [feedMode]);

  // Ensure deep-linked or tapped videos from Discover/Profile/Notifications are included in the loaded slice
  useEffect(() => {
    if (!activeVideoId) return;
    const idx = visibleFeedVideos.findIndex((v) => v.id === activeVideoId);
    if (idx === -1 && feedMode !== 'for_you' && videos.some((v) => v.id === activeVideoId)) {
      setFeedMode('for_you');
      return;
    }
    if (idx >= loadedFeedCount) {
      setLoadedFeedCount(Math.min(visibleFeedVideos.length, idx + FEED_BATCH_SIZE));
    }
  }, [activeVideoId, visibleFeedVideos, loadedFeedCount, feedMode, videos]);

  // Firestore-cursor-ready paginated slice (no duplicates)
  const paginatedFeedVideos = useMemo(() => {
    return visibleFeedVideos.slice(0, loadedFeedCount);
  }, [visibleFeedVideos, loadedFeedCount]);

  const feedCursor: FeedPageCursor = useMemo(() => {
    const last = paginatedFeedVideos[paginatedFeedVideos.length - 1];
    return {
      lastVideoId: last ? last.id : null,
      hasMore: paginatedFeedVideos.length < visibleFeedVideos.length,
      totalAvailable: visibleFeedVideos.length,
    };
  }, [paginatedFeedVideos, visibleFeedVideos.length]);

  const loadMoreFeedVideos = () => {
    if (isLoadingMoreFeed) return;
    if (loadedFeedCount >= visibleFeedVideos.length) return;
    setIsLoadingMoreFeed(true);
    window.setTimeout(() => {
      setLoadedFeedCount((prev) => Math.min(visibleFeedVideos.length, prev + FEED_BATCH_SIZE));
      setIsLoadingMoreFeed(false);
    }, 320);
  };

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    return notifications.filter((n) => n.recipientId === currentUser.id && !n.isRead).length;
  }, [notifications, currentUser]);

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    const myConvIds = new Set(
      conversations
        .filter((c) => c.participantIds.includes(currentUser.id) && !(c.isRequestFor || []).includes(currentUser.id))
        .map((c) => c.id)
    );
    return messages.filter(
      (m) =>
        myConvIds.has(m.conversationId) &&
        m.senderId !== currentUser.id &&
        !m.deleted &&
        !m.readBy.includes(currentUser.id)
    ).length;
  }, [conversations, messages, currentUser]);

  const openUserProfile = (userId: string) => {
    setViewingUserId(userId);
    setActiveTab('profile');
  };

  const openHashtagPage = (tag: string) => {
    setViewingHashtag(tag.replace(/^#/, '').toLowerCase());
    setActiveTab('discover');
  };

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 8));
  };
  const removeRecentSearch = (term: string) => setRecentSearches((prev) => prev.filter((t) => t !== term));
  const clearRecentSearches = () => setRecentSearches([]);

  // --- Auth ---
  const login = (identifier: string, password: string) => {
    const q = identifier.trim().toLowerCase();
    const normalizedPhone = identifier.replace(/[\s()-]/g, '');
    const user = users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === q) ||
        u.username.toLowerCase() === q ||
        (u.phoneNumber && u.phoneNumber.replace(/[\s()-]/g, '') === normalizedPhone)
    );
    if (!user) return { ok: false, error: 'Account not found.' };
    if (user.status === 'banned') return { ok: false, error: 'This account has been permanently banned.' };
    if (user.status === 'suspended') return { ok: false, error: 'This account is temporarily suspended.' };
    if (user.passwordHash !== password) return { ok: false, error: 'Incorrect password.' };
    setCurrentUserId(user.id);
    setShowAuthModal(false);
    pushToast(`Welcome back, @${user.username}`, undefined, 'success');
    return { ok: true };
  };

  const register: AppContextValue['register'] = ({
    username,
    displayName,
    authMethod,
    email,
    phoneNumber,
    countryCode,
    preferredLanguage,
    password,
    emailVerified = false,
    phoneVerified = false,
  }) => {
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
    if (cleanUsername.length < 3) return { ok: false, error: 'Username must be at least 3 characters.' };
    if (users.some((u) => u.username.toLowerCase() === cleanUsername))
      return { ok: false, error: 'That username is already taken.' };

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPhone = (phoneNumber || '').replace(/[\s()-]/g, '');

    if (authMethod === 'email') {
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (users.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'Email already registered.' };
      }
    } else {
      if (!cleanPhone || cleanPhone.length < 7) {
        return { ok: false, error: 'Please enter a valid international phone number.' };
      }
      if (users.some((u) => u.phoneNumber && u.phoneNumber.replace(/[\s()-]/g, '') === cleanPhone)) {
        return { ok: false, error: 'Phone number already registered.' };
      }
    }

    if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

    const country = getCountryByCode(countryCode);
    const newUser: User = {
      id: `usr_${Date.now()}`,
      username: cleanUsername,
      displayName: displayName.trim() || cleanUsername,
      email: cleanEmail,
      phoneNumber: cleanPhone || undefined,
      emailVerified,
      phoneVerified,
      countryCode: country.code,
      preferredLanguage: preferredLanguage || 'en',
      passwordHash: password,
      avatarUrl: SCENE_IMAGES.skate,
      avatarColor: '#FF3B5C',
      coverUrl: SCENE_IMAGES.cover,
      bio: `Creator from ${country.flag} ${country.name} · New on FANOTOK.`,
      isVerified: false,
      role: 'user',
      status: 'active',
      isOnline: true,
      lastSeenAt: new Date().toISOString(),
      followers: [],
      following: ['usr_maya'],
      followRequests: [],
      blockedUsers: [],
      mutedUsers: [],
      privacy: {
        isPrivateAccount: false,
        showCountryOnProfile: true,
        whoCanFollow: 'everyone',
        whoCanSeeFollowers: 'everyone',
        whoCanSeeFollowing: 'everyone',
        whoCanSeeLikedVideos: 'everyone',
        whoCanViewProfile: 'everyone',
        profileViewHistoryEnabled: true,
        whoCanMessage: 'everyone',
        whoCanComment: 'everyone',
        whoCanDownload: 'everyone',
        whoCanMention: 'everyone',
        whoCanTag: 'everyone',
        showOnlineStatus: true,
        showLastSeen: true,
      },
      notifications: {
        pushEnabled: true,
        emailEnabled: false,
        soundEnabled: true,
        likes: true,
        comments: true,
        followers: true,
        mentions: true,
        reposts: true,
        messages: true,
      },
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    setShowAuthModal(false);
    pushToast('Account created', `${country.flag} @${newUser.username} joined FANOTOK`, 'success');
    return { ok: true };
  };

  const resetPassword = (email: string, newPassword: string) => {
    const q = email.trim().toLowerCase();
    const target = users.find((u) => u.email.toLowerCase() === q);
    if (!target) return { ok: false, error: 'No account matches that email.' };
    if (newPassword.length < 6) return { ok: false, error: 'New password must be at least 6 characters.' };
    setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, passwordHash: newPassword } : u)));
    pushToast('Password reset complete', 'You can now sign in with your new password.', 'success');
    return { ok: true };
  };

  const changePassword = (currentPassword: string, newPassword: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };
    if (currentUser.passwordHash !== currentPassword) return { ok: false, error: 'Current password is incorrect.' };
    if (newPassword.length < 6) return { ok: false, error: 'New password must be at least 6 characters.' };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, passwordHash: newPassword } : u)));
    pushToast('Password updated', undefined, 'success');
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
    setShowAdminDashboard(false);
    setShowSettingsModal(false);
    setShowAuthModal(true);
    pushToast('Signed out');
  };

  const deleteOwnAccount = () => {
    if (!currentUser) return;
    const uid = currentUser.id;
    setVideos((prev) => prev.filter((v) => v.creatorId !== uid));
    setUsers((prev) => prev.filter((u) => u.id !== uid));
    setCurrentUserId(null);
    setShowSettingsModal(false);
    setShowAuthModal(true);
    pushToast('Account deleted', 'Your profile and videos were removed.');
  };

  const switchDemoUser = (userId: string) => {
    const u = users.find((x) => x.id === userId);
    if (!u) return;
    setCurrentUserId(userId);
    setViewingUserId(null);
    setShowAdminDashboard(false);
    pushToast(`Switched to @${u.username}`, u.role === 'admin' ? 'Admin access enabled' : undefined, 'success');
  };

  // --- Videos ---
  const publishVideo: AppContextValue['publishVideo'] = (payload) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return null;
    }
    const tags = extractHashtags(payload.caption);
    const mentions = extractMentions(payload.caption);
    const id = `vid_${Date.now()}`;
    const newPost: VideoPost = {
      id,
      creatorId: currentUser.id,
      caption: payload.caption.trim(),
      hashtags: tags,
      mentions,
      taggedUserIds: payload.taggedUserIds,
      mediaType: payload.mediaType,
      videoUrl: payload.videoUrl,
      posterUrl: payload.posterUrl,
      musicId: payload.musicId,
      customAudioName: payload.customAudioName,
      durationSec: Math.max(1, payload.durationSec),
      trimStart: payload.trimStart,
      trimEnd: payload.trimEnd,
      visibility: payload.visibility,
      allowDownload: payload.allowDownload,
      allowComments: payload.allowComments,
      allowRepost: payload.allowRepost,
      views: 1,
      likes: [],
      repostedBy: [],
      savesCount: 0,
      sharesCount: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
    };
    setVideos((prev) => [newPost, ...prev]);

    // Update hashtag index
    if (tags.length > 0) {
      setHashtags((prev) => {
        const next = [...prev];
        for (const t of tags) {
          const existing = next.find((h) => h.tag === t);
          if (existing) {
            existing.videoCount += 1;
          } else {
            next.push({ tag: t, views: 100, videoCount: 1, featured: false, blocked: false });
          }
        }
        return next;
      });
    }

    // Notify mentioned & tagged users
    mentions.forEach((uname) => {
      const mentioned = getUserByUsername(uname);
      if (mentioned) {
        dispatchNotification({
          recipientId: mentioned.id,
          actorId: currentUser.id,
          type: 'mention',
          videoId: id,
          previewText: payload.caption.slice(0, 72),
        });
      }
    });
    payload.taggedUserIds.forEach((tid) => {
      dispatchNotification({
        recipientId: tid,
        actorId: currentUser.id,
        type: 'tag',
        videoId: id,
        previewText: 'tagged you in a new video',
      });
    });

    setActiveVideoId(id);
    setActiveTab('home');
    setFeedMode('for_you');
    pushToast('Video published!', 'Now live on FANOTOK.', 'success');
    return newPost;
  };

  const deleteVideo = (videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
    setComments((prev) => prev.filter((c) => c.videoId !== videoId));
    pushToast('Video deleted');
  };

  const incrementVideoView = (videoId: string) => {
    setVideos((prev) => prev.map((v) => (v.id === videoId ? { ...v, views: v.views + 1 } : v)));
  };

  const toggleLikeVideo = (videoId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;
    const already = video.likes.includes(currentUser.id);
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              likes: already
                ? v.likes.filter((id) => id !== currentUser.id)
                : Array.from(new Set([...v.likes, currentUser.id])),
            }
          : v
      )
    );
    if (!already) {
      if (currentUser.notifications.soundEnabled) audioEngine.playChime('like');
      dispatchNotification({
        recipientId: video.creatorId,
        actorId: currentUser.id,
        type: 'like',
        videoId,
        previewText: 'liked your video',
      });
    }
  };

  const toggleRepostVideo = (videoId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;
    if (!video.allowRepost) {
      pushToast('Reposts disabled', 'The creator turned off reposts for this video.', 'error');
      return;
    }
    const already = video.repostedBy.includes(currentUser.id);
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              repostedBy: already
                ? v.repostedBy.filter((id) => id !== currentUser.id)
                : [...v.repostedBy, currentUser.id],
              repostFeaturedBy: already
                ? v.repostFeaturedBy === currentUser.id
                  ? undefined
                  : v.repostFeaturedBy
                : currentUser.id,
            }
          : v
      )
    );
    if (!already) {
      dispatchNotification({
        recipientId: video.creatorId,
        actorId: currentUser.id,
        type: 'repost',
        videoId,
        previewText: 'reposted your video',
      });
      pushToast('Reposted to your profile & followers', undefined, 'success');
    } else {
      pushToast('Repost removed');
    }
  };

  const toggleSaveVideo = (videoId: string, collectionId?: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const wasSaved = isVideoSavedByCurrentUser(videoId);
    setCollections((prev) => {
      const userCols = prev.filter((c) => c.userId === currentUser.id);
      if (collectionId) {
        return prev.map((c) => {
          if (c.id !== collectionId) return c;
          const exists = c.videoIds.includes(videoId);
          return {
            ...c,
            videoIds: exists ? c.videoIds.filter((id) => id !== videoId) : [...c.videoIds, videoId],
          };
        });
      }
      if (userCols.length === 0) {
        const newCol: SavedCollection = {
          id: `col_${Date.now()}`,
          userId: currentUser.id,
          name: 'Favorites',
          isPrivate: true,
          videoIds: [videoId],
          createdAt: new Date().toISOString(),
        };
        return [...prev, newCol];
      }
      const isSavedAnywhere = userCols.some((c) => c.videoIds.includes(videoId));
      if (isSavedAnywhere) {
        return prev.map((c) =>
          c.userId === currentUser.id ? { ...c, videoIds: c.videoIds.filter((id) => id !== videoId) } : c
        );
      }
      const firstId = userCols[0].id;
      return prev.map((c) => (c.id === firstId ? { ...c, videoIds: [...c.videoIds, videoId] } : c));
    });
    if (!collectionId) {
      setVideos((prev) =>
        prev.map((v) =>
          v.id === videoId
            ? { ...v, savesCount: Math.max(0, (v.savesCount ?? 0) + (wasSaved ? -1 : 1)) }
            : v
        )
      );
      pushToast(wasSaved ? 'Removed from Saved' : 'Saved to Favorites', undefined, 'success');
    }
  };

  const createCollection = (name: string, isPrivate: boolean, initialVideoId?: string) => {
    if (!currentUser || !name.trim()) return;
    const col: SavedCollection = {
      id: `col_${Date.now()}`,
      userId: currentUser.id,
      name: name.trim(),
      isPrivate,
      videoIds: initialVideoId ? [initialVideoId] : [],
      createdAt: new Date().toISOString(),
    };
    setCollections((prev) => [col, ...prev]);
    pushToast(`Created collection "${col.name}"`, undefined, 'success');
  };

  const recordVideoShare = (videoId: string, channelLabel?: string) => {
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;
    setVideos((prev) => prev.map((v) => (v.id === videoId ? { ...v, sharesCount: v.sharesCount + 1 } : v)));
    if (currentUser) {
      dispatchNotification({
        recipientId: video.creatorId,
        actorId: currentUser.id,
        type: 'share',
        videoId,
        previewText: channelLabel ? `shared your video via ${channelLabel}` : 'shared your video',
      });
    }
  };

  const hideVideo = (videoId: string) => {
    setHiddenVideoIds((prev) => (prev.includes(videoId) ? prev : [...prev, videoId]));
    pushToast('Video hidden', "We'll show less content like this.");
  };

  // --- Comments ---
  const addComment = (videoId: string, text: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return { ok: false, error: 'Sign in required' };
    }
    const video = videos.find((v) => v.id === videoId);
    if (!video) return { ok: false, error: 'Video not found' };
    if (!video.allowComments) return { ok: false, error: 'Comments are disabled on this video.' };

    const creator = getUserById(video.creatorId);
    if (creator && creator.id !== currentUser.id) {
      if (creator.privacy.whoCanComment === 'no_one') {
        return { ok: false, error: `@${creator.username} disabled comments.` };
      }
      if (creator.privacy.whoCanComment === 'following' && !creator.following.includes(currentUser.id)) {
        return { ok: false, error: `Only people @${creator.username} follows can comment.` };
      }
    }

    const clean = text.trim();
    if (!clean) return { ok: false, error: 'Comment cannot be empty' };
    const mentions = extractMentions(clean);
    const newComment: VideoComment = {
      id: `cmt_${Date.now()}`,
      videoId,
      authorId: currentUser.id,
      text: clean,
      mentions,
      likes: [],
      replies: [],
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [newComment, ...prev]);
    setVideos((prev) => prev.map((v) => (v.id === videoId ? { ...v, commentsCount: v.commentsCount + 1 } : v)));

    dispatchNotification({
      recipientId: video.creatorId,
      actorId: currentUser.id,
      type: 'comment',
      videoId,
      commentId: newComment.id,
      previewText: clean.slice(0, 80),
    });

    mentions.forEach((uname) => {
      const mUser = getUserByUsername(uname);
      if (mUser) {
        dispatchNotification({
          recipientId: mUser.id,
          actorId: currentUser.id,
          type: 'mention',
          videoId,
          commentId: newComment.id,
          previewText: clean.slice(0, 80),
        });
      }
    });
    return { ok: true };
  };

  const replyToComment = (
    commentId: string,
    text: string,
    replyToReplyId?: string,
    replyToUsername?: string
  ) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return { ok: false, error: 'Sign in required' };
    }
    const parent = comments.find((c) => c.id === commentId);
    if (!parent) return { ok: false, error: 'Comment not found' };
    const video = videos.find((v) => v.id === parent.videoId);
    if (video && !video.allowComments) {
      return { ok: false, error: 'Comments are disabled on this video.' };
    }
    if (!settings.comments.allowReplies) {
      return { ok: false, error: 'Replies are turned off in your comment settings.' };
    }
    const clean = text.trim();
    if (!clean) return { ok: false, error: 'Reply cannot be empty' };
    const mentions = extractMentions(clean);
    const targetReply = replyToReplyId ? parent.replies.find((r) => r.id === replyToReplyId) : undefined;
    const resolvedTargetUsername =
      replyToUsername || (targetReply ? getUserById(targetReply.authorId)?.username : undefined);

    const reply = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      authorId: currentUser.id,
      text: clean,
      mentions,
      likes: [],
      replyToReplyId: targetReply?.id || replyToReplyId,
      replyToUsername: resolvedTargetUsername,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, replies: [...c.replies, reply] } : c)));
    setVideos((prev) =>
      prev.map((v) => (v.id === parent.videoId ? { ...v, commentsCount: v.commentsCount + 1 } : v))
    );

    const notifiedIds = new Set<string>();
    if (targetReply && targetReply.authorId !== currentUser.id) {
      notifiedIds.add(targetReply.authorId);
      dispatchNotification({
        recipientId: targetReply.authorId,
        actorId: currentUser.id,
        type: 'reply',
        videoId: parent.videoId,
        commentId: parent.id,
        previewText: clean.slice(0, 80),
      });
    }
    if (parent.authorId !== currentUser.id && !notifiedIds.has(parent.authorId)) {
      notifiedIds.add(parent.authorId);
      dispatchNotification({
        recipientId: parent.authorId,
        actorId: currentUser.id,
        type: 'reply',
        videoId: parent.videoId,
        commentId: parent.id,
        previewText: clean.slice(0, 80),
      });
    }
    mentions.forEach((uname) => {
      const mUser = getUserByUsername(uname);
      if (mUser && !notifiedIds.has(mUser.id)) {
        notifiedIds.add(mUser.id);
        dispatchNotification({
          recipientId: mUser.id,
          actorId: currentUser.id,
          type: 'mention',
          videoId: parent.videoId,
          commentId: parent.id,
          previewText: clean.slice(0, 80),
        });
      }
    });
    return { ok: true };
  };

  const toggleLikeComment = (commentId: string, replyId?: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const target = comments.find((c) => c.id === commentId);
    if (!target) return;

    if (replyId) {
      const targetReply = target.replies.find((r) => r.id === replyId);
      if (!targetReply) return;
      const alreadyLiked = targetReply.likes.includes(currentUser.id);
      setComments((prev) =>
        prev.map((c) =>
          c.id !== commentId
            ? c
            : {
                ...c,
                replies: c.replies.map((r) => {
                  if (r.id !== replyId) return r;
                  const nextLikes = alreadyLiked
                    ? r.likes.filter((id) => id !== currentUser.id)
                    : Array.from(new Set([...r.likes, currentUser.id]));
                  return { ...r, likes: nextLikes };
                }),
              }
        )
      );
      if (!alreadyLiked) {
        dispatchNotification({
          recipientId: targetReply.authorId,
          actorId: currentUser.id,
          type: 'comment_like',
          videoId: target.videoId,
          commentId,
          previewText: targetReply.text.slice(0, 60),
        });
      }
      return;
    }

    const alreadyLiked = target.likes.includes(currentUser.id);
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              likes: alreadyLiked
                ? c.likes.filter((id) => id !== currentUser.id)
                : Array.from(new Set([...c.likes, currentUser.id])),
            }
          : c
      )
    );
    if (!alreadyLiked) {
      dispatchNotification({
        recipientId: target.authorId,
        actorId: currentUser.id,
        type: 'comment_like',
        videoId: target.videoId,
        commentId,
        previewText: target.text.slice(0, 60),
      });
    }
  };

  const toggleCreatorHeartComment = (commentId: string, replyId?: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const target = comments.find((c) => c.id === commentId);
    if (!target) return;
    const video = videos.find((v) => v.id === target.videoId);
    if (!video || video.creatorId !== currentUser.id) {
      pushToast('Creator only', 'Only the video creator can give a creator heart.', 'error');
      return;
    }

    if (replyId) {
      const targetReply = target.replies.find((r) => r.id === replyId);
      if (!targetReply) return;
      const nextHeart = !targetReply.creatorHearted;
      setComments((prev) =>
        prev.map((c) =>
          c.id !== commentId
            ? c
            : {
                ...c,
                replies: c.replies.map((r) => (r.id === replyId ? { ...r, creatorHearted: nextHeart } : r)),
              }
        )
      );
      if (nextHeart) {
        dispatchNotification({
          recipientId: targetReply.authorId,
          actorId: currentUser.id,
          type: 'creator_heart',
          videoId: target.videoId,
          commentId,
          previewText: targetReply.text.slice(0, 60),
        });
      }
      return;
    }

    const nextHeart = !target.creatorHearted;
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, creatorHearted: nextHeart } : c))
    );
    if (nextHeart) {
      dispatchNotification({
        recipientId: target.authorId,
        actorId: currentUser.id,
        type: 'creator_heart',
        videoId: target.videoId,
        commentId,
        previewText: target.text.slice(0, 60),
      });
    }
  };

  const togglePinComment = (commentId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const target = comments.find((c) => c.id === commentId);
    if (!target) return;
    const video = videos.find((v) => v.id === target.videoId);
    if (!video || video.creatorId !== currentUser.id) {
      pushToast('Creator only', 'Only the video owner can pin comments.', 'error');
      return;
    }

    const willPin = !target.isPinned;
    const nowIso = new Date().toISOString();
    setComments((prev) =>
      prev.map((c) => {
        if (c.videoId !== target.videoId) return c;
        if (c.id === commentId) {
          return { ...c, isPinned: willPin, pinnedAt: willPin ? nowIso : undefined };
        }
        // Keep one primary pinned comment per video like TikTok
        return willPin && c.isPinned ? { ...c, isPinned: false, pinnedAt: undefined } : c;
      })
    );
    pushToast(willPin ? 'Comment pinned to top' : 'Comment unpinned', undefined, 'success');
  };

  const deleteComment = (commentId: string, replyId?: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const parent = comments.find((c) => c.id === commentId);
    if (!parent) return;
    const video = videos.find((v) => v.id === parent.videoId);
    const isVideoOwner = video?.creatorId === currentUser.id;

    if (replyId) {
      const reply = parent.replies.find((r) => r.id === replyId);
      if (!reply) return;
      if (reply.authorId !== currentUser.id && !isVideoOwner) {
        pushToast('Permission denied', 'You can only delete your own reply.', 'error');
        return;
      }
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, replies: c.replies.filter((r) => r.id !== replyId) } : c
        )
      );
      setVideos((prev) =>
        prev.map((v) => (v.id === parent.videoId ? { ...v, commentsCount: Math.max(0, v.commentsCount - 1) } : v))
      );
      pushToast('Reply deleted');
      return;
    }

    if (parent.authorId !== currentUser.id && !isVideoOwner) {
      pushToast('Permission denied', 'You can only delete your own comment.', 'error');
      return;
    }

    const removedCount = 1 + parent.replies.length;
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    setVideos((prev) =>
      prev.map((v) =>
        v.id === parent.videoId ? { ...v, commentsCount: Math.max(0, v.commentsCount - removedCount) } : v
      )
    );
    pushToast('Comment deleted');
  };

  // --- Profile & Follows ---
  const updateProfile: AppContextValue['updateProfile'] = (patch) => {
    if (!currentUser) return { ok: false, error: 'Sign in required' };
    if (patch.username) {
      const clean = patch.username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
      if (clean.length < 3) return { ok: false, error: 'Username must be at least 3 characters.' };
      if (users.some((u) => u.id !== currentUser.id && u.username.toLowerCase() === clean)) {
        return { ok: false, error: 'Username is already taken.' };
      }
      patch.username = clean;
    }
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u)));
    pushToast('Profile updated', undefined, 'success');
    return { ok: true };
  };

  const updatePrivacy = (patch: Partial<PrivacySettings>) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, privacy: { ...u.privacy, ...patch } } : u))
    );
  };

  const updateNotificationPrefs = (patch: Partial<NotificationPreferences>) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id ? { ...u, notifications: { ...u.notifications, ...patch } } : u
      )
    );
  };

  // --- Complete Settings & Privacy + Offline Videos (Max 600) ---
  const updateSettingsSection: AppContextValue['updateSettingsSection'] = (section, patch) => {
    setSettings((prev) => ({
      ...prev,
      [section]: {
        ...(prev[section] as Record<string, unknown>),
        ...(patch as Record<string, unknown>),
      },
    }));
  };

  const deactivateOwnAccount = () => {
    if (!currentUser) return;
    updateSettingsSection('account', { deactivated: true });
    setCurrentUserId(null);
    setShowSettingsModal(false);
    setShowAuthModal(true);
    pushToast('Account deactivated', 'Your profile is hidden until you sign back in.');
  };

  const requestAccountVerification = (category: 'creator' | 'public_figure' | 'brand') => {
    updateSettingsSection('account', { verificationRequested: true, verificationCategory: category });
    pushToast('Verification request saved', 'Ready for review once verification services connect.', 'success');
  };

  const resetForYouFeed = () => {
    setHiddenVideoIds([]);
    setLoadedFeedCount(FEED_BATCH_SIZE);
    updateSettingsSection('contentPreferences', { lastFeedRefreshAt: new Date().toISOString() });
    pushToast('For You feed refreshed', 'Your feed recommendations have been reset.', 'success');
  };

  const unhideVideo = (videoId: string) => {
    setHiddenVideoIds((prev) => prev.filter((id) => id !== videoId));
    pushToast('Video restored to feed');
  };

  const toggleRestrictUser = (targetUserId: string) => {
    setSettings((prev) => {
      const exists = prev.blockAndMute.restrictedUserIds.includes(targetUserId);
      const next = exists
        ? prev.blockAndMute.restrictedUserIds.filter((id) => id !== targetUserId)
        : [...prev.blockAndMute.restrictedUserIds, targetUserId];
      return {
        ...prev,
        blockAndMute: { ...prev.blockAndMute, restrictedUserIds: next },
      };
    });
  };

  const updateVideoPermissions: AppContextValue['updateVideoPermissions'] = (videoId, patch) => {
    setVideos((prev) => prev.map((v) => (v.id === videoId ? { ...v, ...patch } : v)));
    pushToast('Video permissions updated', undefined, 'success');
  };

  const approvePendingTag = (videoId: string) => {
    setSettings((prev) => ({
      ...prev,
      mentionsAndTags: {
        ...prev.mentionsAndTags,
        pendingTaggedVideoIds: prev.mentionsAndTags.pendingTaggedVideoIds.filter((id) => id !== videoId),
      },
    }));
    pushToast('Tag approved', 'This video is now linked on your profile.', 'success');
  };

  const removePendingTag = (videoId: string) => {
    setSettings((prev) => ({
      ...prev,
      mentionsAndTags: {
        ...prev.mentionsAndTags,
        pendingTaggedVideoIds: prev.mentionsAndTags.pendingTaggedVideoIds.filter((id) => id !== videoId),
      },
    }));
    pushToast('Tag removed');
  };

  const revokeDevice = (deviceId: string) => {
    setSettings((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        devices: prev.security.devices.filter((d) => d.id !== deviceId),
        loginActivity: prev.security.loginActivity.filter((_, idx) => idx === 0 || prev.security.devices[idx]?.id !== deviceId),
      },
    }));
    pushToast('Device signed out');
  };

  const toggleTrustedDevice = (deviceId: string) => {
    setSettings((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        devices: prev.security.devices.map((d) => (d.id === deviceId ? { ...d, isTrusted: !d.isTrusted } : d)),
      },
    }));
  };

  const signOutOtherSessions = () => {
    setSettings((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        devices: prev.security.devices.filter((d) => d.isCurrent),
        loginActivity: prev.security.loginActivity.filter((l) => l.isCurrent),
      },
    }));
    pushToast('Signed out of all other devices', undefined, 'success');
  };

  const submitSupportProblem = (category: string, description: string) => {
    if (!currentUser) return;
    const report: ModerationReport = {
      id: `rep_${Date.now()}`,
      reporterId: currentUser.id,
      targetType: 'video',
      targetId: `support_${category}`,
      reason: 'Suspicious activity',
      details: `[${category}] ${description.trim()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => [report, ...prev]);
    pushToast('Problem report submitted', 'Saved in your Report History.', 'success');
  };

  // --- Offline Videos (Max 600) ---
  const offlineStorageUsedMb = useMemo(
    () => Number(offlineVideos.reduce((sum, v) => sum + v.sizeMb, 0).toFixed(1)),
    [offlineVideos]
  );

  const offlineStorageFreeMb = useMemo(() => {
    if (settings.offline.simulateLowStorage) return 18; // Simulated critical low storage state
    const free = settings.offline.deviceStorageTotalMb - settings.offline.otherAppsStorageMb - offlineStorageUsedMb;
    return Math.max(0, Number(free.toFixed(1)));
  }, [settings.offline.deviceStorageTotalMb, settings.offline.otherAppsStorageMb, settings.offline.simulateLowStorage, offlineStorageUsedMb]);

  const isOfflineVideoSaved = (videoId: string) => offlineVideos.some((v) => v.videoId === videoId);

  const setOfflineLimit = (limit: OfflineVideoLimit) => {
    const clamped = Math.min(MAX_OFFLINE_VIDEOS_ALLOWED, limit) as OfflineVideoLimit;
    updateSettingsSection('offline', { maxVideos: clamped });
    pushToast(`Offline video limit set to ${clamped} videos`, clamped === 600 ? 'Maximum limit selected' : undefined, 'success');
  };

  const runOfflineTaskSimulation = (task: OfflineDownloadTask, video: VideoPost, creatorUsername: string, forceFail?: boolean) => {
    let pct = 12;
    const interval = window.setInterval(() => {
      let aborted = false;
      setOfflineTasks((prev) => {
        const current = prev.find((t) => t.id === task.id);
        if (!current || current.status !== 'downloading') {
          aborted = true;
          return prev;
        }
        pct = Math.min(100, pct + 22);
        if (forceFail && pct >= 55) {
          aborted = true;
          return prev.map((t) =>
            t.id === task.id
              ? { ...t, status: 'failed', progress: 55, errorMessage: 'Connection interrupted while caching offline media.' }
              : t
          );
        }
        return prev.map((t) => (t.id === task.id ? { ...t, progress: pct } : t));
      });

      if (aborted) {
        window.clearInterval(interval);
        if (forceFail) {
          pushToast('Offline download failed', 'Tap Retry in Offline Videos.', 'error');
        }
        return;
      }

      if (pct >= 100) {
        window.clearInterval(interval);
        setOfflineTasks((prev) => prev.filter((t) => t.id !== task.id));
        setOfflineVideos((prev) => {
          if (prev.some((ov) => ov.videoId === video.id)) return prev;
          if (prev.length >= settings.offline.maxVideos) return prev;
          const item: OfflineVideoItem = {
            videoId: video.id,
            creatorId: video.creatorId,
            creatorUsername,
            caption: video.caption,
            posterUrl: video.posterUrl,
            videoUrl: video.videoUrl,
            visualFilter: video.visualFilter,
            musicId: video.musicId,
            durationSec: video.durationSec,
            downloadedAt: new Date().toISOString(),
            quality: task.quality,
            sizeMb: task.sizeMb,
          };
          return [item, ...prev];
        });
        pushToast('Saved to Offline Videos', `@${creatorUsername} · ${QUALITY_PRESETS[task.quality].label}`, 'success');
      }
    }, 260);
  };

  const saveVideoOffline: AppContextValue['saveVideoOffline'] = (videoId, options) => {
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;
    const creator = getUserById(video.creatorId);
    const isOwn = currentUser?.id === video.creatorId;

    // 1. Respect creator copyright & download permissions
    const creatorAllows =
      video.allowDownload &&
      (isOwn ||
        !creator ||
        (creator.privacy.whoCanDownload !== 'off' &&
          (creator.privacy.whoCanDownload !== 'following' || creator.following.includes(currentUser?.id || ''))));

    if (!creatorAllows) {
      pushToast(
        'Copyright & permission restriction',
        'Creator disabled offline downloads for this video.',
        'error'
      );
      return;
    }

    // 2. Prevent duplicates
    if (offlineVideos.some((v) => v.videoId === videoId)) {
      pushToast('Already in Offline Videos', 'Duplicate downloads are prevented.');
      return;
    }
    if (offlineTasks.some((t) => t.videoId === videoId && t.status === 'downloading')) {
      pushToast('Already downloading', 'Check progress in Offline Videos.');
      return;
    }

    // 3. Enforce selected video limit (never exceed 600)
    const activeLimit = Math.min(MAX_OFFLINE_VIDEOS_ALLOWED, settings.offline.maxVideos);
    if (offlineVideos.length >= activeLimit) {
      pushToast(
        `Offline limit reached (${activeLimit} videos)`,
        activeLimit < MAX_OFFLINE_VIDEOS_ALLOWED
          ? 'Increase your limit up to 600 or delete saved videos.'
          : 'Maximum 600-video limit reached. Remove videos to save new ones.',
        'error'
      );
      return;
    }

    // 4. Wi-Fi only guard
    if (settings.offline.wifiOnly && settings.offline.networkMode === 'cellular') {
      pushToast(
        'Wi-Fi only downloads enabled',
        'Switch to Wi-Fi or turn off Wi-Fi only in Offline Videos settings.',
        'error'
      );
      return;
    }

    // 5. Storage quota check
    const quality = options?.qualityOverride || settings.offline.quality;
    const estSizeMb = QUALITY_PRESETS[quality].estMbPerVideo;
    if (offlineStorageFreeMb < estSizeMb) {
      const failedTask: OfflineDownloadTask = {
        id: `dlt_${Date.now()}`,
        videoId: video.id,
        caption: video.caption,
        creatorUsername: creator?.username || 'creator',
        posterUrl: video.posterUrl,
        progress: 0,
        quality,
        sizeMb: estSizeMb,
        status: 'failed',
        errorMessage: `Insufficient storage (${offlineStorageFreeMb} MB free, need ${estSizeMb} MB). Free space or lower quality.`,
      };
      setOfflineTasks((prev) => [failedTask, ...prev.filter((t) => t.videoId !== videoId)]);
      pushToast('Insufficient storage', `Need ${estSizeMb} MB free to save in ${QUALITY_PRESETS[quality].label} quality.`, 'error');
      return;
    }

    const task: OfflineDownloadTask = {
      id: `dlt_${Date.now()}`,
      videoId: video.id,
      caption: video.caption,
      creatorUsername: creator?.username || 'creator',
      posterUrl: video.posterUrl,
      progress: 10,
      quality,
      sizeMb: estSizeMb,
      status: 'downloading',
    };
    setOfflineTasks((prev) => [task, ...prev.filter((t) => t.videoId !== videoId)]);
    runOfflineTaskSimulation(task, video, creator?.username || 'creator', options?.simulateFailure);
  };

  const retryOfflineDownload = (taskId: string) => {
    const task = offlineTasks.find((t) => t.id === taskId);
    if (!task) return;
    if (offlineStorageFreeMb < task.sizeMb) {
      pushToast('Insufficient storage', `Need ${task.sizeMb} MB free before retrying.`, 'error');
      return;
    }
    const video = videos.find((v) => v.id === task.videoId);
    if (!video) return;
    const restarted: OfflineDownloadTask = {
      ...task,
      status: 'downloading',
      progress: 12,
      errorMessage: undefined,
    };
    setOfflineTasks((prev) => prev.map((t) => (t.id === taskId ? restarted : t)));
    runOfflineTaskSimulation(restarted, video, task.creatorUsername, false);
  };

  const cancelOfflineDownload = (taskId: string) => {
    setOfflineTasks((prev) => prev.filter((t) => t.id !== taskId));
    pushToast('Download cancelled');
  };

  const removeOfflineVideo = (videoId: string) => {
    setOfflineVideos((prev) => prev.filter((v) => v.videoId !== videoId));
    pushToast('Removed from Offline Videos');
  };

  const clearAllOfflineVideos = () => {
    setOfflineVideos([]);
    setOfflineTasks([]);
    pushToast('All offline videos cleared', undefined, 'success');
  };

  const toggleFollow = (targetUserId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (currentUser.id === targetUserId) return;
    const target = users.find((u) => u.id === targetUserId);
    if (!target) return;

    const isFollowing = currentUser.following.includes(targetUserId);
    const hasRequested = target.followRequests.includes(currentUser.id);

    if (isFollowing) {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id === currentUser.id) return { ...u, following: u.following.filter((id) => id !== targetUserId) };
          if (u.id === targetUserId) return { ...u, followers: u.followers.filter((id) => id !== currentUser.id) };
          return u;
        })
      );
      pushToast(`Unfollowed @${target.username}`);
      return;
    }

    if (target.privacy.isPrivateAccount) {
      if (hasRequested) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetUserId
              ? { ...u, followRequests: u.followRequests.filter((id) => id !== currentUser.id) }
              : u
          )
        );
        pushToast('Follow request cancelled');
      } else {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetUserId ? { ...u, followRequests: [...u.followRequests, currentUser.id] } : u
          )
        );
        dispatchNotification({
          recipientId: targetUserId,
          actorId: currentUser.id,
          type: 'follow_request',
          previewText: 'requested to follow you',
        });
        pushToast('Follow request sent', `@${target.username} has a private account.`, 'success');
      }
      return;
    }

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentUser.id) return { ...u, following: [...u.following, targetUserId] };
        if (u.id === targetUserId) return { ...u, followers: [...u.followers, currentUser.id] };
        return u;
      })
    );
    dispatchNotification({
      recipientId: targetUserId,
      actorId: currentUser.id,
      type: 'follow',
      previewText: 'started following you',
    });
    pushToast(`Following @${target.username}`, undefined, 'success');
  };

  const acceptFollowRequest = (requesterId: string) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentUser.id) {
          return {
            ...u,
            followRequests: u.followRequests.filter((id) => id !== requesterId),
            followers: u.followers.includes(requesterId) ? u.followers : [...u.followers, requesterId],
          };
        }
        if (u.id === requesterId) {
          return {
            ...u,
            following: u.following.includes(currentUser.id) ? u.following : [...u.following, currentUser.id],
          };
        }
        return u;
      })
    );
    pushToast('Follow request accepted', undefined, 'success');
  };

  const declineFollowRequest = (requesterId: string) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, followRequests: u.followRequests.filter((id) => id !== requesterId) }
          : u
      )
    );
  };

  const removeFollower = (followerId: string) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentUser.id) return { ...u, followers: u.followers.filter((id) => id !== followerId) };
        if (u.id === followerId) return { ...u, following: u.following.filter((id) => id !== currentUser.id) };
        return u;
      })
    );
    pushToast('Follower removed');
  };

  // --- Safety ---
  const blockUser = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              blockedUsers: u.blockedUsers.includes(targetUserId) ? u.blockedUsers : [...u.blockedUsers, targetUserId],
              following: u.following.filter((id) => id !== targetUserId),
              followers: u.followers.filter((id) => id !== targetUserId),
            }
          : u.id === targetUserId
          ? {
              ...u,
              following: u.following.filter((id) => id !== currentUser.id),
              followers: u.followers.filter((id) => id !== currentUser.id),
            }
          : u
      )
    );
    const target = getUserById(targetUserId);
    pushToast(`Blocked @${target?.username || 'user'}`, 'You will no longer see their content or messages.');
  };

  const unblockUser = (targetUserId: string) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, blockedUsers: u.blockedUsers.filter((id) => id !== targetUserId) }
          : u
      )
    );
    pushToast('User unblocked');
  };

  const muteUser = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              mutedUsers: u.mutedUsers.includes(targetUserId) ? u.mutedUsers : [...u.mutedUsers, targetUserId],
            }
          : u
      )
    );
    pushToast('User muted');
  };

  const unmuteUser = (targetUserId: string) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id ? { ...u, mutedUsers: u.mutedUsers.filter((id) => id !== targetUserId) } : u
      )
    );
    pushToast('User unmuted');
  };

  const submitReport: AppContextValue['submitReport'] = ({
    targetType,
    targetId,
    targetOwnerId,
    reason,
    details,
  }) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const report: ModerationReport = {
      id: `rep_${Date.now()}`,
      reporterId: currentUser.id,
      targetType,
      targetId,
      targetOwnerId,
      reason,
      details: details.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => [report, ...prev]);
    pushToast('Report submitted', 'Our safety team will review it shortly.', 'success');
  };

  // --- Messaging ---
  const openOrCreateDirectChat = (targetUserId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return null;
    }
    const target = getUserById(targetUserId);
    if (!target) return null;
    if (target.blockedUsers.includes(currentUser.id) || currentUser.blockedUsers.includes(targetUserId)) {
      pushToast('Messaging unavailable', 'This conversation is blocked.', 'error');
      return null;
    }
    if (target.privacy.whoCanMessage === 'no_one') {
      pushToast('Cannot message user', `@${target.username} does not accept direct messages.`, 'error');
      return null;
    }

    const existing = conversations.find(
      (c) =>
        !c.isGroup &&
        c.participantIds.length === 2 &&
        c.participantIds.includes(currentUser.id) &&
        c.participantIds.includes(targetUserId)
    );
    if (existing) {
      setActiveConversationId(existing.id);
      setActiveTab('inbox');
      return existing.id;
    }

    const isRequest =
      target.privacy.whoCanMessage === 'following' && !target.following.includes(currentUser.id);

    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      isGroup: false,
      participantIds: [currentUser.id, targetUserId],
      isRequestFor: isRequest ? [targetUserId] : [],
      typingUserIds: [],
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setActiveTab('inbox');
    return newConv.id;
  };

  const createGroupChat = (groupName: string, memberIds: string[]) => {
    if (!currentUser) return null;
    const unique = Array.from(new Set([currentUser.id, ...memberIds]));
    if (unique.length < 3) {
      pushToast('Select at least 2 other people for a group chat', undefined, 'error');
      return null;
    }
    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      isGroup: true,
      groupName: groupName.trim() || 'Group Chat',
      groupAvatarColor: '#FF8A00',
      participantIds: unique,
      isRequestFor: [],
      typingUserIds: [],
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setActiveTab('inbox');
    pushToast(`Created group "${newConv.groupName}"`, undefined, 'success');
    return newConv.id;
  };

  const sendMessage: AppContextValue['sendMessage'] = ({
    conversationId,
    type = 'text',
    text,
    mediaUrl,
    voiceDurationSec,
    sharedVideoId,
    replyToMessageId,
    forwardedFrom,
  }) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      conversationId,
      senderId: currentUser.id,
      type,
      text: text.trim(),
      mediaUrl,
      voiceDurationSec,
      sharedVideoId,
      replyToMessageId,
      forwardedFrom,
      reactions: [],
      readBy: [currentUser.id],
      deliveredTo: conv.participantIds,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, msg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, lastMessageAt: msg.createdAt, typingUserIds: [] } : c
      )
    );

    conv.participantIds
      .filter((pid) => pid !== currentUser.id)
      .forEach((pid) => {
        dispatchNotification({
          recipientId: pid,
          actorId: currentUser.id,
          type: replyToMessageId ? 'message_reply' : 'message',
          conversationId,
          previewText:
            type === 'voice'
              ? 'Sent a voice message'
              : type === 'shared_video'
              ? 'Shared a video'
              : type === 'image'
              ? 'Sent a photo'
              : type === 'video'
              ? 'Sent a video clip'
              : text.slice(0, 60),
        });
      });
  };

  const toggleMessageReaction = (messageId: string, emoji: string) => {
    if (!currentUser) return;
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return { ...m, reactions: [...m.reactions, { emoji, userIds: [currentUser.id] }] };
        }
        const hasReacted = existing.userIds.includes(currentUser.id);
        const updatedUsers = hasReacted
          ? existing.userIds.filter((id) => id !== currentUser.id)
          : [...existing.userIds, currentUser.id];
        return {
          ...m,
          reactions:
            updatedUsers.length === 0
              ? m.reactions.filter((r) => r.emoji !== emoji)
              : m.reactions.map((r) => (r.emoji === emoji ? { ...r, userIds: updatedUsers } : r)),
        };
      })
    );
  };

  const editMessage = (messageId: string, newText: string) => {
    if (!newText.trim()) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, text: newText.trim(), editedAt: new Date().toISOString() } : m
      )
    );
  };

  const deleteMessage = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, deleted: true, text: 'Message deleted', mediaUrl: undefined } : m))
    );
  };

  const markConversationRead = (conversationId: string) => {
    if (!currentUser) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.conversationId === conversationId && !m.readBy.includes(currentUser.id)
          ? { ...m, readBy: [...m.readBy, currentUser.id] }
          : m
      )
    );
  };

  const acceptMessageRequest = (conversationId: string) => {
    if (!currentUser) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, isRequestFor: (c.isRequestFor || []).filter((id) => id !== currentUser.id) }
          : c
      )
    );
    pushToast('Message request accepted', undefined, 'success');
  };

  const declineMessageRequest = (conversationId: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    setMessages((prev) => prev.filter((m) => m.conversationId !== conversationId));
    if (activeConversationId === conversationId) setActiveConversationId(null);
    pushToast('Message request deleted');
  };

  const setTypingInConversation = (conversationId: string, isTyping: boolean) => {
    if (!currentUser) return;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        const has = c.typingUserIds.includes(currentUser.id);
        if (isTyping && !has) return { ...c, typingUserIds: [...c.typingUserIds, currentUser.id] };
        if (!isTyping && has) return { ...c, typingUserIds: c.typingUserIds.filter((id) => id !== currentUser.id) };
        return c;
      })
    );
  };

  // --- Stories ---
  const createStory: AppContextValue['createStory'] = ({ mediaType, mediaUrl, bgGradient, caption }) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return null;
    }
    const cleanCaption = caption.trim();
    if (!cleanCaption && !mediaUrl) {
      pushToast('Add a photo, video, or caption for your story', undefined, 'error');
      return null;
    }
    const now = Date.now();
    const story: StoryItem = {
      id: `sty_${now}_${Math.random().toString(36).slice(2, 5)}`,
      authorId: currentUser.id,
      mediaType,
      mediaUrl,
      bgGradient: bgGradient || 'linear-gradient(135deg, #FF3B5C 0%, #FF8A00 100%)',
      caption: cleanCaption,
      viewedBy: [currentUser.id],
      likes: [],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 24 * 3600_000).toISOString(),
    };
    setStories((prev) => [story, ...prev]);
    pushToast('Story published', 'Visible to your friends for 24 hours.', 'success');
    return story;
  };

  const markStoryViewed = (storyId: string) => {
    if (!currentUser) return;
    setStories((prev) =>
      prev.map((s) =>
        s.id === storyId && !s.viewedBy.includes(currentUser.id)
          ? { ...s, viewedBy: [...s.viewedBy, currentUser.id] }
          : s
      )
    );
  };

  const toggleLikeStory = (storyId: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    setStories((prev) =>
      prev.map((s) => {
        if (s.id !== storyId) return s;
        const liked = s.likes.includes(currentUser.id);
        return {
          ...s,
          likes: liked ? s.likes.filter((id) => id !== currentUser.id) : [...s.likes, currentUser.id],
        };
      })
    );
  };

  const deleteStory = (storyId: string) => {
    if (!currentUser) return;
    setStories((prev) => prev.filter((s) => !(s.id === storyId && s.authorId === currentUser.id)));
    pushToast('Story removed');
  };

  // --- Notifications ---
  const matchesNotificationScope = (n: AppNotification, scope?: 'activity' | 'followers' | 'system') => {
    if (!scope) return true;
    if (scope === 'followers') return n.type === 'follow' || n.type === 'follow_request';
    if (scope === 'system') return n.type === 'system';
    return n.type !== 'follow' && n.type !== 'follow_request' && n.type !== 'system';
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)));
  };

  const markAllNotificationsRead = (scope?: 'activity' | 'followers' | 'system') => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.recipientId === currentUser.id && matchesNotificationScope(n, scope) ? { ...n, isRead: true } : n
      )
    );
  };

  const clearNotifications = (scope?: 'activity' | 'followers' | 'system') => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.filter((n) => !(n.recipientId === currentUser.id && matchesNotificationScope(n, scope)))
    );
    pushToast('Notifications cleared');
  };

  // --- Admin ---
  const adminUpdateReport = (
    reportId: string,
    status: 'resolved' | 'dismissed',
    note: string,
    removeTarget?: boolean
  ) => {
    const rep = reports.find((r) => r.id === reportId);
    if (rep && removeTarget) {
      if (rep.targetType === 'video') {
        setVideos((prev) => prev.filter((v) => v.id !== rep.targetId));
      } else if (rep.targetType === 'comment') {
        const parentComment = comments.find(
          (c) => c.id === rep.targetId || c.replies.some((r) => r.id === rep.targetId)
        );
        if (parentComment) {
          if (parentComment.id === rep.targetId) {
            const removed = 1 + parentComment.replies.length;
            setComments((prev) => prev.filter((c) => c.id !== rep.targetId));
            setVideos((prev) =>
              prev.map((v) =>
                v.id === parentComment.videoId
                  ? { ...v, commentsCount: Math.max(0, v.commentsCount - removed) }
                  : v
              )
            );
          } else {
            setComments((prev) =>
              prev.map((c) =>
                c.id === parentComment.id
                  ? { ...c, replies: c.replies.filter((r) => r.id !== rep.targetId) }
                  : c
              )
            );
            setVideos((prev) =>
              prev.map((v) =>
                v.id === parentComment.videoId
                  ? { ...v, commentsCount: Math.max(0, v.commentsCount - 1) }
                  : v
              )
            );
          }
        }
      } else if (rep.targetType === 'user') {
        setUsers((prev) => prev.map((u) => (u.id === rep.targetId ? { ...u, status: 'suspended' } : u)));
      }
    }
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status, resolutionNote: note } : r))
    );
    pushToast(`Report ${status}`, undefined, 'success');
  };

  const adminSetUserStatus = (userId: string, status: User['status']) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
    pushToast(`User status updated to ${status}`);
  };

  const adminToggleVerified = (userId: string) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isVerified: !u.isVerified } : u)));
  };

  const adminToggleUserRole = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: u.role === 'admin' ? 'user' : 'admin' } : u))
    );
  };

  const adminRemoveVideo = (videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
    pushToast('Video removed by moderation');
  };

  const adminToggleHashtagFlag = (tag: string, field: 'featured' | 'blocked') => {
    setHashtags((prev) =>
      prev.map((h) => (h.tag === tag ? { ...h, [field]: !h[field] } : h))
    );
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        themeMode,
        setThemeMode,
        toggleTheme,
        activeTab,
        setActiveTab,
        feedMode,
        setFeedMode,
        activeVideoId,
        setActiveVideoId,
        pendingCommentsVideoId,
        setPendingCommentsVideoId,
        viewingUserId,
        openUserProfile,
        viewingHashtag,
        openHashtagPage,
        activeConversationId,
        setActiveConversationId,
        showAdminDashboard,
        setShowAdminDashboard,
        showSettingsModal,
        setShowSettingsModal,
        settingsInitialCategory,
        openSettingsAt,
        showAuthModal,
        setShowAuthModal,
        users,
        currentUser,
        videos,
        visibleFeedVideos,
        paginatedFeedVideos,
        feedCursor,
        isLoadingMoreFeed,
        loadMoreFeedVideos,
        comments,
        musicTracks: INITIAL_MUSIC_TRACKS,
        collections,
        stories,
        conversations,
        messages,
        notifications,
        reports,
        hashtags,
        hiddenVideoIds,
        recentSearches,
        toasts,
        isMuted,
        setIsMuted,
        unreadNotificationsCount,
        unreadMessagesCount,
        getUserById,
        getUserByUsername,
        getTrackById,
        isVideoSavedByCurrentUser,
        pushToast,
        addRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        login,
        register,
        resetPassword,
        changePassword,
        logout,
        deleteOwnAccount,
        switchDemoUser,
        publishVideo,
        deleteVideo,
        incrementVideoView,
        toggleLikeVideo,
        toggleRepostVideo,
        toggleSaveVideo,
        createCollection,
        recordVideoShare,
        hideVideo,
        addComment,
        replyToComment,
        toggleLikeComment,
        toggleCreatorHeartComment,
        togglePinComment,
        deleteComment,
        updateProfile,
        updatePrivacy,
        updateNotificationPrefs,
        toggleFollow,
        acceptFollowRequest,
        declineFollowRequest,
        removeFollower,
        settings,
        updateSettingsSection,
        deactivateOwnAccount,
        requestAccountVerification,
        resetForYouFeed,
        unhideVideo,
        toggleRestrictUser,
        updateVideoPermissions,
        approvePendingTag,
        removePendingTag,
        revokeDevice,
        toggleTrustedDevice,
        signOutOtherSessions,
        submitSupportProblem,
        offlineVideos,
        offlineTasks,
        offlineStorageUsedMb,
        offlineStorageFreeMb,
        isOfflineVideoSaved,
        setOfflineLimit,
        saveVideoOffline,
        retryOfflineDownload,
        cancelOfflineDownload,
        removeOfflineVideo,
        clearAllOfflineVideos,
        blockUser,
        unblockUser,
        muteUser,
        unmuteUser,
        submitReport,
        openOrCreateDirectChat,
        createGroupChat,
        sendMessage,
        toggleMessageReaction,
        editMessage,
        deleteMessage,
        markConversationRead,
        acceptMessageRequest,
        declineMessageRequest,
        setTypingInConversation,
        createStory,
        markStoryViewed,
        toggleLikeStory,
        deleteStory,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        adminUpdateReport,
        adminSetUserStatus,
        adminToggleVerified,
        adminToggleUserRole,
        adminRemoveVideo,
        adminToggleHashtagFlag,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
