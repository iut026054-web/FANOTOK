import React, { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Eye,
  Film,
  Hash,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCount, formatTimeAgo } from '../utils/formatters';
import { UserAvatar, VerifiedBadge } from './BrandLogo';

export const AdminDashboard: React.FC = () => {
  const {
    currentUser,
    users,
    videos,
    reports,
    hashtags,
    setShowAdminDashboard,
    adminUpdateReport,
    adminSetUserStatus,
    adminToggleVerified,
    adminToggleUserRole,
    adminRemoveVideo,
    adminToggleHashtagFlag,
    getUserById,
    setActiveVideoId,
    setActiveTab,
  } = useApp();

  const [tab, setTab] = useState<'reports' | 'users' | 'videos' | 'hashtags'>('reports');
  const [userSearch, setUserSearch] = useState('');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white dark:bg-[#121216] rounded-2xl p-6 text-center space-y-3 border border-zinc-200 dark:border-zinc-800">
          <Shield size={32} className="mx-auto text-rose-500" />
          <h3 className="text-lg font-display font-bold">Administrator Access Required</h3>
          <p className="text-xs text-zinc-500">
            Only authorized FANOTOK administrators can access moderation and platform operations.
          </p>
          <button
            type="button"
            onClick={() => setShowAdminDashboard(false)}
            className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const totalViews = videos.reduce((acc, v) => acc + v.views, 0);
  const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-[#09090B] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FF3B5C]/15 text-[#FF3B5C] flex items-center justify-center">
            <Shield size={20} />
          </div>
          <div>
            <h1 className="text-lg font-display font-bold leading-tight">FANOTOK Admin Operations</h1>
            <p className="text-xs text-zinc-500">Moderation, safety reports, users & hashtag governance</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdminDashboard(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
        >
          <X size={15} /> Exit Admin
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Registered Users', value: users.length, icon: Users },
              { label: 'Published Videos', value: videos.length, icon: Film },
              { label: 'Pending Reports', value: pendingReportsCount, icon: AlertTriangle },
              { label: 'Platform Views', value: formatCount(totalViews), icon: Eye },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{kpi.label}</span>
                    <Icon size={15} />
                  </div>
                  <p className="text-2xl font-display font-bold font-mono-nums mt-2">{kpi.value}</p>
                </div>
              );
            })}
          </div>

          {/* Section Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(
              [
                { key: 'reports', label: `Reports Queue (${pendingReportsCount})` },
                { key: 'users', label: `Users (${users.length})` },
                { key: 'videos', label: `Videos (${videos.length})` },
                { key: 'hashtags', label: `Hashtags (${hashtags.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  tab === t.key
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Reports Queue */}
          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500">
                  No moderation reports in queue.
                </div>
              ) : (
                reports.map((rep) => {
                  const reporter = getUserById(rep.reporterId);
                  const owner = rep.targetOwnerId ? getUserById(rep.targetOwnerId) : undefined;
                  return (
                    <div
                      key={rep.id}
                      className="p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold uppercase tracking-wide text-[#FF3B5C]">
                            {rep.targetType}
                          </span>
                          <span className="text-zinc-400">·</span>
                          <span className="font-semibold">{rep.reason}</span>
                          <span className="text-zinc-400">·</span>
                          <span
                            className={`font-semibold ${
                              rep.status === 'pending'
                                ? 'text-amber-500'
                                : rep.status === 'resolved'
                                ? 'text-emerald-500'
                                : 'text-zinc-400'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300">
                          {rep.details || 'No additional details provided.'}
                        </p>
                        <p className="text-xs text-zinc-500">
                          Reported by @{reporter?.username || 'user'} · Target ID: {rep.targetId}
                          {owner ? ` · Owner: @${owner.username}` : ''} · {formatTimeAgo(rep.createdAt)} ago
                        </p>
                      </div>

                      {rep.status === 'pending' ? (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => adminUpdateReport(rep.id, 'dismissed', 'No violation found')}
                            className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adminUpdateReport(rep.id, 'resolved', 'Content removed by moderation', true)
                            }
                            className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                          >
                            Remove Content
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-400 shrink-0">{rep.resolutionNote}</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Users Management */}
          {tab === 'users' && (
            <div className="space-y-4">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter users by username or email..."
                className="w-full max-w-md h-11 px-4 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
              />
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                {users
                  .filter(
                    (u) =>
                      u.username.includes(userSearch.toLowerCase()) ||
                      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.email.toLowerCase().includes(userSearch.toLowerCase())
                  )
                  .map((u) => (
                    <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar src={u.avatarUrl} name={u.displayName} color={u.avatarColor} size="sm" />
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold">
                            <span>{u.displayName}</span>
                            {u.isVerified && <VerifiedBadge size={13} />}
                            <span className="text-xs text-zinc-400 font-normal">@{u.username}</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {u.email} · Role: {u.role} · Status:{' '}
                            <span
                              className={
                                u.status === 'active'
                                  ? 'text-emerald-500 font-medium'
                                  : 'text-rose-500 font-medium'
                              }
                            >
                              {u.status}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adminToggleVerified(u.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-medium"
                        >
                          <CheckCircle2 size={13} /> {u.isVerified ? 'Unverify' : 'Verify'}
                        </button>
                        {u.id !== currentUser.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => adminToggleUserRole(u.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-medium"
                            >
                              <UserCheck size={13} /> {u.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                adminSetUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')
                              }
                              className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-500 text-xs font-semibold"
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => adminSetUserStatus(u.id, u.status === 'banned' ? 'active' : 'banned')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 text-xs font-semibold"
                            >
                              <Ban size={13} /> {u.status === 'banned' ? 'Unban' : 'Ban'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Videos Moderation */}
          {tab === 'videos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {videos.map((v) => {
                const creator = getUserById(v.creatorId);
                return (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex items-center gap-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdminDashboard(false);
                        setActiveVideoId(v.id);
                        setActiveTab('home');
                      }}
                      className="w-16 h-24 rounded-xl overflow-hidden bg-zinc-900 shrink-0"
                    >
                      <img
                        src={v.posterUrl}
                        alt={v.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-xs font-semibold">@{creator?.username || 'creator'}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">{v.caption}</p>
                      <p className="text-[11px] font-mono-nums text-zinc-500">
                        {formatCount(v.views)} views · {formatCount(v.likes.length)} likes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => adminRemoveVideo(v.id)}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-semibold shrink-0 flex items-center gap-1"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Hashtags Governance */}
          {tab === 'hashtags' && (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              {hashtags.map((h) => (
                <div key={h.tag} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Hash size={18} className="text-[#FF3B5C]" />
                    <div>
                      <p className="text-sm font-semibold">#{h.tag}</p>
                      <p className="text-xs text-zinc-500 font-mono-nums">
                        {formatCount(h.views)} views · {h.videoCount} videos
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adminToggleHashtagFlag(h.tag, 'featured')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        h.featured
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {h.featured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => adminToggleHashtagFlag(h.tag, 'blocked')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        h.blocked
                          ? 'bg-rose-500 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-rose-500'
                      }`}
                    >
                      {h.blocked ? 'Blocked' : 'Block Tag'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
