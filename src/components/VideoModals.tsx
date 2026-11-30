import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CornerDownRight,
  Flag,
  Heart,
  Lock,
  MessageCircle,
  Music2,
  Pin,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReportReason, ReportTargetType, VideoPost } from '../types';
import { formatCount, formatTimeAgo } from '../utils/formatters';
import { ModalShell, RichTextCaption, UserAvatar, VerifiedBadge } from './BrandLogo';

const QUICK_COMMENT_EMOJIS = ['❤️', '😂', '🔥', '👏', '😍', '😮'];

export const CommentsDrawer: React.FC<{
  video: VideoPost;
  onClose: () => void;
  onReportComment: (commentId: string, authorId: string) => void;
}> = ({ video, onClose, onReportComment }) => {
  const {
    comments,
    users,
    currentUser,
    settings,
    getUserById,
    openUserProfile,
    addComment,
    replyToComment,
    toggleLikeComment,
    toggleCreatorHeartComment,
    togglePinComment,
    deleteComment,
    setShowAuthModal,
    pushToast,
  } = useApp();

  const [text, setText] = useState('');
  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [replyingTo, setReplyingTo] = useState<{
    commentId: string;
    replyId?: string;
    username: string;
  } | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [likeAnimKeys, setLikeAnimKeys] = useState<Record<string, number>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoCreator = getUserById(video.creatorId);
  const isVideoOwner = Boolean(currentUser && currentUser.id === video.creatorId);

  const videoComments = useMemo(() => {
    const blockedWords = settings.comments.filterKeywords.map((w) => w.toLowerCase());
    const unwantedTerms = ['http://', 'free money', 'click link', 'crypto giveaway'];

    const filtered = comments.filter((c) => {
      if (c.videoId !== video.id) return false;
      const lower = c.text.toLowerCase();
      if (blockedWords.some((w) => lower.includes(w))) return false;
      if (settings.comments.filterUnwantedComments && unwantedTerms.some((t) => lower.includes(t))) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      // Pinned comments always stay highlighted at the top
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      if (sortBy === 'top') {
        const scoreA = a.likes.length + a.replies.length * 2 + (a.creatorHearted ? 5 : 0);
        const scoreB = b.likes.length + b.replies.length * 2 + (b.creatorHearted ? 5 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [comments, video.id, settings.comments.filterKeywords, settings.comments.filterUnwantedComments, sortBy]);

  const totalThreadCount = useMemo(
    () => videoComments.reduce((sum, c) => sum + 1 + c.replies.length, 0),
    [videoComments]
  );

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return users
      .filter((u) => u.status === 'active' && (u.username.includes(q) || u.displayName.toLowerCase().includes(q)))
      .slice(0, 5);
  }, [mentionQuery, users]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleTextChange = (val: string) => {
    setText(val);
    const match = val.match(/@([a-zA-Z0-9_.]*)$/);
    setMentionQuery(match ? match[1] : null);
  };

  const insertMention = (username: string) => {
    const updated = text.replace(/@([a-zA-Z0-9_.]*)$/, `@${username} `);
    setText(updated);
    setMentionQuery(null);
    inputRef.current?.focus();
  };

  const startReply = (commentId: string, username: string, replyId?: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (!settings.comments.allowReplies) {
      pushToast('Replies disabled', 'Replies are turned off in your Comment settings.', 'error');
      return;
    }
    setReplyingTo({ commentId, replyId, username });
    setExpandedThreads((prev) => ({ ...prev, [commentId]: true }));
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const triggerLike = (commentId: string, replyId?: string) => {
    const animKey = replyId ? `${commentId}:${replyId}` : commentId;
    setLikeAnimKeys((prev) => ({ ...prev, [animKey]: (prev[animKey] || 0) + 1 }));
    toggleLikeComment(commentId, replyId);
  };

  const triggerCreatorHeart = (commentId: string, replyId?: string) => {
    const animKey = `creator:${replyId || commentId}`;
    setLikeAnimKeys((prev) => ({ ...prev, [animKey]: (prev[animKey] || 0) + 1 }));
    toggleCreatorHeartComment(commentId, replyId);
  };

  const toggleThread = (commentId: string) => {
    setExpandedThreads((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const res = replyingTo
      ? replyToComment(replyingTo.commentId, text, replyingTo.replyId, replyingTo.username)
      : addComment(video.id, text);
    if (!res.ok && res.error) {
      pushToast('Unable to post', res.error, 'error');
      return;
    }
    if (replyingTo) {
      setExpandedThreads((prev) => ({ ...prev, [replyingTo.commentId]: true }));
    }
    setText('');
    setReplyingTo(null);
    setMentionQuery(null);
  };

  const handleDeleteWithConfirm = (key: string, commentId: string, replyId?: string) => {
    if (confirmDeleteKey === key) {
      deleteComment(commentId, replyId);
      setConfirmDeleteKey(null);
    } else {
      setConfirmDeleteKey(key);
      window.setTimeout(() => {
        setConfirmDeleteKey((cur) => (cur === key ? null : cur));
      }, 3000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Video comments"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121216] text-zinc-900 dark:text-zinc-100 border-t sm:border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col h-[78dvh] sm:h-[600px] animate-sheet-up"
      >
        {/* Mobile bottom-sheet drag indicator */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* TikTok-style Header */}
        <div className="relative flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-lg text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSortBy('top')}
              className={`px-2 py-1 rounded-md transition-colors ${
                sortBy === 'top'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500'
              }`}
            >
              Top
            </button>
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              className={`px-2 py-1 rounded-md transition-colors ${
                sortBy === 'newest'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500'
              }`}
            >
              New
            </button>
          </div>

          <h3 className="font-display font-bold text-sm sm:text-base tracking-tight">
            {formatCount(totalThreadCount)} {totalThreadCount === 1 ? 'comment' : 'comments'}
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
            aria-label="Close comments"
          >
            <X size={19} />
          </button>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
          {!video.allowComments ? (
            <div className="py-16 text-center space-y-2">
              <Lock size={24} className="mx-auto text-zinc-400" />
              <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                Comments are turned off by the creator
              </p>
            </div>
          ) : videoComments.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <MessageCircle size={28} className="mx-auto text-zinc-400" />
              <p className="text-sm font-semibold">No comments yet</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Be the first to share your thoughts with @{videoCreator?.username || 'creator'}!
              </p>
            </div>
          ) : (
            videoComments.map((comment) => {
              const author = getUserById(comment.authorId);
              if (!author) return null;
              const isLiked = currentUser ? comment.likes.includes(currentUser.id) : false;
              const isCommentByCreator = author.id === video.creatorId;
              const canDelete = Boolean(
                currentUser && (currentUser.id === comment.authorId || currentUser.id === video.creatorId)
              );
              const isExpanded = Boolean(expandedThreads[comment.id]);
              const animKey = likeAnimKeys[comment.id] || 0;
              const creatorAnimKey = likeAnimKeys[`creator:${comment.id}`] || 0;
              const delKey = `c:${comment.id}`;

              return (
                <div
                  key={comment.id}
                  className={`transition-colors ${
                    comment.isPinned
                      ? 'rounded-2xl p-3 bg-amber-500/[0.06] dark:bg-amber-400/[0.07] border border-amber-500/25'
                      : ''
                  }`}
                >
                  {/* Pinned Comment Highlight Pill */}
                  {comment.isPinned && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-bold">
                        <Pin size={11} className="fill-current" />
                        Pinned by creator
                      </span>
                    </div>
                  )}

                  {/* Top-Level Comment Row */}
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openUserProfile(author.id);
                      }}
                      className="shrink-0 mt-0.5"
                    >
                      <UserAvatar
                        src={author.avatarUrl}
                        name={author.displayName}
                        color={author.avatarColor}
                        size="sm"
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            openUserProfile(author.id);
                          }}
                          className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline truncate"
                        >
                          @{author.username}
                        </button>
                        {author.isVerified && <VerifiedBadge size={12} />}
                        {isCommentByCreator && (
                          <span className="px-1.5 py-0.2 rounded bg-[#FF3B5C]/15 text-[#FF3B5C] text-[10px] font-bold">
                            Creator
                          </span>
                        )}
                      </div>

                      <p className="text-[13.5px] text-zinc-800 dark:text-zinc-100 mt-1 leading-relaxed break-words">
                        <RichTextCaption text={comment.text} onStopPropagation={false} />
                      </p>

                      {/* Distinct Creator Heart Indicator */}
                      {comment.creatorHearted && videoCreator && (
                        <div
                          key={`ch-${creatorAnimKey}`}
                          className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FF3B5C]/10 border border-[#FF3B5C]/25 text-[11px] font-semibold text-[#FF3B5C]"
                        >
                          <span className="relative inline-flex items-center">
                            <UserAvatar
                              src={videoCreator.avatarUrl}
                              name={videoCreator.displayName}
                              color={videoCreator.avatarColor}
                              size="xs"
                              className="!w-4 !h-4 !text-[8px]"
                            />
                            <span className="absolute -bottom-0.5 -right-1 w-3 h-3 rounded-full bg-[#FF3B5C] flex items-center justify-center ring-1 ring-white dark:ring-[#121216]">
                              <Heart size={7} className="text-white fill-white" />
                            </span>
                          </span>
                          <span className="ml-0.5">Liked by creator</span>
                        </div>
                      )}

                      {/* Comment Metadata & Actions Row */}
                      <div className="flex flex-wrap items-center gap-3.5 mt-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                        <span>{formatTimeAgo(comment.createdAt)}</span>

                        {settings.comments.allowReplies && (
                          <button
                            type="button"
                            onClick={() => startReply(comment.id, author.username)}
                            className="font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
                          >
                            Reply
                          </button>
                        )}

                        {isVideoOwner && (
                          <button
                            type="button"
                            onClick={() => triggerCreatorHeart(comment.id)}
                            className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                              comment.creatorHearted
                                ? 'text-[#FF3B5C]'
                                : 'hover:text-[#FF3B5C]'
                            }`}
                            title={comment.creatorHearted ? 'Remove creator heart' : 'Give creator heart'}
                          >
                            <Heart size={11} className={comment.creatorHearted ? 'fill-[#FF3B5C]' : ''} />
                            {comment.creatorHearted ? 'Creator ♥' : 'Creator ♥'}
                          </button>
                        )}

                        {isVideoOwner && (
                          <button
                            type="button"
                            onClick={() => togglePinComment(comment.id)}
                            className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                              comment.isPinned
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'hover:text-amber-500'
                            }`}
                          >
                            <Pin size={11} className={comment.isPinned ? 'fill-current' : ''} />
                            {comment.isPinned ? 'Unpin' : 'Pin'}
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteWithConfirm(delKey, comment.id)}
                            className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-400 font-medium"
                          >
                            <Trash2 size={11} />
                            {confirmDeleteKey === delKey ? 'Tap again to delete' : 'Delete'}
                          </button>
                        )}

                        {(!currentUser || currentUser.id !== comment.authorId) && (
                          <button
                            type="button"
                            onClick={() => onReportComment(comment.id, author.id)}
                            className="inline-flex items-center gap-1 hover:text-rose-500"
                          >
                            <Flag size={11} /> Report
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Right-side Heart Like Button + Count */}
                    <button
                      type="button"
                      onClick={() => triggerLike(comment.id)}
                      aria-label={isLiked ? 'Unlike comment' : 'Like comment'}
                      className="flex flex-col items-center justify-center min-w-[38px] min-h-[38px] text-zinc-500 dark:text-zinc-400 shrink-0 group"
                    >
                      <span key={animKey} className={animKey > 0 ? 'animate-like-bounce inline-flex' : 'inline-flex'}>
                        <Heart
                          size={18}
                          className={`transition-colors ${
                            isLiked
                              ? 'text-[#FF3B5C] fill-[#FF3B5C]'
                              : 'group-hover:text-zinc-800 dark:group-hover:text-zinc-200'
                          }`}
                        />
                      </span>
                      <span
                        className={`text-[11px] font-mono-nums mt-0.5 ${
                          isLiked ? 'text-[#FF3B5C] font-semibold' : ''
                        }`}
                      >
                        {comment.likes.length > 0 ? formatCount(comment.likes.length) : 0}
                      </span>
                    </button>
                  </div>

                  {/* Collapsible Replies Section */}
                  {comment.replies.length > 0 && (
                    <div className="pl-11 mt-2.5">
                      {!isExpanded ? (
                        <button
                          type="button"
                          onClick={() => toggleThread(comment.id)}
                          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 py-1"
                        >
                          <span className="w-5 h-[1px] bg-zinc-300 dark:bg-zinc-700" />
                          <span>
                            View {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                          </span>
                          <ChevronDown size={14} />
                        </button>
                      ) : (
                        <div className="space-y-3 pt-1">
                          {comment.replies.map((rep) => {
                            const rAuthor = getUserById(rep.authorId);
                            if (!rAuthor) return null;
                            const rLiked = currentUser ? rep.likes.includes(currentUser.id) : false;
                            const rIsCreator = rAuthor.id === video.creatorId;
                            const rCanDelete = Boolean(
                              currentUser && (currentUser.id === rep.authorId || currentUser.id === video.creatorId)
                            );
                            const rAnimKey = likeAnimKeys[`${comment.id}:${rep.id}`] || 0;
                            const rDelKey = `r:${rep.id}`;
                            const isNestedToReply = Boolean(rep.replyToReplyId || rep.replyToUsername);

                            return (
                              <div
                                key={rep.id}
                                className={`flex items-start gap-2.5 ${
                                  isNestedToReply
                                    ? 'ml-2 pl-2.5 border-l-2 border-zinc-200 dark:border-zinc-800'
                                    : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    openUserProfile(rAuthor.id);
                                  }}
                                  className="shrink-0 mt-0.5"
                                >
                                  <UserAvatar
                                    src={rAuthor.avatarUrl}
                                    name={rAuthor.displayName}
                                    color={rAuthor.avatarColor}
                                    size="xs"
                                  />
                                </button>

                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onClose();
                                        openUserProfile(rAuthor.id);
                                      }}
                                      className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline truncate"
                                    >
                                      @{rAuthor.username}
                                    </button>
                                    {rAuthor.isVerified && <VerifiedBadge size={11} />}
                                    {rIsCreator && (
                                      <span className="px-1.5 py-0.2 rounded bg-[#FF3B5C]/15 text-[#FF3B5C] text-[10px] font-bold">
                                        Creator
                                      </span>
                                    )}
                                    {rep.replyToUsername && (
                                      <span className="inline-flex items-center gap-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                        <CornerDownRight size={10} />
                                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                          @{rep.replyToUsername}
                                        </span>
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-[13px] text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed break-words">
                                    <RichTextCaption text={rep.text} onStopPropagation={false} />
                                  </p>

                                  {rep.creatorHearted && videoCreator && (
                                    <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FF3B5C]/10 border border-[#FF3B5C]/25 text-[10.5px] font-semibold text-[#FF3B5C]">
                                      <span className="relative inline-flex items-center">
                                        <UserAvatar
                                          src={videoCreator.avatarUrl}
                                          name={videoCreator.displayName}
                                          color={videoCreator.avatarColor}
                                          size="xs"
                                          className="!w-3.5 !h-3.5 !text-[7px]"
                                        />
                                        <span className="absolute -bottom-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#FF3B5C] flex items-center justify-center ring-1 ring-white dark:ring-[#121216]">
                                          <Heart size={6} className="text-white fill-white" />
                                        </span>
                                      </span>
                                      <span className="ml-0.5">Liked by creator</span>
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                    <span>{formatTimeAgo(rep.createdAt)}</span>

                                    {settings.comments.allowReplies && (
                                      <button
                                        type="button"
                                        onClick={() => startReply(comment.id, rAuthor.username, rep.id)}
                                        className="font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
                                      >
                                        Reply
                                      </button>
                                    )}

                                    {isVideoOwner && (
                                      <button
                                        type="button"
                                        onClick={() => triggerCreatorHeart(comment.id, rep.id)}
                                        className={`inline-flex items-center gap-0.5 font-semibold ${
                                          rep.creatorHearted ? 'text-[#FF3B5C]' : 'hover:text-[#FF3B5C]'
                                        }`}
                                      >
                                        <Heart size={10} className={rep.creatorHearted ? 'fill-[#FF3B5C]' : ''} />
                                        Creator ♥
                                      </button>
                                    )}

                                    {rCanDelete && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteWithConfirm(rDelKey, comment.id, rep.id)}
                                        className="inline-flex items-center gap-0.5 text-rose-500 hover:text-rose-400 font-medium"
                                      >
                                        <Trash2 size={10} />
                                        {confirmDeleteKey === rDelKey ? 'Confirm delete' : 'Delete'}
                                      </button>
                                    )}

                                    {(!currentUser || currentUser.id !== rep.authorId) && (
                                      <button
                                        type="button"
                                        onClick={() => onReportComment(rep.id, rAuthor.id)}
                                        className="inline-flex items-center gap-0.5 hover:text-rose-500"
                                      >
                                        <Flag size={10} /> Report
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => triggerLike(comment.id, rep.id)}
                                  aria-label={rLiked ? 'Unlike reply' : 'Like reply'}
                                  className="flex flex-col items-center justify-center min-w-[34px] min-h-[34px] text-zinc-500 dark:text-zinc-400 shrink-0"
                                >
                                  <span
                                    key={rAnimKey}
                                    className={rAnimKey > 0 ? 'animate-like-bounce inline-flex' : 'inline-flex'}
                                  >
                                    <Heart
                                      size={15}
                                      className={`transition-colors ${
                                        rLiked ? 'text-[#FF3B5C] fill-[#FF3B5C]' : 'hover:text-zinc-700 dark:hover:text-zinc-200'
                                      }`}
                                    />
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono-nums ${
                                      rLiked ? 'text-[#FF3B5C] font-semibold' : ''
                                    }`}
                                  >
                                    {rep.likes.length > 0 ? formatCount(rep.likes.length) : 0}
                                  </span>
                                </button>
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => toggleThread(comment.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 pt-0.5"
                          >
                            <span className="w-5 h-[1px] bg-zinc-300 dark:bg-zinc-700" />
                            <span>Hide replies</span>
                            <ChevronUp size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Bottom Composer with Emoji Bar, Reply Banner & Send Button */}
        {video.allowComments && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 px-3.5 pt-2 pb-3 bg-zinc-50 dark:bg-[#0D0D11] shrink-0">
            {mentionCandidates.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {mentionCandidates.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => insertMention(u.username)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:border-[#FF3B5C]"
                  >
                    <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="xs" />
                    <span>@{u.username}</span>
                  </button>
                ))}
              </div>
            )}

            {replyingTo && (
              <div className="flex items-center justify-between text-xs bg-zinc-200/70 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 rounded-lg px-2.5 py-1.5 mb-2">
                <span className="flex items-center gap-1.5 truncate">
                  <CornerDownRight size={13} className="text-[#FF3B5C] shrink-0" />
                  <span>
                    Replying to <strong className="font-semibold">@{replyingTo.username}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="text-[#FF3B5C] font-semibold ml-2 shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Quick Emoji Reaction Row */}
            <div className="flex items-center justify-between gap-1 mb-2 px-0.5">
              {QUICK_COMMENT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setText((prev) => prev + emoji);
                    inputRef.current?.focus();
                  }}
                  className="flex-1 py-1 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-base transition-transform active:scale-125"
                  aria-label={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              {currentUser && (
                <UserAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.displayName}
                  color={currentUser.avatarColor}
                  size="sm"
                  className="shrink-0 hidden sm:flex"
                />
              )}
              <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder={
                  replyingTo
                    ? `Reply to @${replyingTo.username}...`
                    : 'Add comment... Use @ to mention'
                }
                className="flex-1 h-11 px-4 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                className="h-11 px-4 rounded-full bg-[#FF3B5C] hover:bg-[#ff264a] text-white font-semibold text-sm disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors shrink-0"
                aria-label="Send comment"
              >
                <Send size={15} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export const ShareSheetModal: React.FC<{
  video: VideoPost;
  onClose: () => void;
}> = ({ video, onClose }) => {
  const {
    users,
    currentUser,
    conversations,
    getUserById,
    openOrCreateDirectChat,
    sendMessage,
    recordVideoShare,
    pushToast,
  } = useApp();

  const [sentIds, setSentIds] = useState<string[]>([]);
  const creator = getUserById(video.creatorId);
  const shareUrl = `${window.location.origin}${window.location.pathname}?video=${video.id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      recordVideoShare(video.id, 'Copy Link');
      pushToast('Link copied', shareUrl, 'success');
    } catch {
      pushToast('Video link ready', shareUrl);
    }
  };

  const handleSendToFriend = (userId: string) => {
    const convId = openOrCreateDirectChat(userId);
    if (!convId) return;
    sendMessage({
      conversationId: convId,
      type: 'shared_video',
      text: `Shared @${creator?.username || 'creator'}'s video on FANOTOK`,
      sharedVideoId: video.id,
    });
    recordVideoShare(video.id, 'Direct Message');
    setSentIds((prev) => [...prev, userId]);
    pushToast('Sent in Direct Message', undefined, 'success');
  };

  const handleSendToGroup = (convId: string, groupName: string) => {
    sendMessage({
      conversationId: convId,
      type: 'shared_video',
      text: `Shared @${creator?.username || 'creator'}'s video`,
      sharedVideoId: video.id,
    });
    recordVideoShare(video.id, groupName);
    setSentIds((prev) => [...prev, convId]);
    pushToast(`Shared to ${groupName}`, undefined, 'success');
  };

  const handleWhatsApp = () => {
    recordVideoShare(video.id, 'WhatsApp');
    const url = `https://wa.me/?text=${encodeURIComponent(
      `Watch @${creator?.username || 'creator'} on FANOTOK: ${shareUrl}`
    )}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `FANOTOK · @${creator?.username || 'creator'}`,
          text: video.caption,
          url: shareUrl,
        });
        recordVideoShare(video.id, 'System Share');
      } catch {
        // user dismissed
      }
    } else {
      handleCopyLink();
    }
  };

  const friends = users.filter((u) => currentUser && u.id !== currentUser.id && u.status === 'active');
  const groups = conversations.filter(
    (c) => c.isGroup && currentUser && c.participantIds.includes(currentUser.id)
  );

  return (
    <ModalShell title="Share Video" onClose={onClose}>
      <div className="p-5 space-y-5">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-3">Send to Friends</p>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {friends.map((f) => {
              const sent = sentIds.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSendToFriend(f.id)}
                  className="flex flex-col items-center gap-1.5 min-w-[68px]"
                >
                  <div className="relative">
                    <UserAvatar src={f.avatarUrl} name={f.displayName} color={f.avatarColor} size="md" />
                    {sent && (
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <span className="text-xs truncate max-w-[68px] text-zinc-700 dark:text-zinc-300">
                    @{f.username}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {groups.length > 0 && (
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Group Chats</p>
            <div className="space-y-2">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSendToGroup(g.id, g.groupName || 'Group')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-sm"
                >
                  <span className="font-medium">{g.groupName}</span>
                  <span className="text-xs font-semibold text-[#FF3B5C]">
                    {sentIds.includes(g.id) ? 'Sent' : 'Send'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2.5">Share Link & Apps</p>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-medium"
            >
              <Copy size={18} />
              <span>Copy Link</span>
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-medium text-emerald-600 dark:text-emerald-400"
            >
              <MessageCircle size={18} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-medium"
            >
              <Share2 size={18} />
              <span>More Apps</span>
            </button>
          </div>
          <div className="mt-3 p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-[11px] font-mono-nums text-zinc-500 dark:text-zinc-400 truncate">
            {shareUrl}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

export const CollectionPickerModal: React.FC<{
  videoId: string;
  onClose: () => void;
}> = ({ videoId, onClose }) => {
  const { collections, currentUser, toggleSaveVideo, createCollection } = useApp();
  const [newName, setNewName] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);

  const userCols = collections.filter((c) => currentUser && c.userId === currentUser.id);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createCollection(newName, isPrivate, videoId);
    setNewName('');
  };

  return (
    <ModalShell title="Save to Collection" onClose={onClose}>
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          {userCols.map((col) => {
            const saved = col.videoIds.includes(videoId);
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => toggleSaveVideo(videoId, col.id)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Bookmark size={16} className={saved ? 'text-amber-500 fill-amber-500' : 'text-zinc-400'} />
                  <div>
                    <p className="text-sm font-medium">{col.name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                      {col.isPrivate && <Lock size={11} />}
                      <span>{col.videoIds.length} videos</span>
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#FF3B5C]">{saved ? 'Saved' : 'Add'}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreate} className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Create New Collection</p>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Collection name (e.g. Lighting Ideas)"
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded accent-[#FF3B5C]"
              />
              <span>Private collection</span>
            </label>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold disabled:opacity-40"
            >
              <Plus size={14} /> Create & Save
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
};

const REPORT_REASONS: ReportReason[] = [
  'Inappropriate content',
  'Abusive or harassment',
  'Fake account',
  'Spam',
  'Copyright violation',
  'Suspicious activity',
];

export const ReportModal: React.FC<{
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerId?: string;
  onClose: () => void;
}> = ({ targetType, targetId, targetOwnerId, onClose }) => {
  const { submitReport } = useApp();
  const [reason, setReason] = useState<ReportReason>('Inappropriate content');
  const [details, setDetails] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReport({ targetType, targetId, targetOwnerId, reason, details });
    onClose();
  };

  return (
    <ModalShell title={`Report ${targetType}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Select a reason</p>
          <div className="grid grid-cols-1 gap-2">
            {REPORT_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                  reason === r
                    ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C] font-medium'
                    : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Additional details (optional)
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Provide helpful context for our moderation team..."
            className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium"
          >
            Cancel
          </button>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold">
            Submit Report
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const SoundDetailModal: React.FC<{
  musicId: string;
  onSelectVideo: (videoId: string) => void;
  onClose: () => void;
}> = ({ musicId, onSelectVideo, onClose }) => {
  const { getTrackById, videos, setActiveTab } = useApp();
  const track = getTrackById(musicId);
  const matchingVideos = videos.filter((v) => v.musicId === musicId);

  return (
    <ModalShell title="Sound & Music" onClose={onClose}>
      <div className="p-5 space-y-5">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0"
            style={{ background: `linear-gradient(135deg, ${track.palette[0]}, ${track.palette[1]})` }}
          >
            <Music2 size={28} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-base font-bold font-display truncate">{track.title}</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {track.artist} · {track.genre} · {track.bpm} BPM
            </p>
            <p className="text-xs text-emerald-500 mt-1 font-medium">
              {track.licensed ? 'Licensed for FANOTOK Creators' : 'Creator Audio'} · {matchingVideos.length} videos
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            setActiveTab('create');
          }}
          className="w-full py-3 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
        >
          Use This Sound
        </button>

        <div className="grid grid-cols-3 gap-2">
          {matchingVideos.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                onSelectVideo(v.id);
                onClose();
              }}
              className="relative aspect-[9/16] rounded-xl overflow-hidden bg-zinc-900 group"
            >
              <img
                src={v.posterUrl}
                alt={v.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <span className="absolute bottom-1.5 left-1.5 text-[11px] font-mono-nums text-white bg-black/60 px-1.5 py-0.5 rounded">
                {formatCount(v.views)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </ModalShell>
  );
};
