import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Camera,
  Check,
  CheckCheck,
  ChevronRight,
  Edit3,
  Film,
  Flag,
  Forward,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MessageSquarePlus,
  Mic,
  Play,
  Plus,
  Reply,
  Search,
  Send,
  ShieldBan,
  ShieldCheck,
  Smile,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SCENE_IMAGES } from '../data/mockData';
import { ChatMessage, Conversation, StoryItem, User } from '../types';
import { formatDuration, formatTimeAgo } from '../utils/formatters';
import { ModalShell, RichTextCaption, UserAvatar, VerifiedBadge } from './BrandLogo';
import { ReportModal } from './VideoModals';

const REACTION_EMOJIS = ['❤️', '🔥', '😂', '👏', '😮'];

const STORY_GRADIENTS = [
  'linear-gradient(135deg, #FF3B5C 0%, #FF8A00 100%)',
  'linear-gradient(135deg, #0F172A 0%, #2563EB 100%)',
  'linear-gradient(135deg, #1E1B4B 0%, #BE185D 100%)',
  'linear-gradient(135deg, #064E3B 0%, #0D9488 100%)',
];

const QUICK_SNAP_PRESETS = [
  { label: 'Alley Golden Hour', url: SCENE_IMAGES.skate },
  { label: 'Matcha Studio', url: SCENE_IMAGES.culinary },
  { label: 'Mountain Ridge', url: SCENE_IMAGES.mountain },
  { label: 'Synth Desk', url: SCENE_IMAGES.synth },
  { label: 'Ceramics Wheel', url: SCENE_IMAGES.pottery },
  { label: 'Studio Set', url: SCENE_IMAGES.cover },
];

type RightPaneMode = 'chat' | 'activity' | 'followers' | 'system' | 'requests';

