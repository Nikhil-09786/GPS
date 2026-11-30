'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function GPSPage() {
  const router = useRouter();
  const [activeSector, setActiveSector] = useState<'p' | 'g' | 's'>('p');

  const sectorInfo = {
    p: {
      symbol: '!',
      title: '! — Space (Places)',
      desc: 'Digital identity & PlaceScore™ reputation for real-world places geographically.',
      link: '/placebook',
      btnText: 'Enter Space (!Places) →',
      signupLink: '/signup'
    },
    g: {
      symbol: '&',
      title: '& — Action (Activities)',
      desc: 'Activities, live match scorecards, tournaments, process workflows & ground slots.',
      link: '/gamify',
      btnText: 'Enter Action (&Activities) →',
      signupLink: '/gamify/signup'
    },
    s: {
      symbol: '@',
      title: '@ — Entity (People)',
      desc: 'Individual skill identity, talent portfolios, endorsements & network for people.',
      link: '/skilledinn',
      btnText: 'Enter Entity (@People) →',
      signupLink: '/skilledinn/signup'
    }
  };

  const current = sectorInfo[activeSector];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#000000] text-[#ffffff] p-6 font-sans relative overflow-hidden">
      
      <div className="w-full max-w-4xl bg-[#121212] border border-white/20 rounded-3xl p-8 md:p-12 shadow-2xl backdrop-blur-2xl text-center relative z-10">
        
        <div className="inline-block px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white mb-4">
          ! Places · @ People · &amp; Activity
        </div>

        <h1 className="text-3xl md:text-5xl font-black mb-2 text-white tracking-tight">
          !Space · &amp;Action · @Entity
        </h1>
        <p className="text-white/70 text-sm md:text-base max-w-lg mx-auto mb-8">
          Click any sector or symbol (! for Places, @ for People, &amp; for Activities) to enter directly.
        </p>

        {/* Perfect Circle SVG Container — Pure Black & White Theme */}
        <div className="w-full max-w-[340px] aspect-square mx-auto my-4 relative">
          <svg viewBox="0 0 400 400" className="w-full h-full">
            <circle cx="200" cy="200" r="180" className="fill-none stroke-white/30 stroke-2" />

            {/* G Sector */}
            <path
              id="g"
              onClick={() => {
                setActiveSector('g');
                router.push('/gamify');
              }}
              className={`cursor-pointer transition-colors ${
                activeSector === 'g'
                  ? 'fill-white/80 stroke-white stroke-2'
                  : 'fill-white/20 hover:fill-white/40 stroke-white/30 stroke-2'
              }`}
              d="M200 200 L200 20 A180 180 0 0 1 355.88 290 Z"
            />

            {/* P Sector */}
            <path
              id="p"
              onClick={() => {
                setActiveSector('p');
                router.push('/placebook');
              }}
              className={`cursor-pointer transition-colors ${
                activeSector === 'p'
                  ? 'fill-white/80 stroke-white stroke-2'
                  : 'fill-white/25 hover:fill-white/45 stroke-white/30 stroke-2'
              }`}
              d="M200 200 L355.88 290 A180 180 0 0 1 44.12 290 Z"
            />

            {/* S Sector */}
            <path
              id="s"
              onClick={() => {
                setActiveSector('s');
                router.push('/skilledinn');
              }}
              className={`cursor-pointer transition-colors ${
                activeSector === 's'
                  ? 'fill-white/80 stroke-white stroke-2'
                  : 'fill-white/15 hover:fill-white/35 stroke-white/30 stroke-2'
              }`}
              d="M200 200 L44.12 290 A180 180 0 0 1 200 20 Z"
            />

            {/* & Symbol (Action / Activity) */}
            <text
              x="255"
              y="130"
              onClick={() => {
                setActiveSector('g');
                router.push('/gamify');
              }}
              className="fill-black text-3xl font-black select-none cursor-pointer"
            >
              &amp;
            </text>

            {/* ! Symbol (Space / Places) */}
            <text
              x="200"
              y="305"
              onClick={() => {
                setActiveSector('p');
                router.push('/placebook');
              }}
              className="fill-black text-4xl font-black select-none cursor-pointer"
              textAnchor="middle"
            >
              !
            </text>

            {/* @ Symbol (Entity / People) */}
            <text
              x="145"
              y="130"
              onClick={() => {
                setActiveSector('s');
                router.push('/skilledinn');
              }}
              className="fill-black text-3xl font-black select-none cursor-pointer"
              textAnchor="middle"
            >
              @
            </text>
          </svg>
        </div>

        {/* Selected Sector Info */}
        <div className="space-y-3 max-w-md mx-auto mt-6 p-6 rounded-2xl bg-white/5 border border-white/20">
          <h2 className="text-xl font-bold">{current.title}</h2>
          <p className="text-xs text-white/70 leading-relaxed">{current.desc}</p>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => router.push(current.link)}
              className="px-8 py-3 rounded-full text-sm font-black bg-white text-black hover:bg-white/90 transition-all shadow-lg shadow-white/10"
            >
              {current.btnText}
            </button>
            <Link
              href={current.signupLink}
              className="px-6 py-3 rounded-full bg-white/10 border border-white/20 text-white text-sm font-bold hover:bg-white/20 transition-all"
            >
              Sign Up
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}