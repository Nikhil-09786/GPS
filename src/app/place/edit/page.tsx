'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function EditPlaceProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [username, setUsername] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('placebook_user');
    if (!raw) {
      router.push('/login');
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed.accountType !== 'establishment') {
        router.push('/profile/edit');
        return;
      }
      setSession(parsed);
      setUsername(parsed.username || '');
      setDescription(parsed.bio || parsed.description || '');
      setImage(parsed.image || '');
    } catch {
      router.push('/login');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!session?.username) {
      setError('Session expired. Please log in again.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/establishments/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentUsername: session.username,
          username,
          description,
          image
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to update place profile');
        setLoading(false);
        return;
      }

      // Update session in localStorage
      const updatedSession = { ...session, ...data.establishment };
      localStorage.setItem('placebook_user', JSON.stringify(updatedSession));

      setSuccess('✓ Place profile updated successfully!');
      setTimeout(() => {
        router.push(`/place/${data.establishment.username}`);
      }, 1000);
    } catch (err) {
      setError('Network error updating place profile');
      setLoading(false);
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#080810] text-white flex items-center justify-center">
        <div className="text-sm text-[#8888aa]">Loading place profile editor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080810] text-[#f0f0ff] font-sans p-6 flex justify-center items-center">
      <div className="w-full max-w-lg bg-[#111120] border border-white/10 rounded-3xl p-8 shadow-2xl">
        
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
          <h1 className="text-xl font-bold">Edit Place Profile</h1>
          <Link
            href={`/place/${session.username}`}
            className="text-xs text-[#8888aa] hover:text-white transition-colors"
          >
            Cancel
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Logo / Photo Preview & Input */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
              {image ? (
                <img src={image} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold">{(session.name || 'P')[0].toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#8888aa] mb-1">Place Logo / Photo URL</label>
              <input
                type="text"
                placeholder="https://example.com/logo.jpg"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-[#00d4aa]"
              />
            </div>
          </div>

          {/* Username Input */}
          <div>
            <label className="block text-xs font-semibold text-[#8888aa] mb-1">Username</label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-[#8888aa] text-sm">@</span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, ''))}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-3 text-sm text-white outline-none focus:border-[#00d4aa]"
              />
            </div>
          </div>

          {/* Description / Bio Input */}
          <div>
            <label className="block text-xs font-semibold text-[#8888aa] mb-1">Description / Bio</label>
            <textarea
              rows={3}
              placeholder="Tell visitors about your place, speciality dishes, timings..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#00d4aa] resize-none"
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-[#ff6b6b]/10 border border-[#ff6b6b]/30 text-[#ff6b6b] text-xs">{error}</div>}
          {success && <div className="p-3 rounded-xl bg-[#00d4aa]/10 border border-[#00d4aa]/30 text-[#00d4aa] text-xs">{success}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#00d4aa] to-[#00b896] text-black font-extrabold text-sm hover:shadow-lg hover:shadow-[#00d4aa]/30 transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Submitting...' : 'Submit / Save Changes'}
          </button>
        </form>

      </div>
    </div>
  );
}
