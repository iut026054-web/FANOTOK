import {
  AppSettingsState,
  DownloadQuality,
  OfflineVideoLimit,
  SettingsCategoryId,
} from '../types';

export const OFFLINE_VIDEO_LIMITS: OfflineVideoLimit[] = [30, 50, 100, 200, 300, 400, 500, 600];
export const MAX_OFFLINE_VIDEOS_ALLOWED = 600;

export const QUALITY_PRESETS: Record<
  DownloadQuality,
  { label: string; description: string; resolution: string; estMbPerVideo: number }
> = {
  low: {
    label: 'Low',
    description: 'Data saver · Fast downloads, smallest storage footprint',
    resolution: '480p',
    estMbPerVideo: 6.5,
  },
  medium: {
    label: 'Medium',
    description: 'Balanced · Crisp mobile playback with moderate storage',
    resolution: '720p',
    estMbPerVideo: 14.0,
  },
  high: {
    label: 'High',
    description: 'HD quality · Sharp detail for large smartphone screens',
    resolution: '1080p',
    estMbPerVideo: 26.5,
  },
  original: {
    label: 'Original quality',
    description: 'Source fidelity · Maximum bitrate and audio clarity',
    resolution: 'Source',
    estMbPerVideo: 44.0,
  },
};

export function createDefaultAppSettings(): AppSettingsState {
  const now = Date.now();
  return {
    account: {
      deactivated: false,
      verificationRequested: false,
      verificationCategory: 'creator',
    },
    security: {
      twoStepEnabled: false,
      twoStepMethod: 'authenticator',
      securityAlertsEnabled: true,
      loginActivity: [
        {
          id: 'log_1',
          deviceName: 'Pixel 8 Pro · Android 15',
          location: 'San Francisco, US',
          ipMasked: '198.51.100.••',
          timestamp: new Date(now - 1000 * 60 * 14).toISOString(),
          isCurrent: true,
        },
        {
          id: 'log_2',
          deviceName: 'Chrome · macOS Sequoia',
          location: 'San Francisco, US',
          ipMasked: '198.51.100.••',
          timestamp: new Date(now - 1000 * 60 * 60 * 19).toISOString(),
          isCurrent: false,
        },
        {
          id: 'log_3',
          deviceName: 'Galaxy S24 · FANOTOK App',
          location: 'Lahore, PK',
          ipMasked: '203.0.113.••',
          timestamp: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
          isCurrent: false,
        },
      ],
      devices: [
        {
          id: 'dev_1',
          name: 'Pixel 8 Pro',
          platform: 'Android Web / Mobile',
          lastActive: new Date(now - 1000 * 60 * 2).toISOString(),
          isCurrent: true,
          isTrusted: true,
        },
        {
          id: 'dev_2',
          name: 'MacBook Pro 14"',
          platform: 'Desktop Browser',
          lastActive: new Date(now - 1000 * 60 * 60 * 19).toISOString(),
          isCurrent: false,
          isTrusted: true,
        },
        {
          id: 'dev_3',
          name: 'iPad Air',
          platform: 'Tablet',
          lastActive: new Date(now - 1000 * 60 * 60 * 96).toISOString(),
          isCurrent: false,
          isTrusted: false,
        },
      ],
    },
    directMessages: {
      allowMessageRequests: true,
      readReceipts: true,
      typingStatus: true,
      groupInvitations: 'following',
    },
    comments: {
      filterUnwantedComments: true,
      filterKeywords: ['spam', 'scam', 'promo'],
      allowReplies: true,
    },
    contentPreferences: {
      filterKeywords: [],
      restrictedMode: false,
      lastFeedRefreshAt: undefined,
    },
    videoSettings: {
      defaultAllowDownload: true,
      defaultAllowRepost: true,
      defaultAllowComments: true,
      defaultAllowSharing: true,
      defaultVisibility: 'public',
    },
    mentionsAndTags: {
      reviewTagsBeforeDisplay: false,
      pendingTaggedVideoIds: ['vid_3', 'vid_5'],
    },
    blockAndMute: {
      restrictedUserIds: [],
    },
    screenTime: {
      dailyLimitMinutes: 60,
      breakReminderMinutes: 30,
      sleepReminderEnabled: false,
      sleepStartTime: '23:00',
      sleepEndTime: '07:00',
      weeklyMinutes: [42, 55, 38, 64, 51, 72, 24],
      todaySeconds: 24 * 60,
    },
    display: {
      themeMode: 'dark',
      textSize: 'medium',
      videoAutoplay: true,
    },
    language: {
      preferredVideoLanguages: ['en', 'ur', 'ja'],
      autoTranslateCaptions: false,
      translateToLanguage: 'en',
    },
    accessibility: {
      captionsEnabled: true,
      reducedAnimations: false,
      screenReaderSupport: false,
      highContrastControls: false,
      photosensitiveWarning: true,
    },
    offline: {
      maxVideos: 100,
      wifiOnly: true,
      autoDownloads: false,
      quality: 'medium',
      networkMode: 'wifi',
      deviceStorageTotalMb: 12288, // 12 GB simulated media cache partition
      otherAppsStorageMb: 9420,
      simulateLowStorage: false,
    },
    profileViewHistory: [
      { id: 'pv_1', viewerId: 'usr_zain', viewedAt: new Date(now - 1000 * 60 * 48).toISOString() },
      { id: 'pv_2', viewerId: 'usr_kenji', viewedAt: new Date(now - 1000 * 60 * 60 * 5).toISOString() },
      { id: 'pv_3', viewerId: 'usr_hana', viewedAt: new Date(now - 1000 * 60 * 60 * 18).toISOString() },
    ],
  };
}

