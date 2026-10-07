'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/8bit/button';
import { authClient } from '@/lib/auth-client';

export function GoogleSignIn() {
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Carregando sessão…</p>;
  }

  if (session) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-sm">
          Olá, <span className="font-medium">{session.user.name}</span>
        </p>
        <Button type="button" onClick={() => void authClient.signOut()}>
          Sair
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError(null);
          void authClient.signIn
            .social({
              provider: 'google',
              callbackURL: '/',
            })
            .then((result) => {
              if (result.error) {
                setError('Não foi possível entrar com o Google.');
                setBusy(false);
              }
            });
        }}
      >
        <img
          src="/google-8bit.svg"
          alt=""
          aria-hidden
          className="size-6 [image-rendering:pixelated]"
        />
        Entrar com Google
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
