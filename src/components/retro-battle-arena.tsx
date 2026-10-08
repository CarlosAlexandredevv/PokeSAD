"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import { ArrowLeft, Play, RotateCcw, Zap, Shield, Swords, Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import { Card } from "@/components/ui/8bit/card";
import { type Pokemon } from "@/lib/pokemon-pool";
import { TYPE_COLORS } from "@/lib/pokemon-types";
import { getAttackMultiplier } from "@/lib/engine/typeChart";
import {
  playRetroSelectSound,
  playRetroConfirmSound,
  playRetroAttackSound,
  playRetroHitSound,
  playRetroSuperEffectiveSound,
  playRetroFaintSound,
  playRetroVictoryFanfare,
} from "@/lib/sound-effects";

// Move templates per type
const TYPE_MOVES: Record<string, { name: string; power: number; label: string }> = {
  normal: { name: "Investida", power: 45, label: "Físico" },
  fire: { name: "Lança-Chamas", power: 65, label: "Especial" },
  water: { name: "Jato d'Água", power: 65, label: "Especial" },
  electric: { name: "Choque do Trovão", power: 65, label: "Especial" },
  grass: { name: "Folha Navalha", power: 60, label: "Físico" },
  ice: { name: "Raio Congelante", power: 65, label: "Especial" },
  fighting: { name: "Golpe Cruzado", power: 65, label: "Físico" },
  poison: { name: "Bomba de Lodo", power: 60, label: "Especial" },
  ground: { name: "Terremoto", power: 70, label: "Físico" },
  flying: { name: "Ataque de Asa", power: 60, label: "Físico" },
  psychic: { name: "Psíquico", power: 65, label: "Especial" },
  bug: { name: "Zumbido", power: 55, label: "Especial" },
  rock: { name: "Deslize de Pedras", power: 65, label: "Físico" },
  ghost: { name: "Bola Sombria", power: 65, label: "Especial" },
  dragon: { name: "Garra de Dragão", power: 70, label: "Físico" },
  dark: { name: "Mordida Noturna", power: 60, label: "Físico" },
  steel: { name: "Asa de Aço", power: 65, label: "Físico" },
  fairy: { name: "Brilho Mágico", power: 65, label: "Especial" },
};

type BattlePokemonState = {
  pokemon: Pokemon;
  currentHp: number;
  maxHp: number;
  fainted: boolean;
  statBoost: number; // multiplier for attack
};

type BattleLog = {
  id: string;
  text: string;
  type?: "info" | "ally" | "opp" | "critical" | "faint";
};

type BattleArenaProps = {
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  onBack: () => void;
};

