import type { PokemonType } from "../engine/typeChart.ts";
import type { Pokemon } from "../pokemon/pool.ts";
import type { BattleMove } from "./types.ts";

export const MOVES_BY_TYPE: Record<PokemonType, BattleMove[]> = {
  normal: [
    { id: "tri_attack", name: "Tri-Ataque", type: "normal", power: 80, accuracy: 100, category: "special", description: "Dispara três feixes elementais simultâneos." },
    { id: "body_slam", name: "Golpe de Corpo", type: "normal", power: 85, accuracy: 100, category: "physical", description: "Cai com todo o peso corporal sobre o alvo." },
    { id: "quick_attack", name: "Ataque Rápido", type: "normal", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Investida relâmpago que sempre ataca primeiro." },
    { id: "hyper_voice", name: "Voz Hiperativa", type: "normal", power: 90, accuracy: 100, category: "special", description: "Onda sonora estridente e ensurdecedora." },
  ],
  fire: [
    { id: "flamethrower", name: "Lança-Chamas", type: "fire", power: 90, accuracy: 100, category: "special", description: "Sopra uma torrente intensa de chamas vivas." },
    { id: "fire_punch", name: "Soco de Fogo", type: "fire", power: 75, accuracy: 100, category: "physical", description: "Desfere um soco envolto em labaredas escaldantes." },
    { id: "fire_blast", name: "Explosão de Fogo", type: "fire", power: 110, accuracy: 85, category: "special", description: "Libera uma estrela colossal de fogo flamejante." },
    { id: "flame_wheel", name: "Roda de Fogo", type: "fire", power: 60, accuracy: 100, category: "physical", description: "Avança girando como uma roda ardente." },
  ],
  water: [
    { id: "surf", name: "Surfar", type: "water", power: 90, accuracy: 100, category: "special", description: "Cria uma onda gigante que afoga o adversário." },
    { id: "waterfall", name: "Cascata", type: "water", power: 80, accuracy: 100, category: "physical", description: "Golpeia com ímpeto subindo como uma cachoeira." },
    { id: "hydro_pump", name: "Hidro Bomba", type: "water", power: 110, accuracy: 80, category: "special", description: "Dispara um jato de água pressurizado devastador." },
    { id: "aqua_jet", name: "Jato Aqua", type: "water", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Arrancada aquática veloz com alta prioridade." },
  ],
  electric: [
    { id: "thunderbolt", name: "Raio", type: "electric", power: 90, accuracy: 100, category: "special", description: "Lança um raio elétrico violento e faiscante." },
    { id: "thunder_punch", name: "Soco do Trovão", type: "electric", power: 75, accuracy: 100, category: "physical", description: "Soco energizado com carga de alta voltagem." },
    { id: "thunder", name: "Trovão", type: "electric", power: 110, accuracy: 70, category: "special", description: "Invoca uma tempestade elétrica que atinge o solo." },
    { id: "spark", name: "Faísca", type: "electric", power: 65, accuracy: 100, category: "physical", description: "Investida elétrica com eletricidade estática." },
  ],
  grass: [
    { id: "energy_ball", name: "Bola de Energia", type: "grass", power: 90, accuracy: 100, category: "special", description: "Canaliza o poder da natureza em uma esfera vital." },
    { id: "leaf_blade", name: "Lâmina de Folha", type: "grass", power: 90, accuracy: 100, category: "physical", description: "Corta com folhas afiadas como espadas afiadas." },
    { id: "solar_beam", name: "Raio Solar", type: "grass", power: 110, accuracy: 100, category: "special", description: "Dispara toda a luz condensada acumulada." },
    { id: "giga_drain", name: "Giga Dreno", type: "grass", power: 75, accuracy: 100, category: "special", description: "Drena os nutrientes e energia do adversário." },
  ],
  ice: [
    { id: "ice_beam", name: "Raio de Gelo", type: "ice", power: 90, accuracy: 100, category: "special", description: "Feixe congelante que resfria instantaneamente." },
    { id: "ice_punch", name: "Soco de Gelo", type: "ice", power: 75, accuracy: 100, category: "physical", description: "Golpe gélido com punhos congelados a zero absoluto." },
    { id: "blizzard", name: "Nevasca", type: "ice", power: 110, accuracy: 70, category: "special", description: "Uma tempestade de granizo que varre o campo." },
    { id: "ice_shard", name: "Estilhaço de Gelo", type: "ice", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Lança lascas afiadas de gelo velozmente." },
  ],
  fighting: [
    { id: "close_combat", name: "Combate Próximo", type: "fighting", power: 100, accuracy: 100, category: "physical", description: "Sequência implacável de socos e chutes corpo a corpo." },
    { id: "aura_sphere", name: "Esfera de Aura", type: "fighting", power: 85, accuracy: 100, category: "special", description: "Dispara a própria aura espiritual sem errar." },
    { id: "brick_break", name: "Quebra-Tijolo", type: "fighting", power: 75, accuracy: 100, category: "physical", description: "Golpe cortante com as mãos calejadas." },
    { id: "mach_punch", name: "Soco Mach", type: "fighting", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Soco desferido na velocidade do som." },
  ],
  poison: [
    { id: "sludge_bomb", name: "Bomba de Lodo", type: "poison", power: 90, accuracy: 100, category: "special", description: "Dispara dejetos tóxicos corrosivos contra o alvo." },
    { id: "poison_jab", name: "Golpe Venenoso", type: "poison", power: 80, accuracy: 100, category: "physical", description: "Apunhala com ferrões embebidos em toxina mortal." },
    { id: "gunk_shot", name: "Tiro Tóxico", type: "poison", power: 110, accuracy: 80, category: "physical", description: "Lança uma massa imensa de sujeira infectada." },
    { id: "cross_poison", name: "Veneno Cruzado", type: "poison", power: 70, accuracy: 100, category: "physical", description: "Corte em X com lâminas venenosas afiadas." },
  ],
  ground: [
    { id: "earthquake", name: "Terremoto", type: "ground", power: 100, accuracy: 100, category: "physical", description: "Faz a terra tremer abalando as estruturas de tudo." },
    { id: "earth_power", name: "Poder da Terra", type: "ground", power: 90, accuracy: 100, category: "special", description: "Erupção de fúria geotérmica sob o oponente." },
    { id: "drill_run", name: "Investida Broca", type: "ground", power: 80, accuracy: 95, category: "physical", description: "Gira o corpo furando a defesa como uma broca." },
    { id: "bulldoze", name: "Aplainar", type: "ground", power: 65, accuracy: 100, category: "physical", description: "Bate as patas no solo desestabilizando o chão." },
  ],
  flying: [
    { id: "air_slash", name: "Talho de Ar", type: "flying", power: 85, accuracy: 95, category: "special", description: "Lâmina afiada de vento que corta os ares." },
    { id: "brave_bird", name: "Pássaro Bravo", type: "flying", power: 110, accuracy: 100, category: "physical", description: "Mergulho rasante destemido com as asas em chamas." },
    { id: "aerial_ace", name: "Ás Aéreo", type: "flying", power: 70, accuracy: 100, category: "physical", description: "Manobra acrobática veloz que nunca erra." },
    { id: "wing_attack", name: "Ataque de Asa", type: "flying", power: 60, accuracy: 100, category: "physical", description: "Bate com força as asas abertas no oponente." },
  ],
  psychic: [
    { id: "psychic", name: "Psíquico", type: "psychic", power: 90, accuracy: 100, category: "special", description: "Onda telecinética avassaladora que esmaga a mente." },
    { id: "psycho_cut", name: "Corte Psíquico", type: "psychic", power: 75, accuracy: 100, category: "physical", description: "Lâminas geradas por energia psíquica pura." },
    { id: "psyshock", name: "Choque Psíquico", type: "psychic", power: 85, accuracy: 100, category: "special", description: "Onda mental que atinge a resistência física do alvo." },
    { id: "zen_headbutt", name: "Cabeçada Zen", type: "psychic", power: 80, accuracy: 90, category: "physical", description: "Concentra o foco espiritual e cabeceia com força." },
  ],
  bug: [
    { id: "bug_buzz", name: "Zumbido", type: "bug", power: 90, accuracy: 100, category: "special", description: "Vibra as asas emitindo uma frequência ensurdecedora." },
    { id: "x_scissor", name: "Tesoura X", type: "bug", power: 80, accuracy: 100, category: "physical", description: "Cruza garras e foices em um corte fatal em cruz." },
    { id: "megahorn", name: "Megachifre", type: "bug", power: 110, accuracy: 85, category: "physical", description: "Investida com chifre colossal perfurante." },
    { id: "leech_life", name: "Sanguessuga", type: "bug", power: 75, accuracy: 100, category: "physical", description: "Mordida voraz que extrai a vitalidade da presa." },
  ],
  rock: [
    { id: "stone_edge", name: "Gume de Pedra", type: "rock", power: 100, accuracy: 85, category: "physical", description: "Ejeta estalagmites afiadas do chão contra o alvo." },
    { id: "power_gem", name: "Gema do Poder", type: "rock", power: 85, accuracy: 100, category: "special", description: "Dispara raios refratados através de joias preciosas." },
    { id: "rock_slide", name: "Desmoronamento", type: "rock", power: 75, accuracy: 90, category: "physical", description: "Lança uma chuva de rochas pesadas sobre o adversário." },
    { id: "rock_blast", name: "Tiro de Rocha", type: "rock", power: 70, accuracy: 90, category: "physical", description: "Dispara fragmentos rochosos em rajada." },
  ],
  ghost: [
    { id: "shadow_ball", name: "Bola Sombria", type: "ghost", power: 90, accuracy: 100, category: "special", description: "Esfera de pura escuridão ectoplásmica condensada." },
    { id: "shadow_claw", name: "Garra Sombria", type: "ghost", power: 75, accuracy: 100, category: "physical", description: "Rasga com garras afiadas nas sombras profundas." },
    { id: "phantom_force", name: "Força Fantasma", type: "ghost", power: 90, accuracy: 100, category: "physical", description: "Desaparece em outra dimensão e surge atacando." },
    { id: "shadow_sneak", name: "Ataque Sorrateiro", type: "ghost", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Alonga a sombra e ataca pelas costas rapidamente." },
  ],
  dragon: [
    { id: "dragon_pulse", name: "Pulso do Dragão", type: "dragon", power: 90, accuracy: 100, category: "special", description: "Onda de choque em forma de dragão místico." },
    { id: "dragon_claw", name: "Garra de Dragão", type: "dragon", power: 85, accuracy: 100, category: "physical", description: "Garras afiadíssimas que cortam com fúria dracônica." },
    { id: "outrage", name: "Ultraje", type: "dragon", power: 110, accuracy: 100, category: "physical", description: "Fúria destrutiva incontrolável de poder titânico." },
    { id: "draco_meteor", name: "Meteoro do Dragão", type: "dragon", power: 120, accuracy: 90, category: "special", description: "Invoca cometas estelares que colidem com o campo." },
  ],
  dark: [
    { id: "dark_pulse", name: "Pulso Sombrio", type: "dark", power: 85, accuracy: 100, category: "special", description: "Libera ondas de malícia sombria no ambiente." },
    { id: "crunch", name: "Mastigada", type: "dark", power: 80, accuracy: 100, category: "physical", description: "Morde com presas afiadas e crueldade sem limites." },
    { id: "foul_play", name: "Jogo Sujo", type: "dark", power: 95, accuracy: 100, category: "physical", description: "Usa o poder e força do próprio oponente contra ele." },
    { id: "sucker_punch", name: "Golpe Baixo", type: "dark", power: 70, accuracy: 100, priority: 1, category: "physical", description: "Ataque surpresa que pega o rival com a guarda baixa." },
  ],
  steel: [
    { id: "flash_cannon", name: "Canhão Flash", type: "steel", power: 85, accuracy: 100, category: "special", description: "Focaliza luz metálica em um canhão de raio óptico." },
    { id: "iron_head", name: "Cabeça de Ferro", type: "steel", power: 80, accuracy: 100, category: "physical", description: "Cabeceia com a couraça temperada como o aço." },
    { id: "meteor_mash", name: "Meteoro de Aço", type: "steel", power: 95, accuracy: 90, category: "physical", description: "Desfere um soco de aço duro com a força de um meteoro." },
    { id: "bullet_punch", name: "Soco de Projétil", type: "steel", power: 50, accuracy: 100, priority: 1, category: "physical", description: "Dispara socos metálicos na velocidade de uma bala." },
  ],
  fairy: [
    { id: "moonblast", name: "Explosão Lunar", type: "fairy", power: 95, accuracy: 100, category: "special", description: "Concentra o poder da lua cheia em um raio puro." },
    { id: "play_rough", name: "Brincadeira Pesada", type: "fairy", power: 90, accuracy: 90, category: "physical", description: "Engolfa o adversário em uma surra travessa e pesada." },
    { id: "dazzling_gleam", name: "Brilho Ofuscante", type: "fairy", power: 80, accuracy: 100, category: "special", description: "Emite um flash mágico potente que cega o adversário." },
    { id: "draining_kiss", name: "Beijo Drenante", type: "fairy", power: 65, accuracy: 100, category: "special", description: "Um beijo doce que rouba a energia do adversário." },
  ],
};

const COVERAGE_MOVES_MAP: Record<PokemonType, BattleMove[]> = {
  normal: [MOVES_BY_TYPE.fighting[0], MOVES_BY_TYPE.dark[1]],
  fire: [MOVES_BY_TYPE.ground[0], MOVES_BY_TYPE.dragon[1]],
  water: [MOVES_BY_TYPE.ice[0], MOVES_BY_TYPE.ground[0]],
  electric: [MOVES_BY_TYPE.steel[0], MOVES_BY_TYPE.normal[0]],
  grass: [MOVES_BY_TYPE.poison[0], MOVES_BY_TYPE.ground[0]],
  ice: [MOVES_BY_TYPE.water[0], MOVES_BY_TYPE.psychic[0]],
  fighting: [MOVES_BY_TYPE.rock[0], MOVES_BY_TYPE.dark[1]],
  poison: [MOVES_BY_TYPE.dark[0], MOVES_BY_TYPE.ground[0]],
  ground: [MOVES_BY_TYPE.rock[0], MOVES_BY_TYPE.fire[1]],
  flying: [MOVES_BY_TYPE.steel[1], MOVES_BY_TYPE.normal[1]],
  psychic: [MOVES_BY_TYPE.fairy[0], MOVES_BY_TYPE.ghost[0]],
  bug: [MOVES_BY_TYPE.fighting[2], MOVES_BY_TYPE.flying[0]],
  rock: [MOVES_BY_TYPE.ground[0], MOVES_BY_TYPE.fighting[1]],
  ghost: [MOVES_BY_TYPE.psychic[0], MOVES_BY_TYPE.fire[0]],
  dragon: [MOVES_BY_TYPE.fire[0], MOVES_BY_TYPE.electric[0]],
  dark: [MOVES_BY_TYPE.poison[1], MOVES_BY_TYPE.fighting[0]],
  steel: [MOVES_BY_TYPE.electric[0], MOVES_BY_TYPE.rock[0]],
  fairy: [MOVES_BY_TYPE.psychic[0], MOVES_BY_TYPE.grass[0]],
};

export function getMovesForPokemon(pokemon: Pokemon): BattleMove[] {
  const primaryType = pokemon.types[0]?.toLowerCase() as PokemonType;
  const secondaryType = pokemon.types[1]?.toLowerCase() as PokemonType | undefined;

  const moves: BattleMove[] = [];
  const primaryPool = MOVES_BY_TYPE[primaryType] || MOVES_BY_TYPE.normal;

  moves.push(primaryPool[0]);
  moves.push(primaryPool[1] || primaryPool[2]);

  if (secondaryType && MOVES_BY_TYPE[secondaryType]) {
    const secondaryPool = MOVES_BY_TYPE[secondaryType];
    moves.push(secondaryPool[0]);
    moves.push(secondaryPool[1] || primaryPool[2] || MOVES_BY_TYPE.normal[2]);
  } else {
    const coveragePool = COVERAGE_MOVES_MAP[primaryType] || [MOVES_BY_TYPE.normal[0], MOVES_BY_TYPE.fighting[2]];
    moves.push(coveragePool[0] || MOVES_BY_TYPE.normal[0]);
    moves.push(coveragePool[1] || primaryPool[2] || MOVES_BY_TYPE.normal[2]);
  }

  const uniqueMoves: BattleMove[] = [];
  const seenIds = new Set<string>();
  for (const move of moves) {
    if (!seenIds.has(move.id)) {
      seenIds.add(move.id);
      uniqueMoves.push(move);
    }
  }

  let fallbackIndex = 0;
  const normalPool = MOVES_BY_TYPE.normal;
  while (uniqueMoves.length < 4 && fallbackIndex < normalPool.length) {
    const fallbackMove = normalPool[fallbackIndex];
    if (!seenIds.has(fallbackMove.id)) {
      seenIds.add(fallbackMove.id);
      uniqueMoves.push(fallbackMove);
    }
    fallbackIndex++;
  }

  return uniqueMoves.slice(0, 4);
}
