import { buildTeamSharePath, type TeamShareDraft } from "@/features/share/team-link";

type ShareToast = {
  success: (message: string) => void;
  error: (message: string) => void;
};

/**
 * Copia a URL compartilhável de um time para a área de transferência (com fallback para Web Share).
 */
export async function copyTeamShareLink(
  draft: TeamShareDraft,
  toast: ShareToast,
): Promise<boolean> {
  if (draft.pokemonIds.length === 0) {
    toast.error("Adicione pelo menos 1 Pokémon para compartilhar o time.");
    return false;
  }

  const path = buildTeamSharePath(draft);
  const url = `${window.location.origin}${path}`;
  const cleanName = draft.name?.trim();

  try {
    await navigator.clipboard.writeText(url);
    toast.success(
      cleanName
        ? `Link do time "${cleanName}" copiado!`
        : "Link do time copiado!",
    );
    return true;
  } catch {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: cleanName ? `${cleanName} · PokeSAD` : "Time Pokémon · PokeSAD",
          url,
        });
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return false;
        }
      }
    }
    toast.error("Não foi possível copiar o link do time.");
    return false;
  }
}
