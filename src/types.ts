export type NavTab = 'home' | 'friends' | 'discover' | 'create' | 'inbox' | 'profile';
export type FeedMode = 'stem' | 'community' | 'following' | 'for_you';

export type PrivacyAudience = 'everyone' | 'following' | 'no_one';
export type VideoVisibility = 'public' | 'followers' | 'private';
export type ThemeMode = 'dark' | 'light' | 'system';
export type TextSizeOption = 'small' | 'medium' | 'large';
export type OfflineVideoLimit = 30 | 50 | 100 | 200 | 300 | 400 | 500 | 600;
export type DownloadQuality = 'low' | 'medium' | 'high' | 'original';

export type SettingsCategoryId =
  | 'account'
  | 'privacy'
  | 'security'
  | 'notifications'
  | 'direct_messages'
  | 'comments'
  | 'content_preferences'
  | 'video_settings'
  | 'mentions_tags'
  | 'block_mute'
  | 'screen_time'
  | 'display'
  | 'language'
  | 'accessibility'
  | 'help_support'
  | 'offline_videos';

export interface PrivacySettings {
  isPrivateAccount: boolean;
  showCountryOnProfile: boolean;
  whoCanFollow: 'everyone' | 'approval_required';
  whoCanSeeFollowers: PrivacyAudience;
  whoCanSeeFollowing: PrivacyAudience;
  whoCanSeeLikedVideos: PrivacyAudience;
  whoCanViewProfile: PrivacyAudience;
  profileViewHistoryEnabled: boolean;
  whoCanMessage: PrivacyAudience;
  whoCanComment: PrivacyAudience;
  whoCanDownload: 'everyone' | 'following' | 'off';
  whoCanMention: PrivacyAudience;
  whoCanTag: PrivacyAudience;
  showOnlineStatus: boolean;
  showLastSeen: boolean;
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  emailEnabled: boolean;
  soundEnabled: boolean;
  likes: boolean;
  comments: boolean;
  followers: boolean;
  mentions: boolean;
  reposts: boolean;
  messages: boolean;
}

export interface LoginActivityEntry {
  id: string;
  deviceName: string;
  location: string;
  ipMasked: string;
  timestamp: string;
  isCurrent: boolean;
}

export interface ManagedDevice {
  id: string;
  name: string;
  platform: string;
  lastActive: string;
  isCurrent: boolean;
  isTrusted: boolean;
}

export interface ProfileViewRecord {
  id: string;
  viewerId: string;
  viewedAt: string;
}

export interface OfflineVideoItem {
  videoId: string;
  creatorId: string;
  creatorUsername: string;
  caption: string;
  posterUrl: string;
  videoUrl?: string;
  visualFilter?: string;
  musicId: string;
  durationSec: number;
  downloadedAt: string;
  quality: DownloadQuality;
  sizeMb: number;
}

export interface OfflineDownloadTask {
  id: string;
  videoId: string;
  caption: string;
  creatorUsername: string;
  posterUrl: string;
  progress: number;
  quality: DownloadQuality;
  sizeMb: number;
  status: 'downloading' | 'failed' | 'cancelled';
  errorMessage?: string;
}

export interface AppSettingsState {
  account: {
    deactivated: boolean;
    verificationRequested: boolean;
    verificationCategory: 'creator' | 'public_figure' | 'brand';
  };
  security: {
    twoStepEnabled: boolean;
    twoStepMethod: 'sms' | 'authenticator' | 'email';
    securityAlertsEnabled: boolean;
    loginActivity: LoginActivityEntry[];
    devices: ManagedDevice[];
  };
  directMessages: {
    allowMessageRequests: boolean;
    readReceipts: boolean;
    typingStatus: boolean;
    groupInvitations: PrivacyAudience;
  };
  comments: {
    filterUnwantedComments: boolean;
    filterKeywords: string[];
    allowReplies: boolean;
  };
  contentPreferences: {
    filterKeywords: string[];
    restrictedMode: boolean;
    lastFeedRefreshAt?: string;
  };
  videoSettings: {
    defaultAllowDownload: boolean;
    defaultAllowRepost: boolean;
    defaultAllowComments: boolean;
    defaultAllowSharing: boolean;
    defaultVisibility: VideoVisibility;
  };
  mentionsAndTags: {
    reviewTagsBeforeDisplay: boolean;
    pendingTaggedVideoIds: string[];
  };
  blockAndMute: {
    restrictedUserIds: string[];
  };
  screenTime: {
    dailyLimitMinutes: number; // 0 = Off
    breakReminderMinutes: number; // 0 = Off
    sleepReminderEnabled: boolean;
    sleepStartTime: string; // HH:mm
    sleepEndTime: string; // HH:mm
    weeklyMinutes: number[]; // Mon..Sun
    todaySeconds: number;
  };
  display: {
    themeMode: ThemeMode;
    textSize: TextSizeOption;
    videoAutoplay: boolean;
  };
  language: {
    preferredVideoLanguages: string[];
    autoTranslateCaptions: boolean;
    translateToLanguage: string;
  };
  accessibility: {
    captionsEnabled: boolean;
    reducedAnimations: boolean;
    screenReaderSupport: boolean;
    highContrastControls: boolean;
    photosensitiveWarning: boolean;
  };
  offline: {
    maxVideos: OfflineVideoLimit; // 30..600 max
    wifiOnly: boolean;
    autoDownloads: boolean;
    quality: DownloadQuality;
    networkMode: 'wifi' | 'cellular';
    deviceStorageTotalMb: number;
    otherAppsStorageMb: number;
    simulateLowStorage: boolean;
  };
  profileViewHistory: ProfileViewRecord[];
}

