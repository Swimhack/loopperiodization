import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { SessionInfo } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function EditorLogin({ onSession }: { onSession: (session: SessionInfo) => void }) {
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
    <main className="flex min-h-[100dvh] flex-col justify-center overflow-x-hidden bg-[#070b12] px-5 py-10 text-white">
      <form
        onSubmit={submit}
        className="mx-auto w-full max-w-sm rounded-2xl border border-white/10 bg-[#101722] p-6 shadow-2xl"
      >
        <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-[#FF1A1A] font-oswald font-bold">LP</div>
        <h1 className="font-oswald text-2xl uppercase">Site editor</h1>
        <p className="mb-6 mt-1 text-sm text-slate-400">Sign in with an approved administrator account.</p>

        <div className="space-y-4">
          <div>
            <Label htmlFor="admin-email">Email</Label>
            <Input
              id="admin-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
              // 16px or larger, so iOS Safari does not zoom the page on focus
              // and leave the form scrolled sideways.
              className="mt-1.5 h-12 border-slate-700 bg-slate-950 text-base"
            />
          </div>
          <div>
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              className="mt-1.5 h-12 border-slate-700 bg-slate-950 text-base"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading} className="mt-6 h-12 w-full bg-[#FF1A1A] text-base hover:bg-red-600">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Sign in
        </Button>
      </form>
    </main>
  );
}
