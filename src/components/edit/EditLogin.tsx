import React, { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import type { SessionInfo } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * Sign-in for the editor.
 *
 * Sized for a phone first: a single column that fills the width under 640px,
 * inputs tall enough to tap and at a font size that does not make iOS zoom the
 * page on focus, and enough vertical room that the on-screen keyboard does not
 * cover the button.
 */
export function EditLogin({ onSession }: { onSession: (session: SessionInfo) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      onSession(await api.signIn(email, password));
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-[#070b12] px-4 py-10 text-white sm:grid sm:place-items-center sm:py-6">
      <form
        onSubmit={submit}
        className="mx-auto w-full max-w-sm rounded-2xl border border-white/10 bg-[#101722] p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FF1A1A] font-oswald font-bold">
            LP
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#FF6B6B]">
            <Sparkles className="h-5 w-5" />
          </span>
        </div>

        <h1 className="font-oswald text-2xl uppercase leading-tight">Edit with AI</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
          Sign in with an approved administrator account to edit LoopPeriodization.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <Label htmlFor="edit-email" className="text-slate-300">
              Email
            </Label>
            <Input
              id="edit-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
              className="mt-1.5 h-12 border-white/15 bg-black/40 text-base"
            />
          </div>
          <div>
            <Label htmlFor="edit-password" className="text-slate-300">
              Password
            </Label>
            <Input
              id="edit-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              className="mt-1.5 h-12 border-white/15 bg-black/40 text-base"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 break-words text-[13px] text-red-400">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="mt-6 h-12 w-full bg-[#FF1A1A] text-base hover:bg-red-600"
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>
    </main>
  );
}