export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  phoneNumber?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  countryCode: string;
  preferredLanguage: string;
  passwordHash: string; // Stored only in client mock state
  avatarUrl: string;
  avatarColor: string;
  coverUrl: string;
  bio: string;
  website?: string;
  isVerified: boolean;
  role: 'user' | 'admin';
  status: 'active' | 'suspended' | 'banned';
  isOnline: boolean;
  lastSeenAt: string;
  followers: string[]; // userIds
  following: string[]; // userIds
  followRequests: string[]; // incoming pending userIds for private accounts
  blockedUsers: string[];
  mutedUsers: string[];
  privacy: PrivacySettings;
  notifications: NotificationPreferences;
  createdAt: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  bpm: number;
  genre: string;
  licensed: boolean;
  palette: [string, string];
  notes: number[]; // Frequencies for procedural Web Audio synth
}

export interface VideoPost {
  id: string;
  creatorId: string;
  caption: string;
  hashtags: string[];
  mentions: string[];
  taggedUserIds: string[];
  mediaType: 'video' | 'motion-reel';
  videoUrl?: string; // Object URL or real video URL
  posterUrl: string;
  visualFilter?: string;
  category?: 'stem' | 'community' | 'general';
  thumbnailLabel?: string;
  musicId: string;
  customAudioName?: string;
  durationSec: number;
  trimStart: number;
  trimEnd: number;
  visibility: VideoVisibility;
  allowDownload: boolean;
  allowComments: boolean;
  allowRepost: boolean;
  views: number;
  likes: string[]; // userIds
  repostedBy: string[]; // userIds
  repostFeaturedBy?: string; // optional feed attribution
  savesCount: number;
  sharesCount: number;
  commentsCount: number;
  featured?: boolean;
  createdAt: string;
}

export interface FeedPageCursor {
  lastVideoId: string | null;
  hasMore: boolean;
  totalAvailable: number;
}

export interface CommentReply {
  id: string;
  authorId: string;
  text: string;
  mentions: string[];
  likes: string[];
  replyToReplyId?: string;
  replyToUsername?: string;
  creatorHearted?: boolean;
  createdAt: string;
}

export interface VideoComment {
  id: string;
  videoId: string;
  authorId: string;
  text: string;
  mentions: string[];
  likes: string[];
  replies: CommentReply[];
  isPinned?: boolean;
  pinnedAt?: string;
  creatorHearted?: boolean;
  createdAt: string;
}

export interface SavedCollection {
  id: string;
  userId: string;
  name: string;
  isPrivate: boolean;
  videoIds: string[];
  createdAt: string;
}

export type MessageAttachmentType = 'text' | 'image' | 'video' | 'voice' | 'shared_video';

export interface ChatReaction {
  emoji: string;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageAttachmentType;
  text: string;
  mediaUrl?: string;
  voiceDurationSec?: number;
  sharedVideoId?: string;
  replyToMessageId?: string;
  forwardedFrom?: string;
  reactions: ChatReaction[];
  readBy: string[];
  deliveredTo: string[];
  editedAt?: string;
  deleted?: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  groupName?: string;
  groupAvatarColor?: string;
  participantIds: string[];
  isRequestFor?: string[]; // userIds for whom this is a message request
  typingUserIds: string[];
  lastMessageAt: string;
  createdAt: string;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'reply'
  | 'comment_like'
  | 'creator_heart'
  | 'follow'
  | 'follow_request'
  | 'mention'
  | 'tag'
  | 'repost'
  | 'share'
  | 'message'
  | 'message_reply'
  | 'system';

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  title?: string;
  systemCategory?: 'security' | 'account' | 'creator' | 'feature';
  actionSettingsCategory?: SettingsCategoryId;
  videoId?: string;
  commentId?: string;
  conversationId?: string;
  previewText?: string;
  isRead: boolean;
  createdAt: string;
}

export interface StoryItem {
  id: string;
  authorId: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl?: string;
  visualFilter?: string;
  bgGradient?: string;
  caption: string;
  viewedBy: string[];
  likes: string[];
  createdAt: string;
  expiresAt: string;
}

export type ReportTargetType = 'video' | 'comment' | 'user' | 'message';
export type ReportReason =
  | 'Inappropriate content'
  | 'Abusive or harassment'
  | 'Fake account'
  | 'Spam'
  | 'Copyright violation'
  | 'Suspicious activity';

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerId?: string;
  reason: ReportReason;
  details: string;
  status: 'pending' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
}

export interface HashtagRecord {
  tag: string;
  views: number;
  videoCount: number;
  featured: boolean;
  blocked: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  subtitle?: string;
  variant: 'info' | 'success' | 'error';
}
