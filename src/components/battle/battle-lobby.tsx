"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "@/components/accessible-image";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { Button } from "@/components/ui/8bit/button";
import { useToast } from "@/components/ui/retro-toast";
import {
  heartbeatAction,
  respondChallengeAction,
  sendChallengeAction,
  startSoloBattleAction,
} from "@/actions/battle/actions";
import type { OnlineTrainer, StoredChallenge } from "@/features/battle/store";
import { noticeForOutgoing, type OutgoingSeen } from "@/features/battle/lobby-sync";
import { TRAINERS, getTrainer, type TrainerId } from "@/features/trainers/trainers";
import type { Pokemon } from "@/features/pokemon/pool";
import { getPokemonById } from "@/features/pokemon/pool";
import { playRetroSelectSound, playRetroHopSound } from "@/features/audio/sound-effects";

export type BattleLobbyProps = {
  myTeam: Pokemon[];
  myTrainerId: string;
  onStartMatch: (matchId: string) => void;
  onBackToArena: () => void;
};

const BOT_ROSTER: { id: TrainerId; name: string; title: string; quote: string }[] = [
  { id: "red-gen3", name: "Red", title: "Campeão Lendário", quote: "..." },
  { id: "blue-gen3", name: "Blue", title: "Rival Implacável", quote: "Cheire você mais tarde!" },
  { id: "cynthia-gen4", name: "Cynthia", title: "Mestre de Sinnoh", quote: "Mostre-me a força do seu elo!" },
  { id: "leon", name: "Leon", title: "Campeão Imbatível", quote: "Vamos incendiar este estádio!" },
];

