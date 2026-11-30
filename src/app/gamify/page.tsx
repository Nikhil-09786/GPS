'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function GamifyFeedPage() {
  const [results, setResults] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    const rawGamify = localStorage.getItem('gamify_user');
    if (rawGamify) {
      try {
        setSession(JSON.parse(rawGamify));
      } catch {}
    }
    loadFeed();
  }, []);

  const loadFeed = async (query = '') => {
    setLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const url = query ? `/api/search?module=gamify&q=${encodeURIComponent(query)}` : '/api/search?module=gamify';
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

  const ownProfileHref = session ? `/gamify/profile/${session.username}` : '/gamify/login';

  const matches = [
    {
      id: 'm1',
      title: 'Inter-Hostel Cricket Championship 2026',
      place: 'Basketball Court & Ground',
      teams: 'BH6 Strikers vs BH3 Warriors',
      score: 'BH6 142/4 (15.0 ov) · BH3 98/7 (12.2 ov)',
      status: 'Live · 2nd Innings',
      sport: 'Cricket'
    },
    {
      id: 'm2',
      title: 'NIT Silchar Open Football Cup',
      place: 'Main Sports Complex',
      teams: 'CSE United vs ECE Tigers',
      score: 'CSE 2 - 1 ECE',
      status: 'Full Time',
      sport: 'Football'
    }
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] font-sans pb-20">
      
      {/* Top Navbar — Absolute Black & White */}
      <header className="sticky top-0 z-50 bg-[#000000]/95 backdrop-blur-xl border-b border-white/20 px-6 py-4 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-black text-white tracking-tight">
          GPS · <span className="text-blue-400 font-mono">&amp;</span>Action
        </Link>

        <div className="relative flex-1 max-w-xl">
          <input
            type="search"
            placeholder="Search &amp;matches, &amp;tournaments, @players, ground slots..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadFeed(e.target.value);
            }}
            className="w-full bg-white/10 border border-white/20 rounded-full px-5 py-2.5 text-sm text-white outline-none focus:border-white transition-all"
          />
        </div>

        {/* Dynamic Logged In / Logged Out Navbar State */}
        <div className="flex items-center gap-3">
          {session ? (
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
            <>
              <Link
                href="/gamify/login"
                className="px-5 py-2 rounded-full bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20 transition-all"
              >
                Log In
              </Link>
              <Link
                href="/gamify/signup"
                className="px-5 py-2 rounded-full bg-white text-black font-extrabold text-xs hover:bg-white/90 transition-all shadow-md shadow-white/10"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 mt-8">
        
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-[#121212] border border-white/20 p-8 md:p-12 mb-10 shadow-2xl">
          <div className="relative z-10 max-w-xl">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold mb-4 font-mono">
              <span className="text-blue-400 font-black">&amp;</span> Action Module (Activities &amp; Processes)
            </span>
            <h1 className="text-3xl md:text-5xl font-black leading-tight mb-3 text-white">
              Activities &amp; Live Scorecards
            </h1>
            <p className="text-white/70 text-sm md:text-base leading-relaxed mb-6">
              Track live match scores, sports tournaments, ground slot availability, and campus leaderboards.
            </p>
            <div className="flex gap-3">
              <Link
                href={session ? ownProfileHref : '/gamify/signup'}
                className="px-6 py-3 rounded-full bg-white text-black font-extrabold text-sm hover:bg-white/90 transition-all shadow-lg shadow-white/10"
              >
                {session ? 'My Profile →' : 'Join Gamify →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Gamify Registered Players Feed */}
        <h2 className="text-xl font-extrabold mb-6 flex items-center gap-2 text-white">
          Gamify Players ({results.length})
        </h2>

        {loading && results.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-xs text-white/40">
                Loading players...
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-12 px-4 border border-dashed border-white/20 rounded-2xl mb-10">
            <h3 className="text-base font-bold text-white/80">No Gamify players registered yet</h3>
            <p className="text-xs text-white/60 mt-1">Create an account on Gamify to appear on this feed!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
            {results.map((p) => (
              <div key={p._id} className="bg-[#121212] border border-white/20 rounded-2xl p-6 hover:border-white/50 transition-all flex flex-col justify-between shadow-xl">
                <div>
                  <div className="flex items-center gap-4 mb-3">
                    <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-lg font-bold text-white shrink-0 overflow-hidden">
                      {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : p.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-base text-white truncate">{p.name}</h3>
                      <span className="text-xs text-white/60">@{p.username}</span>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-white/80 mb-2">{p.occupation || 'Gamify Player'}</div>
                  {p.bio && <p className="text-xs text-white/60 line-clamp-2 mb-3">{p.bio}</p>}
                </div>

                <div className="pt-3 border-t border-white/20">
                  <Link
                    href={`/gamify/profile/${p.username}`}
                    className="block w-full py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-center text-xs font-bold hover:bg-white/20 transition-all"
                  >
                    View Gamify Player Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Matches Title */}
        <h2 className="text-xl font-extrabold mb-6 flex items-center gap-2 text-white font-mono">
          <span className="text-blue-400 font-black">&amp;</span> Live Activities &amp; Matches
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.map((m) => (
            <div key={m.id} className="bg-[#121212] border border-white/20 rounded-2xl p-6 hover:border-white/50 transition-all space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold font-mono">
                  &amp; {m.sport}
                </span>
                <span className="text-xs text-white/80 font-bold">{m.status}</span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-white">&amp; {m.title}</h3>
                <p className="text-xs text-white/60 mt-0.5">Venue: <span className="text-emerald-400 font-mono font-bold">!{m.place}</span></p>
              </div>

              <div className="bg-black/60 border border-white/20 rounded-xl p-4 space-y-1">
                <div className="font-bold text-sm text-white">{m.teams}</div>
                <div className="text-xs font-extrabold text-white">{m.score}</div>
              </div>
            </div>
          ))}
        </div>

      </main>
    </div>
  );
}
