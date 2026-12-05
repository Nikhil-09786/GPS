'use client';

import React, { useState, useEffect, use, useRef } from 'react';
import Link from 'next/link';

// Extracts Google Drive File ID from any variant of Google Drive URL
function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;
  const matchFile = url.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  if (matchFile && matchFile[1]) return matchFile[1];

  const matchId = url.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (matchId && matchId[1]) return matchId[1];

  const matchD = url.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (matchD && matchD[1]) return matchD[1];

  return null;
}

// Converts any Google Drive link to a direct public CDN image URL
function formatImageUrl(url: string): string {
  if (!url) return '';
  const driveId = extractGoogleDriveId(url);
  if (driveId) {
    // High-speed direct Google CDN image URL
    return `https://lh3.googleusercontent.com/d/${driveId}`;
  }
  return url;
}

// Client-side canvas image compressor to ensure fast & permanent MongoDB Atlas saving
const compressImage = (file: File, maxWidth = 1600, maxHeight = 1600, quality = 0.82): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(event.target?.result as string);
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export default function EstablishmentProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const resolvedParams = use(params);
  const rawUsername = resolvedParams.username;
  const username = String(rawUsername || '').trim().toLowerCase().replace(/^@+/, '');

  const menuFileInputRef = useRef<HTMLInputElement | null>(null);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);

  const [est, setEst] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('menu');
  const [isSaved, setIsSaved] = useState(false);
  const [saveCount, setSaveCount] = useState(0);
  const [placeScore, setPlaceScore] = useState(100);

  // Session & Modals
  const [session, setSession] = useState<any>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [menuUrlInput, setMenuUrlInput] = useState('');
  const [showUrlInputBlock, setShowUrlInputBlock] = useState(false);
  const [showPhotoUrlBlock, setShowPhotoUrlBlock] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingMenu, setIsSavingMenu] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('placebook_user');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setSession(parsed);
        if (parsed.username && parsed.username.toLowerCase() === username) {
          setIsOwnProfile(true);
        }
      } catch {}
    }
    loadEstablishment();
  }, [username]);

  const loadEstablishment = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/establishments/${encodeURIComponent(username)}`);
      const data = await res.json();
      if (res.ok) {
        const place = data.establishment;
        setEst(place);
        setSaveCount(place.saves || 0);
        setPlaceScore(place.placeScore || 100);

        const raw = localStorage.getItem('placebook_user');
        if (raw) {
          try {
            const userSession = JSON.parse(raw);
            if (userSession?.username) {
              const cleanUser = userSession.username.toLowerCase();
              if ((place.savedBy || []).includes(cleanUser)) {
                setIsSaved(true);
              }
            }
          } catch {}
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!session) {
      setShowAuthModal(true);
      return;
    }

    const nextAction = isSaved ? 'unsave' : 'save';
    const nextSavedState = !isSaved;

    setIsSaved(nextSavedState);
    setSaveCount((prev) => Math.max(0, nextSavedState ? prev + 1 : prev - 1));

    try {
      const res = await fetch(`/api/establishments/${encodeURIComponent(username)}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userUsername: session.username,
          action: nextAction
        })
      });

      const data = await res.json();
      if (res.ok) {
        setIsSaved(data.saved);
        setSaveCount(data.savesCount);
        if (data.placeScore) setPlaceScore(data.placeScore);
      }
    } catch (err) {
      console.error('Error toggling save:', err);
    }
  };

  const handleSaveMenu = async (url: string) => {
    setIsSavingMenu(true);
    const finalUrl = formatImageUrl(url);
    try {
      const res = await fetch('/api/establishments/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentUsername: username,
          menuImage: finalUrl
        })
      });
      const data = await res.json();
      if (res.ok) {
        setEst((prev: any) => ({ ...prev, menuImage: finalUrl }));
      } else {
        alert(data.error || 'Failed to save menu picture.');
      }
    } catch (err) {
      console.error('Error saving menu:', err);
      alert('Network error saving menu picture.');
    } finally {
      setIsSavingMenu(false);
      setShowMenuModal(false);
      setShowUrlInputBlock(false);
      setMenuUrlInput('');
    }
  };

  const handleFileSelectForMenu = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSavingMenu(true);
    try {
      const compressedDataUrl = await compressImage(file);
      await handleSaveMenu(compressedDataUrl);
    } catch (err) {
      console.error('Error processing gallery image:', err);
      alert('Failed to process image from gallery.');
      setIsSavingMenu(false);
    }
  };

  const handleSavePhoto = async (newUrl: string) => {
    const finalUrl = formatImageUrl(newUrl);
    try {
      const res = await fetch('/api/establishments/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentUsername: username,
          image: finalUrl
        })
      });
      const data = await res.json();
      if (res.ok) {
        setEst((prev: any) => ({ ...prev, image: finalUrl }));
        if (session) {
          const updated = { ...session, image: finalUrl };
          localStorage.setItem('placebook_user', JSON.stringify(updated));
        }
      }
    } catch {}
    setShowPhotoModal(false);
    setShowPhotoUrlBlock(false);
  };

  const handleFileSelectForPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedDataUrl = await compressImage(file, 800, 800);
      await handleSavePhoto(compressedDataUrl);
    } catch (err) {
      console.error('Error processing profile photo:', err);
      alert('Failed to process photo from gallery.');
    }
  };

  const handleDeleteMenu = async () => {
    if (!confirm('Are you sure you want to delete the uploaded menu picture?')) return;
    handleSaveMenu('');
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    } finally {
      localStorage.removeItem('placebook_user');
      window.location.href = '/placebook';
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/establishments/${encodeURIComponent(username)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        localStorage.removeItem('placebook_user');
        window.location.href = '/placebook';
      } else {
        alert('Failed to delete account.');
        setIsDeleting(false);
      }
    } catch (err) {
      alert('Error deleting account.');
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center">
        <div className="text-white/60 text-sm animate-pulse">Loading @{username}'s profile...</div>
      </div>
    );
  }

  if (!est) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Establishment not found</h2>
        <p className="text-sm text-white/60 mb-6">@{username} does not exist.</p>
        <Link href="/placebook" className="px-6 py-2.5 rounded-full bg-white text-black font-bold text-sm">
          Back to PlaceBook
        </Link>
      </div>
    );
  }

  const score = placeScore || 100;
  const tier = est.scoreTier?.tier || 'Local Spot';
  const rating = est.avgRating ? Math.max(4.0, est.avgRating).toFixed(1) : '4.0';

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] font-sans pb-20 relative">
      
      {/* Hidden File Inputs for Device Gallery Selection */}
      <input
        type="file"
        ref={menuFileInputRef}
        accept="image/*"
        onChange={handleFileSelectForMenu}
        className="hidden"
      />
      <input
        type="file"
        ref={photoFileInputRef}
        accept="image/*"
        onChange={handleFileSelectForPhoto}
        className="hidden"
      />

      {/* Top Navigation — Pure Black & White */}
      <nav className="sticky top-0 z-50 bg-[#000000]/95 backdrop-blur-xl border-b border-white/20 px-6 py-3.5 flex items-center gap-4">
        <Link href="/placebook" className="p-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm hover:bg-white/20 transition-all">
          ←
        </Link>
        <div className="font-bold text-base flex-1 truncate">@{est.username}</div>
        <button
          onClick={() => setShowSettingsModal(true)}
          className="text-xl text-white/70 hover:text-white px-2 cursor-pointer"
        >
          ⋯
        </button>
      </nav>

      {/* Cover Banner */}
      <div className="relative h-44 md:h-64 bg-[#121212] border-b border-white/20 overflow-hidden">
        {est.coverImage ? (
          <img src={formatImageUrl(est.coverImage)} alt={est.establishmentName} className="w-full h-full object-cover" />
        ) : null}
      </div>

      {/* Main Profile Container */}
      <div className="max-w-3xl mx-auto px-6">
        
        {/* Profile Header Grid */}
        <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-6 -mt-12 relative z-10">
          
          {/* Place Square Logo */}
          <div
            onClick={() => isOwnProfile && setShowPhotoModal(true)}
            className={`relative shrink-0 ${isOwnProfile ? 'cursor-pointer group' : ''}`}
            title={isOwnProfile ? 'Click to change logo/photo' : ''}
          >
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl bg-[#121212] border-2 border-white/30 p-1 shadow-2xl overflow-hidden">
              <div className="w-full h-full rounded-xl bg-[#000000] flex items-center justify-center text-4xl overflow-hidden font-extrabold text-white">
                {est.image ? (
                  <img
                    src={formatImageUrl(est.image)}
                    onError={(e) => {
                      const driveId = extractGoogleDriveId(est.image);
                      if (driveId && e.currentTarget.src !== `https://drive.google.com/uc?export=view&id=${driveId}`) {
                        e.currentTarget.src = `https://drive.google.com/uc?export=view&id=${driveId}`;
                      }
                    }}
                    alt={est.establishmentName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (est.establishmentName || 'P')[0].toUpperCase()
                )}
              </div>
            </div>
            {isOwnProfile && (
              <div className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs font-bold text-white transition-opacity">
                Change Photo
              </div>
            )}
          </div>

          {/* Right Info Section */}
          <div className="flex-1 text-center md:text-left space-y-4 pt-4 md:pt-14">
            
            {/* Username & Action Buttons */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <h1 className="text-xl font-bold text-white">@{est.username}</h1>

              <button
                onClick={() => setShowSettingsModal(true)}
                className="p-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs hover:bg-white/20 cursor-pointer"
              >
                ⋯
              </button>

              <div className="flex flex-wrap gap-2">
                {isOwnProfile ? (
                  <Link
                    href="/place/edit"
                    className="px-6 py-2 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-white/90 transition-all text-center"
                  >
                    Edit profile
                  </Link>
                ) : (
                  <button
                    onClick={handleSaveToggle}
                    className={`px-6 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSaved
                        ? 'bg-white/10 border border-white/30 text-white'
                        : 'bg-white text-black hover:bg-white/90'
                    }`}
                  >
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                )}

                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(est.location?.address || est.establishmentName)}`}
                  target="_blank"
                  className="px-5 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20 transition-all"
                >
                  Directions
                </a>
              </div>
            </div>

            {/* Stats Row: PlaceScore | Saves | Rating */}
            <div className="flex justify-center md:justify-start gap-8 py-1">
              <div className="text-center md:text-left">
                <span className="block text-xl font-extrabold text-white">{score.toLocaleString()}</span>
                <span className="text-xs text-white/60 font-medium">PlaceScore</span>
              </div>
              <div className="text-center md:text-left">
                <span className="block text-xl font-extrabold text-white">{saveCount.toLocaleString()}</span>
                <span className="text-xs text-white/60 font-medium">Saves</span>
              </div>
              <div className="text-center md:text-left">
                <span className="block text-xl font-extrabold text-white">{rating}</span>
                <span className="text-xs text-white/60 font-medium">Rating</span>
              </div>
            </div>

            {/* Bio Block */}
            <div className="space-y-1 text-sm leading-relaxed">
              <div className="font-bold text-base text-white">{est.establishmentName}</div>
              {est.description && <p className="text-white/80">{est.description}</p>}
              <div className="flex flex-wrap justify-center md:justify-start gap-3 text-xs text-white/60 pt-1">
                {est.phone && <span>{est.phone}</span>}
                {est.website && (
                  <span>
                    <a href={est.website.startsWith('http') ? est.website : `https://${est.website}`} target="_blank" className="text-white underline">
                      {est.website.replace(/^https?:\/\//, '')}
                    </a>
                  </span>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Place Information Card */}
        <div className="bg-[#121212] border border-white/20 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-white/60 uppercase tracking-wider">Place Information</h3>
            <span className="px-3 py-0.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-white/80">
              {tier}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {est.location?.address && (
              <div>
                <div className="text-xs text-white/60 font-medium">Address</div>
                <div className="font-semibold text-white">{est.location.address}, {est.location.city}</div>
              </div>
            )}

            {est.phone && (
              <div>
                <div className="text-xs text-white/60 font-medium">Phone</div>
                <div className="font-semibold text-white">{est.phone}</div>
              </div>
            )}

            {est.category && (
              <div>
                <div className="text-xs text-white/60 font-medium">Category</div>
                <div className="font-semibold text-white capitalize">{est.category}</div>
              </div>
            )}

            {est.priceRange && (
              <div>
                <div className="text-xs text-white/60 font-medium">Price Range</div>
                <div className="font-semibold text-white">{est.priceRange}</div>
              </div>
            )}
          </div>
        </div>

        {/* Tabs: Gallery | Reviews | Menu | About */}
        <div className="sticky top-[57px] z-40 bg-[#000000] border-b border-white/20 flex mb-6">
          {[
            { id: 'gallery', label: 'Gallery' },
            { id: 'reviews', label: 'Reviews' },
            { id: 'menu', label: 'Menu' },
            { id: 'about', label: 'About' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3.5 text-xs font-bold border-b-2 transition-all ${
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
        <div className="pt-2">
          {activeTab === 'menu' ? (
            <div className="space-y-6">
              {/* Menu Container */}
              {est.menuImage ? (
                /* Menu Image Available */
                <div className="bg-[#121212] border border-white/20 rounded-3xl p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      📜 Official Menu Card
                    </h3>

                    {/* Owner Options: Replace / Delete Menu */}
                    {isOwnProfile && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowMenuModal(true)}
                          className="px-4 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold hover:bg-white/20 transition-all cursor-pointer"
                        >
                          Replace Menu
                        </button>
                        <button
                          onClick={handleDeleteMenu}
                          className="px-4 py-1.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-bold hover:bg-red-500/30 transition-all cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black/60 flex items-center justify-center p-2">
                    <img
                      src={formatImageUrl(est.menuImage)}
                      onError={(e) => {
                        const driveId = extractGoogleDriveId(est.menuImage);
                        if (driveId && e.currentTarget.src !== `https://drive.google.com/uc?export=view&id=${driveId}`) {
                          e.currentTarget.src = `https://drive.google.com/uc?export=view&id=${driveId}`;
                        }
                      }}
                      alt="Establishment Menu"
                      className="w-full max-h-[800px] object-contain rounded-2xl shadow-xl"
                    />
                  </div>
                </div>
              ) : (
                /* Menu Image NOT Uploaded */
                <div className="text-center py-16 px-4 bg-[#121212] border border-white/20 rounded-3xl shadow-2xl space-y-4">
                  <h3 className="text-lg font-black text-white">No Menu Yet</h3>
                  <p className="text-xs text-white/60 max-w-sm mx-auto">
                    Information added by the establishment will appear here.
                  </p>

                  {/* Owner Option: "+ Upload Menu" Button */}
                  {isOwnProfile ? (
                    <div className="pt-2">
                      <button
                        onClick={() => setShowMenuModal(true)}
                        className="px-6 py-3 rounded-full bg-white text-black font-extrabold text-xs hover:bg-white/90 transition-all cursor-pointer shadow-lg shadow-white/10"
                      >
                        + Upload Menu
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 text-white/60 bg-[#121212] border border-white/20 rounded-2xl">
              <h3 className="text-base font-bold text-white/80 capitalize">No {activeTab} yet</h3>
              <p className="text-xs mt-1">Information added by the establishment will appear here.</p>
            </div>
          )}
        </div>

      </div>

      {/* ---------------------------------------------------- */}
      {/* Menu Upload Modal (Gallery + Google Drive / Image URL) */}
      {/* ---------------------------------------------------- */}
      {showMenuModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-white/20 rounded-2xl overflow-hidden shadow-2xl text-center">
            <div className="p-6 border-b border-white/20 font-bold text-base text-white">
              {est.menuImage ? 'Replace Menu Image' : 'Upload Menu Image'}
            </div>

            {!showUrlInputBlock ? (
              <div className="divide-y divide-white/20">
                {/* FIRST OPTION: Upload Photo from Gallery */}
                <button
                  onClick={() => menuFileInputRef.current?.click()}
                  disabled={isSavingMenu}
                  className="w-full py-4 text-xs font-black text-white hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSavingMenu ? 'Compressing & Saving...' : '📁 Upload Photo from Gallery'}
                </button>

                {/* SECOND OPTION: Google Drive or Image URL */}
                <button
                  onClick={() => setShowUrlInputBlock(true)}
                  disabled={isSavingMenu}
                  className="w-full py-4 text-xs font-bold text-white/80 hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  ☁️ Google Drive Link / Image URL
                </button>

                <button
                  onClick={() => setShowMenuModal(false)}
                  className="w-full py-4 text-xs font-bold text-white/60 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <input
                  type="text"
                  placeholder="Paste Google Drive link or image URL..."
                  value={menuUrlInput}
                  onChange={(e) => setMenuUrlInput(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-white"
                />
                <p className="text-[11px] text-white/60 text-left leading-relaxed">
                  💡 <strong>Google Drive Tip:</strong> Ensure sharing permission is set to <em>"Anyone with the link can view"</em> in Google Drive so all visitors can view the photo!
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleSaveMenu(menuUrlInput)}
                    disabled={isSavingMenu || !menuUrlInput.trim()}
                    className="flex-1 py-3 rounded-xl bg-white text-black text-xs font-black hover:bg-white/90 disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingMenu ? 'Saving...' : 'Save Link'}
                  </button>
                  <button
                    onClick={() => setShowUrlInputBlock(false)}
                    className="flex-1 py-3 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/20 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Change Logo / Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-white/20 rounded-2xl overflow-hidden shadow-2xl text-center">
            <div className="p-6 border-b border-white/20 font-bold text-base text-white">
              Change Logo / Photo
            </div>

            {!showPhotoUrlBlock ? (
              <div className="divide-y divide-white/20">
                <button
                  onClick={() => photoFileInputRef.current?.click()}
                  className="w-full py-4 text-xs font-black text-white hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  📁 Upload Photo from Gallery
                </button>

                <button
                  onClick={() => setShowPhotoUrlBlock(true)}
                  className="w-full py-4 text-xs font-bold text-white/80 hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  ☁️ Google Drive Link / Image URL
                </button>

                <button
                  onClick={() => handleSavePhoto('')}
                  className="w-full py-4 text-xs font-bold text-red-400 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Remove Current Photo
                </button>

                <button
                  onClick={() => setShowPhotoModal(false)}
                  className="w-full py-4 text-xs font-bold text-white/60 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <input
                  type="text"
                  placeholder="Paste Google Drive link or image URL..."
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-white"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSavePhoto(photoUrlInput)}
                    className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-extrabold cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setShowPhotoUrlBlock(false)}
                    className="flex-1 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Account Options Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-white/20 rounded-2xl overflow-hidden shadow-2xl text-center">
            <div className="p-6 border-b border-white/20 font-bold text-base text-white">
              Options
            </div>

            <div className="divide-y divide-white/20">
              {isOwnProfile ? (
                <>
                  <button
                    onClick={handleLogout}
                    className="w-full py-4 text-xs font-bold text-red-400 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Log Out
                  </button>
                  <button
                    onClick={() => {
                      setShowSettingsModal(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="w-full py-4 text-xs font-bold text-red-500 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Delete my account
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      alert(`Report submitted for @${username}`);
                      setShowSettingsModal(false);
                    }}
                    className="w-full py-4 text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Report Place
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      alert('Place URL copied to clipboard!');
                      setShowSettingsModal(false);
                    }}
                    className="w-full py-4 text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Share Place URL
                  </button>
                </>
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

      {/* Account Deletion Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-red-500/40 rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <div className="text-xl font-extrabold text-red-500">Delete Account?</div>
            <p className="text-xs text-white/70 leading-relaxed">
              Are you sure you want to permanently delete your place account (@{username})? All your profile information and activity will be permanently erased.
            </p>

            <div className="pt-2 flex flex-col gap-2.5">
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="w-full py-3 rounded-xl bg-red-600 text-white font-extrabold text-xs hover:bg-red-700 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Permanently Delete Account'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="w-full py-3 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20 transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Prompt Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#121212] border border-white/20 rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <div className="text-xl font-bold text-white">Log in to save places</div>
            <p className="text-xs text-white/60">
              Join PlaceBook to save your favorite establishments and track campus spots.
            </p>

            <div className="pt-2 flex flex-col gap-2.5">
              <Link
                href="/login"
                className="w-full py-3 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-white/90"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="w-full py-3 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20"
              >
                Create Account
              </Link>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-xs text-white/60 hover:text-white pt-1 cursor-pointer"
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
