'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';

export default function GamifyPlayerProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const resolvedParams = use(params);
  const rawUsername = resolvedParams.username;
  const username = String(rawUsername || '').trim().toLowerCase().replace(/^@+/, '');

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('matches');

  // Session & Modals
  const [session, setSession] = useState<any>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('gamify_user');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setSession(parsed);
        if (parsed.username && parsed.username.toLowerCase() === username) {
          setIsOwnProfile(true);
        }
      } catch {}
    }
    loadUser();
  }, [username]);

  const loadUser = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(username)}`);
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    } finally {
      localStorage.removeItem('gamify_user');
      window.location.href = '/gamify';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center">
        <div className="text-white/60 text-sm animate-pulse">Loading Gamify player @{username}...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Player not found</h2>
        <p className="text-sm text-white/60 mb-6">@{username} does not exist on Gamify.</p>
        <Link href="/gamify" className="px-6 py-2.5 rounded-full bg-white text-black font-bold text-sm">
          Back to Gamify
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] font-sans pb-20 relative">
      
      {/* Top Bar — Gamify Header */}
      <nav className="sticky top-0 z-50 bg-[#000000]/95 backdrop-blur-xl border-b border-white/20 px-6 py-3.5 flex items-center gap-4">
        <Link href="/gamify" className="p-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition-all">
          ←
        </Link>
        <div className="font-black text-base flex-1">Gamify Player · @{user.username}</div>
        <button
          onClick={() => setShowSettingsModal(true)}
          className="text-xl text-white/70 hover:text-white px-2 cursor-pointer"
        >
          ⋯
        </button>
      </nav>

      {/* Gamify Distinct Player Card Header */}
      <div className="max-w-3xl mx-auto px-6 pt-8">
        
        <div className="bg-[#121212] border border-white/20 rounded-3xl p-8 shadow-2xl mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            
            {/* Player Avatar */}
            <div className="w-28 h-28 rounded-full bg-white/10 border-2 border-white/30 flex items-center justify-center text-4xl font-black text-white shrink-0 overflow-hidden">
              {user.image ? (
                <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                (user.name || 'P')[0].toUpperCase()
              )}
            </div>

            {/* Player Details */}
            <div className="flex-1 text-center md:text-left space-y-3">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <h1 className="text-2xl font-black text-white">{user.name}</h1>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white">
                  🎮 {user.occupation || 'Sports Player'}
                </span>
              </div>
              <p className="text-xs text-white/60">@{user.username}</p>
              {user.bio && <p className="text-sm text-white/80 leading-relaxed">{user.bio}</p>}

              {/* Gamify Distinct Player Stats Row */}
              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/20 text-center">
                <div className="bg-black/60 border border-white/20 rounded-xl p-3">
                  <span className="block text-lg font-black text-white">14</span>
                  <span className="text-[11px] text-white/60 font-semibold uppercase">Matches</span>
                </div>
                <div className="bg-black/60 border border-white/20 rounded-xl p-3">
                  <span className="block text-lg font-black text-white">78%</span>
                  <span className="text-[11px] text-white/60 font-semibold uppercase">Win Rate</span>
                </div>
                <div className="bg-black/60 border border-white/20 rounded-xl p-3">
                  <span className="block text-lg font-black text-white">3</span>
                  <span className="text-[11px] text-white/60 font-semibold uppercase">Trophies</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Gamify Specific Tabs */}
        <div className="border-b border-white/20 flex mb-6">
          {[
            { id: 'matches', label: 'Match History' },
            { id: 'fixtures', label: 'Upcoming Fixtures' },
            { id: 'trophies', label: 'Achievements' },
            { id: 'squad', label: 'Team Squad' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3.5 text-xs font-black border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-white text-white'
                  : 'border-transparent text-white/50 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="text-center py-16 text-white/60 bg-[#121212] border border-white/20 rounded-2xl">
          <h3 className="text-base font-bold text-white/80 capitalize">No {activeTab} recorded</h3>
          <p className="text-xs mt-1">Live match scores and stats logged by tournament organizers will appear here.</p>
        </div>

      </div>

      {/* Account Options Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-white/20 rounded-2xl overflow-hidden shadow-2xl text-center">
            <div className="p-6 border-b border-white/20 font-bold text-base text-white">
              Gamify Options
            </div>

            <div className="divide-y divide-white/20">
              {isOwnProfile ? (
                <button
                  onClick={handleLogout}
                  className="w-full py-4 text-xs font-bold text-red-400 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Log Out from Gamify
                </button>
              ) : (
                <button
                  onClick={() => {
                    alert(`Report submitted for player @${username}`);
                    setShowSettingsModal(false);
                  }}
                  className="w-full py-4 text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Report Player
                </button>
              )}

              <button
                onClick={() => setShowSettingsModal(false)}
                className="w-full py-4 text-xs font-bold text-white/60 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