export function BattleLobby({
  myTeam,
  myTrainerId,
  onStartMatch,
  onBackToArena,
}: BattleLobbyProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [onlineTrainers, setOnlineTrainers] = useState<OnlineTrainer[]>([]);
  const [incomingChallenge, setIncomingChallenge] = useState<StoredChallenge | null>(null);
  const [sentToUserId, setSentToUserId] = useState<string | null>(null);

  const currentTrainer = getTrainer(myTrainerId as TrainerId) || TRAINERS[0];
  const myPokemonIds = myTeam.map((p) => p.id);
  const pokemonKey = myPokemonIds.join(",");
  const seenOutgoingRef = useRef<OutgoingSeen>({
    enteredMatchId: null,
    declinedId: null,
    hadOutgoing: false,
  });

  // Heartbeat & Sync Loop
  useEffect(() => {
    let isMounted = true;
    const pokemonIds = pokemonKey ? pokemonKey.split(",").map((id) => Number(id)) : [];

    async function sync() {
      try {
        const res = await heartbeatAction({
          trainerId: currentTrainer.id,
          trainerName: currentTrainer.name,
          pokemonIds,
          status: "looking",
        });

        if (!isMounted || !res.ok) return;

        setOnlineTrainers(res.onlineTrainers);
        setIncomingChallenge(res.pendingIncoming);

        const notice = noticeForOutgoing(
          res.outgoing
            ? { id: res.outgoing.id, status: res.outgoing.status, matchId: res.outgoing.matchId }
            : null,
          seenOutgoingRef.current,
        );
        seenOutgoingRef.current = notice.seen;

        if (notice.notice === "enter" && notice.matchId) {
          playRetroSelectSound();
          toast.success("Desafio aceito! Entrando na arena...");
          onStartMatch(notice.matchId);
          return;
        }

        if (notice.notice === "declined") {
          toast.info("O adversário recusou o desafio.");
          setSentToUserId(null);
          return;
        }

        if (notice.clearSent) setSentToUserId(null);
      } catch {
        // silencioso no polling
      }
    }

    void sync();
    const interval = setInterval(sync, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [currentTrainer.id, currentTrainer.name, onStartMatch, pokemonKey, toast]);

  function handleSendChallenge(targetTrainer: OnlineTrainer) {
    if (myTeam.length === 0) {
      toast.error("Monte ao menos 1 Pokémon no time para batalhar!");
      return;
    }

    playRetroSelectSound();
    setSentToUserId(targetTrainer.userId);

    startTransition(async () => {
      const res = await sendChallengeAction({
        targetUserId: targetTrainer.userId,
        trainerId: currentTrainer.id,
        trainerName: currentTrainer.name,
        pokemonIds: myPokemonIds,
      });

      if (res.ok) {
        toast.info(`Desafio enviado para ${targetTrainer.trainerName}! Aguardando resposta...`);
      } else {
        toast.error(res.error);
        setSentToUserId(null);
      }
    });
  }

  function handleRespond(accept: boolean) {
    if (!incomingChallenge) return;
    playRetroSelectSound();

    startTransition(async () => {
      const res = await respondChallengeAction({
        challengeId: incomingChallenge.id,
        accept,
        trainerId: currentTrainer.id,
        trainerName: currentTrainer.name,
        pokemonIds: myPokemonIds,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (res.accepted && res.matchId) {
        toast.success("Batalha iniciada!");
        onStartMatch(res.matchId);
      } else if (!accept) {
        toast.info("Desafio recusado.");
        setIncomingChallenge(null);
      }
    });
  }

  function handleStartSolo(botId: TrainerId) {
    if (myTeam.length === 0) {
      toast.error("Monte ao menos 1 Pokémon no time para batalhar!");
      return;
    }

    playRetroHopSound();

    startTransition(async () => {
      const res = await startSoloBattleAction({
        botTrainerId: botId,
        playerTrainerId: currentTrainer.id,
        playerTrainerName: currentTrainer.name,
        playerPokemonIds: myPokemonIds,
      });

      if (res.ok && res.matchId) {
        onStartMatch(res.matchId);
      } else {
        toast.error(res.ok ? "Erro ao iniciar batalha solo." : res.error);
      }
    });
  }

  const waitingFor = onlineTrainers.find((trainer) => trainer.userId === sentToUserId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-2 sm:p-4">
      <V3Panel
        tone="night"
        headerTitle="Saguão"
        headerTone="gold"
        headerRight={
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.08em] text-v3-ink uppercase">
            {onlineTrainers.length} na sala
          </span>
        }
      >
        <div className="flex flex-col gap-4 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="size-16 shrink-0 border-4 border-v3-ink bg-v3-night p-1">
              <Image
                src={`/trainers/${currentTrainer.id}.png`}
                alt=""
                width={64}
                height={64}
                className="pixelated size-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="v3-font-pixel truncate text-[1rem] font-bold text-v3-cream">
                {currentTrainer.name}
              </p>
              <p className="v3-caption text-v3-gold">{currentTrainer.title}</p>
              <p className="v3-caption mt-1 text-v3-cream">
                {myTeam.length === 0
                  ? "Monte pelo menos 1 Pokémon na arena para duelar."
                  : `${myTeam.length} de 6 prontos`}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {myTeam.map((poke) => (
                  <span key={poke.id} title={poke.name} className="size-8 border-2 border-v3-ink bg-v3-night p-0.5">
                    <Image
                      src={poke.sprite}
                      alt={poke.name}
                      width={28}
                      height={28}
                      className="pixelated size-full object-contain"
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
          <Button type="button" v3Tone="cream" className="min-h-11 shrink-0" onClick={onBackToArena}>
            Voltar à arena
          </Button>
        </div>
      </V3Panel>

      {waitingFor && (
        <p className="v3-caption border-4 border-v3-ink bg-v3-night px-3 py-2 text-v3-gold" role="status">
          Desafio enviado para {waitingFor.trainerName}. A sala espera a resposta.
        </p>
      )}

      {incomingChallenge && (
        <div className="border-4 border-v3-ink bg-v3-gold p-3 text-v3-ink sm:p-4" role="alert">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="v3-font-pixel text-[0.875rem] font-bold tracking-[0.06em] uppercase">
                Desafio recebido
              </p>
              <p className="v3-body mt-1 text-[0.9375rem]">
                {incomingChallenge.fromTrainerName} quer duelar com o time que está na arena.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                v3Tone="green"
                disabled={isPending}
                className="min-h-11 flex-1 sm:flex-none"
                onClick={() => handleRespond(true)}
              >
                Aceitar
              </Button>
              <Button
                type="button"
                v3Tone="red"
                disabled={isPending}
                className="min-h-11 flex-1 sm:flex-none"
                onClick={() => handleRespond(false)}
              >
                Recusar
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <V3Panel tone="cream" headerTitle={`Na sala (${onlineTrainers.length})`} headerTone="blue">
          <div className="flex min-h-56 flex-col gap-2 p-3">
            {onlineTrainers.length === 0 ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-2 border-2 border-dashed border-v3-ink/40 p-4">
                <p className="v3-font-pixel text-[0.875rem] font-bold text-v3-ink uppercase">
                  Sala vazia
                </p>
                <p className="v3-caption max-w-sm text-v3-ink">
                  Deixe esta tela aberta. Quem entrar aparece aqui. Enquanto isso, o treino contra um mestre está ao lado.
                </p>
              </div>
            ) : (
              onlineTrainers.map((trainer) => {
                const isSent = sentToUserId === trainer.userId;
                const shown = trainer.pokemonIds.slice(0, 6);
                return (
                  <div
                    key={trainer.userId}
                    className="flex flex-col gap-3 border-4 border-v3-ink bg-v3-cream-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="size-12 shrink-0 border-2 border-v3-ink bg-v3-cream p-0.5">
                        <Image
                          src={`/trainers/${trainer.trainerId}.png`}
                          alt=""
                          width={44}
                          height={44}
                          className="pixelated size-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="v3-font-pixel truncate text-[0.875rem] font-bold text-v3-ink">
                          {trainer.trainerName}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {shown.map((id) => {
                            const pokemon = getPokemonById(id);
                            if (!pokemon) return null;
                            return (
                              <Image
                                key={id}
                                src={pokemon.sprite}
                                alt={pokemon.name}
                                width={22}
                                height={22}
                                className="pixelated size-5 border border-v3-ink bg-white"
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      v3Tone={isSent ? "cream" : "blue"}
                      disabled={isPending || isSent || myTeam.length === 0}
                      onClick={() => handleSendChallenge(trainer)}
                      className="min-h-11 w-full sm:w-auto"
                    >
                      {isSent ? "Aguardando" : "Desafiar"}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </V3Panel>

        <V3Panel tone="cream" headerTitle="Treino com mestres" headerTone="red">
          <div className="flex flex-col gap-3 p-3">
            <p className="v3-caption text-v3-ink">
              O mestre joga na hora, com um time fixo. Serve para testar o seu antes de chamar alguém.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BOT_ROSTER.map((bot) => (
                <div key={bot.id} className="flex flex-col gap-2 border-4 border-v3-ink bg-v3-cream-2 p-3">
                  <div className="flex items-center gap-2">
                    <div className="size-12 shrink-0 border-2 border-v3-ink bg-v3-cream p-0.5">
                      <Image
                        src={`/trainers/${bot.id}.png`}
                        alt=""
                        width={44}
                        height={44}
                        className="pixelated size-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="v3-font-pixel text-[0.875rem] font-bold text-v3-ink">{bot.name}</p>
                      <p className="v3-caption text-v3-ink">{bot.title}</p>
                    </div>
                  </div>
                  <p className="v3-caption text-v3-ink-2">“{bot.quote}”</p>
                  <Button
                    type="button"
                    v3Tone="night"
                    disabled={isPending || myTeam.length === 0}
                    onClick={() => handleStartSolo(bot.id)}
                    className="min-h-11 w-full"
                  >
                    Batalhar
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </V3Panel>
      </div>
    </div>
  );
}
