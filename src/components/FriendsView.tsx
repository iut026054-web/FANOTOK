import React, { useMemo, useState } from 'react';
import { Eye, Heart, MessageCircle, Play, Search, UserPlus, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCountryByCode } from '../data/countries';
import { formatCount, formatTimeAgo } from '../utils/formatters';
import { UserAvatar, VerifiedBadge } from './BrandLogo';

export const FriendsView: React.FC = () => {
  const {
    users,
    videos,
    currentUser,
    toggleFollow,
    openUserProfile,
    openOrCreateDirectChat,
    setActiveVideoId,
    setActiveTab,
    openHashtagPage,
  } = useApp();

  const [subTab, setSubTab] = useState<'feed' | 'discover'>('feed');
  const [filterText, setFilterText] = useState('');

  const viewerLocale = getCountryByCode(currentUser?.countryCode).locale;

  const followedCreators = useMemo(() => {
    if (!currentUser) return [];
    return users.filter(
      (u) =>
        u.id !== currentUser.id &&
        u.status === 'active' &&
        currentUser.following.includes(u.id) &&
        !currentUser.blockedUsers.includes(u.id)
    );
  }, [users, currentUser]);

  const suggestedCreators = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return users.filter((u) => {
      if (u.id === currentUser?.id || u.role === 'admin' || u.status !== 'active') return false;
      if (currentUser?.blockedUsers.includes(u.id)) return false;
      if (!q) return true;
      const country = getCountryByCode(u.countryCode);
      const matchCountry =
        u.privacy.showCountryOnProfile &&
        (country.name.toLowerCase().includes(q) || country.code.toLowerCase() === q);
      return (
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.bio.toLowerCase().includes(q) ||
        matchCountry
      );
    });
  }, [users, currentUser, filterText]);

  const friendVideos = useMemo(() => {
    if (!currentUser) return [];
    const followingSet = new Set(currentUser.following);
    return videos.filter((v) => {
      if (currentUser.blockedUsers.includes(v.creatorId) || currentUser.mutedUsers.includes(v.creatorId)) {
        return false;
      }
      const isFollowed = followingSet.has(v.creatorId);
      const repostedByFriend = v.repostedBy.some((uid) => followingSet.has(uid));
      if (v.visibility === 'private' && v.creatorId !== currentUser.id) return false;
      return isFollowed || repostedByFriend;
    });
  }, [videos, currentUser]);

  const launchVideo = (videoId: string) => {
    setActiveVideoId(videoId);
    setActiveTab('home');
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090B] pb-24 md:pb-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-display font-bold">Friends</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {followedCreators.length} connections worldwide
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              openHashtagPage('');
              setActiveTab('discover');
            }}
            className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs font-semibold hover:border-[#FF3B5C] transition-colors"
            aria-label="Search worldwide creators"
          >
            <Search size={16} />
            <span className="hidden sm:inline">Global Search</span>
          </button>
        </div>

        {/* Connected Friends Horizontal Strip */}
        {followedCreators.length > 0 && (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {followedCreators.map((friend) => {
              const isMutual = friend.following.includes(currentUser?.id || '');
              const country = getCountryByCode(friend.countryCode);
              return (
                <div
                  key={friend.id}
                  className="shrink-0 w-24 flex flex-col items-center text-center gap-1.5 p-2 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800"
                >
                  <button
                    type="button"
                    onClick={() => openUserProfile(friend.id)}
                    className="relative"
                  >
                    <UserAvatar
                      src={friend.avatarUrl}
                      name={friend.displayName}
                      color={friend.avatarColor}
                      size="md"
                      showOnline={friend.privacy.showOnlineStatus && friend.isOnline}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => openUserProfile(friend.id)}
                    className="text-xs font-semibold truncate w-full"
                  >
                    {friend.displayName.split(' ')[0]}
                  </button>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate w-full">
                    {friend.privacy.showCountryOnProfile ? `${country.flag} ` : ''}
                    {isMutual ? 'Mutual' : 'Following'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openOrCreateDirectChat(friend.id)}
                    className="w-full py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-[#FF3B5C] hover:text-white text-[11px] font-semibold transition-colors"
                  >
                    Message
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-Tabs: Friends Feed vs Find Friends */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('feed')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              subTab === 'feed'
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            Friends Feed ({friendVideos.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('discover')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'discover'
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <UserPlus size={15} /> Find Friends
          </button>
        </div>

        {/* Friends Feed Grid */}
        {subTab === 'feed' ? (
          friendVideos.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
              <Users size={28} className="mx-auto text-zinc-400" />
              <p className="text-sm font-semibold">No videos from friends yet</p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Follow creators around the world to see their latest short videos and reposts here.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('discover')}
                className="px-4 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold"
              >
                Find Friends
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {friendVideos.map((v) => {
                const creator = users.find((u) => u.id === v.creatorId);
                return (
                  <div
                    key={v.id}
                    className="group rounded-2xl overflow-hidden bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => launchVideo(v.id)}
                      className="relative aspect-[9/16] bg-zinc-900 overflow-hidden text-left"
                    >
                      <img
                        src={v.posterUrl}
                        alt={v.caption}
                        referrerPolicy="no-referrer"
                        style={v.visualFilter ? { filter: v.visualFilter } : undefined}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                      <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center">
                        <Play size={14} className="fill-white ml-0.5" />
                      </div>
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px] font-mono-nums">
                        <span className="inline-flex items-center gap-1">
                          <Eye size={12} /> {formatCount(v.views, viewerLocale)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart size={12} /> {formatCount(v.likes.length, viewerLocale)}
                        </span>
                      </div>
                    </button>
                    <div className="p-3 space-y-1.5">
                      <p className="text-xs text-zinc-700 dark:text-zinc-200 line-clamp-2 leading-snug">
                        {v.caption}
                      </p>
                      {creator && (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => openUserProfile(creator.id)}
                            className="flex items-center gap-1.5 min-w-0 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                          >
                            <UserAvatar
                              src={creator.avatarUrl}
                              name={creator.displayName}
                              color={creator.avatarColor}
                              size="xs"
                            />
                            <span className="truncate font-medium">@{creator.username}</span>
                          </button>
                          <span className="text-[10px] text-zinc-400 shrink-0">{formatTimeAgo(v.createdAt)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter creators by name, @username, or country..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {suggestedCreators.map((u) => {
                const isFollowing = currentUser?.following.includes(u.id);
                const isRequested = currentUser ? u.followRequests.includes(currentUser.id) : false;
                const uCountry = getCountryByCode(u.countryCode);
                return (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => openUserProfile(u.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <UserAvatar
                        src={u.avatarUrl}
                        name={u.displayName}
                        color={u.avatarColor}
                        size="md"
                        showOnline={u.privacy.showOnlineStatus && u.isOnline}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 font-semibold text-sm truncate">
                          <span className="truncate">{u.displayName}</span>
                          {u.isVerified && <VerifiedBadge size={14} />}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {u.privacy.showCountryOnProfile ? `${uCountry.flag} ` : ''}@{u.username} ·{' '}
                          {formatCount(u.followers.length, viewerLocale)}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openOrCreateDirectChat(u.id)}
                        className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-[#FF3B5C]"
                        aria-label={`Message @${u.username}`}
                      >
                        <MessageCircle size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollow(u.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          isFollowing
                            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                            : isRequested
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-[#FF3B5C] text-white'
                        }`}
                      >
                        {isFollowing ? 'Following' : isRequested ? 'Requested' : 'Follow'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
