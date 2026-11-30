import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Film,
  Globe,
  Hash,
  Lock,
  Music2,
  Play,
  RotateCcw,
  Scissors,
  Square,
  Upload,
  UserPlus,
  Users,
  Video as VideoIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SCENE_IMAGES } from '../data/mockData';
import { VideoVisibility } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { formatDuration } from '../utils/formatters';
import { UserAvatar } from './BrandLogo';

const PRESET_POSTERS = [
  { label: 'Urban Skate', url: SCENE_IMAGES.skate },
  { label: 'Matcha Craft', url: SCENE_IMAGES.culinary },
  { label: 'Synth Studio', url: SCENE_IMAGES.synth },
  { label: 'Alpine Ridge', url: SCENE_IMAGES.mountain },
  { label: 'Clay Studio', url: SCENE_IMAGES.pottery },
];

export const CreateStudio: React.FC = () => {
  const { currentUser, users, musicTracks, settings, publishVideo, pushToast, setShowAuthModal } = useApp();

  const [mode, setMode] = useState<'camera' | 'upload' | 'studio'>('camera');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);

  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [mediaType, setMediaType] = useState<'video' | 'motion-reel'>('motion-reel');
  const [posterUrl, setPosterUrl] = useState<string>(SCENE_IMAGES.skate);
  const [durationSec, setDurationSec] = useState<number>(15);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(15);

  const [caption, setCaption] = useState('');
  const [musicId, setMusicId] = useState(musicTracks[0].id);
  const [previewPlayingMusic, setPreviewPlayingMusic] = useState(false);
  const [visibility, setVisibility] = useState<VideoVisibility>(settings.videoSettings.defaultVisibility);
  const [allowDownload, setAllowDownload] = useState(settings.videoSettings.defaultAllowDownload);
  const [allowComments, setAllowComments] = useState(settings.videoSettings.defaultAllowComments);
  const [allowRepost, setAllowRepost] = useState(settings.videoSettings.defaultAllowRepost);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [step, setStep] = useState<'capture' | 'details'>('capture');

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
      audioEngine.stopTrack();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Use Upload or Motion Studio.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          liveVideoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Camera permission denied or no camera found. You can upload a video or use Motion Studio.');
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(streamRef.current);
    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setMediaType('video');
      const dur = Math.max(2, recordSec);
      setDurationSec(dur);
      setTrimStart(0);
      setTrimEnd(dur);
      setStep('details');
      stopCameraStream();
    };
    setRecordSec(0);
    setIsRecording(true);
    recorder.start();
    timerRef.current = window.setInterval(() => {
      setRecordSec((s) => {
        if (s >= 59) {
          stopRecording();
          return 60;
        }
        return s + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      pushToast('Invalid file type', 'Please select an MP4, WebM, or MOV video file.', 'error');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      pushToast('File too large', 'Maximum upload size is 100MB.', 'error');
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setMediaType('video');
    setMode('upload');
    setStep('details');
    pushToast('Video loaded', 'Trim, pick a thumbnail, and add your caption.', 'success');
  };

  const captureThumbnailFromPreview = () => {
    const v = previewVideoRef.current;
    if (!v || v.videoWidth === 0) {
      pushToast('Play video briefly first to capture a frame');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPosterUrl(dataUrl);
    pushToast('Thumbnail captured at current timestamp', undefined, 'success');
  };

  const toggleMusicPreview = (trackId: string) => {
    const track = musicTracks.find((t) => t.id === trackId);
    if (!track) return;
    if (musicId === trackId && previewPlayingMusic) {
      audioEngine.stopTrack();
      setPreviewPlayingMusic(false);
    } else {
      setMusicId(trackId);
      audioEngine.startTrack(track);
      setPreviewPlayingMusic(true);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (!caption.trim()) {
      pushToast('Add a caption', 'Describe your video or add hashtags before publishing.', 'error');
      return;
    }
    audioEngine.stopTrack();
    setPreviewPlayingMusic(false);
    publishVideo({
      caption,
      mediaType,
      videoUrl,
      posterUrl,
      musicId,
      durationSec,
      trimStart,
      trimEnd: Math.max(trimStart + 1, trimEnd),
      visibility,
      allowDownload,
      allowComments,
      allowRepost,
      taggedUserIds,
    });
  };

  const friendCandidates = users.filter((u) => currentUser && u.id !== currentUser.id && u.status === 'active');

  return (
    <div className="w-full h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090B] pb-24 md:pb-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold tracking-tight">Create & Upload</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Record with your camera, upload a clip, trim, add licensed music, and publish.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setStep('capture')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                step === 'capture'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              1. Media
            </button>
            <button
              type="button"
              onClick={() => setStep('details')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                step === 'details'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              2. Edit & Publish
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Stage: Preview / Camera */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-full max-w-[340px] aspect-[9/16] rounded-3xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-xl flex items-center justify-center">
              {step === 'capture' && mode === 'camera' && cameraActive ? (
                <>
                  <video ref={liveVideoRef} muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
                  {isRecording && (
                    <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-mono-nums font-semibold">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      REC {formatDuration(recordSec)}
                    </div>
                  )}
                  <div className="absolute bottom-5 inset-x-0 flex justify-center">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="w-16 h-16 rounded-full bg-[#FF3B5C] ring-4 ring-white/40 flex items-center justify-center text-white hover:scale-105 transition-transform"
                        aria-label="Start recording"
                      >
                        <VideoIcon size={24} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="w-16 h-16 rounded-full bg-white text-[#FF3B5C] ring-4 ring-[#FF3B5C]/40 flex items-center justify-center hover:scale-105 transition-transform"
                        aria-label="Stop recording"
                      >
                        <Square size={22} className="fill-current" />
                      </button>
                    )}
                  </div>
                </>
              ) : mediaType === 'video' && videoUrl ? (
                <video
                  ref={previewVideoRef}
                  src={videoUrl}
                  poster={posterUrl}
                  controls
                  playsInline
                  loop
                  onLoadedMetadata={(e) => {
                    const d = Math.max(1, Math.round(e.currentTarget.duration || 15));
                    setDurationSec(d);
                    setTrimStart(0);
                    setTrimEnd(d);
                  }}
                  onTimeUpdate={(e) => {
                    if (e.currentTarget.currentTime < trimStart || e.currentTarget.currentTime > trimEnd) {
                      e.currentTarget.currentTime = trimStart;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src={posterUrl}
                    alt="Video preview frame"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover animate-ken-burns"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />
                  <div className="absolute bottom-5 left-4 right-4 text-white space-y-1">
                    <p className="text-xs font-semibold text-white/80">
                      @{currentUser?.username || 'creator'}
                    </p>
                    <p className="text-sm line-clamp-2">{caption || 'Your caption preview appears here...'}</p>
                  </div>
                </div>
              )}
            </div>

            {mediaType === 'video' && videoUrl && (
              <button
                type="button"
                onClick={captureThumbnailFromPreview}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:border-[#FF3B5C]"
              >
                <Camera size={14} /> Capture Current Frame as Thumbnail
              </button>
            )}
          </div>

          {/* Right Panel: Capture Sources or Edit & Publish Controls */}
          <div className="lg:col-span-7 bg-white dark:bg-[#121216] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 space-y-6">
            {step === 'capture' ? (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('camera');
                      startCamera();
                    }}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-xs font-semibold transition-colors ${
                      mode === 'camera'
                        ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <Camera size={22} />
                    <span>Record Camera</span>
                  </button>

                  <label className="flex flex-col items-center gap-2 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-semibold cursor-pointer">
                    <Upload size={22} />
                    <span>Upload Video</span>
                    <input type="file" accept="video/*" onChange={handleFileUpload} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      setMode('studio');
                      setMediaType('motion-reel');
                      setVideoUrl(undefined);
                      setStep('details');
                    }}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-xs font-semibold transition-colors ${
                      mode === 'studio'
                        ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <Film size={22} />
                    <span>Motion Reel</span>
                  </button>
                </div>

                {cameraError && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-300">
                    {cameraError}
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-3">
                    Or pick a studio frame to create a Motion Reel right away
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {PRESET_POSTERS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setPosterUrl(p.url);
                          setMediaType('motion-reel');
                          setVideoUrl(undefined);
                        }}
                        className={`relative aspect-[9/16] rounded-xl overflow-hidden border-2 transition-all ${
                          posterUrl === p.url ? 'border-[#FF3B5C] scale-[1.03]' : 'border-transparent opacity-80'
                        }`}
                      >
                        <img
                          src={p.url}
                          alt={p.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      setStep('details');
                    }}
                    className="px-6 py-3 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold hover:opacity-95"
                  >
                    Continue to Edit & Details
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handlePublish} className="space-y-5">
                {/* Caption + Hashtag / Mention quick helpers */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Caption & Hashtags
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCaption((c) => `${c} #fanotok #trending`.trim())}
                        className="text-xs font-medium text-[#FF3B5C] hover:underline flex items-center gap-0.5"
                      >
                        <Hash size={12} /> Hashtags
                      </button>
                      {friendCandidates[0] && (
                        <button
                          type="button"
                          onClick={() => setCaption((c) => `${c} @${friendCandidates[0].username}`.trim())}
                          className="text-xs font-medium text-amber-500 hover:underline"
                        >
                          @Mention
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={280}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Write a caption... Use #hashtags and @username mentions"
                    className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
                  />
                </div>

                {/* Trim Controls */}
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Scissors size={14} className="text-[#FF3B5C]" /> Trim Video Clip
                    </span>
                    <span className="font-mono-nums text-zinc-500 dark:text-zinc-400">
                      {formatDuration(trimStart)} – {formatDuration(trimEnd)} ({Math.max(1, trimEnd - trimStart)}s)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] text-zinc-500 block mb-1">Start ({trimStart}s)</label>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, trimEnd - 1)}
                        value={trimStart}
                        onChange={(e) => setTrimStart(Number(e.target.value))}
                        className="w-full accent-[#FF3B5C]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-zinc-500 block mb-1">End ({trimEnd}s)</label>
                      <input
                        type="range"
                        min={Math.min(durationSec, trimStart + 1)}
                        max={durationSec}
                        value={trimEnd}
                        onChange={(e) => setTrimEnd(Number(e.target.value))}
                        className="w-full accent-[#FF3B5C]"
                      />
                    </div>
                  </div>
                </div>

                {/* Licensed Sound Picker */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                    Licensed Music & Sounds
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {musicTracks.map((t) => {
                      const selected = musicId === t.id;
                      return (
                        <div
                          key={t.id}
                          className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition-colors ${
                            selected
                              ? 'border-[#FF3B5C] bg-[#FF3B5C]/10'
                              : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setMusicId(t.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                          >
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                              style={{ background: `linear-gradient(135deg, ${t.palette[0]}, ${t.palette[1]})` }}
                            >
                              <Music2 size={14} />
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{t.title}</p>
                              <p className="text-[11px] text-zinc-500 truncate">
                                {t.artist} · {t.bpm} BPM
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleMusicPreview(t.id)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
                            aria-label="Preview track"
                          >
                            {selected && previewPlayingMusic ? <Square size={12} /> : <Play size={13} />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tag Friends */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                    <UserPlus size={12} className="inline mr-1" /> Tag Creators
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {friendCandidates.map((u) => {
                      const tagged = taggedUserIds.includes(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            setTaggedUserIds((prev) =>
                              tagged ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium ${
                            tagged
                              ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                              : 'border-zinc-200 dark:border-zinc-800'
                          }`}
                        >
                          <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="xs" />
                          <span>@{u.username}</span>
                          {tagged && <Check size={12} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visibility & Permissions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                      Who Can Watch
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { key: 'public', label: 'Public', icon: Globe },
                          { key: 'followers', label: 'Followers', icon: Users },
                          { key: 'private', label: 'Private', icon: Lock },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setVisibility(opt.key)}
                            className={`flex flex-col items-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-semibold ${
                              visibility === opt.key
                                ? 'border-[#FF3B5C] bg-[#FF3B5C]/10 text-[#FF3B5C]'
                                : 'border-zinc-200 dark:border-zinc-800'
                            }`}
                          >
                            <Icon size={14} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 cursor-pointer">
                      <span className="font-medium">Allow Downloads</span>
                      <input
                        type="checkbox"
                        checked={allowDownload}
                        onChange={(e) => setAllowDownload(e.target.checked)}
                        className="accent-[#FF3B5C] w-4 h-4"
                      />
                    </label>
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 cursor-pointer">
                      <span className="font-medium">Allow Comments</span>
                      <input
                        type="checkbox"
                        checked={allowComments}
                        onChange={(e) => setAllowComments(e.target.checked)}
                        className="accent-[#FF3B5C] w-4 h-4"
                      />
                    </label>
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 cursor-pointer">
                      <span className="font-medium">Allow Reposts</span>
                      <input
                        type="checkbox"
                        checked={allowRepost}
                        onChange={(e) => setAllowRepost(e.target.checked)}
                        className="accent-[#FF3B5C] w-4 h-4"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.stopTrack();
                      setPreviewPlayingMusic(false);
                      setStep('capture');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium"
                  >
                    <RotateCcw size={15} /> Back
                  </button>
                  <button
                    type="submit"
                    className="px-7 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold shadow-lg shadow-[#FF3B5C]/25 hover:opacity-95"
                  >
                    Publish Video
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
