'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function PlaceBookLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      const sessionData = {
        accountType: data.accountType,
        username: data.username,
        name: data.user?.name || data.establishment?.establishmentName || data.username,
        image: data.user?.image || data.establishment?.image || '',
        bio: data.user?.bio || data.establishment?.description || '',
        module: 'placebook'
      };
      localStorage.setItem('placebook_user', JSON.stringify(sessionData));

      router.push('/placebook');
    } catch (err: any) {
      setError('Network error. Make sure server is running.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md">
        
        {/* Top Header Logo */}
        <div className="text-center mb-6">
          <Link href="/placebook" className="inline-block">
            <div className="text-3xl font-black text-white tracking-tight">
              GPS · PlaceBook 📍
            </div>
          </Link>
          <p className="text-xs text-white/60 mt-1">Log in to view places, saved spots &amp; community reviews</p>
        </div>

        {/* Login Form Box — Monochromatic Theme */}
        <div className="bg-[#121212] border border-white/20 rounded-3xl p-8 backdrop-blur-2xl shadow-2xl space-y-4">
          <h1 className="text-2xl font-black text-white text-center">Welcome Back</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-white mb-1">Username or Email</label>
              <input
                type="text"
                required
                placeholder="Username or email address"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-white transition-all"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 text-xs text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-white text-black font-black text-base hover:bg-white/90 transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-white/10"
            >
              {loading ? 'Logging in...' : 'Log In to PlaceBook 📍'}
            </button>
          </form>

          <div className="text-center pt-4 border-t border-white/20 text-xs text-white/60">
            Don't have a PlaceBook account?{' '}
            <Link href="/signup" className="text-white font-bold hover:underline">
              Create Account
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
