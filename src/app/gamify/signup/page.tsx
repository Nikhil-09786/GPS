'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function GamifySignupPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    favoriteSport: 'Cricket',
    bio: ''
  });

  const [usernameMsg, setUsernameMsg] = useState<{ text: string; success?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleUsernameChange = async (val: string) => {
    const clean = val.trim().toLowerCase().replace(/^@+/, '');
    setForm((prev) => ({ ...prev, username: clean }));
    setUsernameMsg(null);

    if (clean.length < 3) {
      setUsernameMsg({ text: 'Username must be at least 3 characters', success: false });
      return;
    }

    try {
      const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data.available === true) {
        setUsernameMsg({ text: `✓ @${clean} is available`, success: true });
      } else if (data.available === false && data.taken === true) {
        setUsernameMsg({ text: `✗ @${clean} is already taken`, success: false });
      } else {
        setUsernameMsg(null);
      }
    } catch {
      setUsernameMsg(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (usernameMsg && !usernameMsg.success) {
      setError(usernameMsg.text);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          occupation: `Sports Player (${form.favoriteSport})`,
          registeredModule: 'gamify'
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed');
        setLoading(false);
        return;
      }

      // Save session STRICTLY to gamify_user ONLY
      const sessionData = {
        accountType: 'user',
        username: data.user.username,
        name: data.user.name,
        image: data.user.image || '',
        bio: data.user.bio || '',
        module: 'gamify'
      };
      localStorage.setItem('gamify_user', JSON.stringify(sessionData));

      setSuccess('🎮 Gamify player account created! Entering Gamify...');
      setTimeout(() => {
        router.push('/gamify');
      }, 1000);
    } catch (err: any) {
      setError('Network error. Make sure server is running.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md">
        
        <div className="text-center mb-6">
          <Link href="/gamify" className="inline-block">
            <div className="text-3xl font-black text-white tracking-tight">
              GPS · Gamify 🎮
            </div>
          </Link>
          <p className="text-xs text-white/60 mt-1">Create your official sports &amp; activity player account</p>
        </div>

        <div className="bg-[#121212] border border-white/20 rounded-3xl p-8 backdrop-blur-2xl shadow-2xl space-y-4">
          <h1 className="text-2xl font-black text-white text-center">Join Gamify</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-white mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Username *</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-white/60 text-sm">@</span>
                <input
                  type="text"
                  required
                  placeholder="rahul_striker"
                  value={form.username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl pl-8 pr-4 py-3 text-sm text-white outline-none focus:border-white transition-all"
                />
              </div>
              {usernameMsg && (
                <p className={`text-xs mt-1 font-semibold ${usernameMsg.success ? 'text-white' : 'text-red-400'}`}>
                  {usernameMsg.text}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="player@gamify.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Primary Sport / Activity</label>
              <select
                value={form.favoriteSport}
                onChange={(e) => setForm({ ...form, favoriteSport: e.target.value })}
                className="w-full bg-[#121212] border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white"
              >
                <option value="Cricket">Cricket 🏏</option>
                <option value="Football">Football ⚽</option>
                <option value="Badminton">Badminton 🏸</option>
                <option value="Basketball">Basketball 🏀</option>
                <option value="Esports">Esports 🎮</option>
                <option value="Volleyball">Volleyball 🏐</option>
                <option value="Table Tennis">Table Tennis 🏓</option>
                <option value="Athletics">Athletics 🏃</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Player Bio / Achievements</label>
              <textarea
                rows={2}
                placeholder="Hostel captain, top batsman, tournament organizer..."
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-white resize-none"
              />
            </div>

            {error && <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 text-xs">{error}</div>}
            {success && <div className="p-3 rounded-xl bg-white/20 border border-white/40 text-white text-xs font-bold">{success}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-white text-black font-black text-base hover:bg-white/90 transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-white/10"
            >
              {loading ? 'Creating Gamify Account...' : 'Create Gamify Account 🎮'}
            </button>
          </form>

          <div className="text-center pt-4 border-t border-white/20 text-xs text-white/60">
            Already registered on Gamify?{' '}
            <Link href="/gamify/login" className="text-white font-bold hover:underline">
              Log In
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
