import React, { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Eye, Flame, Hash, Play, Search, TrendingUp, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCountryByCode } from '../data/countries';
import { formatCount } from '../utils/formatters';
import { UserAvatar, VerifiedBadge } from './BrandLogo';

export const DiscoverView: React.FC = () => {
  const {
    users,
    videos,
    hashtags,
    currentUser,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    viewingHashtag,
    openHashtagPage,
    openUserProfile,
    setActiveVideoId,
    setActiveTab,
    toggleFollow,
  } = useApp();

  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'top' | 'videos' | 'creators' | 'hashtags'>('top');
  const [searchFocused, setSearchFocused] = useState(false);

  const activeUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.status === 'active' &&
          u.role !== 'admin' &&
          !(currentUser?.blockedUsers || []).includes(u.id)
      ),
    [users, currentUser]
  );

  const activeVideos = useMemo(
    () =>
      videos.filter((v) => {
        if (v.visibility === 'private' && v.creatorId !== currentUser?.id) return false;
        if ((currentUser?.blockedUsers || []).includes(v.creatorId)) return false;
        return true;
      }),
    [videos, currentUser]
  );

  const visibleHashtags = useMemo(
    () => hashtags.filter((h) => !h.blocked).sort((a, b) => b.views - a.views),
    [hashtags]
  );

  const q = query.trim().toLowerCase();
  const viewerLocale = getCountryByCode(currentUser?.countryCode).locale;

  const matchedUsers = useMemo(() => {
    if (!q) return activeUsers;
    return activeUsers.filter((u) => {
      const country = getCountryByCode(u.countryCode);
      const publicCountryMatch =
        u.privacy.showCountryOnProfile &&
        (country.name.toLowerCase().includes(q) || country.code.toLowerCase() === q);
      return (
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.bio.toLowerCase().includes(q) ||
        publicCountryMatch
      );
    });
  }, [activeUsers, q]);

  const matchedVideos = useMemo(() => {
    const base = [...activeVideos].sort((a, b) => b.views - a.views);
    if (!q) return base;
    return base.filter(
      (v) =>
        v.caption.toLowerCase().includes(q) ||
        v.hashtags.some((h) => h.includes(q.replace('#', '')))
    );
  }, [activeVideos, q]);

  const matchedHashtags = useMemo(() => {
    if (!q) return visibleHashtags;
    const clean = q.replace('#', '');
    return visibleHashtags.filter((h) => h.tag.includes(clean));
  }, [visibleHashtags, q]);

  const suggestions = useMemo(() => {
    if (!q) return [];
    const userSugs = matchedUsers.slice(0, 3).map((u) => `@${u.username}`);
    const tagSugs = matchedHashtags.slice(0, 3).map((h) => `#${h.tag}`);
    return [...userSugs, ...tagSugs].slice(0, 6);
  }, [q, matchedUsers, matchedHashtags]);

  const launchVideo = (videoId: string) => {
    setActiveVideoId(videoId);
    setActiveTab('home');
  };

  // Dedicated Hashtag Discovery Page
  if (viewingHashtag) {
    const tagMeta = hashtags.find((h) => h.tag === viewingHashtag);
    const tagVideos = activeVideos.filter((v) => v.hashtags.includes(viewingHashtag));

    return (
      <div className="w-full h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090B] pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <button
            type="button"
            onClick={() => openHashtagPage('')}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
          >
            <ArrowLeft size={16} /> Back to Discover
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FF3B5C]/15 text-[#FF3B5C] flex items-center justify-center">
                <Hash size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-display font-bold">#{viewingHashtag}</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 font-mono-nums mt-0.5">
                  {formatCount(tagMeta?.views || tagVideos.reduce((a, b) => a + b.views, 0))} views ·{' '}
                  {tagVideos.length} videos
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="px-5 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold"
            >
              Join This Hashtag
            </button>
          </div>

          {tagVideos.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500">
              No public videos tagged #{viewingHashtag} yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {tagVideos.map((v) => {
                const creator = users.find((u) => u.id === v.creatorId);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => launchVideo(v.id)}
                    className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-900 text-left"
                  >
                    <img
                      src={v.posterUrl}
                      alt={v.caption}
                      referrerPolicy="no-referrer"
                      style={v.visualFilter ? { filter: v.visualFilter } : undefined}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                      <p className="text-xs font-semibold truncate">@{creator?.username}</p>
                      <p className="text-[11px] text-white/80 font-mono-nums flex items-center gap-1 mt-0.5">
                        <Play size={11} className="fill-white" /> {formatCount(v.views, viewerLocale)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090B] pb-24 md:pb-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Search Input + Suggestions */}
        <div className="relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) addRecentSearch(query.trim());
              setSearchFocused(false);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search creators, countries, videos, or #hashtags..."
                className="w-full h-12 pl-11 pr-10 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FF3B5C]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </form>

          {/* Suggestions / Recent Searches Popover */}
          {searchFocused && (suggestions.length > 0 || (!q && recentSearches.length > 0)) && (
            <div className="absolute left-0 right-0 top-14 z-30 rounded-2xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-3 space-y-2">
              {!q && recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-2 py-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium">Recent Searches</span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[#FF3B5C] hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.map((term) => (
                      <div key={term} className="flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800">
                        <button
                          type="button"
                          onClick={() => setQuery(term)}
                          className="flex items-center gap-2.5 text-sm flex-1 text-left"
                        >
                          <Clock size={14} className="text-zinc-400" />
                          <span>{term}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRecentSearch(term)}
                          className="p-1 text-zinc-400 hover:text-zinc-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 py-1 text-xs font-medium text-zinc-500">Suggestions</p>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setQuery(s);
                        addRecentSearch(s);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm text-left"
                    >
                      <Search size={14} className="text-[#FF3B5C]" />
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { key: 'top', label: 'Top' },
              { key: 'videos', label: 'Videos' },
              { key: 'creators', label: 'Creators' },
              { key: 'hashtags', label: 'Hashtags' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilterTab(t.key)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                filterTab === t.key
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Popular Creators Section */}
        {(filterTab === 'top' || filterTab === 'creators') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold">
                {q ? 'Matching Creators' : 'Popular Creators'}
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-nums">
                {matchedUsers.length} creators
              </span>
            </div>
            {matchedUsers.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4">No creators match "{query}".</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchedUsers.map((u) => {
                  const isMe = currentUser?.id === u.id;
                  const isFollowing = currentUser?.following.includes(u.id);
                  const isRequested = currentUser ? u.followRequests.includes(currentUser.id) : false;
                  const uCountry = getCountryByCode(u.countryCode);
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800"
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
                            {formatCount(u.followers.length, viewerLocale)} followers
                          </p>
                        </div>
                      </button>
                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => toggleFollow(u.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                            isFollowing
                              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                              : isRequested
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-[#FF3B5C] text-white'
                          }`}
                        >
                          {isFollowing ? 'Following' : isRequested ? 'Requested' : 'Follow'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Trending Hashtags Leaderboard */}
        {(filterTab === 'top' || filterTab === 'hashtags') && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-[#FF3B5C]" />
              <h2 className="text-lg font-display font-bold">
                {q ? 'Matching Hashtags' : 'Trending Hashtags'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {matchedHashtags.map((h, idx) => (
                <button
                  key={h.tag}
                  type="button"
                  onClick={() => openHashtagPage(h.tag)}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 hover:border-[#FF3B5C] text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-mono-nums text-xs font-bold text-zinc-400">
                      0{idx + 1}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-[#FF3B5C] shrink-0">
                      <Hash size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">#{h.tag}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-nums">
                        {h.videoCount} videos
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono-nums font-semibold">{formatCount(h.views)}</p>
                    <p className="text-[11px] text-zinc-500">views</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Trending & Recommended Videos */}
        {(filterTab === 'top' || filterTab === 'videos') && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Flame size={18} className="text-amber-500" />
              <h2 className="text-lg font-display font-bold">
                {q ? 'Matching Videos' : 'Trending & Recommended Videos'}
              </h2>
            </div>
            {matchedVideos.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4">No videos match "{query}".</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {matchedVideos.map((v) => {
                  const creator = users.find((u) => u.id === v.creatorId);
                  return (
                    <div
                      key={v.id}
                      className="group rounded-2xl overflow-hidden bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => launchVideo(v.id)}
                        className="relative aspect-[9/16] bg-zinc-900 overflow-hidden"
                      >
                        <img
                          src={v.posterUrl}
                          alt={v.caption}
                          referrerPolicy="no-referrer"
                          style={v.visualFilter ? { filter: v.visualFilter } : undefined}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-xs font-mono-nums">
                          <span className="inline-flex items-center gap-1">
                            <Eye size={13} /> {formatCount(v.views, viewerLocale)}
                          </span>
                          <span>{formatCount(v.likes.length, viewerLocale)} likes</span>
                        </div>
                      </button>
                      <div className="p-3 space-y-1.5">
                        <p className="text-xs text-zinc-700 dark:text-zinc-200 line-clamp-2 leading-snug">
                          {v.caption}
                        </p>
                        {creator && (
                          <button
                            type="button"
                            onClick={() => openUserProfile(creator.id)}
                            className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                          >
                            <UserAvatar
                              src={creator.avatarUrl}
                              name={creator.displayName}
                              color={creator.avatarColor}
                              size="xs"
                            />
                            <span className="truncate font-medium">@{creator.username}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
