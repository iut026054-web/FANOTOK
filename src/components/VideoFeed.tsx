import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Flag,
  Heart,
  Link2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Play,
  Plus,
  Repeat2,
  Search,
  Share2,
  ShieldBan,
  Settings,
  Volume2,
  VolumeOff,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCountryByCode } from '../data/countries';
import { FeedMode, VideoPost } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { downloadVideoWithProgress, formatCount, formatDuration } from '../utils/formatters';
import { tLabel } from '../utils/i18n';
import { FanotokMark, ModalShell, RichTextCaption, UserAvatar, VerifiedBadge } from './BrandLogo';
import {
  CollectionPickerModal,
  CommentsDrawer,
  ReportModal,
  ShareSheetModal,
  SoundDetailModal,
} from './VideoModals';

interface VideoCardProps {
  video: VideoPost;
  isActive: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenComments: () => void;
  onOpenShare: () => void;
  onOpenCollections: () => void;
  onOpenOptions: () => void;
  onOpenSound: () => void;
}

const VideoCard: React.FC<VideoCardProps> = ({
  video,
  isActive,
  isPlaying,
  onTogglePlay,
  onOpenComments,
  onOpenShare,
  onOpenCollections,
  onOpenOptions,
  onOpenSound,
}) => {
  const {
    currentUser,
    settings,
    offlineTasks,
    isOfflineVideoSaved,
    saveVideoOffline,
    getUserById,
    getTrackById,
    isVideoSavedByCurrentUser,
    isMuted,
    setIsMuted,
    toggleLikeVideo,
    toggleRepostVideo,
    toggleSaveVideo,
    toggleFollow,
    incrementVideoView,
    openUserProfile,
    pushToast,
  } = useApp();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<number | null>(null);
  const viewCountedRef = useRef<boolean>(false);

  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [progressSec, setProgressSec] = useState(0);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [likeBounceKey, setLikeBounceKey] = useState(0);
  const [heartBursts, setHeartBursts] = useState<{ id: number; x: number; y: number }[]>([]);

  const creator = getUserById(video.creatorId);
  const reposter = video.repostFeaturedBy ? getUserById(video.repostFeaturedBy) : undefined;
  const track = getTrackById(video.musicId);

  const isLiked = currentUser ? video.likes.includes(currentUser.id) : false;
  const isReposted = currentUser ? video.repostedBy.includes(currentUser.id) : false;
  const isSaved = isVideoSavedByCurrentUser(video.id);
  const isFollowing = currentUser && creator ? currentUser.following.includes(creator.id) : false;
  const isOwnVideo = currentUser?.id === video.creatorId;
  const numberLocale = getCountryByCode(currentUser?.countryCode).locale;

  const canDownload = (() => {
    if (!video.allowDownload) return false;
    if (!creator || isOwnVideo) return true;
    if (creator.privacy.whoCanDownload === 'off') return false;
    if (creator.privacy.whoCanDownload === 'following' && !creator.following.includes(currentUser?.id || '')) {
      return false;
    }
    return true;
  })();

  const effectiveDuration = Math.max(1, (video.trimEnd || video.durationSec) - (video.trimStart || 0));

  useEffect(() => {
    if (isActive && !viewCountedRef.current) {
      viewCountedRef.current = true;
      incrementVideoView(video.id);
    }
  }, [isActive, video.id]);

  // Real <video> sync
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = isMuted;
    el.playbackRate = playbackRate;
    if (isActive && isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isActive, isPlaying, isMuted, playbackRate]);

  // Motion-reel progress timer & Web Audio soundtrack sync
  useEffect(() => {
    if (!isActive || !isPlaying) {
      if (isActive) audioEngine.stopTrack();
      return;
    }

    if (video.mediaType === 'motion-reel') {
      if (!isMuted) {
        audioEngine.startTrack(track);
      } else {
        audioEngine.stopTrack();
      }
      const interval = window.setInterval(() => {
        setProgressSec((prev) => {
          const next = prev + 0.1 * playbackRate;
          return next >= effectiveDuration ? 0 : next;
        });
      }, 100);
      return () => {
        window.clearInterval(interval);
        audioEngine.stopTrack();
      };
    }
    return undefined;
  }, [isActive, isPlaying, isMuted, playbackRate, video.mediaType, track, effectiveDuration]);

  const triggerLikeWithAnimation = () => {
    setLikeBounceKey((k) => k + 1);
    toggleLikeVideo(video.id);
  };

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (now - lastTapRef.current < 270) {
      // Double-tap always likes (never unlikes) and plays smooth floating heart burst
      if (!isLiked) {
        triggerLikeWithAnimation();
      } else {
        setLikeBounceKey((k) => k + 1);
      }
      const burstId = now;
      setHeartBursts((prev) => [...prev, { id: burstId, x, y }]);
      setTimeout(() => {
        setHeartBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 800);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      window.setTimeout(() => {
        if (lastTapRef.current === now) {
          onTogglePlay();
        }
      }, 275);
    }
  };

  const startLongPress = () => {
    longPressTimerRef.current = window.setTimeout(() => {
      onOpenOptions();
    }, 520);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const isSavedOffline = isOfflineVideoSaved(video.id);
  const activeOfflineTask = offlineTasks.find((t) => t.videoId === video.id && t.status === 'downloading');

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canDownload) {
      pushToast(
        'Download disabled',
        'The creator has restricted downloads on this video to protect their copyright.',
        'error'
      );
      return;
    }
    if (downloadPct !== null) return;
    // Save directly to Offline Videos collection (respects 30-600 limit, duplicates & storage)
    if (!isSavedOffline) {
      saveVideoOffline(video.id);
      return;
    }
    try {
      setDownloadPct(5);
      await downloadVideoWithProgress(video, creator?.username || 'creator', (pct) => setDownloadPct(pct));
      pushToast('Download complete', 'Saved to your device downloads.', 'success');
    } catch {
      pushToast('Download failed', 'Could not export video file.', 'error');
    } finally {
      setTimeout(() => setDownloadPct(null), 900);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const val = Number(e.target.value);
    setProgressSec(val);
    if (videoRef.current) {
      videoRef.current.currentTime = (video.trimStart || 0) + val;
    }
  };

  const progressPct = Math.min(100, Math.max(0, (progressSec / effectiveDuration) * 100));

  if (!creator) return null;

  return (
    <div
      className="relative w-full h-full bg-black select-none overflow-hidden flex items-center justify-center"
      onClick={handleTap}
      onTouchStart={startLongPress}
      onTouchEnd={cancelLongPress}
      onTouchMove={cancelLongPress}
      onContextMenu={(e) => {
        e.preventDefault();
        onOpenOptions();
      }}
    >
      {/* Full-Bleed Vertical Video or Motion-Reel Canvas */}
      {video.mediaType === 'video' && video.videoUrl ? (
        <video
          ref={videoRef}
          src={video.videoUrl}
          poster={video.posterUrl}
          playsInline
          loop
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            const start = video.trimStart || 0;
            const end = video.trimEnd || el.duration || video.durationSec;
            if (el.currentTime < start || el.currentTime > end) {
              el.currentTime = start;
            }
            setProgressSec(Math.max(0, el.currentTime - start));
          }}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="relative w-full h-full overflow-hidden">
          <img
            src={video.posterUrl}
            alt={video.caption}
            referrerPolicy="no-referrer"
            style={video.visualFilter ? { filter: video.visualFilter } : undefined}
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isActive && isPlaying ? 'animate-ken-burns' : ''
            }`}
          />
          {isActive && isPlaying && !isMuted && (
            <div className="absolute top-16 left-4 flex items-end gap-1 h-4 pointer-events-none opacity-85">
              {[0.5, 0.9, 0.65, 1, 0.75].map((h, i) => (
                <span
                  key={i}
                  className="w-1 bg-white rounded-full animate-pulse"
                  style={{
                    height: `${Math.round(h * 14)}px`,
                    animationDelay: `${i * 120}ms`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Measured Contrast Scrims for Legibility */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/25 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />

      {/* Center Play Indicator when Paused */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white border border-white/15 shadow-2xl">
            <Play size={30} className="fill-white ml-1" />
          </div>
        </div>
      )}

      {/* Double-Tap Floating Heart Bursts */}
      {heartBursts.map((b) => (
        <div
          key={b.id}
          className="absolute pointer-events-none animate-heart-pop z-30"
          style={{ left: b.x, top: b.y }}
        >
          <Heart size={84} className="text-[#FF2D55] fill-[#FF2D55] drop-shadow-2xl" />
        </div>
      ))}

      {/* Secondary Video Controls Below Top Navigation Bar */}
      <div
        className="absolute top-14 right-3 z-20 flex flex-col items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors"
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        {playbackRate !== 1 && (
          <button
            type="button"
            onClick={() => setPlaybackRate(1)}
            className="px-2 py-1 rounded-lg bg-black/50 backdrop-blur-md text-white text-[11px] font-mono-nums border border-white/15"
          >
            {playbackRate}x
          </button>
        )}
        <button
          type="button"
          onClick={onOpenOptions}
          className="hidden sm:flex w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors"
          aria-label="Video options"
        >
          <MoreHorizontal size={18} />
        </button>
      </div>

      {/* Right-Side Vertical Action Rail */}
      <div
        className="absolute right-2 bottom-[76px] md:bottom-5 z-20 flex flex-col items-center gap-1.5 sm:gap-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Creator Profile Picture with Follow (+) Button */}
        <div className="relative mb-2">
          <button
            type="button"
            onClick={() => openUserProfile(creator.id)}
            className="block rounded-full ring-2 ring-white shadow-lg"
            aria-label={`View @${creator.username}'s profile`}
          >
            <UserAvatar src={creator.avatarUrl} name={creator.displayName} color={creator.avatarColor} size="md" />
          </button>
          {!isOwnVideo && !isFollowing && (
            <button
              type="button"
              onClick={() => toggleFollow(creator.id)}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FF2D55] text-white flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-transform"
              aria-label={`Follow @${creator.username}`}
            >
              <Plus size={13} strokeWidth={3} />
            </button>
          )}
        </div>

        {/* 2. Like ❤️ with Likes Count */}
        <button
          type="button"
          onClick={triggerLikeWithAnimation}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label={isLiked ? 'Unlike video' : 'Like video'}
        >
          <div
            key={likeBounceKey}
            className={`w-10 h-10 flex items-center justify-center transition-transform group-active:scale-90 ${
              likeBounceKey > 0 ? 'animate-like-bounce' : ''
            }`}
          >
            <Heart
              size={28}
              strokeWidth={2.2}
              className={
                isLiked
                  ? 'text-[#FF2D55] fill-[#FF2D55] drop-shadow-[0_2px_8px_rgba(255,45,85,0.55)]'
                  : 'text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
              }
            />
          </div>
          <span className="text-[11px] font-semibold font-mono-nums leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCount(video.likes.length, numberLocale)}
          </span>
        </button>

        {/* 3. Comment 💬 with Comments Count */}
        <button
          type="button"
          onClick={onOpenComments}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label="Open comments"
        >
          <div className="w-10 h-10 flex items-center justify-center group-active:scale-90 transition-transform">
            <MessageCircle
              size={27}
              strokeWidth={2.2}
              className="text-white fill-white/10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
          </div>
          <span className="text-[11px] font-semibold font-mono-nums leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCount(video.commentsCount, numberLocale)}
          </span>
        </button>

        {/* 4. Bookmark with Saved Count */}
        <button
          type="button"
          onClick={() => toggleSaveVideo(video.id)}
          onDoubleClick={onOpenCollections}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label="Bookmark video"
        >
          <div className="w-10 h-10 flex items-center justify-center group-active:scale-90 transition-transform">
            <Bookmark
              size={27}
              strokeWidth={2.2}
              className={
                isSaved
                  ? 'text-amber-400 fill-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]'
                  : 'text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
              }
            />
          </div>
          <span className="text-[11px] font-semibold font-mono-nums leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCount(video.savesCount ?? 0, numberLocale)}
          </span>
        </button>

        {/* 5. Share with Share Count */}
        <button
          type="button"
          onClick={onOpenShare}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label="Share video"
        >
          <div className="w-10 h-10 flex items-center justify-center group-active:scale-90 transition-transform">
            <Share2
              size={26}
              strokeWidth={2.2}
              className="text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
          </div>
          <span className="text-[11px] font-semibold font-mono-nums leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCount(video.sharesCount, numberLocale)}
          </span>
        </button>

        {/* 6. Repost with Repost Count */}
        <button
          type="button"
          onClick={() => toggleRepostVideo(video.id)}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label="Repost video"
        >
          <div className="w-10 h-10 flex items-center justify-center group-active:scale-90 transition-transform">
            <Repeat2
              size={26}
              strokeWidth={2.2}
              className={
                isReposted
                  ? 'text-emerald-400 drop-shadow-[0_2px_8px_rgba(52,211,153,0.55)]'
                  : video.allowRepost
                  ? 'text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
                  : 'text-white/45'
              }
            />
          </div>
          <span className="text-[11px] font-semibold font-mono-nums leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCount(video.repostedBy.length, numberLocale)}
          </span>
        </button>

        {/* 7. Offline Save / Download Control */}
        <button
          type="button"
          onClick={handleDownload}
          className="flex flex-col items-center min-w-[44px] text-white group"
          aria-label="Save video offline or download"
        >
          <div className="w-10 h-10 flex items-center justify-center group-active:scale-90 transition-transform">
            {!canDownload ? (
              <Lock size={22} className="text-white/55 drop-shadow" />
            ) : activeOfflineTask ? (
              <span className="text-[11px] font-mono-nums font-bold text-emerald-400 bg-black/60 px-1.5 py-0.5 rounded-full">
                {activeOfflineTask.progress}%
              </span>
            ) : downloadPct !== null ? (
              <span className="text-[11px] font-mono-nums font-bold text-[#FF3B5C] bg-black/60 px-1.5 py-0.5 rounded-full">
                {downloadPct}%
              </span>
            ) : isSavedOffline ? (
              <Check size={24} strokeWidth={2.6} className="text-emerald-400 drop-shadow-[0_2px_8px_rgba(52,211,153,0.55)]" />
            ) : (
              <Download
                size={24}
                strokeWidth={2.2}
                className="text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
              />
            )}
          </div>
          <span className="text-[10px] font-semibold leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {!canDownload
              ? 'Locked'
              : activeOfflineTask
              ? 'Caching'
              : downloadPct !== null
              ? 'Export'
              : isSavedOffline
              ? 'Offline'
              : 'Save'}
          </span>
        </button>

        {/* Spinning Sound Disc */}
        <button
          type="button"
          onClick={onOpenSound}
          className={`mt-0.5 w-9 h-9 rounded-full border-[4px] border-zinc-900/90 flex items-center justify-center shadow-lg ${
            isActive && isPlaying ? 'animate-spin-slow' : ''
          }`}
          style={{ background: `linear-gradient(135deg, ${track.palette[0]}, ${track.palette[1]})` }}
          aria-label="Open sound details"
        >
          <Music2 size={12} className="text-white" />
        </button>
      </div>

      {/* Bottom-Left Metadata Overlay */}
      <div
        className="absolute left-3.5 right-[72px] bottom-[74px] md:bottom-4 z-20 text-white space-y-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {reposter && (
          <button
            type="button"
            onClick={() => openUserProfile(reposter.id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:underline drop-shadow"
          >
            <Repeat2 size={13} />
            <span>Reposted by @{reposter.username}</span>
          </button>
        )}

        {/* Creator Username + Verified + Views */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => openUserProfile(creator.id)}
            className="font-display font-bold text-base hover:underline flex items-center gap-1 drop-shadow"
          >
            <span>@{creator.username}</span>
            {creator.isVerified && <VerifiedBadge size={15} />}
          </button>
          <span aria-hidden="true" className="text-white/55">·</span>
          <span className="inline-flex items-center gap-1 text-xs text-white/85 font-mono-nums drop-shadow">
            <Eye size={13} />
            {formatCount(video.views, numberLocale)}
          </span>
          {video.visibility !== 'public' && (
            <>
              <span aria-hidden="true" className="text-white/55">·</span>
              <span className="text-xs text-amber-300 capitalize">{video.visibility}</span>
            </>
          )}
        </div>

        {/* Accessibility Closed Captions Overlay */}
        {settings.accessibility.captionsEnabled && isActive && (
          <div className="px-2.5 py-1.5 rounded-lg bg-black/65 backdrop-blur-sm border border-white/15 text-[11px] text-white/95 leading-snug max-w-[270px]">
            <span className="text-[9px] uppercase tracking-wider text-zinc-300 font-bold mr-1.5">CC</span>
            {video.caption}
          </div>
        )}

        {/* Caption & Clickable #Hashtags / @Mentions */}
        <p className="text-[14px] text-white/95 leading-snug line-clamp-3 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
          <RichTextCaption text={video.caption} />
        </p>

        {/* Tagged Creators */}
        {video.taggedUserIds.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-white/80 flex-wrap drop-shadow">
            <span>With</span>
            {video.taggedUserIds.map((tid, idx) => {
              const tu = getUserById(tid);
              if (!tu) return null;
              return (
                <React.Fragment key={tid}>
                  <button
                    type="button"
                    onClick={() => openUserProfile(tu.id)}
                    className="font-semibold text-white hover:underline"
                  >
                    @{tu.username}
                  </button>
                  {idx < video.taggedUserIds.length - 1 && <span>,</span>}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Music & Sound Ticker + Time */}
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <button
            type="button"
            onClick={onOpenSound}
            className="inline-flex items-center gap-2 text-xs font-medium text-white/95 hover:text-white truncate max-w-[235px] drop-shadow"
          >
            <Music2 size={14} className="shrink-0" />
            <span className="truncate">
              {video.customAudioName || `${track.title} — ${track.artist}`}
            </span>
          </button>
          <span className="text-[11px] font-mono-nums text-white/75 shrink-0 drop-shadow">
            {formatDuration(progressSec)} / {formatDuration(effectiveDuration)}
          </span>
        </div>

        {/* Sleek Interactive Video Scrubber */}
        <div className="relative w-full h-3 flex items-center">
          <div className="w-full h-[3px] bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-[width] duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.1}
            value={progressSec}
            onChange={handleScrub}
            aria-label="Seek video"
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};

export const VideoFeed: React.FC = () => {
  const {
    paginatedFeedVideos,
    feedCursor,
    isLoadingMoreFeed,
    loadMoreFeedVideos,
    feedMode,
    setFeedMode,
    activeVideoId,
    setActiveVideoId,
    pendingCommentsVideoId,
    setPendingCommentsVideoId,
    currentUser,
    settings,
    offlineVideos,
    isOfflineVideoSaved,
    saveVideoOffline,
    openSettingsAt,
    getUserById,
    hideVideo,
    muteUser,
    blockUser,
    recordVideoShare,
    isMuted,
    setIsMuted,
    setActiveTab,
    pushToast,
  } = useApp();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(settings.display.videoAutoplay);

  const lang = currentUser?.preferredLanguage;

  // Modal States
  const [commentsVideo, setCommentsVideo] = useState<VideoPost | null>(null);
  const [shareVideo, setShareVideo] = useState<VideoPost | null>(null);
  const [collectionVideoId, setCollectionVideoId] = useState<string | null>(null);
  const [optionsVideo, setOptionsVideo] = useState<VideoPost | null>(null);
  const [soundMusicId, setSoundMusicId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    type: 'video' | 'comment' | 'user';
    id: string;
    ownerId?: string;
  } | null>(null);

  // IntersectionObserver guarantees active video plays (when autoplay enabled) and off-screen videos pause
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idxAttr = entry.target.getAttribute('data-index');
            if (idxAttr !== null) {
              const nextIdx = Number(idxAttr);
              setActiveIndex(nextIdx);
              setIsPlaying(settings.display.videoAutoplay);
            }
          }
        }
      },
      { root, threshold: 0.6 }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [paginatedFeedVideos]);

  // Prefetch next batch when approaching end of current batch
  useEffect(() => {
    if (feedCursor.hasMore && activeIndex >= Math.max(0, paginatedFeedVideos.length - 2)) {
      loadMoreFeedVideos();
    }
  }, [activeIndex, paginatedFeedVideos.length, feedCursor.hasMore, loadMoreFeedVideos]);

  // Bottom sentinel observer for infinite scroll
  useEffect(() => {
    const root = containerRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !feedCursor.hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadMoreFeedVideos();
        }
      },
      { root, threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [feedCursor.hasMore, loadMoreFeedVideos]);

  // Jump to specific video when navigated from Discover, Profile, Notification, or Share URL
  useEffect(() => {
    if (!activeVideoId || !containerRef.current) return;
    const idx = paginatedFeedVideos.findIndex((v) => v.id === activeVideoId);
    if (idx >= 0) {
      setActiveIndex(idx);
      setIsPlaying(true);
      const child = slideRefs.current[idx];
      child?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
      setActiveVideoId(null);
    }
  }, [activeVideoId, paginatedFeedVideos, setActiveVideoId]);

  // Open comments drawer automatically when navigated from a comment/reply notification
  useEffect(() => {
    if (!pendingCommentsVideoId) return;
    const target = paginatedFeedVideos.find((v) => v.id === pendingCommentsVideoId);
    if (target) {
      setCommentsVideo(target);
      setPendingCommentsVideoId(null);
    }
  }, [pendingCommentsVideoId, paginatedFeedVideos, setPendingCommentsVideoId]);

  const scrollToIndex = (idx: number) => {
    if (idx >= paginatedFeedVideos.length - 2 && feedCursor.hasMore) {
      loadMoreFeedVideos();
    }
    const clamped = Math.max(0, Math.min(paginatedFeedVideos.length - 1, idx));
    const child = slideRefs.current[clamped];
    child?.scrollIntoView({ behavior: 'smooth' });
    setActiveIndex(clamped);
    setIsPlaying(true);
  };

  // Keyboard navigation on desktop (Up/Down, Space play/pause, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted(!isMuted);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const topFeedTabs: { key: FeedMode; label: string }[] = [
    { key: 'stem', label: tLabel(lang, 'feed.stem') },
    { key: 'community', label: tLabel(lang, 'feed.community') },
    { key: 'following', label: tLabel(lang, 'feed.following') },
    { key: 'for_you', label: tLabel(lang, 'feed.for_you') },
  ];

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black md:bg-zinc-950 overflow-hidden">
      {/* Main Vertical 9:16 Video Feed Stage */}
      <div className="relative w-full h-full md:h-[calc(100vh-1.5rem)] md:max-h-[860px] md:w-auto md:aspect-[9/16] md:rounded-2xl md:overflow-hidden md:border md:border-white/10 md:shadow-2xl bg-black">
        {/* Top Navigation Bar: FANOTOK mark | STEM · Community · Following · For You | Search */}
        <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-1.5 px-2.5 pt-2.5 pb-2 bg-gradient-to-b from-black/75 via-black/30 to-transparent">
          <div className="flex items-center gap-1.5 shrink-0 pointer-events-none">
            <FanotokMark size={20} />
            <span className="hidden sm:inline font-display font-extrabold text-xs tracking-tight text-white drop-shadow">
              FANOTOK
            </span>
          </div>

          <nav
            aria-label="Video feed categories"
            className="flex items-center justify-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar min-w-0"
          >
            {topFeedTabs.map((tab) => {
              const isSelected = feedMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFeedMode(tab.key);
                    setActiveIndex(0);
                    containerRef.current?.scrollTo({ top: 0 });
                  }}
                  className={`flex flex-col items-center text-[13px] sm:text-[14px] font-display font-bold transition-colors whitespace-nowrap shrink-0 drop-shadow py-1 ${
                    isSelected ? 'text-white' : 'text-white/65 hover:text-white/90'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`h-[2.5px] w-6 rounded-full mt-1 transition-all duration-200 ${
                      isSelected ? 'bg-white opacity-100 scale-x-100' : 'bg-white opacity-0 scale-x-50'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Search FANOTOK"
          >
            <Search size={19} strokeWidth={2.4} />
          </button>
        </div>

        {paginatedFeedVideos.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center px-6 text-center text-white">
            <div className="max-w-xs space-y-4">
              <p className="text-lg font-display font-semibold">
                {feedMode === 'following'
                  ? 'No videos from followed creators yet'
                  : feedMode === 'stem'
                  ? 'No STEM videos available yet'
                  : feedMode === 'community'
                  ? 'No Community videos available yet'
                  : 'No videos to show'}
              </p>
              <p className="text-sm text-zinc-400">
                {feedMode === 'following'
                  ? 'Follow creators in Friends or switch back to For You to explore fresh videos.'
                  : 'Explore For You or create a new video to share with the community.'}
              </p>
              <div className="flex justify-center gap-3">
                {feedMode !== 'for_you' && (
                  <button
                    type="button"
                    onClick={() => setFeedMode('for_you')}
                    className="px-4 py-2.5 rounded-xl bg-white text-zinc-950 text-sm font-semibold"
                  >
                    Explore For You
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="px-4 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
                >
                  Create Video
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Snap-Scrolling Feed Slides */
          <div
            ref={containerRef}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth"
          >
            {paginatedFeedVideos.map((vid, idx) => (
              <div
                key={vid.id}
                data-index={idx}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                className="w-full h-full snap-start snap-always shrink-0"
              >
                <VideoCard
                  video={vid}
                  isActive={idx === activeIndex}
                  isPlaying={idx === activeIndex && isPlaying}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onOpenComments={() => setCommentsVideo(vid)}
                  onOpenShare={() => setShareVideo(vid)}
                  onOpenCollections={() => setCollectionVideoId(vid.id)}
                  onOpenOptions={() => setOptionsVideo(vid)}
                  onOpenSound={() => setSoundMusicId(vid.musicId)}
                />
              </div>
            ))}

            {/* Infinite Scroll Batch Sentinel / End State */}
            <div ref={sentinelRef} className="w-full py-6 flex flex-col items-center justify-center bg-black text-white/75 snap-end">
              {isLoadingMoreFeed ? (
                <div className="flex items-center gap-2.5 text-xs font-medium">
                  <span className="w-4 h-4 rounded-full border-2 border-[#FF3B5C] border-t-transparent animate-spin" />
                  <span>{tLabel(lang, 'feed.loading_more')}</span>
                </div>
              ) : feedCursor.hasMore ? (
                <button
                  type="button"
                  onClick={loadMoreFeedVideos}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                >
                  Load more videos
                </button>
              ) : (
                <p className="text-xs text-white/60 pb-14 md:pb-2">{tLabel(lang, 'feed.end')}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Swipe Up/Down Controls */}
      {paginatedFeedVideos.length > 1 && (
        <div className="hidden md:flex flex-col gap-2.5 ml-5">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="w-11 h-11 rounded-full bg-zinc-800/85 hover:bg-zinc-700 text-white border border-white/10 flex items-center justify-center disabled:opacity-30 transition-colors"
            aria-label="Previous video"
          >
            <ChevronUp size={20} />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= paginatedFeedVideos.length - 1 && !feedCursor.hasMore}
            className="w-11 h-11 rounded-full bg-zinc-800/85 hover:bg-zinc-700 text-white border border-white/10 flex items-center justify-center disabled:opacity-30 transition-colors"
            aria-label="Next video"
          >
            <ChevronDown size={20} />
          </button>
          <span className="text-center text-[11px] font-mono-nums text-zinc-400">
            {activeIndex + 1}/{feedCursor.totalAvailable}
          </span>
        </div>
      )}

      {/* Modals & Drawers */}
      {commentsVideo && (
        <CommentsDrawer
          video={paginatedFeedVideos.find((v) => v.id === commentsVideo.id) || commentsVideo}
          onClose={() => setCommentsVideo(null)}
          onReportComment={(commentId, authorId) =>
            setReportTarget({ type: 'comment', id: commentId, ownerId: authorId })
          }
        />
      )}

      {shareVideo && <ShareSheetModal video={shareVideo} onClose={() => setShareVideo(null)} />}

      {collectionVideoId && (
        <CollectionPickerModal videoId={collectionVideoId} onClose={() => setCollectionVideoId(null)} />
      )}

      {soundMusicId && (
        <SoundDetailModal
          musicId={soundMusicId}
          onSelectVideo={(vid) => setActiveVideoId(vid)}
          onClose={() => setSoundMusicId(null)}
        />
      )}

      {optionsVideo && (
        <ModalShell title="Video Options" onClose={() => setOptionsVideo(null)}>
          <div className="p-4 space-y-2">
            <button
              type="button"
              onClick={() => {
                saveVideoOffline(optionsVideo.id);
                setOptionsVideo(null);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <span className="flex items-center gap-3">
                <WifiOff size={18} className="text-[#FF3B5C]" />
                <span>
                  {isOfflineVideoSaved(optionsVideo.id)
                    ? 'Saved in Offline Videos'
                    : 'Save to Offline Videos'}
                </span>
              </span>
              <span className="text-xs font-mono-nums text-zinc-500">
                {offlineVideos.length}/{settings.offline.maxVideos}
              </span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const target = optionsVideo;
                const creatorObj = getUserById(target.creatorId);
                setOptionsVideo(null);
                if (!target.allowDownload) {
                  pushToast('Download disabled', 'Creator turned off downloads for this video.', 'error');
                  return;
                }
                try {
                  await downloadVideoWithProgress(target, creatorObj?.username || 'creator', () => {});
                  pushToast('Video exported', 'Saved to your device downloads.', 'success');
                } catch {
                  pushToast('Export failed', 'Could not export video file.', 'error');
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <Download size={18} /> Export Video File
            </button>
            <button
              type="button"
              onClick={() => {
                setOptionsVideo(null);
                openSettingsAt('offline_videos');
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <Settings size={18} /> Manage Offline Videos ({offlineVideos.length}/{settings.offline.maxVideos})
            </button>
            <button
              type="button"
              onClick={() => {
                setCollectionVideoId(optionsVideo.id);
                setOptionsVideo(null);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <Bookmark size={18} /> Save to Collection
            </button>
            <button
              type="button"
              onClick={async () => {
                const url = `${window.location.origin}${window.location.pathname}?video=${optionsVideo.id}`;
                await navigator.clipboard?.writeText(url).catch(() => {});
                recordVideoShare(optionsVideo.id, 'Copy Link');
                pushToast('Video link copied', undefined, 'success');
                setOptionsVideo(null);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <Link2 size={18} /> Copy Unique Video Link
            </button>
            <button
              type="button"
              onClick={() => {
                hideVideo(optionsVideo.id);
                setOptionsVideo(null);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
            >
              <EyeOff size={18} /> Not Interested / Hide Video
            </button>
            {currentUser?.id !== optionsVideo.creatorId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    muteUser(optionsVideo.creatorId);
                    setOptionsVideo(null);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium"
                >
                  <VolumeOff size={18} /> Mute @{getUserById(optionsVideo.creatorId)?.username}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    blockUser(optionsVideo.creatorId);
                    setOptionsVideo(null);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium text-rose-500"
                >
                  <ShieldBan size={18} /> Block @{getUserById(optionsVideo.creatorId)?.username}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget({
                      type: 'video',
                      id: optionsVideo.id,
                      ownerId: optionsVideo.creatorId,
                    });
                    setOptionsVideo(null);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium text-rose-500"
                >
                  <Flag size={18} /> Report Video
                </button>
              </>
            )}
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