export const InboxView: React.FC = () => {
  const {
    currentUser,
    settings,
    users,
    videos,
    stories,
    conversations,
    messages,
    notifications,
    activeConversationId,
    setActiveConversationId,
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
    toggleFollow,
    acceptFollowRequest,
    declineFollowRequest,
    blockUser,
    openUserProfile,
    setActiveVideoId,
    setPendingCommentsVideoId,
    setActiveTab,
    openSettingsAt,
    setShowAuthModal,
    getUserById,
    pushToast,
  } = useApp();

  // Desktop / Mobile pane selection
  const [rightPane, setRightPane] = useState<RightPaneMode | null>(() =>
    activeConversationId ? 'chat' : null
  );
  const [notifFilter, setNotifFilter] = useState<'all' | 'like' | 'comment' | 'mention' | 'repost'>('all');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Chat composer states
  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<ChatMessage | null>(null);
  const [emojiMenuMsgId, setEmojiMenuMsgId] = useState<string | null>(null);

  // Voice recording
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceSec, setVoiceSec] = useState(0);
  const voiceTimerRef = useRef<number | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  // Modals: Add Friends, New Chat/Group, Create Story, Story Viewer, Camera Snap, Report
  const [showAddFriendsModal, setShowAddFriendsModal] = useState(false);
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [groupMode, setGroupMode] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [reportTarget, setReportTarget] = useState<{ type: 'user' | 'message'; id: string; ownerId?: string } | null>(
    null
  );

  // Stories state
  const [showCreateStoryModal, setShowCreateStoryModal] = useState(false);
  const [storyMode, setStoryMode] = useState<'media' | 'text'>('media');
  const [storyMediaUrl, setStoryMediaUrl] = useState<string>(SCENE_IMAGES.skate);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video'>('image');
  const [storyGradient, setStoryGradient] = useState(STORY_GRADIENTS[0]);
  const [storyCaption, setStoryCaption] = useState('');

  const [viewingAuthorId, setViewingAuthorId] = useState<string | null>(null);
  const [viewingStoryIdx, setViewingStoryIdx] = useState(0);
  const [storyReplyText, setStoryReplyText] = useState('');

  // Camera Snap Modal beside conversation rows
  const [cameraTargetConv, setCameraTargetConv] = useState<Conversation | null>(null);
  const [cameraSnapUrl, setCameraSnapUrl] = useState<string>(SCENE_IMAGES.skate);
  const [cameraSnapType, setCameraSnapType] = useState<'image' | 'video'>('image');
  const [cameraSnapCaption, setCameraSnapCaption] = useState('');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeConversationId) {
      setRightPane('chat');
    }
  }, [activeConversationId]);

  useEffect(() => {
    if (showSearchBar) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [showSearchBar]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const regularConversations = useMemo(() => {
    if (!currentUser) return [];
    return conversations
      .filter((c) => {
        if (!c.participantIds.includes(currentUser.id)) return false;
        const otherBlocked = c.participantIds.some((pid) => currentUser.blockedUsers.includes(pid));
        if (otherBlocked) return false;
        const isReq = (c.isRequestFor || []).includes(currentUser.id);
        return !isReq;
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  }, [conversations, currentUser]);

  const requestConversations = useMemo(() => {
    if (!currentUser) return [];
    return conversations
      .filter((c) => {
        if (!c.participantIds.includes(currentUser.id)) return false;
        const otherBlocked = c.participantIds.some((pid) => currentUser.blockedUsers.includes(pid));
        if (otherBlocked) return false;
        return (c.isRequestFor || []).includes(currentUser.id);
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  }, [conversations, currentUser]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return regularConversations;
    return regularConversations.filter((c) => {
      if (c.isGroup && c.groupName?.toLowerCase().includes(q)) return true;
      return c.participantIds.some((pid) => {
        const u = getUserById(pid);
        return (
          u &&
          u.id !== currentUser?.id &&
          (u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q))
        );
      });
    });
  }, [regularConversations, searchQuery, getUserById, currentUser]);

  const activeMessages = useMemo(
    () =>
      activeConv
        ? messages
            .filter((m) => m.conversationId === activeConv.id)
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        : [],
    [messages, activeConv]
  );

  // Scoped Notifications: Followers vs Activity vs System
  const followerNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter(
      (n) => n.recipientId === currentUser.id && (n.type === 'follow' || n.type === 'follow_request')
    );
  }, [notifications, currentUser]);

  const systemNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => n.recipientId === currentUser.id && n.type === 'system');
  }, [notifications, currentUser]);

  const activityNotificationsAll = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter(
      (n) =>
        n.recipientId === currentUser.id &&
        n.type !== 'follow' &&
        n.type !== 'follow_request' &&
        n.type !== 'system'
    );
  }, [notifications, currentUser]);

  const filteredActivityNotifications = useMemo(() => {
    return activityNotificationsAll.filter((n) => {
      if (notifFilter === 'all') return true;
      if (notifFilter === 'like')
        return n.type === 'like' || n.type === 'comment_like' || n.type === 'creator_heart';
      if (notifFilter === 'comment') return n.type === 'comment' || n.type === 'reply';
      if (notifFilter === 'mention') return n.type === 'mention' || n.type === 'tag';
      if (notifFilter === 'repost') return n.type === 'repost' || n.type === 'share';
      return true;
    });
  }, [activityNotificationsAll, notifFilter]);

  const unreadFollowersCount = useMemo(
    () =>
      followerNotifications.filter((n) => !n.isRead).length + (currentUser?.followRequests.length || 0),
    [followerNotifications, currentUser]
  );
  const unreadActivityCount = useMemo(
    () => activityNotificationsAll.filter((n) => !n.isRead).length,
    [activityNotificationsAll]
  );
  const unreadSystemCount = useMemo(
    () => systemNotifications.filter((n) => !n.isRead).length,
    [systemNotifications]
  );

  // Group active stories by author (friends & own stories)
  const myStories = useMemo(() => {
    if (!currentUser) return [];
    return stories.filter((s) => s.authorId === currentUser.id);
  }, [stories, currentUser]);

  const friendStoryGroups = useMemo(() => {
    if (!currentUser) return [];
    const byAuthor = new Map<string, StoryItem[]>();
    stories.forEach((s) => {
      if (s.authorId === currentUser.id) return;
      if (currentUser.blockedUsers.includes(s.authorId) || currentUser.mutedUsers.includes(s.authorId)) return;
      const author = getUserById(s.authorId);
      if (!author || author.status !== 'active') return;
      const q = searchQuery.trim().toLowerCase();
      if (q && !author.username.toLowerCase().includes(q) && !author.displayName.toLowerCase().includes(q)) return;
      const list = byAuthor.get(s.authorId) || [];
      list.push(s);
      byAuthor.set(s.authorId, list);
    });

    const groups = Array.from(byAuthor.entries()).map(([authorId, items]) => {
      const hasUnviewed = items.some((s) => !s.viewedBy.includes(currentUser.id));
      const latestAt = items[0]?.createdAt || '';
      return { authorId, items, hasUnviewed, latestAt };
    });

    return groups.sort((a, b) => {
      if (a.hasUnviewed && !b.hasUnviewed) return -1;
      if (!a.hasUnviewed && b.hasUnviewed) return 1;
      return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
    });
  }, [stories, currentUser, getUserById, searchQuery]);

  const activeStoryAuthorList = useMemo(() => {
    const ids: string[] = [];
    if (myStories.length > 0 && currentUser) ids.push(currentUser.id);
    friendStoryGroups.forEach((g) => ids.push(g.authorId));
    return ids;
  }, [myStories.length, currentUser, friendStoryGroups]);

  const viewingStoriesForAuthor = useMemo(() => {
    if (!viewingAuthorId) return [];
    return stories.filter((s) => s.authorId === viewingAuthorId);
  }, [stories, viewingAuthorId]);

  const currentViewedStory = viewingStoriesForAuthor[viewingStoryIdx] || null;

  useEffect(() => {
    if (currentViewedStory) {
      markStoryViewed(currentViewedStory.id);
    }
  }, [currentViewedStory?.id]);

  // Auto-advance story every 5s when viewing
  useEffect(() => {
    if (!viewingAuthorId || !currentViewedStory) return;
    const timer = window.setTimeout(() => {
      if (viewingStoryIdx < viewingStoriesForAuthor.length - 1) {
        setViewingStoryIdx((i) => i + 1);
      } else {
        const curAuthorPos = activeStoryAuthorList.indexOf(viewingAuthorId);
        if (curAuthorPos >= 0 && curAuthorPos < activeStoryAuthorList.length - 1) {
          setViewingAuthorId(activeStoryAuthorList[curAuthorPos + 1]);
          setViewingStoryIdx(0);
        } else {
          setViewingAuthorId(null);
        }
      }
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [viewingAuthorId, viewingStoryIdx, currentViewedStory, viewingStoriesForAuthor.length, activeStoryAuthorList]);

  useEffect(() => {
    if (rightPane === 'chat' && activeConv) {
      if (settings.directMessages.readReceipts) {
        markConversationRead(activeConv.id);
      }
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [rightPane, activeConv?.id, activeMessages.length, settings.directMessages.readReceipts]);

  const suggestedFriends = useMemo(() => {
    if (!currentUser) return [];
    const q = friendSearchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (u.id === currentUser.id || u.role === 'admin' || u.status !== 'active') return false;
      if (currentUser.blockedUsers.includes(u.id)) return false;
      if (!q) return true;
      return u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
    });
  }, [users, currentUser, friendSearchQuery]);

  if (!currentUser) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-zinc-50 dark:bg-[#09090B]">
        <h2 className="text-xl font-display font-bold">Sign in to view Inbox</h2>
        <p className="text-sm text-zinc-500 mt-1 max-w-xs">
          View friends' stories, activity, new followers, system updates, and direct messages.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="mt-4 px-6 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  const getConvDisplay = (conv: Conversation) => {
    if (conv.isGroup) {
      return {
        title: conv.groupName || 'Group Chat',
        subtitle: `${conv.participantIds.length} members`,
        avatarUrl: undefined,
        avatarColor: conv.groupAvatarColor || '#FF8A00',
        isOnline: false,
        otherUser: undefined,
      };
    }
    const otherId = conv.participantIds.find((id) => id !== currentUser.id) || currentUser.id;
    const other = getUserById(otherId);
    const showOnline = other?.privacy.showOnlineStatus && other.isOnline;
    const lastSeenLabel = other?.privacy.showLastSeen
      ? other.isOnline
        ? 'Online'
        : `Last seen ${formatTimeAgo(other.lastSeenAt)} ago`
      : `@${other?.username || 'user'}`;

    return {
      title: other?.displayName || 'Unknown User',
      subtitle: lastSeenLabel,
      avatarUrl: other?.avatarUrl,
      avatarColor: other?.avatarColor || '#FF3B5C',
      isOnline: Boolean(showOnline),
      otherUser: other,
    };
  };

  const openChatThread = (convId: string) => {
    setActiveConversationId(convId);
    setRightPane('chat');
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    if (editingMsg) {
      editMessage(editingMsg.id, draft);
      setEditingMsg(null);
      setDraft('');
      return;
    }
    sendMessage({
      conversationId: activeConv.id,
      type: 'text',
      text: draft,
      replyToMessageId: replyingTo?.id,
    });
    setDraft('');
    setReplyingTo(null);
    setTypingInConversation(activeConv.id, false);
  };

  const handleMediaAttach = (e: React.ChangeEvent<HTMLInputElement>, mediaKind: 'image' | 'video') => {
    if (!activeConv) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    sendMessage({
      conversationId: activeConv.id,
      type: mediaKind,
      text: mediaKind === 'image' ? 'Sent a photo' : 'Sent a video',
      mediaUrl: url,
    });
    e.target.value = '';
  };

  const startVoiceRecord = async () => {
    if (!activeConv) return;
    setIsRecordingVoice(true);
    setVoiceSec(0);
    voiceTimerRef.current = window.setInterval(() => setVoiceSec((s) => s + 1), 1000);

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        mediaRecRef.current = rec;
        const chunks: Blob[] = [];
        rec.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          sendMessage({
            conversationId: activeConv.id,
            type: 'voice',
            text: 'Voice message',
            mediaUrl: url,
            voiceDurationSec: Math.max(1, voiceSec),
          });
        };
        rec.start();
      } catch {
        // Fallback voice message without mic
      }
    }
  };

  const stopVoiceRecord = () => {
    if (voiceTimerRef.current) {
      window.clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    const dur = Math.max(1, voiceSec);
    setIsRecordingVoice(false);
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
      mediaRecRef.current = null;
    } else if (activeConv) {
      sendMessage({
        conversationId: activeConv.id,
        type: 'voice',
        text: 'Voice message',
        voiceDurationSec: dur,
      });
    }
  };

  const handlePublishStory = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createStory({
      mediaType: storyMode === 'text' ? 'text' : storyMediaType,
      mediaUrl: storyMode === 'media' ? storyMediaUrl : undefined,
      bgGradient: storyMode === 'text' ? storyGradient : undefined,
      caption: storyCaption,
    });
    if (created) {
      setStoryCaption('');
      setShowCreateStoryModal(false);
    }
  };

  const handleSendCameraSnap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cameraTargetConv) return;
    sendMessage({
      conversationId: cameraTargetConv.id,
      type: cameraSnapType,
      text: cameraSnapCaption.trim() || (cameraSnapType === 'image' ? 'Sent a camera photo' : 'Sent a camera clip'),
      mediaUrl: cameraSnapUrl,
    });
    const targetId = cameraTargetConv.id;
    setCameraTargetConv(null);
    setCameraSnapCaption('');
    openChatThread(targetId);
    pushToast('Snap sent', undefined, 'success');
  };

  const handleSendStoryReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentViewedStory || !storyReplyText.trim()) return;
    const convId = openOrCreateDirectChat(currentViewedStory.authorId);
    if (convId) {
      sendMessage({
        conversationId: convId,
        type: 'text',
        text: `Replied to your story: "${storyReplyText.trim()}"`,
      });
      pushToast('Reply sent to DM', undefined, 'success');
    }
    setStoryReplyText('');
  };

  const openStoryViewer = (authorId: string) => {
    setViewingAuthorId(authorId);
    setViewingStoryIdx(0);
    setStoryReplyText('');
  };

  const stepStory = (dir: -1 | 1) => {
    if (!viewingAuthorId) return;
    if (dir === 1) {
      if (viewingStoryIdx < viewingStoriesForAuthor.length - 1) {
        setViewingStoryIdx((i) => i + 1);
      } else {
        const idx = activeStoryAuthorList.indexOf(viewingAuthorId);
        if (idx >= 0 && idx < activeStoryAuthorList.length - 1) {
          setViewingAuthorId(activeStoryAuthorList[idx + 1]);
          setViewingStoryIdx(0);
        } else {
          setViewingAuthorId(null);
        }
      }
    } else {
      if (viewingStoryIdx > 0) {
        setViewingStoryIdx((i) => i - 1);
      } else {
        const idx = activeStoryAuthorList.indexOf(viewingAuthorId);
        if (idx > 0) {
          const prevAuthor = activeStoryAuthorList[idx - 1];
          const prevCount = stories.filter((s) => s.authorId === prevAuthor).length;
          setViewingAuthorId(prevAuthor);
          setViewingStoryIdx(Math.max(0, prevCount - 1));
        }
      }
    }
  };

  const activeConvInfo = activeConv ? getConvDisplay(activeConv) : null;
  const isActiveRequest = activeConv && (activeConv.isRequestFor || []).includes(currentUser.id);
  const mobileDetailOpen = rightPane !== null;

  const latestFollowerPreview = (() => {
    if (currentUser.followRequests.length > 0) {
      const reqUser = getUserById(currentUser.followRequests[0]);
      return reqUser ? `@${reqUser.username} requested to follow you` : 'Pending follow requests';
    }
    const latest = followerNotifications[0];
    if (!latest) return 'No new followers yet';
    const actor = getUserById(latest.actorId);
    return actor ? `@${actor.username} started following you` : 'Started following you';
  })();

  const latestActivityPreview = (() => {
    const latest = activityNotificationsAll[0];
    if (!latest) return 'Likes, comments, mentions and reposts';
    const actor = getUserById(latest.actorId);
    const uname = actor ? `@${actor.username}` : 'Someone';
    if (latest.type === 'comment') return `${uname} commented: "${latest.previewText}"`;
    if (latest.type === 'reply') return `${uname} replied: "${latest.previewText}"`;
    if (latest.type === 'creator_heart') return `${uname} gave your comment a creator heart`;
    if (latest.type === 'comment_like') return `${uname} liked your comment`;
    if (latest.type === 'repost') return `${uname} reposted your video`;
    return `${uname} ${latest.previewText || 'interacted with your video'}`;
  })();

  const latestSystemPreview = (() => {
    const latest = systemNotifications[0];
    if (!latest) return 'Account updates and security notices';
    return `${latest.title ? `${latest.title}: ` : ''}${latest.previewText || ''}`;
  })();

  return (
    <div className="w-full h-full flex bg-zinc-50 dark:bg-[#09090B] pb-16 md:pb-0 overflow-hidden">
      {/* LEFT / MAIN INBOX PANE (Header + Stories + Activity/Followers/System + Chat List) */}
      <section
        className={`${
          mobileDetailOpen ? 'hidden md:flex' : 'flex'
        } w-full md:w-[390px] lg:w-[420px] shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] overflow-hidden`}
      >
        {/* Top Inbox Header: Add Friends | Inbox | New Chat & Search */}
        <header className="shrink-0 h-14 px-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAddFriendsModal(true)}
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 transition-colors"
            aria-label="Add Friends"
            title="Add Friends"
          >
            <UserPlus size={20} />
          </button>

          <h1 className="font-display font-bold text-lg tracking-tight text-zinc-900 dark:text-white">
            Inbox
          </h1>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setGroupMode(false);
                setSelectedMemberIds([]);
                setShowNewChatModal(true);
              }}
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 transition-colors"
              aria-label="New message"
              title="New Chat"
            >
              <MessageSquarePlus size={20} />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSearchBar((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors ${
                showSearchBar
                  ? 'bg-[#FF3B5C]/10 text-[#FF3B5C]'
                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100'
              }`}
              aria-label="Search inbox"
              title="Search Inbox"
            >
              <Search size={20} />
            </button>
          </div>
        </header>

        {/* Expandable Search Input */}
        {showSearchBar && (
          <div className="shrink-0 px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D0D11]">
            <div className="relative flex items-center">
              <Search size={15} className="absolute left-3 text-zinc-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search friends, stories, or chats..."
                className="w-full h-10 pl-9 pr-9 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Inbox Body: Stories -> Activity/Followers/System -> Chats */}
        <div className="flex-1 overflow-y-auto">
          {/* Horizontal Story Circles */}
          <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar">
              {/* Create Story Circle */}
              <button
                type="button"
                onClick={() => setShowCreateStoryModal(true)}
                className="shrink-0 w-[68px] flex flex-col items-center gap-1.5 group"
              >
                <div className="relative p-[2.5px] rounded-full border-2 border-dashed border-zinc-300 dark:border-zinc-700 group-hover:border-[#FF3B5C] transition-colors">
                  <UserAvatar
                    src={currentUser.avatarUrl}
                    name={currentUser.displayName}
                    color={currentUser.avatarColor}
                    size="lg"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#25F4EE] text-zinc-950 flex items-center justify-center ring-2 ring-white dark:ring-[#121216] shadow-sm">
                    <Plus size={14} strokeWidth={3} />
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-200 truncate w-full text-center">
                  Create Story
                </span>
              </button>

              {/* Current User's Active Story (if posted) */}
              {myStories.length > 0 && (
                <button
                  type="button"
                  onClick={() => openStoryViewer(currentUser.id)}
                  className="shrink-0 w-[68px] flex flex-col items-center gap-1.5"
                >
                  <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#25F4EE] via-[#FF3B5C] to-[#FF7A00]">
                    <div className="p-[2px] rounded-full bg-white dark:bg-[#121216]">
                      <UserAvatar
                        src={currentUser.avatarUrl}
                        name={currentUser.displayName}
                        color={currentUser.avatarColor}
                        size="lg"
                      />
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-900 dark:text-white truncate w-full text-center">
                    Your Story
                  </span>
                </button>
              )}

              {/* Friends' Story Circles */}
              {friendStoryGroups.map((group) => {
                const friend = getUserById(group.authorId);
                if (!friend) return null;
                return (
                  <button
                    key={group.authorId}
                    type="button"
                    onClick={() => openStoryViewer(group.authorId)}
                    className="shrink-0 w-[68px] flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`p-[2.5px] rounded-full ${
                        group.hasUnviewed
                          ? 'bg-gradient-to-tr from-[#25F4EE] via-[#FF3B5C] to-[#FF7A00]'
                          : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    >
                      <div className="p-[2px] rounded-full bg-white dark:bg-[#121216]">
                        <UserAvatar
                          src={friend.avatarUrl}
                          name={friend.displayName}
                          color={friend.avatarColor}
                          size="lg"
                        />
                      </div>
                    </div>
                    <span
                      className={`text-[11px] truncate w-full text-center ${
                        group.hasUnviewed
                          ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                          : 'font-normal text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {friend.displayName.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pinned Notification Category Rows: New Followers, Activity, System Notifications, Requests */}
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70 border-b border-zinc-200 dark:border-zinc-800">
            {/* New Followers Row */}
            <button
              type="button"
              onClick={() => {
                setActiveConversationId(null);
                setRightPane('followers');
              }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                rightPane === 'followers' ? 'bg-zinc-100 dark:bg-zinc-900' : ''
              }`}
            >
              <span className="w-12 h-12 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <UserPlus size={21} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                    New followers
                  </span>
                  {followerNotifications[0] && (
                    <span className="text-[11px] font-mono-nums text-zinc-400 shrink-0">
                      {formatTimeAgo(followerNotifications[0].createdAt)}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    unreadFollowersCount > 0
                      ? 'font-medium text-zinc-800 dark:text-zinc-200'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {latestFollowerPreview}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {unreadFollowersCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3B5C] text-white text-[11px] font-mono-nums font-bold flex items-center justify-center">
                    {unreadFollowersCount}
                  </span>
                )}
                <ChevronRight size={16} className="text-zinc-400" />
              </div>
            </button>

            {/* Activity Row */}
            <button
              type="button"
              onClick={() => {
                setActiveConversationId(null);
                setRightPane('activity');
              }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                rightPane === 'activity' ? 'bg-zinc-100 dark:bg-zinc-900' : ''
              }`}
            >
              <span className="w-12 h-12 rounded-full bg-[#FF3B5C] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bell size={21} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">Activity</span>
                  {activityNotificationsAll[0] && (
                    <span className="text-[11px] font-mono-nums text-zinc-400 shrink-0">
                      {formatTimeAgo(activityNotificationsAll[0].createdAt)}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    unreadActivityCount > 0
                      ? 'font-medium text-zinc-800 dark:text-zinc-200'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {latestActivityPreview}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {unreadActivityCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3B5C] text-white text-[11px] font-mono-nums font-bold flex items-center justify-center">
                    {unreadActivityCount}
                  </span>
                )}
                <ChevronRight size={16} className="text-zinc-400" />
              </div>
            </button>

            {/* System Notifications Row */}
            <button
              type="button"
              onClick={() => {
                setActiveConversationId(null);
                setRightPane('system');
              }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                rightPane === 'system' ? 'bg-zinc-100 dark:bg-zinc-900' : ''
              }`}
            >
              <span className="w-12 h-12 rounded-full bg-zinc-900 dark:bg-zinc-800 text-white flex items-center justify-center shrink-0">
                <BellRing size={20} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                    System notifications
                  </span>
                  {systemNotifications[0] && (
                    <span className="text-[11px] font-mono-nums text-zinc-400 shrink-0">
                      {formatTimeAgo(systemNotifications[0].createdAt)}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    unreadSystemCount > 0
                      ? 'font-medium text-zinc-800 dark:text-zinc-200'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {latestSystemPreview}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {unreadSystemCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3B5C] text-white text-[11px] font-mono-nums font-bold flex items-center justify-center">
                    {unreadSystemCount}
                  </span>
                )}
                <ChevronRight size={16} className="text-zinc-400" />
              </div>
            </button>

            {/* Message Requests Row (when pending requests exist) */}
            {requestConversations.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveConversationId(null);
                  setRightPane('requests');
                }}
                className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                  rightPane === 'requests' ? 'bg-zinc-100 dark:bg-zinc-900' : ''
                }`}
              >
                <span className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <MessageCircle size={20} />
                </span>
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                    Message requests
                  </span>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {requestConversations.length} pending chat{' '}
                    {requestConversations.length === 1 ? 'request' : 'requests'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-mono-nums font-bold flex items-center justify-center">
                    {requestConversations.length}
                  </span>
                  <ChevronRight size={16} className="text-zinc-400" />
                </div>
              </button>
            )}
          </div>

          {/* Chat List Header */}
          <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5">
            <h2 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
              Messages
            </h2>
            <button
              type="button"
              onClick={() => {
                setGroupMode(false);
                setSelectedMemberIds([]);
                setShowNewChatModal(true);
              }}
              className="text-xs font-semibold text-[#FF3B5C] hover:underline"
            >
              New chat
            </button>
          </div>

          {/* Conversations List with Profile Pictures, Previews, Timestamps, Unread Badges & Camera Buttons */}
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                {searchQuery ? 'No matching conversations found.' : 'No conversations yet. Start a New Chat!'}
              </div>
            ) : (
              filteredConversations.map((c) => {
                const info = getConvDisplay(c);
                const convMsgs = messages.filter((m) => m.conversationId === c.id && !m.deleted);
                const lastMsg = convMsgs[convMsgs.length - 1];
                const unreadCount = convMsgs.filter(
                  (m) => m.senderId !== currentUser.id && !m.readBy.includes(currentUser.id)
                ).length;
                const isSelected = rightPane === 'chat' && activeConv?.id === c.id;
                const isTyping = c.typingUserIds.some((id) => id !== currentUser.id);
                const previewLabel = isTyping
                  ? 'Typing...'
                  : !lastMsg
                  ? 'Say hello'
                  : lastMsg.type === 'image'
                  ? 'Sent a photo'
                  : lastMsg.type === 'video'
                  ? 'Sent a video'
                  : lastMsg.type === 'voice'
                  ? 'Sent a voice message'
                  : lastMsg.text;

                return (
                  <div
                    key={c.id}
                    className={`flex items-center gap-2 px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                      isSelected
                        ? 'bg-zinc-100 dark:bg-zinc-900'
                        : unreadCount > 0
                        ? 'bg-[#FF3B5C]/[0.03]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openChatThread(c.id)}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                    >
                      <UserAvatar
                        src={info.avatarUrl}
                        name={info.title}
                        color={info.avatarColor}
                        size="md"
                        showOnline={info.isOnline}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate flex items-center gap-1 ${
                              unreadCount > 0
                                ? 'font-bold text-zinc-950 dark:text-white'
                                : 'font-semibold text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {c.isGroup && <Users size={13} className="text-amber-500 shrink-0" />}
                            <span className="truncate">{info.title}</span>
                            {info.otherUser?.isVerified && <VerifiedBadge size={12} />}
                          </span>
                          {lastMsg && (
                            <span
                              className={`text-[11px] font-mono-nums shrink-0 ${
                                unreadCount > 0 ? 'text-[#FF3B5C] font-semibold' : 'text-zinc-400'
                              }`}
                            >
                              {formatTimeAgo(lastMsg.createdAt)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p
                            className={`text-xs truncate ${
                              isTyping
                                ? 'text-[#FF3B5C] font-medium'
                                : unreadCount > 0
                                ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {previewLabel}
                          </p>
                          {unreadCount > 0 && (
                            <span
                              aria-label={`${unreadCount} unread messages`}
                              className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3B5C] text-white text-[11px] font-mono-nums font-bold flex items-center justify-center shrink-0"
                            >
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Camera Icon beside Conversation */}
                    <button
                      type="button"
                      onClick={() => {
                        setCameraTargetConv(c);
                        setCameraSnapUrl(SCENE_IMAGES.skate);
                        setCameraSnapType('image');
                        setCameraSnapCaption('');
                      }}
                      className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-[#FF3B5C] transition-colors shrink-0"
                      aria-label={`Send camera snap to ${info.title}`}
                      title={`Send camera snap to ${info.title}`}
                    >
                      <Camera size={18} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* RIGHT DETAIL PANE (Chat Thread | Activity | New Followers | System Notifications | Requests) */}
      <main
        className={`${
          mobileDetailOpen ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col bg-zinc-50 dark:bg-[#09090B] overflow-hidden`}
      >
        {rightPane === 'followers' ? (
          /* NEW FOLLOWERS & FOLLOW REQUESTS PANEL */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="shrink-0 h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRightPane(null)}
                  className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Back to Inbox"
                >
                  <ArrowLeft size={18} />
                </button>
                <h2 className="font-display font-bold text-base">New followers</h2>
              </div>
              {followerNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead('followers')}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                >
                  Mark read
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 max-w-3xl w-full mx-auto">
              {/* Pending Follow Requests */}
              {currentUser.followRequests.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Follow requests ({currentUser.followRequests.length})
                  </h3>
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    {currentUser.followRequests.map((reqId) => {
                      const reqUser = getUserById(reqId);
                      if (!reqUser) return null;
                      return (
                        <div key={reqId} className="flex items-center justify-between gap-3 px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openUserProfile(reqUser.id)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            <UserAvatar
                              src={reqUser.avatarUrl}
                              name={reqUser.displayName}
                              color={reqUser.avatarColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{reqUser.displayName}</p>
                              <p className="text-xs text-zinc-500 truncate">@{reqUser.username}</p>
                            </div>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => declineFollowRequest(reqUser.id)}
                              className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => acceptFollowRequest(reqUser.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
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

              {/* Recent New Follower Notifications */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Recent followers</h3>
                {followerNotifications.length === 0 ? (
                  <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800">
                    <UserPlus size={26} className="mx-auto text-zinc-400 mb-2" />
                    <p className="text-sm font-semibold">No new followers yet</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      When creators follow you, they will appear right here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    {followerNotifications.map((n) => {
                      const actor = getUserById(n.actorId);
                      if (!actor) return null;
                      const isFollowingBack = currentUser.following.includes(actor.id);
                      return (
                        <div
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                            !n.isRead ? 'bg-sky-500/[0.04]' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => openUserProfile(actor.id)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            <UserAvatar
                              src={actor.avatarUrl}
                              name={actor.displayName}
                              color={actor.avatarColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold flex items-center gap-1 truncate">
                                @{actor.username}
                                {actor.isVerified && <VerifiedBadge size={12} />}
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                Started following you · {formatTimeAgo(n.createdAt)}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              markNotificationRead(n.id);
                              toggleFollow(actor.id);
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                              isFollowingBack
                                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                                : 'bg-[#FF3B5C] text-white'
                            }`}
                          >
                            {isFollowingBack ? 'Friends' : 'Follow back'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : rightPane === 'activity' ? (
          /* ACTIVITY NOTIFICATIONS PANEL */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="shrink-0 h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRightPane(null)}
                  className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Back to Inbox"
                >
                  <ArrowLeft size={18} />
                </button>
                <h2 className="font-display font-bold text-base">Activity</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead('activity')}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                >
                  Mark all read
                </button>
                <button
                  type="button"
                  onClick={() => clearNotifications('activity')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="max-w-3xl mx-auto space-y-4">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {(
                    [
                      { key: 'all', label: 'All activity' },
                      { key: 'like', label: 'Likes' },
                      { key: 'comment', label: 'Comments' },
                      { key: 'mention', label: 'Mentions & Tags' },
                      { key: 'repost', label: 'Reposts & Shares' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setNotifFilter(f.key)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                        notifFilter === f.key
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                          : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredActivityNotifications.length === 0 ? (
                  <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800">
                    <Bell size={28} className="mx-auto text-zinc-400 mb-2" />
                    <p className="text-sm font-medium">No activity yet</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Likes, comments, replies, creator hearts, mentions, and reposts appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    {filteredActivityNotifications.map((n) => {
                      const actor = getUserById(n.actorId);
                      const video = n.videoId ? videos.find((v) => v.id === n.videoId) : undefined;
                      if (!actor) return null;

                      return (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.conversationId) {
                              openChatThread(n.conversationId);
                            } else if (n.videoId) {
                              if (
                                n.type === 'comment' ||
                                n.type === 'reply' ||
                                n.type === 'comment_like' ||
                                n.type === 'creator_heart' ||
                                n.commentId
                              ) {
                                setPendingCommentsVideoId(n.videoId);
                              }
                              setActiveVideoId(n.videoId);
                              setActiveTab('home');
                            } else {
                              openUserProfile(actor.id);
                            }
                          }}
                          className={`flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-colors ${
                            !n.isRead ? 'bg-[#FF3B5C]/[0.04]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              <UserAvatar
                                src={actor.avatarUrl}
                                name={actor.displayName}
                                color={actor.avatarColor}
                                size="sm"
                              />
                              {(n.type === 'comment' || n.type === 'reply') && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-[#121216]">
                                  {n.type === 'reply' ? <Reply size={9} /> : <MessageCircle size={9} />}
                                </span>
                              )}
                              {(n.type === 'creator_heart' || n.type === 'comment_like' || n.type === 'like') && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF3B5C] text-white flex items-center justify-center ring-2 ring-white dark:ring-[#121216]">
                                  <Heart size={9} className="fill-white" />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm leading-snug">
                                <span className="font-semibold">@{actor.username}</span>{' '}
                                <span className="text-zinc-600 dark:text-zinc-300">
                                  {n.type === 'like' && 'liked your video'}
                                  {n.type === 'comment' && `commented: "${n.previewText}"`}
                                  {n.type === 'reply' && `replied: "${n.previewText}"`}
                                  {n.type === 'comment_like' &&
                                    (n.previewText ? `liked your comment: "${n.previewText}"` : 'liked your comment')}
                                  {n.type === 'creator_heart' &&
                                    (n.previewText
                                      ? `gave a creator heart to your comment: "${n.previewText}"`
                                      : 'gave a creator heart to your comment')}
                                  {n.type === 'mention' && `mentioned you: "${n.previewText}"`}
                                  {n.type === 'tag' && 'tagged you in a video'}
                                  {n.type === 'repost' && 'reposted your video'}
                                  {n.type === 'share' && (n.previewText || 'shared your video')}
                                  {n.type === 'message' && `messaged you: "${n.previewText}"`}
                                  {n.type === 'message_reply' && 'replied to your message'}
                                </span>
                              </p>
                              <p className="text-xs text-zinc-400 mt-0.5">{formatTimeAgo(n.createdAt)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#FF3B5C]" />}
                            {video && (
                              <img
                                src={video.posterUrl}
                                alt={video.caption}
                                referrerPolicy="no-referrer"
                                className="w-10 h-14 rounded-lg object-cover bg-zinc-900"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : rightPane === 'system' ? (
          /* SYSTEM NOTIFICATIONS PANEL */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="shrink-0 h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRightPane(null)}
                  className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Back to Inbox"
                >
                  <ArrowLeft size={18} />
                </button>
                <h2 className="font-display font-bold text-base">System notifications</h2>
              </div>
              {systemNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead('system')}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="max-w-3xl mx-auto space-y-3">
                {systemNotifications.length === 0 ? (
                  <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800">
                    <BellRing size={28} className="mx-auto text-zinc-400 mb-2" />
                    <p className="text-sm font-semibold">No system notifications</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Account alerts, security notices, and creator updates appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    {systemNotifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors ${
                          !n.isRead ? 'bg-[#FF3B5C]/[0.03]' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-10 h-10 rounded-full bg-zinc-900 dark:bg-zinc-800 text-white flex items-center justify-center shrink-0 mt-0.5">
                            <ShieldCheck size={18} />
                          </span>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {n.title || 'FANOTOK Update'}
                              </p>
                              <span className="text-[11px] font-mono-nums text-zinc-400">
                                · {formatTimeAgo(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                              {n.previewText}
                            </p>
                            {n.actionSettingsCategory && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markNotificationRead(n.id);
                                  openSettingsAt(n.actionSettingsCategory);
                                }}
                                className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#FF3B5C] hover:underline"
                              >
                                Open settings <ChevronRight size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#FF3B5C] shrink-0 mt-2" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : rightPane === 'requests' ? (
          /* MESSAGE REQUESTS PANEL */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="shrink-0 h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRightPane(null)}
                className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Back to Inbox"
              >
                <ArrowLeft size={18} />
              </button>
              <h2 className="font-display font-bold text-base">Message requests</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="max-w-3xl mx-auto divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                {requestConversations.length === 0 ? (
                  <div className="p-10 text-center text-xs text-zinc-500">No pending message requests.</div>
                ) : (
                  requestConversations.map((c) => {
                    const info = getConvDisplay(c);
                    const convMsgs = messages.filter((m) => m.conversationId === c.id && !m.deleted);
                    const lastMsg = convMsgs[convMsgs.length - 1];
                    return (
                      <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openChatThread(c.id)}
                          className="flex items-center gap-3 min-w-0 text-left"
                        >
                          <UserAvatar
                            src={info.avatarUrl}
                            name={info.title}
                            color={info.avatarColor}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{info.title}</p>
                            <p className="text-xs text-zinc-500 truncate mt-0.5">
                              {lastMsg?.text || 'Sent a message request'}
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => declineMessageRequest(c.id)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              acceptMessageRequest(c.id);
                              openChatThread(c.id);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : rightPane === 'chat' && activeConv && activeConvInfo ? (
          /* ACTIVE CHAT THREAD */
          <>
            <div className="shrink-0 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveConversationId(null);
                    setRightPane(null);
                  }}
                  className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Back to Inbox"
                >
                  <ArrowLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => activeConvInfo.otherUser && openUserProfile(activeConvInfo.otherUser.id)}
                  className="flex items-center gap-3 min-w-0 text-left"
                >
                  <UserAvatar
                    src={activeConvInfo.avatarUrl}
                    name={activeConvInfo.title}
                    color={activeConvInfo.avatarColor}
                    size="sm"
                    showOnline={activeConvInfo.isOnline}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate flex items-center gap-1">
                      {activeConvInfo.title}
                      {activeConvInfo.otherUser?.isVerified && <VerifiedBadge size={13} />}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {activeConv.typingUserIds.some((id) => id !== currentUser.id)
                        ? 'Typing...'
                        : activeConvInfo.subtitle}
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCameraTargetConv(activeConv);
                    setCameraSnapUrl(SCENE_IMAGES.skate);
                    setCameraSnapType('image');
                    setCameraSnapCaption('');
                  }}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                  title="Send camera snap"
                  aria-label="Send camera snap"
                >
                  <Camera size={17} />
                </button>
                {activeConvInfo.otherUser && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          type: 'user',
                          id: activeConvInfo.otherUser!.id,
                          ownerId: activeConvInfo.otherUser!.id,
                        })
                      }
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                      title="Report user"
                    >
                      <Flag size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        blockUser(activeConvInfo.otherUser!.id);
                        setActiveConversationId(null);
                        setRightPane(null);
                      }}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-rose-500/10 text-rose-500"
                      title="Block user"
                    >
                      <ShieldBan size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {isActiveRequest && (
              <div className="px-4 py-3 bg-amber-500/10 border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-amber-600 dark:text-amber-300">
                  Message request from @{activeConvInfo.otherUser?.username}. Accept to reply.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      declineMessageRequest(activeConv.id);
                      setRightPane(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 font-semibold"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => acceptMessageRequest(activeConv.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#FF3B5C] text-white font-semibold"
                  >
                    Accept
                  </button>
                </div>
              </div>
            )}

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {activeMessages.map((m) => {
                const isMine = m.senderId === currentUser.id;
                const sender = getUserById(m.senderId);
                const replyTarget = m.replyToMessageId
                  ? activeMessages.find((x) => x.id === m.replyToMessageId)
                  : undefined;
                const sharedVid = m.sharedVideoId ? videos.find((v) => v.id === m.sharedVideoId) : undefined;
                const isReadByOther =
                  settings.directMessages.readReceipts && m.readBy.some((id) => id !== currentUser.id);

                return (
                  <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`flex items-end gap-2 max-w-[82%] sm:max-w-[70%] ${
                        isMine ? 'flex-row-reverse' : ''
                      }`}
                    >
                      {!isMine && (
                        <UserAvatar
                          src={sender?.avatarUrl}
                          name={sender?.displayName || 'U'}
                          color={sender?.avatarColor}
                          size="xs"
                        />
                      )}

                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-sm space-y-1.5 ${
                          m.deleted
                            ? 'bg-zinc-200/60 dark:bg-zinc-900 text-zinc-400 italic'
                            : isMine
                            ? 'bg-[#FF3B5C] text-white'
                            : 'bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {activeConv.isGroup && !isMine && sender && !m.deleted && (
                          <p className="text-[11px] font-semibold text-[#FF3B5C]">@{sender.username}</p>
                        )}
                        {m.forwardedFrom && !m.deleted && (
                          <p className="text-[10px] opacity-75 italic">Forwarded</p>
                        )}
                        {replyTarget && !m.deleted && (
                          <div className="px-2.5 py-1.5 rounded-xl bg-black/15 text-xs opacity-90 truncate max-w-[220px]">
                            Replying: {replyTarget.text}
                          </div>
                        )}

                        {!m.deleted && m.type === 'image' && m.mediaUrl && (
                          <img
                            src={m.mediaUrl}
                            alt="Shared attachment"
                            referrerPolicy="no-referrer"
                            className="rounded-xl max-h-56 object-cover"
                          />
                        )}
                        {!m.deleted && m.type === 'video' && m.mediaUrl && (
                          <video src={m.mediaUrl} controls playsInline className="rounded-xl max-h-56 w-full" />
                        )}
                        {!m.deleted && m.type === 'voice' && (
                          <div className="flex items-center gap-2.5 py-1 min-w-[160px]">
                            {m.mediaUrl ? (
                              <audio src={m.mediaUrl} controls className="h-8 max-w-[210px]" />
                            ) : (
                              <>
                                <Play size={14} />
                                <div className="flex-1 h-1.5 bg-current/30 rounded-full" />
                                <span className="text-xs font-mono-nums">
                                  {formatDuration(m.voiceDurationSec || 4)}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                        {!m.deleted && m.type === 'shared_video' && sharedVid && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVideoId(sharedVid.id);
                              setActiveTab('home');
                            }}
                            className="block w-44 rounded-xl overflow-hidden bg-black text-left relative group"
                          >
                            <img
                              src={sharedVid.posterUrl}
                              alt={sharedVid.caption}
                              referrerPolicy="no-referrer"
                              className="w-full h-56 object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <span className="absolute bottom-2 left-2 right-2 text-[11px] text-white line-clamp-2">
                              {sharedVid.caption}
                            </span>
                          </button>
                        )}

                        {m.type !== 'voice' && (
                          <p className="leading-snug break-words">
                            {m.deleted ? (
                              m.text
                            ) : (
                              <RichTextCaption text={m.text} onStopPropagation={false} />
                            )}
                          </p>
                        )}

                        <div className="flex items-center justify-end gap-1.5 text-[10px] opacity-75">
                          {m.editedAt && <span>edited</span>}
                          <span>{formatTimeAgo(m.createdAt)}</span>
                          {isMine && (isReadByOther ? <CheckCheck size={12} /> : <Check size={12} />)}
                        </div>
                      </div>
                    </div>

                    {!m.deleted && (
                      <div className="flex items-center gap-1.5 mt-1 px-1">
                        {m.reactions.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => toggleMessageReaction(m.id, r.emoji)}
                            className="px-1.5 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px]"
                          >
                            {r.emoji} {r.userIds.length}
                          </button>
                        ))}

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setEmojiMenuMsgId(emojiMenuMsgId === m.id ? null : m.id)}
                            className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                            title="React"
                          >
                            <Smile size={13} />
                          </button>
                          {emojiMenuMsgId === m.id && (
                            <div className="absolute bottom-6 left-0 z-20 flex gap-1 p-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-lg">
                              {REACTION_EMOJIS.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => {
                                    toggleMessageReaction(m.id, em);
                                    setEmojiMenuMsgId(null);
                                  }}
                                  className="hover:scale-125 transition-transform px-1 text-sm"
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setReplyingTo(m)}
                          className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                          title="Reply"
                        >
                          <Reply size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setForwardingMsg(m)}
                          className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                          title="Forward"
                        >
                          <Forward size={13} />
                        </button>
                        {isMine && m.type === 'text' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsg(m);
                              setDraft(m.text);
                            }}
                            className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                            title="Edit"
                          >
                            <Edit3 size={13} />
                          </button>
                        )}
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => deleteMessage(m.id)}
                            className="p-1 text-zinc-400 hover:text-rose-500"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={threadEndRef} />
            </div>

            {!isActiveRequest && (
              <div className="shrink-0 p-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216]">
                {(replyingTo || editingMsg) && (
                  <div className="flex items-center justify-between px-3 py-1.5 mb-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs">
                    <span className="truncate">
                      {editingMsg ? `Editing: ${editingMsg.text}` : `Replying to: ${replyingTo?.text}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo(null);
                        setEditingMsg(null);
                        setDraft('');
                      }}
                      className="text-[#FF3B5C] font-semibold ml-2"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <form onSubmit={handleSendText} className="flex items-center gap-2">
                  <label className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer">
                    <ImageIcon size={18} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleMediaAttach(e, 'image')}
                      className="hidden"
                    />
                  </label>
                  <label className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer">
                    <Film size={18} />
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleMediaAttach(e, 'video')}
                      className="hidden"
                    />
                  </label>

                  {isRecordingVoice ? (
                    <button
                      type="button"
                      onClick={stopVoiceRecord}
                      className="flex-1 h-11 px-4 rounded-xl bg-rose-500/15 text-rose-500 font-semibold text-sm flex items-center justify-between"
                    >
                      <span>Recording voice... {formatDuration(voiceSec)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Square size={14} className="fill-current" /> Send
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={startVoiceRecord}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                        title="Record voice message"
                      >
                        <Mic size={18} />
                      </button>
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          if (settings.directMessages.typingStatus) {
                            setTypingInConversation(activeConv.id, e.target.value.length > 0);
                          }
                        }}
                        placeholder="Message..."
                        className="flex-1 h-11 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="h-11 px-4 rounded-xl bg-[#FF3B5C] text-white font-semibold disabled:opacity-40 flex items-center justify-center"
                        aria-label="Send message"
                      >
                        <Send size={16} />
                      </button>
                    </>
                  )}
                </form>
              </div>
            )}
          </>
        ) : (
          /* Desktop Default Empty Stage */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-500">
            <MessageSquarePlus size={36} className="mb-3 text-zinc-400" />
            <p className="text-base font-display font-semibold text-zinc-800 dark:text-zinc-200">
              Your FANOTOK Inbox
            </p>
            <p className="text-xs mt-1 max-w-xs">
              Select Activity, New followers, System notifications, or any conversation to view details and reply.
            </p>
          </div>
        )}
      </main>

      {/* ADD FRIENDS MODAL */}
      {showAddFriendsModal && (
        <ModalShell title="Add Friends" onClose={() => setShowAddFriendsModal(false)}>
          <div className="p-4 space-y-4">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={friendSearchQuery}
                onChange={(e) => setFriendSearchQuery(e.target.value)}
                placeholder="Search creators by name or @username..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {suggestedFriends.map((u: User) => {
                const isFollowing = currentUser.following.includes(u.id);
                const isRequested = u.followRequests.includes(currentUser.id);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddFriendsModal(false);
                        openUserProfile(u.id);
                      }}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate flex items-center gap-1">
                          {u.displayName}
                          {u.isVerified && <VerifiedBadge size={12} />}
                        </p>
                        <p className="text-xs text-zinc-500 truncate">@{u.username}</p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddFriendsModal(false);
                          openOrCreateDirectChat(u.id);
                        }}
                        className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-[#FF3B5C]"
                        title={`Message @${u.username}`}
                      >
                        <MessageCircle size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollow(u.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                          isFollowing || isRequested
                            ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                            : 'bg-[#FF3B5C] text-white'
                        }`}
                      >
                        {isFollowing ? (
                          <span className="inline-flex items-center gap-1">
                            <UserCheck size={13} /> Following
                          </span>
                        ) : isRequested ? (
                          'Requested'
                        ) : (
                          'Follow'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddFriendsModal(false);
                setActiveTab('friends');
              }}
              className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
            >
              Open Friends Discovery
            </button>
          </div>
        </ModalShell>
      )}

      {/* CREATE STORY MODAL */}
      {showCreateStoryModal && (
        <ModalShell title="Create Story" onClose={() => setShowCreateStoryModal(false)}>
          <form onSubmit={handlePublishStory} className="p-4 space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStoryMode('media')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold ${
                  storyMode === 'media'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900'
                }`}
              >
                Photo / Video
              </button>
              <button
                type="button"
                onClick={() => setStoryMode('text')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold ${
                  storyMode === 'text'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900'
                }`}
              >
                Text Card
              </button>
            </div>

            {/* Live Preview */}
            <div
              className="relative aspect-[9/14] max-h-64 w-44 mx-auto rounded-2xl overflow-hidden bg-zinc-950 flex items-center justify-center p-4 text-center shadow-lg"
              style={storyMode === 'text' ? { background: storyGradient } : undefined}
            >
              {storyMode === 'media' && (
                storyMediaType === 'video' ? (
                  <video src={storyMediaUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <img
                    src={storyMediaUrl}
                    alt="Story preview"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )
              )}
              {storyMode === 'media' && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
              )}
              <p
                className={`relative z-10 text-white text-xs font-semibold leading-snug break-words ${
                  storyMode === 'media' ? 'mt-auto' : ''
                }`}
              >
                {storyCaption || (storyMode === 'text' ? 'Type your story update...' : '')}
              </p>
            </div>

            {storyMode === 'media' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-500">Pick scene or upload</span>
                  <label className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Camera size={14} /> Upload Photo/Video
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setStoryMediaType(file.type.startsWith('video/') ? 'video' : 'image');
                        setStoryMediaUrl(URL.createObjectURL(file));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {QUICK_SNAP_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setStoryMediaType('image');
                        setStoryMediaUrl(p.url);
                      }}
                      className={`aspect-square rounded-lg overflow-hidden border-2 ${
                        storyMediaUrl === p.url ? 'border-[#FF3B5C]' : 'border-transparent'
                      }`}
                    >
                      <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 justify-center">
                {STORY_GRADIENTS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setStoryGradient(g)}
                    style={{ background: g }}
                    className={`w-9 h-9 rounded-full border-2 ${
                      storyGradient === g ? 'border-white ring-2 ring-[#FF3B5C]' : 'border-transparent'
                    }`}
                    aria-label="Select story background"
                  />
                ))}
              </div>
            )}

            <input
              type="text"
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              placeholder="Add a caption to your story..."
              maxLength={140}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
            >
              Share to Story
            </button>
          </form>
        </ModalShell>
      )}

      {/* INTERACTIVE STORY VIEWER OVERLAY */}
      {viewingAuthorId && currentViewedStory && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-4"
          onClick={() => setViewingAuthorId(null)}
        >
          {(() => {
            const author = getUserById(currentViewedStory.authorId);
            const isLiked = currentViewedStory.likes.includes(currentUser.id);
            const isOwnStory = currentViewedStory.authorId === currentUser.id;
            return (
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full h-full sm:h-[680px] sm:max-w-sm sm:rounded-3xl overflow-hidden bg-zinc-950 flex flex-col justify-between shadow-2xl"
                style={
                  currentViewedStory.mediaType === 'text'
                    ? { background: currentViewedStory.bgGradient || STORY_GRADIENTS[0] }
                    : undefined
                }
              >
                {/* Media Layer */}
                {currentViewedStory.mediaType === 'image' && currentViewedStory.mediaUrl && (
                  <img
                    src={currentViewedStory.mediaUrl}
                    alt={currentViewedStory.caption}
                    referrerPolicy="no-referrer"
                    style={
                      currentViewedStory.visualFilter ? { filter: currentViewedStory.visualFilter } : undefined
                    }
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                {currentViewedStory.mediaType === 'video' && currentViewedStory.mediaUrl && (
                  <video
                    src={currentViewedStory.mediaUrl}
                    autoPlay
                    loop
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/80 pointer-events-none" />

                {/* Left / Right Tap Zones */}
                <button
                  type="button"
                  onClick={() => stepStory(-1)}
                  className="absolute inset-y-20 left-0 w-1/3 z-10"
                  aria-label="Previous story"
                />
                <button
                  type="button"
                  onClick={() => stepStory(1)}
                  className="absolute inset-y-20 right-0 w-2/3 z-10"
                  aria-label="Next story"
                />

                {/* Top Progress & Author Header */}
                <div className="relative z-20 p-3.5 space-y-3">
                  <div className="flex gap-1">
                    {viewingStoriesForAuthor.map((st, idx) => (
                      <div key={st.id} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                        <div
                          className={`h-full bg-white transition-all duration-300 ${
                            idx <= viewingStoryIdx ? 'w-full' : 'w-0'
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-white">
                    <button
                      type="button"
                      onClick={() => {
                        setViewingAuthorId(null);
                        if (author) openUserProfile(author.id);
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left"
                    >
                      <UserAvatar
                        src={author?.avatarUrl}
                        name={author?.displayName || 'U'}
                        color={author?.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate flex items-center gap-1">
                          @{author?.username}
                          {author?.isVerified && <VerifiedBadge size={11} />}
                        </p>
                        <p className="text-[10px] text-white/75">
                          {formatTimeAgo(currentViewedStory.createdAt)} ago
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1">
                      {isOwnStory && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteStory(currentViewedStory.id);
                            setViewingAuthorId(null);
                          }}
                          className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center hover:bg-white/15 text-rose-300"
                          aria-label="Delete story"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewingAuthorId(null)}
                        className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center hover:bg-white/15"
                        aria-label="Close story"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Centered Text Story Body */}
                {currentViewedStory.mediaType === 'text' && (
                  <div className="relative z-20 px-7 text-center my-auto">
                    <p className="text-white text-xl font-display font-bold leading-snug drop-shadow">
                      {currentViewedStory.caption}
                    </p>
                  </div>
                )}

                {/* Bottom Caption + Like & Quick Reply */}
                <div className="relative z-20 p-4 space-y-3">
                  {currentViewedStory.mediaType !== 'text' && currentViewedStory.caption && (
                    <p className="text-white text-sm font-medium drop-shadow leading-snug">
                      {currentViewedStory.caption}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    {!isOwnStory ? (
                      <form onSubmit={handleSendStoryReply} className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={storyReplyText}
                          onChange={(e) => setStoryReplyText(e.target.value)}
                          placeholder={`Reply to @${author?.username || 'friend'}...`}
                          className="flex-1 h-10 px-4 rounded-full bg-white/15 border border-white/25 text-white placeholder:text-white/70 text-xs focus:outline-none focus:border-white"
                        />
                        {storyReplyText.trim() && (
                          <button
                            type="submit"
                            className="w-10 h-10 rounded-full bg-[#FF3B5C] text-white flex items-center justify-center shrink-0"
                            aria-label="Send story reply"
                          >
                            <Send size={15} />
                          </button>
                        )}
                      </form>
                    ) : (
                      <div className="flex-1 text-xs text-white/75">
                        Viewed by {currentViewedStory.viewedBy.length}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleLikeStory(currentViewedStory.id)}
                      className="min-w-[44px] h-10 px-2.5 rounded-full bg-white/15 text-white flex items-center justify-center gap-1.5"
                      aria-label="Like story"
                    >
                      <Heart size={18} className={isLiked ? 'text-[#FF3B5C] fill-[#FF3B5C]' : ''} />
                      <span className="text-xs font-mono-nums">{currentViewedStory.likes.length}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* CAMERA SNAP MODAL BESIDE CONVERSATION */}
      {cameraTargetConv && (
        <ModalShell
          title={`Send Snap to ${getConvDisplay(cameraTargetConv).title}`}
          onClose={() => setCameraTargetConv(null)}
        >
          <form onSubmit={handleSendCameraSnap} className="p-4 space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-950">
              {cameraSnapType === 'video' ? (
                <video src={cameraSnapUrl} controls playsInline className="w-full h-full object-cover" />
              ) : (
                <img
                  src={cameraSnapUrl}
                  alt="Camera snap preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-500">Choose frame or capture from device</span>
              <label className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <Camera size={14} /> Camera / Gallery
                <input
                  type="file"
                  accept="image/*,video/*"
                  capture="environment"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setCameraSnapType(file.type.startsWith('video/') ? 'video' : 'image');
                    setCameraSnapUrl(URL.createObjectURL(file));
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_SNAP_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setCameraSnapType('image');
                    setCameraSnapUrl(p.url);
                  }}
                  className={`aspect-square rounded-lg overflow-hidden border-2 ${
                    cameraSnapUrl === p.url ? 'border-[#FF3B5C]' : 'border-transparent'
                  }`}
                >
                  <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            <input
              type="text"
              value={cameraSnapCaption}
              onChange={(e) => setCameraSnapCaption(e.target.value)}
              placeholder="Add an optional note..."
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Send size={15} /> Send Snap
            </button>
          </form>
        </ModalShell>
      )}

      {/* New Chat / Group Modal */}
      {showNewChatModal && (
        <ModalShell title="New Conversation" onClose={() => setShowNewChatModal(false)}>
          <div className="p-5 space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setGroupMode(false)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold ${
                  !groupMode ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950' : 'bg-zinc-100 dark:bg-zinc-900'
                }`}
              >
                Direct Chat
              </button>
              <button
                type="button"
                onClick={() => setGroupMode(true)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold ${
                  groupMode ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950' : 'bg-zinc-100 dark:bg-zinc-900'
                }`}
              >
                Group Chat
              </button>
            </div>

            {groupMode && (
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group name (e.g. Film Crew)"
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none"
              />
            )}

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {users
                .filter((u) => u.id !== currentUser.id && u.status === 'active' && !currentUser.blockedUsers.includes(u.id))
                .map((u) => {
                  const selected = selectedMemberIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        if (!groupMode) {
                          openOrCreateDirectChat(u.id);
                          setShowNewChatModal(false);
                        } else {
                          setSelectedMemberIds((prev) =>
                            selected ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                          );
                        }
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="sm" />
                        <div className="text-left">
                          <p className="text-sm font-semibold">{u.displayName}</p>
                          <p className="text-xs text-zinc-500">@{u.username}</p>
                        </div>
                      </div>
                      {groupMode && (
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                            selected ? 'bg-[#FF3B5C] border-[#FF3B5C] text-white' : 'border-zinc-400'
                          }`}
                        >
                          {selected && <Check size={12} />}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>

            {groupMode && (
              <button
                type="button"
                onClick={() => {
                  const cid = createGroupChat(groupName, selectedMemberIds);
                  if (cid) setShowNewChatModal(false);
                }}
                className="w-full py-3 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
              >
                Create Group ({selectedMemberIds.length} selected)
              </button>
            )}
          </div>
        </ModalShell>
      )}

      {/* Forward Message Modal */}
      {forwardingMsg && (
        <ModalShell title="Forward Message" onClose={() => setForwardingMsg(null)}>
          <div className="p-4 space-y-2">
            {conversations
              .filter((c) => c.participantIds.includes(currentUser.id))
              .map((c) => {
                const info = getConvDisplay(c);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      sendMessage({
                        conversationId: c.id,
                        type: forwardingMsg.type,
                        text: forwardingMsg.text,
                        mediaUrl: forwardingMsg.mediaUrl,
                        sharedVideoId: forwardingMsg.sharedVideoId,
                        forwardedFrom: forwardingMsg.senderId,
                      });
                      setForwardingMsg(null);
                      pushToast(`Forwarded to ${info.title}`, undefined, 'success');
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar src={info.avatarUrl} name={info.title} color={info.avatarColor} size="sm" />
                      <span className="text-sm font-semibold">{info.title}</span>
                    </div>
                    <Send size={15} className="text-[#FF3B5C]" />
                  </button>
                );
              })}
          </div>
        </ModalShell>
      )}

      {reportTarget && (
        <ReportModal
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetOwnerId={reportTarget.ownerId}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
};
