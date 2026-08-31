import React from 'react';
import type { VoiceStatus } from '@/lib/api-types';

export function ListenBar({ voice }: { voice: VoiceStatus | null }) {
  if (!voice) return null;
  const phone = voice.phone || '';
  return (
    <div className="shrink-0 border-b border-white/10 bg-[#0a1018] px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FF6B6B]">
            {voice.live ? 'Listening · silent' : 'Silent listen line'}
          </p>
          <p className="truncate text-[12px] text-slate-300">
            {phone || 'Number not assigned yet'}
            {voice.live ? ' · on the call, mute, no commands' : ' · call it and it starts listening'}
          </p>
        </div>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${voice.live ? 'bg-emerald-400' : 'bg-slate-600'}`}
          aria-hidden
        />
      </div>
      {voice.last_heard && (
        <p className="mt-1 truncate text-[11px] text-slate-500">Heard: {voice.last_heard}</p>
      )}
    </div>
  );
}