export function mergeAppSettings(partial?: Partial<AppSettingsState>): AppSettingsState {
  const base = createDefaultAppSettings();
  if (!partial) return base;
  const maxVids = OFFLINE_VIDEO_LIMITS.includes(partial.offline?.maxVideos as OfflineVideoLimit)
    ? (partial.offline?.maxVideos as OfflineVideoLimit)
    : base.offline.maxVideos;

  return {
    account: { ...base.account, ...partial.account },
    security: { ...base.security, ...partial.security },
    directMessages: { ...base.directMessages, ...partial.directMessages },
    comments: { ...base.comments, ...partial.comments },
    contentPreferences: { ...base.contentPreferences, ...partial.contentPreferences },
    videoSettings: { ...base.videoSettings, ...partial.videoSettings },
    mentionsAndTags: { ...base.mentionsAndTags, ...partial.mentionsAndTags },
    blockAndMute: { ...base.blockAndMute, ...partial.blockAndMute },
    screenTime: { ...base.screenTime, ...partial.screenTime },
    display: { ...base.display, ...partial.display },
    language: { ...base.language, ...partial.language },
    accessibility: { ...base.accessibility, ...partial.accessibility },
    offline: {
      ...base.offline,
      ...partial.offline,
      maxVideos: Math.min(MAX_OFFLINE_VIDEOS_ALLOWED, maxVids) as OfflineVideoLimit,
    },
    profileViewHistory: partial.profileViewHistory || base.profileViewHistory,
  };
}

export interface SettingsSearchEntry {
  id: string;
  category: SettingsCategoryId;
  categoryLabel: string;
  title: string;
  description: string;
  keywords: string[];
}

