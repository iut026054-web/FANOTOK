import { VideoPost } from '../types';

export function formatCount(n: number, locale = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale, {
      notation: n >= 10_000 ? 'compact' : 'standard',
      maximumFractionDigits: 1,
    }).format(n);
  } catch {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    return String(n);
  }
}

export function formatLocalizedDate(isoDate: string, locale = 'en-US'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return new Date(isoDate).toLocaleDateString();
  }
}

export function formatTimeAgo(isoDate: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
  return Array.from(new Set(matches.map((t) => t.slice(1).toLowerCase())));
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/@[a-zA-Z0-9_.]+/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function downloadVideoWithProgress(
  video: VideoPost,
  creatorUsername: string,
  onProgress: (pct: number) => void
): Promise<void> {
  // Real file download when user-uploaded/recorded videoUrl exists
  if (video.videoUrl) {
    onProgress(15);
    const res = await fetch(video.videoUrl);
    const blob = await res.blob();
    onProgress(85);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fanotok_${creatorUsername}_${video.id}.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onProgress(100);
    return;
  }

  // Generate an authentic short WebM video clip from the poster frame via offscreen canvas
  onProgress(10);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = video.posterUrl;

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load video frame'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const supportsRecorder =
    typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function';

  if (!supportsRecorder) {
    // Fallback to branded poster card export if MediaRecorder is unavailable
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, canvas.height - 96, canvas.width, 96);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`FANOTOK · @${creatorUsername}`, 28, canvas.height - 42);
    onProgress(90);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) throw new Error('Export failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fanotok_${creatorUsername}_${video.id}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onProgress(100);
    return;
  }

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm',
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const totalFrames = 48; // ~2 seconds export clip
  recorder.start();

  for (let i = 0; i <= totalFrames; i += 1) {
    const scale = 1 + (i / totalFrames) * 0.06;
    const w = canvas.width * scale;
    const h = canvas.height * scale;
    const ox = (canvas.width - w) / 2;
    const oy = (canvas.height - h) / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, ox, oy, w, h);

    // Subtle Fanotok watermark stamp
    ctx.fillStyle = 'rgba(9, 9, 11, 0.58)';
    ctx.fillRect(20, canvas.height - 68, 250, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`FANOTOK · @${creatorUsername}`, 34, canvas.height - 41);

    onProgress(Math.min(92, Math.round(15 + (i / totalFrames) * 75)));
    await new Promise((r) => setTimeout(r, 35));
  }

  const finalBlob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    recorder.stop();
  });

  const url = URL.createObjectURL(finalBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fanotok_${creatorUsername}_${video.id}.webm`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  onProgress(100);
}