export function RetroBattleArena({ allyTeam, opponentTeam, onBack }: BattleArenaProps) {
  // Ensure at least 1 pokemon on each side
  const initialAllyTeam: BattlePokemonState[] = useMemo(() => {
    return allyTeam.map((p) => {
      const maxHp = Math.max(80, Math.round(p.bst * 0.35));
      return {
        pokemon: p,
        currentHp: maxHp,
        maxHp,
        fainted: false,
        statBoost: 1.0,
      };
    });
  }, [allyTeam]);

  const initialOpponentTeam: BattlePokemonState[] = useMemo(() => {
    return opponentTeam.map((p) => {
      const maxHp = Math.max(80, Math.round(p.bst * 0.35));
      return {
        pokemon: p,
        currentHp: maxHp,
        maxHp,
        fainted: false,
        statBoost: 1.0,
      };
    });
  }, [opponentTeam]);

  const [allyRoster, setAllyRoster] = useState<BattlePokemonState[]>(initialAllyTeam);
  const [oppRoster, setOppRoster] = useState<BattlePokemonState[]>(initialOpponentTeam);
  const [activeAllyIdx, setActiveAllyIdx] = useState(0);
  const [activeOppIdx, setActiveOppIdx] = useState(0);

  const [dialogue, setDialogue] = useState<string>("Batalha iniciada! Escolha seu movimento!");
  const [logs, setLogs] = useState<BattleLog[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [isAutoBattling, setIsAutoBattling] = useState(false);
  const [showSwitchModal, setShowSwitchModal] = useState(false);

  // Animation visual states
  const [allyAnimation, setAllyAnimation] = useState<"idle" | "attack" | "hit" | "faint">("idle");
  const [oppAnimation, setOppAnimation] = useState<"idle" | "attack" | "hit" | "faint">("idle");
  const [floatText, setFloatText] = useState<{ side: "ally" | "opp"; text: string; color: string } | null>(null);

  const activeAlly = allyRoster[activeAllyIdx];
  const activeOpp = oppRoster[activeOppIdx];

  const allyAllFainted = allyRoster.every((p) => p.fainted);
  const oppAllFainted = oppRoster.every((p) => p.fainted);
  const battleFinished = allyAllFainted || oppAllFainted;

  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // Restart battle
  const resetBattle = () => {
    playRetroSelectSound();
    setAllyRoster(initialAllyTeam);
    setOppRoster(initialOpponentTeam);
    setActiveAllyIdx(0);
    setActiveOppIdx(0);
    setDialogue("Batalha reiniciada! Escolha seu movimento!");
    setLogs([]);
    setIsTurnLocked(false);
    setIsAutoBattling(false);
    setAllyAnimation("idle");
    setOppAnimation("idle");
    setFloatText(null);
  };

  // Generate Moves for active ally
  const allyMoves = useMemo(() => {
    if (!activeAlly) return [];
    const p = activeAlly.pokemon;
    const moves = [];

    // Move 1: STAB Primary
    const type1 = p.types[0];
    const m1 = TYPE_MOVES[type1] || TYPE_MOVES.normal;
    moves.push({
      id: "stab1",
      name: m1.name,
      type: type1,
      power: m1.power,
      isStatBoost: false,
    });

    // Move 2: STAB Secondary or Coverage
    if (p.types.length > 1) {
      const type2 = p.types[1];
      const m2 = TYPE_MOVES[type2] || TYPE_MOVES.normal;
      moves.push({
        id: "stab2",
        name: m2.name,
        type: type2,
        power: m2.power,
        isStatBoost: false,
      });
    } else {
      moves.push({
        id: "normal",
        name: "Ataque Rápido",
        type: "normal",
        power: 45,
        isStatBoost: false,
      });
    }

    // Move 3: Heavy Normal
    moves.push({
      id: "heavy",
      name: "Investida Pesada",
      type: "normal",
      power: 55,
      isStatBoost: false,
    });

    // Move 4: Strategic Boost
    moves.push({
      id: "boost",
      name: "Foco de Batalha (+Ataque)",
      type: "normal",
      power: 0,
      isStatBoost: true,
    });

    return moves;
  }, [activeAlly]);

  // Execute turn action
  const handleExecuteTurn = async (move: { name: string; type: string; power: number; isStatBoost: boolean }) => {
    if (isTurnLocked || battleFinished || !activeAlly || !activeOpp) return;
    setIsTurnLocked(true);

    // --- STEP 1: ALLY MOVES ---
    playRetroAttackSound();
    setAllyAnimation("attack");
    setDialogue(`${activeAlly.pokemon.name.toUpperCase()} usou ${move.name.toUpperCase()}!`);

    await new Promise((r) => setTimeout(r, 450));
    setAllyAnimation("idle");

    if (move.isStatBoost) {
      playRetroConfirmSound();
      const updatedRoster = [...allyRoster];
      updatedRoster[activeAllyIdx] = {
        ...activeAlly,
        statBoost: Math.min(activeAlly.statBoost + 0.35, 2.0),
      };
      setAllyRoster(updatedRoster);
      setDialogue(`O ataque de ${activeAlly.pokemon.name.toUpperCase()} aumentou drasticamente!`);
      setLogs((prev) => [
        ...prev,
        { id: Math.random().toString(), text: `${activeAlly.pokemon.name} usou ${move.name} e elevou seu poder!`, type: "ally" },
      ]);
      await new Promise((r) => setTimeout(r, 600));
    } else {
      // Calculate damage
      const mult = getAttackMultiplier(move.type, activeOpp.pokemon.types);
      const stab = activeAlly.pokemon.types.includes(move.type) ? 1.25 : 1.0;
      const baseAtkFactor = (activeAlly.pokemon.bst / (activeOpp.pokemon.bst || 400));
      const rawDamage = Math.max(12, Math.round((move.power * 0.7) * mult * stab * baseAtkFactor * activeAlly.statBoost));

      // Visual Hit
      setOppAnimation("hit");
      if (mult >= 2) {
        playRetroSuperEffectiveSound();
        setFloatText({ side: "opp", text: `SUPER EFETIVO! (${mult}x)`, color: "text-emerald-400" });
      } else if (mult < 1 && mult > 0) {
        playRetroHitSound();
        setFloatText({ side: "opp", text: `Pouco Efetivo (${mult}x)`, color: "text-amber-400" });
      } else if (mult === 0) {
        playRetroHitSound();
        setFloatText({ side: "opp", text: `Sem Efeito! (0x)`, color: "text-zinc-400" });
      } else {
        playRetroHitSound();
        setFloatText({ side: "opp", text: `-${rawDamage} HP`, color: "text-red-400" });
      }

      await new Promise((r) => setTimeout(r, 350));
      setOppAnimation("idle");
      setFloatText(null);

      const nextOppHp = Math.max(0, activeOpp.currentHp - rawDamage);
      const isFainted = nextOppHp === 0;

      const newOppRoster = [...oppRoster];
      newOppRoster[activeOppIdx] = {
        ...activeOpp,
        currentHp: nextOppHp,
        fainted: isFainted,
      };
      setOppRoster(newOppRoster);

      setLogs((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          text: `${activeAlly.pokemon.name} usou ${move.name} causando ${rawDamage} de dano! (${mult}x)`,
          type: mult >= 2 ? "critical" : "ally",
        },
      ]);

      if (isFainted) {
        playRetroFaintSound();
        setOppAnimation("faint");
        setDialogue(`${activeOpp.pokemon.name.toUpperCase()} adversário desmaiou!`);
        await new Promise((r) => setTimeout(r, 700));

        // Check if opponents remain
        const nextOppAvailable = newOppRoster.findIndex((p, idx) => !p.fainted && idx !== activeOppIdx);
        if (nextOppAvailable !== -1) {
          setActiveOppIdx(nextOppAvailable);
          setOppAnimation("idle");
          setDialogue(`O oponente enviou ${newOppRoster[nextOppAvailable].pokemon.name.toUpperCase()}!`);
          await new Promise((r) => setTimeout(r, 600));
        } else {
          // VICTORY!
          playRetroVictoryFanfare();
          setDialogue("🏆 VITÓRIA! Seu esquadrão recomendado pelo SAD venceu a batalha!");
          setIsTurnLocked(false);
          setIsAutoBattling(false);
          return;
        }
      }
    }

    // --- STEP 2: OPPONENT TURN (If not fainted) ---
    const currentOppState = oppRoster[activeOppIdx];
    if (currentOppState && !currentOppState.fainted) {
      await new Promise((r) => setTimeout(r, 450));

      // Choose opponent best move against ally
      const oppType = currentOppState.pokemon.types[0];
      const oppMove = TYPE_MOVES[oppType] || TYPE_MOVES.normal;

      playRetroAttackSound();
      setOppAnimation("attack");
      setDialogue(`${currentOppState.pokemon.name.toUpperCase()} adversário usou ${oppMove.name.toUpperCase()}!`);

      await new Promise((r) => setTimeout(r, 450));
      setOppAnimation("idle");

      const oppMult = getAttackMultiplier(oppType, activeAlly.pokemon.types);
      const oppStab = 1.25;
      const oppAtkFactor = (currentOppState.pokemon.bst / (activeAlly.pokemon.bst || 400));
      const oppDamage = Math.max(10, Math.round((oppMove.power * 0.65) * oppMult * oppStab * oppAtkFactor));

      setAllyAnimation("hit");
      if (oppMult >= 2) {
        playRetroSuperEffectiveSound();
        setFloatText({ side: "ally", text: `SUPER EFETIVO! (${oppMult}x)`, color: "text-red-400" });
      } else {
        playRetroHitSound();
        setFloatText({ side: "ally", text: `-${oppDamage} HP`, color: "text-amber-400" });
      }

      await new Promise((r) => setTimeout(r, 350));
      setAllyAnimation("idle");
      setFloatText(null);

      const nextAllyHp = Math.max(0, activeAlly.currentHp - oppDamage);
      const allyFainted = nextAllyHp === 0;

      const newAllyRoster = [...allyRoster];
      newAllyRoster[activeAllyIdx] = {
        ...activeAlly,
        currentHp: nextAllyHp,
        fainted: allyFainted,
      };
      setAllyRoster(newAllyRoster);

      setLogs((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          text: `${currentOppState.pokemon.name} usou ${oppMove.name} causando ${oppDamage} de dano! (${oppMult}x)`,
          type: "opp",
        },
      ]);

      if (allyFainted) {
        playRetroFaintSound();
        setAllyAnimation("faint");
        setDialogue(`${activeAlly.pokemon.name.toUpperCase()} desmaiou!`);
        await new Promise((r) => setTimeout(r, 700));

        const nextAllyAvailable = newAllyRoster.findIndex((p, idx) => !p.fainted && idx !== activeAllyIdx);
        if (nextAllyAvailable !== -1) {
          setActiveAllyIdx(nextAllyAvailable);
          setAllyAnimation("idle");
          setDialogue(`Vai, ${newAllyRoster[nextAllyAvailable].pokemon.name.toUpperCase()}!`);
          await new Promise((r) => setTimeout(r, 600));
        } else {
          setDialogue("💀 Todos os seus Pokémon desmaiaram! Tente ajustar os pesos no SAD!");
          setIsTurnLocked(false);
          setIsAutoBattling(false);
          return;
        }
      }
    }

    setDialogue(`O que ${allyRoster[activeAllyIdx]?.pokemon.name.toUpperCase() || "seu Pokémon"} vai fazer?`);
    setIsTurnLocked(false);
  };

  // Auto-Battle Loop
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAutoBattling && !isTurnLocked && !battleFinished) {
      timer = setTimeout(() => {
        // Pick best STAB move
        if (allyMoves.length > 0) {
          const bestMove = allyMoves[0];
          void handleExecuteTurn(bestMove);
        }
      }, 1100);
    }
    return () => clearTimeout(timer);
  }, [isAutoBattling, isTurnLocked, battleFinished, allyMoves]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 p-2 sm:p-4 animate-in fade-in duration-300 pb-20">
      {/* Header controls */}
      <div className="flex items-center justify-between gap-2 bg-card p-3 border-4 border-foreground shadow-xl">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            playRetroSelectSound();
            onBack();
          }}
          className="text-[10px] retro flex items-center gap-1.5"
        >
          <ArrowLeft className="size-3.5" />
          <span>VOLTAR AO SAD</span>
        </Button>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[9px] retro uppercase bg-red-600/10 text-red-600 border-red-600">
            ARENA DE TESTE (GAMEPLAY)
          </Badge>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetBattle}
            className="text-[10px] retro flex items-center gap-1.5"
          >
            <RotateCcw className="size-3" />
            <span className="hidden sm:inline">REINICIAR</span>
          </Button>
        </div>
      </div>

      {/* Main Retro Game Screen / Stadium */}
      <div className="relative w-full aspect-[4/3] sm:aspect-[16/9] max-h-[460px] bg-gradient-to-b from-sky-300 via-sky-200 to-emerald-300 dark:from-indigo-950 dark:via-slate-900 dark:to-emerald-950 border-4 border-foreground rounded-lg overflow-hidden shadow-2xl flex flex-col justify-between p-3 sm:p-5 select-none">
        
        {/* Floating animated battle text */}
        {floatText && (
          <div
            className={`absolute z-30 font-black text-sm sm:text-lg retro animate-bounce drop-shadow-md ${
              floatText.side === "opp" ? "top-16 right-16" : "bottom-24 left-16"
            } ${floatText.color}`}
          >
            {floatText.text}
          </div>
        )}

        {/* TOP ROW: Opponent Active Pokemon & Status HUD */}
        <div className="w-full flex items-start justify-between z-10">
          {/* Opponent Status HUD */}
          {activeOpp && (
            <Card className="bg-card/95 border-2 border-foreground p-2 sm:p-3 shadow-lg min-w-[150px] sm:min-w-[220px]">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10px] sm:text-xs font-bold retro capitalize">
                  {activeOpp.pokemon.name}
                </span>
                <span className="text-[8px] sm:text-[9px] text-muted-foreground retro">
                  Lv.50
                </span>
              </div>
              
              <div className="flex items-center gap-1 mb-1.5">
                {activeOpp.pokemon.types.map((t) => {
                  const style = TYPE_COLORS[t] || TYPE_COLORS.normal;
                  return (
                    <span
                      key={t}
                      className={`text-[7px] sm:text-[8px] px-1 py-0.2 rounded border ${style.bg} ${style.text} ${style.border} uppercase font-bold`}
                    >
                      {style.label}
                    </span>
                  );
                })}
              </div>

              {/* HP Bar */}
              <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] font-mono font-bold">
                <span className="text-amber-500">HP</span>
                <div className="flex-1 h-2 sm:h-2.5 bg-zinc-800 rounded-full overflow-hidden p-0.5 border border-foreground/50">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      activeOpp.currentHp / activeOpp.maxHp > 0.5
                        ? "bg-emerald-500"
                        : activeOpp.currentHp / activeOpp.maxHp > 0.2
                        ? "bg-amber-500"
                        : "bg-red-500 animate-pulse"
                    }`}
                    style={{ width: `${(activeOpp.currentHp / activeOpp.maxHp) * 100}%` }}
                  />
                </div>
              </div>

              {/* Pokeball Roster Indicators */}
              <div className="flex items-center gap-1 mt-1.5">
                {oppRoster.map((p, idx) => (
                  <div
                    key={p.pokemon.id + idx}
                    className={`size-2 rounded-full border border-foreground/60 ${
                      p.fainted ? "bg-zinc-600 opacity-40" : "bg-red-500"
                    }`}
                    title={p.pokemon.name}
                  />
                ))}
              </div>
            </Card>
          )}

          {/* Opponent Sprite Stage */}
          {activeOpp && (
            <div className="relative flex flex-col items-center mr-4 sm:mr-12">
              {/* Battle Platform */}
              <div className="absolute -bottom-2 w-28 sm:w-40 h-6 sm:h-8 bg-emerald-600/40 dark:bg-emerald-500/20 rounded-full border-2 border-emerald-700/50 blur-[0.5px]" />
              
              <div
                className={`relative transition-transform duration-200 ${
                  oppAnimation === "hit"
                    ? "animate-ping scale-95 opacity-80"
                    : oppAnimation === "attack"
                    ? "-translate-x-6 scale-110"
                    : oppAnimation === "faint"
                    ? "translate-y-12 opacity-0"
                    : "animate-pulse"
                }`}
              >
                <Image
                  src={activeOpp.pokemon.sprite}
                  alt={activeOpp.pokemon.name}
                  width={110}
                  height={110}
                  unoptimized
                  className="pixelated drop-shadow-2xl size-24 sm:size-32 object-contain"
                />
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM ROW: Ally Active Pokemon & Status HUD */}
        <div className="w-full flex items-end justify-between z-10 mt-auto">
          {/* Ally Sprite Stage */}
          {activeAlly && (
            <div className="relative flex flex-col items-center ml-4 sm:ml-12">
              {/* Battle Platform */}
              <div className="absolute -bottom-2 w-32 sm:w-44 h-7 sm:h-9 bg-emerald-600/50 dark:bg-emerald-500/30 rounded-full border-2 border-emerald-700/60 blur-[0.5px]" />
              
              <div
                className={`relative transition-transform duration-200 ${
                  allyAnimation === "hit"
                    ? "animate-ping scale-95 opacity-80"
                    : allyAnimation === "attack"
                    ? "translate-x-6 scale-110"
                    : allyAnimation === "faint"
                    ? "translate-y-12 opacity-0"
                    : ""
                }`}
              >
                <Image
                  src={activeAlly.pokemon.sprite}
                  alt={activeAlly.pokemon.name}
                  width={130}
                  height={130}
                  unoptimized
                  className="pixelated drop-shadow-2xl size-28 sm:size-36 object-contain"
                />
              </div>
            </div>
          )}

          {/* Ally Status HUD */}
          {activeAlly && (
            <Card className="bg-card/95 border-2 border-foreground p-2 sm:p-3 shadow-lg min-w-[150px] sm:min-w-[220px]">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10px] sm:text-xs font-bold retro capitalize">
                  {activeAlly.pokemon.name}
                </span>
                <span className="text-[8px] sm:text-[9px] text-muted-foreground retro">
                  Lv.50
                </span>
              </div>

              <div className="flex items-center gap-1 mb-1.5">
                {activeAlly.pokemon.types.map((t) => {
                  const style = TYPE_COLORS[t] || TYPE_COLORS.normal;
                  return (
                    <span
                      key={t}
                      className={`text-[7px] sm:text-[8px] px-1 py-0.2 rounded border ${style.bg} ${style.text} ${style.border} uppercase font-bold`}
                    >
                      {style.label}
                    </span>
                  );
                })}
              </div>

              {/* HP Bar */}
              <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] font-mono font-bold">
                <span className="text-amber-500">HP</span>
                <div className="flex-1 h-2 sm:h-2.5 bg-zinc-800 rounded-full overflow-hidden p-0.5 border border-foreground/50">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      activeAlly.currentHp / activeAlly.maxHp > 0.5
                        ? "bg-emerald-500"
                        : activeAlly.currentHp / activeAlly.maxHp > 0.2
                        ? "bg-amber-500"
                        : "bg-red-500 animate-pulse"
                    }`}
                    style={{ width: `${(activeAlly.currentHp / activeAlly.maxHp) * 100}%` }}
                  />
                </div>
              </div>

              <div className="text-right text-[8px] sm:text-[9px] font-mono mt-0.5 text-muted-foreground">
                {activeAlly.currentHp} / {activeAlly.maxHp} HP
              </div>

              {/* Pokeball Roster Indicators */}
              <div className="flex items-center justify-end gap-1 mt-1">
                {allyRoster.map((p, idx) => (
                  <div
                    key={p.pokemon.id + idx}
                    className={`size-2 rounded-full border border-foreground/60 ${
                      p.fainted ? "bg-zinc-600 opacity-40" : "bg-blue-500"
                    }`}
                    title={p.pokemon.name}
                  />
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Retro Dialogue Box & Action Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Dialogue Box */}
        <div className="lg:col-span-6 bg-card border-4 border-foreground p-3 sm:p-4 shadow-xl flex flex-col justify-between min-h-[140px]">
          <div>
            <span className="text-[9px] retro text-muted-foreground uppercase tracking-widest block mb-1">
              RELATÓRIO DE COMBATE
            </span>
            <p className="text-xs sm:text-sm font-bold retro text-foreground leading-relaxed">
              {dialogue}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-border mt-2">
            <Button
              type="button"
              variant={isAutoBattling ? "destructive" : "outline"}
              size="sm"
              disabled={battleFinished}
              onClick={() => {
                playRetroSelectSound();
                setIsAutoBattling((prev) => !prev);
              }}
              className="text-[9px] retro flex items-center gap-1 py-1"
            >
              {isAutoBattling ? <RefreshCw className="size-3 animate-spin" /> : <Play className="size-3" />}
              <span>{isAutoBattling ? "PAUSAR AUTO" : "⚡ AUTO-BATALHA"}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isTurnLocked || battleFinished}
              onClick={() => {
                playRetroSelectSound();
                setShowSwitchModal(true);
              }}
              className="text-[9px] retro flex items-center gap-1 py-1"
            >
              <Shield className="size-3" />
              <span>TROCAR POKÉMON ({allyRoster.filter((p) => !p.fainted).length})</span>
            </Button>
          </div>
        </div>

        {/* Action Menu (4 Attacks) */}
        <div className="lg:col-span-6 bg-card border-4 border-foreground p-3 sm:p-4 shadow-xl flex flex-col justify-center">
          <span className="text-[9px] retro text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-1">
            <Swords className="size-3 text-red-500" />
            <span>ESCOLHA UM MOVIMENTO:</span>
          </span>

          <div className="grid grid-cols-2 gap-2">
            {allyMoves.map((move) => {
              const typeStyle = TYPE_COLORS[move.type] || TYPE_COLORS.normal;
              const mult = activeOpp ? getAttackMultiplier(move.type, activeOpp.pokemon.types) : 1;

              return (
                <Button
                  key={move.id}
                  type="button"
                  variant="outline"
                  disabled={isTurnLocked || battleFinished || isAutoBattling}
                  onClick={() => void handleExecuteTurn(move)}
                  className="h-auto py-2.5 px-2 flex flex-col items-start gap-1 text-left border-2 border-foreground hover:border-blue-500 cursor-pointer transition-all active:scale-95"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] sm:text-xs font-bold retro truncate">
                      {move.name}
                    </span>
                    {mult >= 2 && (
                      <span className="text-[8px] retro font-black text-emerald-600 dark:text-emerald-400">
                        {mult}x 🔥
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 w-full justify-between">
                    <span
                      className={`text-[7px] px-1 py-0.2 rounded border ${typeStyle.bg} ${typeStyle.text} ${typeStyle.border} uppercase font-bold`}
                    >
                      {typeStyle.label}
                    </span>
                    <span className="text-[8px] font-mono text-muted-foreground">
                      PWR: {move.power || "BUFF"}
                    </span>
                  </div>
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Turn History Logs */}
      {logs.length > 0 && (
        <Card className="p-3 border-2 border-foreground bg-card/60">
          <div className="flex items-center gap-1.5 text-[9px] retro font-bold text-muted-foreground mb-2">
            <Sparkles className="size-3 text-amber-500" />
            <span>HISTÓRICO DO TURNO</span>
          </div>
          <div className="flex flex-col gap-1 max-h-28 overflow-y-auto text-[10px] font-mono pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`py-0.5 px-1.5 rounded border ${
                  log.type === "critical"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold"
                    : log.type === "ally"
                    ? "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400"
                    : log.type === "opp"
                    ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {log.text}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </Card>
      )}

      {/* Switch Pokemon Modal */}
      {showSwitchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-md border-4 border-foreground bg-card p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b pb-2">
              <span className="text-xs retro font-bold">TROCAR POKÉMON ATIVO</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowSwitchModal(false)}
                className="text-[9px] retro py-0.5 px-2"
              >
                FECHAR
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              {allyRoster.map((member, idx) => (
                <button
                  key={member.pokemon.id + idx}
                  type="button"
                  disabled={member.fainted || idx === activeAllyIdx}
                  onClick={() => {
                    playRetroConfirmSound();
                    setActiveAllyIdx(idx);
                    setShowSwitchModal(false);
                    setDialogue(`Vai, ${member.pokemon.name.toUpperCase()}!`);
                  }}
                  className={`flex items-center justify-between p-2 border-2 text-left transition-all ${
                    idx === activeAllyIdx
                      ? "border-blue-500 bg-blue-500/10"
                      : member.fainted
                      ? "border-zinc-700 bg-zinc-900/40 opacity-40 cursor-not-allowed"
                      : "border-foreground hover:bg-muted cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Image
                      src={member.pokemon.sprite}
                      alt={member.pokemon.name}
                      width={36}
                      height={36}
                      unoptimized
                      className="pixelated"
                    />
                    <div>
                      <div className="text-xs font-bold capitalize retro">
                        {member.pokemon.name} {idx === activeAllyIdx && "(EM CAMPO)"}
                      </div>
                      <div className="text-[9px] font-mono text-muted-foreground">
                        HP: {member.currentHp} / {member.maxHp} {member.fainted && "(DESMAIADO)"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {member.pokemon.types.map((t) => {
                      const style = TYPE_COLORS[t] || TYPE_COLORS.normal;
                      return (
                        <span
                          key={t}
                          className={`text-[7px] px-1 py-0.2 rounded border ${style.bg} ${style.text} ${style.border} uppercase font-bold`}
                        >
                          {style.label}
                        </span>
                      );
                    })}
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
