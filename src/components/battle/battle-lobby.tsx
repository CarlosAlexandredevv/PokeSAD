"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "@/components/accessible-image";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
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
import { Swords, UserCheck, Bot, RefreshCw, Trophy, Zap, AlertCircle } from "lucide-react";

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

  return (
    <div className="flex w-full flex-col gap-5 p-2 sm:p-4">
      {/* Top Header Card */}
      <V3Panel
        tone="night"
        headerTitle={
          <div className="flex items-center gap-2">
            <Swords className="size-5 text-v3-gold" />
            <span className="v3-font-pixel text-[13px] tracking-wider uppercase text-v3-gold">
              Saguão de Treinadores PVP Online
            </span>
          </div>
        }
        headerRight={
          <div className="flex items-center gap-2">
            <span className="flex size-2 rounded-full bg-v3-green animate-pulse" />
            <span className="v3-font-pixel text-[11px] uppercase text-v3-cream">
              Ao Vivo
            </span>
          </div>
        }
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-4">
            <div className="relative size-16 shrink-0 border-2 border-v3-ink bg-v3-night-2 p-1">
              <Image
                src={`/trainers/${currentTrainer.id}.png`}
                alt={currentTrainer.name}
                width={64}
                height={64}
                className="pixelated size-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="v3-font-pixel text-base font-bold text-v3-cream">
                  {currentTrainer.name}
                </span>
                <Badge variant="outline" className="text-[10px] text-v3-gold border-v3-gold">
                  {currentTrainer.title}
                </Badge>
              </div>
              <p className="v3-font-pixel text-[11px] text-v3-cream/70">
                Seu Time: {myTeam.length}/6 Pokémon prontos para o combate
              </p>
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                {myTeam.map((poke) => (
                  <div
                    key={poke.id}
                    title={poke.name}
                    className="size-8 border border-v3-ink bg-v3-night p-0.5"
                  >
                    <Image
                      src={poke.sprite}
                      alt={poke.name}
                      width={32}
                      height={32}
                      className="pixelated size-full object-contain"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onBackToArena}
              className="v3-font-pixel text-xs uppercase"
            >
              Voltar à Arena
            </Button>
          </div>
        </div>
      </V3Panel>

      {/* Incoming Challenge Alert Modal */}
      {incomingChallenge && (
        <div className="animate-bounce border-4 border-v3-ink bg-v3-gold p-4 text-v3-ink shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Zap className="size-6 text-v3-ink" />
              <div>
                <span className="v3-font-pixel text-sm font-bold uppercase">
                  Desafio de Batalha Recebido!
                </span>
                <p className="v3-font-pixel text-xs">
                  O treinador <strong>{incomingChallenge.fromTrainerName}</strong> desafiou você para um duelo!
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="default"
                disabled={isPending}
                onClick={() => handleRespond(true)}
                className="v3-font-pixel bg-v3-green text-white hover:bg-v3-green/90 text-xs uppercase"
              >
                Aceitar Duelo!
              </Button>
              <Button
                variant="destructive"
                disabled={isPending}
                onClick={() => handleRespond(false)}
                className="v3-font-pixel text-xs uppercase"
              >
                Recusar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Online Players & Solo Practice */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Online Trainers List */}
        <V3Panel
          tone="cream"
          headerTitle={
            <div className="flex items-center gap-2">
              <UserCheck className="size-4 text-v3-blue" />
              <span className="v3-font-pixel text-xs font-bold uppercase text-v3-ink">
                Treinadores no Saguão ({onlineTrainers.length})
              </span>
            </div>
          }
        >
          <div className="p-3 flex flex-col gap-3 min-h-[220px]">
            {onlineTrainers.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-v3-ink/70">
                <AlertCircle className="size-8 text-v3-ink/40 mb-2" />
                <p className="v3-font-pixel text-xs font-bold uppercase">
                  Nenhum outro jogador no saguão agora.
                </p>
                <p className="v3-font-pixel text-[11px] text-v3-ink/60 mt-1 max-w-sm">
                  Deixe esta tela aberta enquanto outros treinadores entram, ou pratique imediatamente no modo Treino com IA ao lado!
                </p>
              </div>
            ) : (
              onlineTrainers.map((trainer) => {
                const isSent = sentToUserId === trainer.userId;
                return (
                  <div
                    key={trainer.userId}
                    className="flex items-center justify-between border-2 border-v3-ink bg-v3-cream-2 p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-11 border border-v3-ink bg-v3-cream p-0.5">
                        <Image
                          src={`/trainers/${trainer.trainerId}.png`}
                          alt={trainer.trainerName}
                          width={44}
                          height={44}
                          className="pixelated size-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="v3-font-pixel text-xs font-bold text-v3-ink">
                            {trainer.trainerName}
                          </span>
                          <span className="size-2 rounded-full bg-v3-green" />
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          {trainer.pokemonIds.slice(0, 4).map((id) => {
                            const p = getPokemonById(id);
                            if (!p) return null;
                            return (
                              <Image
                                key={id}
                                src={p.sprite}
                                alt={p.name}
                                width={20}
                                height={20}
                                className="pixelated size-5"
                              />
                            );
                          })}
                          {trainer.pokemonIds.length > 4 && (
                            <span className="v3-font-pixel text-[9px] text-v3-ink/60">
                              +{trainer.pokemonIds.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant={isSent ? "secondary" : "default"}
                      disabled={isPending || isSent}
                      onClick={() => handleSendChallenge(trainer)}
                      className="v3-font-pixel text-[11px] uppercase tracking-wider"
                    >
                      {isSent ? "Aguardando..." : "Desafiar ⚔️"}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </V3Panel>

        {/* Solo Battle / Bot Practice */}
        <V3Panel
          tone="cream"
          headerTitle={
            <div className="flex items-center gap-2">
              <Bot className="size-4 text-v3-red" />
              <span className="v3-font-pixel text-xs font-bold uppercase text-v3-ink">
                Treino Rápido com Mestres (IA)
              </span>
            </div>
          }
        >
          <div className="p-3 flex flex-col gap-2.5">
            <p className="v3-font-pixel text-[11px] text-v3-ink/80 mb-1">
              Teste seu time instantaneamente contra a inteligência artificial dos melhores treinadores do mundo Pokémon:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BOT_ROSTER.map((bot) => (
                <div
                  key={bot.id}
                  className="flex flex-col justify-between border-2 border-v3-ink bg-v3-cream-2 p-2.5"
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="size-10 border border-v3-ink bg-v3-cream p-0.5">
                      <Image
                        src={`/trainers/${bot.id}.png`}
                        alt={bot.name}
                        width={40}
                        height={40}
                        className="pixelated size-full object-contain"
                      />
                    </div>
                    <div>
                      <span className="v3-font-pixel text-xs font-bold text-v3-ink">
                        {bot.name}
                      </span>
                      <p className="v3-font-pixel text-[9px] text-v3-ink/70">
                        {bot.title}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleStartSolo(bot.id)}
                    className="v3-font-pixel text-[10px] uppercase w-full bg-v3-night text-v3-cream hover:bg-v3-night-2"
                  >
                    Batalhar Agora ⚔️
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
