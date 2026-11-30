'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function PlaceBookFeedPage() {
  const [results, setResults] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    const raw = localStorage.getItem('placebook_user');
    if (raw) {
      try {
        setSession(JSON.parse(raw));
      } catch {}
    }

    fetch('/api/seed').catch(() => {});
    loadFeed();
  }, []);

  const loadFeed = async (query = '') => {
    setLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const url = query ? `/api/search?q=${encodeURIComponent(query)}` : '/api/search';
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Error fetching feed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    loadFeed(val);
  };

  const ownProfileHref = session
    ? session.accountType === 'establishment'
      ? `/place/${session.username}`
      : `/profile/${session.username}`
    : '/placebook/login';

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] font-sans pb-20">
      
      {/* Top Navbar — Absolute Black & White */}
      <header className="sticky top-0 z-50 bg-[#000000]/95 backdrop-blur-xl border-b border-white/20 px-6 py-4 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-black text-white tracking-tight">
          GPS · <span className="text-emerald-400 font-mono">!</span>Space
        </Link>

        <div className="relative flex-1 max-w-xl">
          <input
            type="search"
            placeholder="Search !places, @people, city, category..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-full px-5 py-2.5 text-sm text-white outline-none focus:border-white transition-all"
          />
        </div>

        {/* Dynamic Logged In / Logged Out State */}
        <div className="flex items-center gap-3">
          {session ? (
            /* Logged-In Profile Pill */
            <Link
              href={ownProfileHref}
              className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/30 hover:bg-white/20 transition-all cursor-pointer group"
            >
              <div className="w-7 h-7 rounded-full bg-white overflow-hidden flex items-center justify-center text-xs font-black text-black shrink-0">
                {session.image ? (
                  <img src={session.image} alt={session.name} className="w-full h-full object-cover" />
                ) : (
                  (session.name || 'U')[0].toUpperCase()
                )}
              </div>
              <span className="text-sm font-semibold text-white">
                Profile
              </span>
            </Link>
          ) : (
            /* Public Logged Out State */
            <>
              <Link
                href="/placebook/login"
                className="px-5 py-2 rounded-full bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20 transition-all"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="px-5 py-2 rounded-full bg-white text-black font-extrabold text-xs hover:bg-white/90 transition-all shadow-md shadow-white/10"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-6 mt-8">
        
        {/* Hero Section — Absolute Black & White Theme */}
        <div className="relative overflow-hidden rounded-3xl bg-[#121212] border border-white/20 p-8 md:p-12 mb-10 shadow-2xl">
          <div className="relative z-10 max-w-xl">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold mb-4 font-mono">
              <span className="text-emerald-400 font-black">!</span> Space Module (Places)
            </span>
            <h1 className="text-3xl md:text-5xl font-black leading-tight mb-3 text-white">
              Discover places &amp; people
            </h1>
            <p className="text-white/70 text-sm md:text-base leading-relaxed mb-6">
              Identity &amp; reputation for real-world places powered by PlaceScore™ rankings.
            </p>
            <div className="flex gap-3">
              <Link
                href={session ? ownProfileHref : '/signup'}
                className="px-6 py-3 rounded-full bg-white text-black font-extrabold text-sm hover:bg-white/90 transition-all shadow-lg shadow-white/10"
              >
                {session ? 'My Profile →' : 'Get Started →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Search Title */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-extrabold flex items-center gap-2 text-white">
            {search ? `Search results for "${search}"` : 'Discover Places & Users'}
            <span className="text-xs text-white/70 font-normal bg-white/10 border border-white/20 px-2.5 py-0.5 rounded-full">
              {results.length} results
            </span>
          </h2>
          {search && (
            <button
              onClick={() => handleSearchChange('')}
              className="text-xs text-white/70 hover:text-white underline"
            >
              Clear search
            </button>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && results.length === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-xs text-white/40">
                Loading places...
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && results.length === 0 && (
          <div className="text-center py-16 px-4 border border-dashed border-white/20 rounded-2xl">
            <h3 className="text-lg font-bold text-white/80">No places or users found</h3>
            <p className="text-xs text-white/60 mt-1">Try searching for @username, establishment name, or city!</p>
          </div>
        )}

        {/* Clean Results Grid */}
        {!loading && results.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((item) => {
              const isUser = item.type === 'user';
              const name = isUser ? item.name : item.establishmentName;
              const username = item.username;
              const profileHref = isUser ? `/profile/${username}` : `/place/${username}`;

              if (isUser) {
                return (
                  <div
                    key={item._id}
                    className="group bg-[#121212] border border-white/20 rounded-2xl p-6 hover:-translate-y-1 hover:border-white/50 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 rounded-full bg-white/10 border border-white/20 p-0.5 shrink-0 overflow-hidden">
                          <div className="w-full h-full rounded-full bg-[#000000] flex items-center justify-center text-xl font-bold text-white">
                            {item.image ? <img src={item.image} alt={name} className="w-full h-full object-cover" /> : (name || 'U')[0].toUpperCase()}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-extrabold text-base truncate text-white">{name}</h3>
                          <span className="text-xs text-white/70">@{username}</span>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs text-white/80 mb-4">
                        {item.occupation && <p>{item.occupation}</p>}
                        {item.college && <p>{item.college}</p>}
                        {item.location && <p>{item.location}</p>}
                        {item.bio && <p className="text-white/60 line-clamp-2 mt-1">{item.bio}</p>}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/20">
                      <Link
                        href={profileHref}
                        className="block w-full py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-center text-xs font-bold hover:bg-white/20 transition-all"
                      >
                        View User Profile
                      </Link>
                    </div>
                  </div>
                );
              }

              // Establishment Card
              const score = item.placeScore || 0;

              return (
                <div
                  key={item._id}
                  className="group bg-[#121212] border border-white/20 rounded-2xl overflow-hidden hover:-translate-y-1 hover:border-white/50 transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-44 bg-[#000000] overflow-hidden">
                    {item.coverImage || item.image ? (
                      <img
                        src={item.coverImage || item.image}
                        alt={name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-white/30 font-bold">
                        {(name || 'P')[0].toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-lg font-bold text-white shrink-0 overflow-hidden">
                          {item.image ? <img src={item.image} alt={name} className="w-full h-full object-cover" /> : (name || 'P')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-extrabold text-base truncate leading-tight text-white">
                            {name}
                          </h3>
                          <span className="text-xs text-white/80 font-mono font-bold text-emerald-400">!{username}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-bold text-white/80 mb-3">
                        <span>{score.toLocaleString()} PlaceScore</span>
                        <span>{item.avgRating ? item.avgRating.toFixed(1) : '0.0'}</span>
                        {item.location?.city && <span className="ml-auto text-white/60">{item.location.city}</span>}
                      </div>

                      <p className="text-xs text-white/60 line-clamp-2 leading-relaxed mb-4">
                        {item.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/20 flex gap-2">
                      <Link
                        href={profileHref}
                        className="flex-1 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-center text-xs font-bold hover:bg-white/20 transition-all font-mono"
                      >
                        View !Place Profile →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}
