export type TrainerId =
  | "red-gen3"
  | "blue-gen3"
  | "leaf-gen3"
  | "ethan-gen2"
  | "lyra"
  | "brendan-gen3"
  | "may-gen3"
  | "lucas-gen4pt"
  | "dawn-gen4pt"
  | "cynthia-gen4"
  | "n"
  | "leon";

export type TrainerDefinition = {
  id: TrainerId;
  name: string;
  frames: number;
  frameWidth: number;
  frameHeight: number;
  region: string;
  generation: string;
  title: string;
  partner: string;
  style: string;
  quote: string;
  bio: string;
  homeTown: string;
};

const SPRITE = { frames: 1, frameWidth: 80, frameHeight: 80 };

export const TRAINERS: readonly TrainerDefinition[] = [
  {
    id: "red-gen3",
    name: "Red",
    ...SPRITE,
    region: "Kanto",
    generation: "Geração I / III",
    title: "Campeão Lendário",
    partner: "Pikachu & Charizard",
    style: "Ofensivo Clássico",
    quote: "...",
    bio: "O lendário treinador silencioso de Pallet Town. Conquistou as 8 insígnias de Kanto, derrotou a Equipe Rocket e treina no topo isolado do Mt. Silver.",
    homeTown: "Pallet Town",
  },
  {
    id: "blue-gen3",
    name: "Blue",
    ...SPRITE,
    region: "Kanto",
    generation: "Geração I / III",
    title: "Rival & Campeão",
    partner: "Blastoise & Pidgeot",
    style: "Tático & Agressivo",
    quote: "Cheire você mais tarde!",
    bio: "Neto do Prof. Carvalho e rival eterno de Red. Conquistou o topo da Liga Pokémon de Kanto e mais tarde assumiu como Líder do Ginásio de Viridian.",
    homeTown: "Pallet Town",
  },
  {
    id: "leaf-gen3",
    name: "Leaf",
    ...SPRITE,
    region: "Kanto",
    generation: "Geração I / III",
    title: "Treinadora de Pallet",
    partner: "Venusaur",
    style: "Estratégia & Equilíbrio",
    quote: "Pronta para qualquer desafio!",
    bio: "Determinada e corajosa treinadora que explorou as Ilhas Sevii e construiu laços inabaláveis com Pokémon versáteis por toda a região de Kanto.",
    homeTown: "Pallet Town",
  },
  {
    id: "ethan-gen2",
    name: "Ethan",
    ...SPRITE,
    region: "Johto",
    generation: "Geração II / IV",
    title: "Campeão de Johto",
    partner: "Typhlosion",
    style: "Ataque Rápido",
    quote: "Nada supera a emoção da jornada!",
    bio: "Partiu de New Bark Town com entusiasmo contagiante. Conquistou 16 insígnias ao cruzar Johto e Kanto, frustrando os planos remanescentes da Equipe Rocket.",
    homeTown: "New Bark Town",
  },
  {
    id: "lyra",
    name: "Lyra",
    ...SPRITE,
    region: "Johto",
    generation: "Geração II / IV",
    title: "Exploradora de Johto",
    partner: "Meganium & Marill",
    style: "Suporte & Harmonia",
    quote: "Amizade é a chave da força!",
    bio: "Aventureira carismática que viaja sempre acompanhada de seus parceiros fora da Pokébola. Domina a navegação por Johto e o uso do Pokégear.",
    homeTown: "New Bark Town",
  },
  {
    id: "brendan-gen3",
    name: "Brendan",
    ...SPRITE,
    region: "Hoenn",
    generation: "Geração III",
    title: "Campeão de Hoenn",
    partner: "Sceptile & Swampert",
    style: "Versatilidade Natural",
    quote: "Os mares e vulcões não vão nos parar!",
    bio: "Filho do Líder Norman de Petalburg. Interveio no conflito primordial entre Groudon e Kyogre para restaurar a ordem natural e conquistar a Liga Hoenn.",
    homeTown: "Littleroot Town",
  },
  {
    id: "may-gen3",
    name: "May",
    ...SPRITE,
    region: "Hoenn",
    generation: "Geração III",
    title: "Coordenadora & Campeã",
    partner: "Blaziken",
    style: "Acrobático & Fogo",
    quote: "Com estilo, precisão e coração!",
    bio: "Filha do Prof. Birch, une a técnica apurada dos Pokémon Contests com o poder avassalador de seu Blaziken em combates de alto nível.",
    homeTown: "Littleroot Town",
  },
  {
    id: "lucas-gen4pt",
    name: "Lucas",
    ...SPRITE,
    region: "Sinnoh",
    generation: "Geração IV",
    title: "Pesquisador & Campeão",
    partner: "Torterra & Infernape",
    style: "Defesa Sólida & Análise",
    quote: "A sabedoria vence batalhas.",
    bio: "Assistente dedicado do Prof. Rowan em Sandgem. Estudou a história dos mitos de Sinnoh e enfrentou os perigos cósmicos do Distortion World.",
    homeTown: "Twinleaf Town",
  },
  {
    id: "dawn-gen4pt",
    name: "Dawn",
    ...SPRITE,
    region: "Sinnoh",
    generation: "Geração IV",
    title: "Mestre Coordenadora",
    partner: "Piplup",
    style: "Elegante & Determinada",
    quote: "Não precisa se preocupar!",
    bio: "Confiante e cheia de atitude, provou que criatividade e sincronia entre treinador e Pokémon são capazes de superar os maiores desafios de Sinnoh.",
    homeTown: "Twinleaf Town",
  },
  {
    id: "cynthia-gen4",
    name: "Cynthia",
    ...SPRITE,
    region: "Sinnoh",
    generation: "Geração IV",
    title: "Campeã Suprema",
    partner: "Garchomp",
    style: "Implacável & Completo",
    quote: "Quando vidas se cruzam, algo nasce!",
    bio: "Arqueóloga e Campeã lendária de Sinnoh. Famosa por sua erudição sobre lendas antigas e por um time equilibrado que impõe respeito a qualquer oponente.",
    homeTown: "Celestic Town",
  },
  {
    id: "n",
    name: "N",
    ...SPRITE,
    region: "Unova",
    generation: "Geração V",
    title: "Herói dos Ideais",
    partner: "Zoroark & Reshiram",
    style: "Conexão Natural",
    quote: "Ouço a voz e o coração dos Pokémon.",
    bio: "Misterioso e nobre, possui a rara habilidade de dialogar com Pokémon. Guiado por seus ideais, busca um futuro de genuína convivência e respeito.",
    homeTown: "Castelo de N",
  },
  {
    id: "leon",
    name: "Leon",
    ...SPRITE,
    region: "Galar",
    generation: "Geração VIII",
    title: "Campeão Invencível",
    partner: "Charizard",
    style: "Hiperofensivo",
    quote: "Tenha um tempo de campeão!",
    bio: "O ícone da Liga Galar, famoso por seu carisma, seu senso de direção desastroso e seu Charizard colossal que permaneceu invicto por anos a fio.",
    homeTown: "Postwick",
  },
];

const trainerById = new Map(TRAINERS.map((t) => [t.id, t]));

export function isTrainerId(value: string): value is TrainerId {
  return trainerById.has(value as TrainerId);
}

export function isReplaceableTrainer(current: string | null | undefined): boolean {
  return !current || !isTrainerId(current);
}

export function getTrainer(id: string): TrainerDefinition | undefined {
  return isTrainerId(id) ? trainerById.get(id) : undefined;
}

export function trainerSpriteUrl(id: TrainerId): string {
  return `/trainers/${id}.png`;
}