export const SETTINGS_SEARCH_INDEX: SettingsSearchEntry[] = [
  // 1. Account
  { id: 'acc-personal', category: 'account', categoryLabel: 'Account', title: 'Personal information', description: 'Display name, bio, website, and country region', keywords: ['name', 'bio', 'country', 'profile'] },
  { id: 'acc-username-email', category: 'account', categoryLabel: 'Account', title: 'Username and email', description: 'Manage @handle and email verification status', keywords: ['handle', 'email', 'mail'] },
  { id: 'acc-phone', category: 'account', categoryLabel: 'Account', title: 'Phone number', description: 'International phone number & verification status', keywords: ['mobile', 'sms', 'dial code'] },
  { id: 'acc-password', category: 'account', categoryLabel: 'Account', title: 'Password management', description: 'Update your account sign-in password', keywords: ['password', 'credentials'] },
  { id: 'acc-verification', category: 'account', categoryLabel: 'Account', title: 'Account verification', description: 'Verified badge eligibility and verification status', keywords: ['badge', 'verified', 'tick'] },
  { id: 'acc-deactivate', category: 'account', categoryLabel: 'Account', title: 'Deactivate account', description: 'Temporarily hide your profile and videos', keywords: ['pause', 'disable'] },
  { id: 'acc-delete', category: 'account', categoryLabel: 'Account', title: 'Delete account', description: 'Permanently erase your FANOTOK account', keywords: ['remove', 'erase'] },

  // 2. Privacy
  { id: 'priv-account', category: 'privacy', categoryLabel: 'Privacy', title: 'Private / Public account', description: 'Control whether anyone or only approved followers see your videos', keywords: ['lock', 'public', 'private'] },
  { id: 'priv-follow', category: 'privacy', categoryLabel: 'Privacy', title: 'Who can follow me', description: 'Open following or require follow approval', keywords: ['follow', 'approval'] },
  { id: 'priv-followers', category: 'privacy', categoryLabel: 'Privacy', title: 'Who can see my followers', description: 'Visibility of your followers list', keywords: ['audience', 'followers'] },
  { id: 'priv-following', category: 'privacy', categoryLabel: 'Privacy', title: 'Who can see my following', description: 'Visibility of accounts you follow', keywords: ['audience', 'following'] },
  { id: 'priv-liked', category: 'privacy', categoryLabel: 'Privacy', title: 'Who can see liked videos', description: 'Hide or share your liked video tab', keywords: ['hearts', 'likes'] },
  { id: 'priv-view-profile', category: 'privacy', categoryLabel: 'Privacy', title: 'Who can view my profile', description: 'Restrict profile access to followers or everyone', keywords: ['profile', 'visibility'] },
  { id: 'priv-view-history', category: 'privacy', categoryLabel: 'Privacy', title: 'Profile view history', description: 'See who visited your profile in the last 30 days', keywords: ['visitors', 'history'] },

  // 3. Security
  { id: 'sec-2fa', category: 'security', categoryLabel: 'Security', title: 'Two-step verification', description: 'Add extra sign-in protection via Authenticator, SMS, or Email', keywords: ['2fa', 'otp', 'mfa'] },
  { id: 'sec-login', category: 'security', categoryLabel: 'Security', title: 'Login activity', description: 'Review recent locations and sign-in sessions', keywords: ['sessions', 'ip', 'location'] },
  { id: 'sec-devices', category: 'security', categoryLabel: 'Security', title: 'Manage devices', description: 'Sign out unrecognized smartphones or browsers', keywords: ['phone', 'tablet', 'logout'] },
  { id: 'sec-alerts', category: 'security', categoryLabel: 'Security', title: 'Security alerts', description: 'Receive alerts for unrecognized sign-in attempts', keywords: ['warning', 'breach'] },
  { id: 'sec-password', category: 'security', categoryLabel: 'Security', title: 'Change password', description: 'Set a stronger password for your account', keywords: ['password'] },
  { id: 'sec-trusted', category: 'security', categoryLabel: 'Security', title: 'Trusted devices', description: 'Manage devices authorized without repeated verification', keywords: ['trusted', 'device'] },

  // 4. Notifications
  { id: 'notif-likes', category: 'notifications', categoryLabel: 'Notifications', title: 'Like notifications', description: 'Alerts when someone likes your video or comment', keywords: ['heart'] },
  { id: 'notif-comments', category: 'notifications', categoryLabel: 'Notifications', title: 'Comment notifications', description: 'Alerts for new comments and replies', keywords: ['reply'] },
  { id: 'notif-followers', category: 'notifications', categoryLabel: 'Notifications', title: 'New follower notifications', description: 'Alerts when someone follows or requests to follow you', keywords: ['follow'] },
  { id: 'notif-mentions', category: 'notifications', categoryLabel: 'Notifications', title: 'Mentions and tags', description: 'Alerts when creators @mention or tag you', keywords: ['tag', '@'] },
  { id: 'notif-reposts', category: 'notifications', categoryLabel: 'Notifications', title: 'Repost notifications', description: 'Alerts when your videos are reposted or shared', keywords: ['repost', 'share'] },
  { id: 'notif-messages', category: 'notifications', categoryLabel: 'Notifications', title: 'Message notifications', description: 'Alerts for direct and group messages', keywords: ['dm', 'chat'] },
  { id: 'notif-push', category: 'notifications', categoryLabel: 'Notifications', title: 'Push notifications', description: 'In-app and push alert delivery', keywords: ['push'] },
  { id: 'notif-email', category: 'notifications', categoryLabel: 'Notifications', title: 'Email notifications', description: 'Summary and account activity emails', keywords: ['email'] },

  // 5. Direct Messages
  { id: 'dm-who', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Who can message me', description: 'Control who can send you direct messages', keywords: ['chat', 'dm'] },
  { id: 'dm-requests', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Message requests', description: 'Route messages from non-followers into Requests', keywords: ['inbox'] },
  { id: 'dm-receipts', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Read receipts', description: 'Show when you have read incoming messages', keywords: ['seen', 'ticks'] },
  { id: 'dm-typing', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Typing status', description: 'Show live typing indicator in active chats', keywords: ['typing'] },
  { id: 'dm-groups', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Group invitations', description: 'Choose who can add you to group chats', keywords: ['group'] },
  { id: 'dm-blocked', category: 'direct_messages', categoryLabel: 'Direct Messages', title: 'Blocked users', description: 'View and manage accounts blocked from messaging you', keywords: ['block'] },

  // 6. Comments
  { id: 'cmt-who', category: 'comments', categoryLabel: 'Comments', title: 'Who can comment', description: 'Choose who is allowed to comment on your videos', keywords: ['comments'] },
  { id: 'cmt-unwanted', category: 'comments', categoryLabel: 'Comments', title: 'Filter unwanted comments', description: 'Automatically hide spam and offensive comments', keywords: ['spam', 'filter'] },
  { id: 'cmt-keywords', category: 'comments', categoryLabel: 'Comments', title: 'Filter keywords', description: 'Hide comments containing custom blocked words', keywords: ['words', 'mute'] },
  { id: 'cmt-replies', category: 'comments', categoryLabel: 'Comments', title: 'Allow replies', description: 'Allow nested replies in your video comment threads', keywords: ['threads'] },
  { id: 'cmt-notif', category: 'comments', categoryLabel: 'Comments', title: 'Comment notifications', description: 'Toggle alerts for new comments on your videos', keywords: ['alerts'] },

  // 7. Content Preferences
  { id: 'cnt-refresh', category: 'content_preferences', categoryLabel: 'Content Preferences', title: 'Refresh For You feed', description: 'Reset hidden items and refresh feed recommendations', keywords: ['reset', 'fyp'] },
  { id: 'cnt-keywords', category: 'content_preferences', categoryLabel: 'Content Preferences', title: 'Filter keywords', description: 'Hide feed videos matching specific words or hashtags', keywords: ['hashtags', 'mute'] },
  { id: 'cnt-muted', category: 'content_preferences', categoryLabel: 'Content Preferences', title: 'Muted accounts', description: 'Manage creators hidden from your video feeds', keywords: ['mute'] },
  { id: 'cnt-restricted', category: 'content_preferences', categoryLabel: 'Content Preferences', title: 'Restricted content preferences', description: 'Limit sensitive or mature-tagged videos', keywords: ['safe', 'restricted'] },
  { id: 'cnt-language', category: 'content_preferences', categoryLabel: 'Content Preferences', title: 'Language preferences', description: 'Pick preferred video and caption languages', keywords: ['translate', 'lang'] },

  // 8. Video Settings
  { id: 'vid-download', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Allow downloads', description: 'Default download permission & who can save your videos', keywords: ['save', 'offline', 'copyright'] },
  { id: 'vid-repost', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Allow reposts', description: 'Default setting allowing others to repost your clips', keywords: ['repost'] },
  { id: 'vid-comments', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Allow comments', description: 'Default setting for comments on newly published videos', keywords: ['comments'] },
  { id: 'vid-visibility', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Video visibility', description: 'Default audience: Public, Followers, or Private', keywords: ['public', 'private'] },
  { id: 'vid-sharing', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Allow sharing', description: 'Allow link sharing & direct message forwards', keywords: ['share'] },
  { id: 'vid-manage', category: 'video_settings', categoryLabel: 'Video Settings', title: 'Manage video permissions', description: 'Edit download, comment, repost, and visibility per video', keywords: ['existing', 'permissions'] },

  // 9. Mentions & Tags
  { id: 'tag-mention', category: 'mentions_tags', categoryLabel: 'Mentions and Tags', title: 'Who can mention me', description: 'Choose who can @mention you in captions & comments', keywords: ['@'] },
  { id: 'tag-tag', category: 'mentions_tags', categoryLabel: 'Mentions and Tags', title: 'Who can tag me', description: 'Choose who can tag your account in videos', keywords: ['tag'] },
  { id: 'tag-review', category: 'mentions_tags', categoryLabel: 'Mentions and Tags', title: 'Review tags', description: 'Manually approve tags before they appear on your profile', keywords: ['approve', 'pending'] },
  { id: 'tag-notif', category: 'mentions_tags', categoryLabel: 'Mentions and Tags', title: 'Mention notifications', description: 'Receive notifications when someone mentions or tags you', keywords: ['alerts'] },

  // 10. Block & Mute
  { id: 'blk-blocked', category: 'block_mute', categoryLabel: 'Block and Mute', title: 'Blocked accounts', description: 'Unblock users or add accounts to your block list', keywords: ['block'] },
  { id: 'blk-muted', category: 'block_mute', categoryLabel: 'Block and Mute', title: 'Muted accounts', description: 'Unmute creators whose videos are hidden from your feed', keywords: ['mute'] },
  { id: 'blk-hidden', category: 'block_mute', categoryLabel: 'Block and Mute', title: 'Hidden content', description: 'Restore individual videos you previously chose to hide', keywords: ['hidden', 'not interested'] },
  { id: 'blk-restrictions', category: 'block_mute', categoryLabel: 'Block and Mute', title: 'Manage restrictions', description: 'Limit interactions from specific accounts without blocking', keywords: ['restrict'] },

  // 11. Screen Time
  { id: 'scr-daily', category: 'screen_time', categoryLabel: 'Screen Time', title: 'Daily screen time', description: 'Set a daily time goal with gentle reminders', keywords: ['limit', 'minutes'] },
  { id: 'scr-break', category: 'screen_time', categoryLabel: 'Screen Time', title: 'Break reminders', description: 'Schedule periodic prompts to take a break', keywords: ['rest', 'wellbeing'] },
  { id: 'scr-sleep', category: 'screen_time', categoryLabel: 'Screen Time', title: 'Sleep reminders', description: 'Mute alerts and prompt wind-down during bedtime hours', keywords: ['bedtime', 'night'] },
  { id: 'scr-dashboard', category: 'screen_time', categoryLabel: 'Screen Time', title: 'Screen time dashboard', description: '7-day chart and live daily watch-time summary', keywords: ['chart', 'stats'] },

  // 12. Display
  { id: 'dsp-dark', category: 'display', categoryLabel: 'Display', title: 'Dark mode / Light mode / System default', description: 'Switch app appearance or follow device theme', keywords: ['theme', 'dark', 'light', 'system'] },
  { id: 'dsp-text', category: 'display', categoryLabel: 'Display', title: 'Text size', description: 'Scale UI typography across Small, Medium, or Large', keywords: ['font', 'size'] },
  { id: 'dsp-autoplay', category: 'display', categoryLabel: 'Display', title: 'Video autoplay', description: 'Automatically play videos when scrolling the feed', keywords: ['playback', 'auto'] },

  // 13. Language
  { id: 'lng-app', category: 'language', categoryLabel: 'Language', title: 'App language', description: 'Change interface language (supports RTL layouts)', keywords: ['urdu', 'arabic', 'english', 'hindi'] },
  { id: 'lng-video', category: 'language', categoryLabel: 'Language', title: 'Preferred video languages', description: 'Select content languages prioritized in your feed', keywords: ['feed', 'languages'] },
  { id: 'lng-translate', category: 'language', categoryLabel: 'Language', title: 'Translation preferences', description: 'Auto-translate video captions into your target language', keywords: ['captions', 'translate'] },

  // 14. Accessibility
  { id: 'acc-captions', category: 'accessibility', categoryLabel: 'Accessibility', title: 'Captions', description: 'Show on-screen caption subtitles on active feed videos', keywords: ['subtitles', 'cc'] },
  { id: 'acc-motion', category: 'accessibility', categoryLabel: 'Accessibility', title: 'Reduced animations', description: 'Minimize zoom motion and kinetic transitions', keywords: ['motion', 'reduce'] },
  { id: 'acc-reader', category: 'accessibility', categoryLabel: 'Accessibility', title: 'Screen reader support', description: 'Optimize ARIA labels and high-visibility focus rings', keywords: ['a11y', 'voiceover', 'talkback'] },
  { id: 'acc-options', category: 'accessibility', categoryLabel: 'Accessibility', title: 'Accessibility options', description: 'High contrast controls & photosensitive video warning', keywords: ['contrast', 'photosensitive'] },

  // 15. Help & Support
  { id: 'hlp-report', category: 'help_support', categoryLabel: 'Help and Support', title: 'Report a problem', description: 'Send a bug report or feedback directly to FANOTOK', keywords: ['bug', 'feedback', 'issue'] },
  { id: 'hlp-history', category: 'help_support', categoryLabel: 'Help and Support', title: 'Report history', description: 'Track submitted safety and problem reports', keywords: ['tickets', 'status'] },
  { id: 'hlp-center', category: 'help_support', categoryLabel: 'Help and Support', title: 'Help center', description: 'Browse FAQs on offline videos, privacy, and creators', keywords: ['faq', 'guide'] },
  { id: 'hlp-guidelines', category: 'help_support', categoryLabel: 'Help and Support', title: 'Community guidelines', description: 'Safety, copyright, and respectful creator standards', keywords: ['rules', 'policy'] },
  { id: 'hlp-about', category: 'help_support', categoryLabel: 'Help and Support', title: 'About FANOTOK', description: 'App version, privacy architecture, and credits', keywords: ['version', 'info'] },

  // Offline Videos (Max 600)
  { id: 'off-videos', category: 'offline_videos', categoryLabel: 'Offline Videos', title: 'Offline videos (Up to 600 videos)', description: 'Manage downloaded clips, 30–600 video storage limits, quality & Wi-Fi settings', keywords: ['offline', 'download', '600', 'storage', 'wifi', 'quality'] },
];

export const HELP_CENTER_FAQS = [
  {
    q: 'How does Offline Videos work on FANOTOK?',
    a: 'You can save eligible creator videos for offline viewing from the video feed Save/Download menu and manage them under Settings & Privacy → Offline Videos. Choose any limit from 30 up to 600 videos maximum. Note that in browser preview mode, sample catalog videos are cached locally as preview records.',
  },
  {
    q: 'Why is the Offline button locked on some videos?',
    a: 'FANOTOK strictly respects creator copyright and download permissions. If a creator sets Allow Downloads to Off or restricts downloads to Followers Only, offline saving is blocked for that video.',
  },
  {
    q: 'How do I change my country or hide it from my profile?',
    a: 'Open Settings & Privacy → Account → Personal information to update your country/region, and toggle Show Country on Profile inside Privacy.',
  },
  {
    q: 'What happens if I refresh my For You feed?',
    a: 'Refreshing your For You feed clears previously hidden video overrides and re-ranks your recommendation order cleanly without affecting your followers or saved collections.',
  },
];

export const COMMUNITY_GUIDELINES = [
  {
    title: 'Respect Creator Copyright',
    body: 'Only download, repost, or remix videos where the creator has enabled permissions. Never circumvent download locks or re-upload original work without credit.',
  },
  {
    title: 'Global Kindness & Anti-Harassment',
    body: 'FANOTOK connects creators across 40+ countries. Hate speech, targeted harassment, impersonation, and abusive comments are removed.',
  },
  {
    title: 'Authentic Engagement & Safety',
    body: 'Avoid spam, deceptive links, or harmful challenges. Use Block, Mute, Keyword Filters, and Report tools anytime to keep your space healthy.',
  },
];
