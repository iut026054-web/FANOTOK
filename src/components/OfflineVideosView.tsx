import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  HardDrive,
  Info,
  Lock,
  Music2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCountryByCode } from '../data/countries';
import { DownloadQuality, OfflineVideoItem, OfflineVideoLimit } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { formatDuration, formatLocalizedDate } from '../utils/formatters';
import {
  MAX_OFFLINE_VIDEOS_ALLOWED,
  OFFLINE_VIDEO_LIMITS,
  QUALITY_PRESETS,
} from '../utils/settingsDefaults';

export const OfflineVideoPlayerModal: React.FC<{
  item: OfflineVideoItem;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const { getTrackById, settings } = useApp();
  const track = getTrackById(item.musicId);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const el = videoRef.current;
    if (el) {
      el.muted = isMuted;
      if (isPlaying) el.play().catch(() => {});
      else el.pause();
    }
  }, [isPlaying, isMuted]);

  useEffect(() => {
    if (!isPlaying) {
      audioEngine.stopTrack();
      return;
    }
    if (!item.videoUrl && !isMuted) {
      audioEngine.startTrack(track);
    } else {
      audioEngine.stopTrack();
    }
    const t = window.setInterval(() => {
      setElapsed((prev) => (prev + 0.25 >= item.durationSec ? 0 : prev + 0.25));
    }, 250);
    return () => {
      window.clearInterval(t);
      audioEngine.stopTrack();
    };
  }, [isPlaying, isMuted, item.videoUrl, item.durationSec, track]);

  const pct = Math.min(100, Math.round((elapsed / Math.max(1, item.durationSec)) * 100));

  return (
    <div className="fixed inset-0 z-[70] bg-black/95 flex items-center justify-center p-0 sm:p-4">
      <div className="relative w-full h-full sm:h-[88vh] sm:max-w-[420px] sm:rounded-3xl overflow-hidden bg-black border border-white/15 flex flex-col justify-between">
        {/* Background Media */}
        {item.videoUrl ? (
          <video
            ref={videoRef}
            src={item.videoUrl}
            poster={item.posterUrl}
            loop
            playsInline
            onClick={() => setIsPlaying((p) => !p)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <img
            src={item.posterUrl}
            alt={item.caption}
            referrerPolicy="no-referrer"
            onClick={() => setIsPlaying((p) => !p)}
            style={item.visualFilter ? { filter: item.visualFilter } : undefined}
            className={`absolute inset-0 w-full h-full object-cover ${
              isPlaying && !settings.accessibility.reducedAnimations ? 'animate-ken-burns' : ''
            }`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85 pointer-events-none" />

        {/* Top Offline Bar */}
        <div className="relative z-10 flex items-center justify-between p-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 backdrop-blur-md text-emerald-300 text-xs font-semibold">
            <WifiOff size={13} />
            <span>Offline Playback · {QUALITY_PRESETS[item.quality].label}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center border border-white/15"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center border border-white/15"
              aria-label="Close offline player"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Center Play/Pause indicator */}
        {!isPlaying && (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            className="relative z-10 mx-auto w-16 h-16 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center"
            aria-label="Play"
          >
            <Play size={28} className="ml-1 fill-white" />
          </button>
        )}

        {/* Bottom Caption, Captions Overlay & Progress */}
        <div className="relative z-10 p-4 space-y-3">
          {settings.accessibility.captionsEnabled && (
            <div className="px-3 py-2 rounded-xl bg-black/70 backdrop-blur-md text-white text-xs leading-snug border border-white/10">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block mb-0.5">CC · Offline Captions</span>
              {item.caption}
            </div>
          )}

          <div className="text-white space-y-1">
            <p className="text-sm font-bold">@{item.creatorUsername}</p>
            <p className="text-xs text-white/90 line-clamp-2">{item.caption}</p>
            <p className="text-[11px] text-white/70 flex items-center gap-1.5 pt-0.5">
              <Music2 size={12} />
              <span>
                {track.title} · {track.artist}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
            </button>
            <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
              <div className="h-full bg-[#FF3B5C] transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] font-mono-nums text-white/80 shrink-0">
              {formatDuration(elapsed)} / {formatDuration(item.durationSec)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineVideosView: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const {
    currentUser,
    videos,
    settings,
    updateSettingsSection,
    offlineVideos,
    offlineTasks,
    offlineStorageUsedMb,
    offlineStorageFreeMb,
    setOfflineLimit,
    saveVideoOffline,
    retryOfflineDownload,
    cancelOfflineDownload,
    removeOfflineVideo,
    clearAllOfflineVideos,
    getUserById,
    pushToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'size' | 'duration'>('recent');
  const [playingItem, setPlayingItem] = useState<OfflineVideoItem | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);

  const locale = getCountryByCode(currentUser?.countryCode).locale;
  const maxVideos = Math.min(MAX_OFFLINE_VIDEOS_ALLOWED, settings.offline.maxVideos);
  const usedCount = offlineVideos.length;
  const countPct = Math.min(100, Math.round((usedCount / maxVideos) * 100));
  const isLimitReached = usedCount >= maxVideos;
  const isNearLimit = !isLimitReached && usedCount >= Math.max(1, Math.floor(maxVideos * 0.85));

  const totalStorageMb = settings.offline.deviceStorageTotalMb;
  const usedStoragePct = Math.min(
    100,
    Math.round(((totalStorageMb - offlineStorageFreeMb) / totalStorageMb) * 100)
  );
  const currentQualityMeta = QUALITY_PRESETS[settings.offline.quality];
  const isInsufficientStorage = offlineStorageFreeMb < currentQualityMeta.estMbPerVideo;
  const isLowStorageWarning = !isInsufficientStorage && offlineStorageFreeMb < 450;

  const filteredOfflineVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = offlineVideos.filter(
      (item) =>
        !q ||
        item.creatorUsername.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q)
    );
    if (sortBy === 'size') return [...list].sort((a, b) => b.sizeMb - a.sizeMb);
    if (sortBy === 'duration') return [...list].sort((a, b) => b.durationSec - a.durationSec);
    return [...list].sort((a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime());
  }, [offlineVideos, searchQuery, sortBy]);

  // Quick list of feed videos for saving directly from Offline manager
  const quickFeedCandidates = useMemo(() => videos.slice(0, 12), [videos]);

  const handleToggleAutoDownloads = (enabled: boolean) => {
    updateSettingsSection('offline', { autoDownloads: enabled });
    if (enabled) {
      if (settings.offline.wifiOnly && settings.offline.networkMode === 'cellular') {
        pushToast('Auto-downloads paused on cellular', 'Connect to Wi-Fi to auto-save videos.');
        return;
      }
      const nextEligible = videos.find((v) => {
        const c = getUserById(v.creatorId);
        const already = offlineVideos.some((o) => o.videoId === v.id);
        return v.allowDownload && (!c || c.privacy.whoCanDownload === 'everyone') && !already;
      });
      if (nextEligible && offlineVideos.length < maxVideos) {
        saveVideoOffline(nextEligible.id);
      } else {
        pushToast('Automatic downloads enabled', 'New eligible feed clips will cache automatically.', 'success');
      }
    } else {
      pushToast('Automatic downloads turned off');
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-[#09090B]">
      {/* Sticky Header */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
            aria-label="Back to Settings"
          >
            <ArrowLeft size={19} />
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-display font-bold truncate">Offline Videos</h2>
            <p className="text-[11px] text-zinc-500 font-mono-nums">
              {usedCount} / {maxVideos} videos saved (Max {MAX_OFFLINE_VIDEOS_ALLOWED})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddPicker((s) => !s)}
            className="px-3 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus size={14} /> Add Videos
          </button>
          {offlineVideos.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-3 py-2 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-xs font-semibold"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 pb-20">
        {/* Preview Architecture Notice */}
        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-start gap-2.5 text-xs text-sky-700 dark:text-sky-300">
          <Info size={16} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Preview Offline Storage:</strong> Sample videos are stored as local browser preview entries for
            offline-ready playback testing and are not claimed as native device MP4 downloads until native/Firebase
            media caching is connected.
          </p>
        </div>

        {/* Video Limit & Phone Storage Dashboard */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF3B5C]/15 text-[#FF3B5C] flex items-center justify-center">
                <Download size={19} />
              </div>
              <div>
                <p className="text-sm font-bold">Offline Collection Capacity</p>
                <p className="text-xs text-zinc-500">
                  {usedCount} downloaded · Max limit set to {maxVideos} videos
                </p>
              </div>
            </div>
            <span className="text-sm font-mono-nums font-bold text-[#FF3B5C]">
              {usedCount}/{maxVideos}
            </span>
          </div>

          <div className="h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isLimitReached ? 'bg-rose-500' : isNearLimit ? 'bg-amber-500' : 'bg-[#FF3B5C]'
              }`}
              style={{ width: `${countPct}%` }}
            />
          </div>

          {isLimitReached && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>
                You reached your selected limit of <strong>{maxVideos} videos</strong>.
                {maxVideos < MAX_OFFLINE_VIDEOS_ALLOWED
                  ? ' Increase your limit below (up to 600 videos) or delete videos to download more.'
                  : ' Maximum 600-video limit reached. Remove saved videos to free slots.'}
              </span>
            </div>
          )}

          {isNearLimit && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>
                Approaching your {maxVideos}-video limit ({maxVideos - usedCount} slots left).
              </span>
            </div>
          )}

          {/* Phone Storage Usage Display */}
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <HardDrive size={14} className="text-zinc-500" /> Phone Storage Usage
              </span>
              <span className="font-mono-nums text-zinc-500">
                FANOTOK Offline: <strong className="text-zinc-900 dark:text-white">{offlineStorageUsedMb} MB</strong> · Free:{' '}
                <strong className={isInsufficientStorage ? 'text-rose-500' : 'text-emerald-500'}>
                  {offlineStorageFreeMb} MB
                </strong>
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  isInsufficientStorage ? 'bg-rose-500' : isLowStorageWarning ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${usedStoragePct}%` }}
              />
            </div>

            {isInsufficientStorage && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center justify-between gap-2">
                <span className="flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>
                    <strong>Insufficient Storage:</strong> Only {offlineStorageFreeMb} MB free. Need{' '}
                    {currentQualityMeta.estMbPerVideo} MB for {currentQualityMeta.label} quality.
                  </span>
                </span>
                {settings.offline.simulateLowStorage && (
                  <button
                    type="button"
                    onClick={() => updateSettingsSection('offline', { simulateLowStorage: false })}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-semibold shrink-0"
                  >
                    Restore Space
                  </button>
                )}
              </div>
            )}

            {isLowStorageWarning && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>
                  Available phone storage is getting low ({offlineStorageFreeMb} MB remaining). Consider switching to
                  Low or Medium download quality.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Selectable Video Storage Limits (30 to 600 Max) */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
          <div>
            <p className="text-sm font-bold">Video Storage Limit (Max 600 Videos)</p>
            <p className="text-xs text-zinc-500">
              Choose how many videos FANOTOK may store offline on this device. 600 videos is the maximum allowed.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {OFFLINE_VIDEO_LIMITS.map((limit: OfflineVideoLimit) => {
              const selected = maxVideos === limit;
              return (
                <button
                  key={limit}
                  type="button"
                  onClick={() => setOfflineLimit(limit)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-mono-nums font-bold border transition-all ${
                    selected
                      ? 'bg-[#FF3B5C] text-white border-[#FF3B5C] shadow-sm'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-[#FF3B5C]'
                  }`}
                >
                  {limit} {limit === 600 ? 'MAX' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Download Management Controls */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <p className="text-sm font-bold">Download Management</p>

          {/* Wi-Fi Only + Auto Downloads */}
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-start gap-2.5">
              <Wifi size={17} className="text-[#FF3B5C] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Wi-Fi only downloads</p>
                <p className="text-xs text-zinc-500">Prevent cellular data charges when saving offline videos</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.offline.wifiOnly}
              onChange={(e) => updateSettingsSection('offline', { wifiOnly: e.target.checked })}
              className="accent-[#FF3B5C] w-4 h-4 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 cursor-pointer">
            <div className="flex items-start gap-2.5">
              <Sparkles size={17} className="text-amber-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Automatic downloads</p>
                <p className="text-xs text-zinc-500">
                  Pre-cache top eligible videos up to your {maxVideos}-video limit
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.offline.autoDownloads}
              onChange={(e) => handleToggleAutoDownloads(e.target.checked)}
              className="accent-[#FF3B5C] w-4 h-4 shrink-0"
            />
          </label>

          {/* Download Quality Selection */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">Download Quality</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(QUALITY_PRESETS) as DownloadQuality[]).map((qKey) => {
                const meta = QUALITY_PRESETS[qKey];
                const active = settings.offline.quality === qKey;
                return (
                  <button
                    key={qKey}
                    type="button"
                    onClick={() => updateSettingsSection('offline', { quality: qKey })}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-[#FF3B5C] bg-[#FF3B5C]/10'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{meta.label}</span>
                      <span className="text-[11px] font-mono-nums text-zinc-500">
                        {meta.resolution} · ~{meta.estMbPerVideo} MB
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">{meta.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Network & Storage Diagnostics (for testing Wi-Fi/Low-Storage states) */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500">Network simulation:</span>
              <button
                type="button"
                onClick={() =>
                  updateSettingsSection('offline', {
                    networkMode: settings.offline.networkMode === 'wifi' ? 'cellular' : 'wifi',
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 font-semibold"
              >
                {settings.offline.networkMode === 'wifi' ? 'Wi-Fi Connected' : 'Cellular Data'}
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettingsSection('offline', { simulateLowStorage: !settings.offline.simulateLowStorage })
              }
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                settings.offline.simulateLowStorage
                  ? 'bg-rose-500/15 text-rose-500'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {settings.offline.simulateLowStorage ? 'Low Storage Test: ON' : 'Test Low Storage Error'}
            </button>
          </div>
        </div>

        {/* Active & Failed Download Queue */}
        {offlineTasks.length > 0 && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-3">
            <p className="text-sm font-bold">Download Queue ({offlineTasks.length})</p>
            <div className="space-y-2.5">
              {offlineTasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={task.posterUrl}
                      alt={task.caption}
                      referrerPolicy="no-referrer"
                      className="w-11 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">@{task.creatorUsername}</p>
                      <p className="text-[11px] text-zinc-500 truncate">{task.caption}</p>
                      <p className="text-[11px] font-mono-nums mt-0.5">
                        {task.status === 'failed' ? (
                          <span className="text-rose-500 font-semibold">{task.errorMessage || 'Download failed'}</span>
                        ) : (
                          <span className="text-emerald-500 font-semibold">
                            Downloading {task.progress}% · {task.sizeMb} MB
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {task.status === 'failed' && (
                        <button
                          type="button"
                          onClick={() => retryOfflineDownload(task.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FF3B5C] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <RefreshCw size={12} /> Retry
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => cancelOfflineDownload(task.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  {task.status === 'downloading' && (
                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-[#FF3B5C] transition-all" style={{ width: `${task.progress}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Add Videos Drawer */}
        {showAddPicker && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-[#FF3B5C]/40 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold">Quick Save Feed Videos Offline</p>
                <p className="text-xs text-zinc-500">
                  Respects creator copyright permissions & prevents duplicates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPicker(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
              {quickFeedCandidates.map((v) => {
                const creator = getUserById(v.creatorId);
                const saved = offlineVideos.some((o) => o.videoId === v.id);
                const allowed =
                  v.allowDownload &&
                  (!creator ||
                    creator.id === currentUser?.id ||
                    creator.privacy.whoCanDownload === 'everyone' ||
                    (creator.privacy.whoCanDownload === 'following' &&
                      creator.following.includes(currentUser?.id || '')));

                return (
                  <div
                    key={v.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  >
                    <img
                      src={v.posterUrl}
                      alt={v.caption}
                      referrerPolicy="no-referrer"
                      className="w-10 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">@{creator?.username || 'creator'}</p>
                      <p className="text-[11px] text-zinc-500 truncate">{v.caption}</p>
                      <p className="text-[10px] font-mono-nums text-zinc-400">{formatDuration(v.durationSec)}</p>
                    </div>
                    {saved ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 size={12} /> Saved
                      </span>
                    ) : !allowed ? (
                      <span
                        title="Creator disabled downloads"
                        className="px-2 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-500 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        <Lock size={11} /> Locked
                      </span>
                    ) : (
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => saveVideoOffline(v.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#FF3B5C] text-white text-[11px] font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => saveVideoOffline(v.id, { simulateFailure: true })}
                          className="px-2 py-0.5 rounded text-[10px] text-zinc-500 hover:text-rose-500"
                        >
                          Test Fail
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Downloaded Offline Videos List */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">
              Downloaded Videos ({filteredOfflineVideos.length})
            </h3>
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'size' | 'duration')}
                className="h-9 px-2.5 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
              >
                <option value="recent">Newest downloaded</option>
                <option value="duration">Longest duration</option>
                <option value="size">Largest file size</option>
              </select>
            </div>
          </div>

          {offlineVideos.length > 0 && (
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search offline videos by creator or caption..."
                className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none focus:border-[#FF3B5C]"
              />
            </div>
          )}

          {offlineVideos.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 mx-auto flex items-center justify-center text-zinc-400">
                <WifiOff size={22} />
              </div>
              <p className="text-sm font-bold">No offline videos yet</p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Save videos from the For You feed or tap Add Videos above to build your offline collection (up to{' '}
                {maxVideos} videos).
              </p>
              <button
                type="button"
                onClick={() => setShowAddPicker(true)}
                className="mt-1 px-4 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
              >
                Browse Videos to Save
              </button>
            </div>
          ) : filteredOfflineVideos.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
              No saved offline videos match "{searchQuery}".
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredOfflineVideos.map((item) => (
                <div
                  key={item.videoId}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800"
                >
                  {/* Thumbnail with duration */}
                  <button
                    type="button"
                    onClick={() => setPlayingItem(item)}
                    className="relative w-16 h-24 rounded-xl overflow-hidden bg-zinc-900 shrink-0 group"
                    aria-label={`Play ${item.caption} offline`}
                  >
                    <img
                      src={item.posterUrl}
                      alt={item.caption}
                      referrerPolicy="no-referrer"
                      style={item.visualFilter ? { filter: item.visualFilter } : undefined}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <Play size={18} className="text-white fill-white" />
                    </div>
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono-nums">
                      {formatDuration(item.durationSec)}
                    </span>
                  </button>

                  {/* Details */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate">@{item.creatorUsername}</p>
                      <span className="text-[10px] font-mono-nums px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
                        {QUALITY_PRESETS[item.quality].label} · {item.sizeMb} MB
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-snug">
                      {item.caption}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Downloaded {formatLocalizedDate(item.downloadedAt, locale)}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPlayingItem(item)}
                        className="px-3 py-1.5 rounded-lg bg-[#FF3B5C] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Play size={11} className="fill-white" /> Play Offline
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOfflineVideo(item.videoId)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-rose-500 hover:bg-rose-500/15 text-[11px] font-semibold inline-flex items-center gap-1"
                        aria-label={`Delete ${item.caption}`}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clear All Confirmation Dialog */}
      {confirmClearAll && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 flex items-center justify-center shrink-0">
                <Trash2 size={19} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Clear All Offline Videos?</h4>
                <p className="text-xs text-zinc-500">
                  This removes all {offlineVideos.length} downloaded videos ({offlineStorageUsedMb} MB) from offline
                  storage.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllOfflineVideos();
                  setConfirmClearAll(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Delete All ({offlineVideos.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {playingItem && <OfflineVideoPlayerModal item={playingItem} onClose={() => setPlayingItem(null)} />}
    </div>
  );
};
