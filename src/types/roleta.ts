export interface WheelSlice {
  id: string;
  label: string;
  color: string;
  textColor: string;
}

export const FESTIVE_PALETTE: Array<{ bg: string; text: string }> = [
  { bg: '#b91c22', text: '#fff8ec' },
  { bg: '#0c6e37', text: '#fff8ec' },
  { bg: '#e8dec8', text: '#1a120e' },
  { bg: '#961218', text: '#fff8ec' },
  { bg: '#0e592f', text: '#fff8ec' },
  { bg: '#dfd3bc', text: '#1a120e' },
];

export const DEFAULT_WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'item-1',
    label: 'Troca de Presente com Quem Quiser 🔄',
    color: '#b91c22',
    textColor: '#fff8ec',
  },
  {
    id: 'item-2',
    label: 'Protege Seu Presente (Imune a Trocas) 🛡️',
    color: '#0c6e37',
    textColor: '#fff8ec',
  },
  {
    id: 'item-3',
    label: 'Abre o Presente Agora 🎁',
    color: '#e8dec8',
    textColor: '#1a120e',
  },
  {
    id: 'item-4',
    label: 'Espia 1 Presente Antes da Hora 👀',
    color: '#961218',
    textColor: '#fff8ec',
  },
  {
    id: 'item-5',
    label: 'Troca com o Presente da Sua Direita ➡️',
    color: '#0e592f',
    textColor: '#fff8ec',
  },
  {
    id: 'item-6',
    label: 'Obriga Dois Jogadores a Trocarem 🔀',
    color: '#dfd3bc',
    textColor: '#1a120e',
  },
  {
    id: 'item-7',
    label: 'Ganha um Vale-Chocolate Bônus 🍫',
    color: '#b91c22',
    textColor: '#fff8ec',
  },
  {
    id: 'item-8',
    label: 'Escolhe Quem Abre o Próximo 👉',
    color: '#0c6e37',
    textColor: '#fff8ec',
  },
];

export type SceneModelId =
  | 'wheel'
  | 'glassDome'
  | 'globeBase'
  | 'ground'
  | 'pathways'
  | 'auroraSky'
  | 'snowfall'
  | 'b612Planet'
  | 'houses'
  | 'pines'
  | 'pineLights'
  | 'elves'
  | 'reindeer'
  | 'snowmen'
  | 'foxes'
  | 'bunnies'
  | 'owls'
  | 'sleigh'
  | 'pickupStations'
  | 'campfire'
  | 'telescope'
  | 'signpost'
  | 'drum'
  | 'lamps'
  | 'benches'
  | 'gifts'
  | 'candyCanes';

export type SceneModelVisibility = Record<SceneModelId, boolean>;

export const DEFAULT_SCENE_MODEL_VISIBILITY: SceneModelVisibility = {
  wheel: true,
  glassDome: true,
  globeBase: true,
  ground: true,
  pathways: true,
  auroraSky: true,
  snowfall: true,
  b612Planet: true,
  houses: true,
  pines: true,
  pineLights: true,
  elves: true,
  reindeer: true,
  snowmen: true,
  foxes: true,
  bunnies: true,
  owls: true,
  sleigh: true,
  pickupStations: true,
  campfire: true,
  telescope: true,
  signpost: true,
  drum: true,
  lamps: true,
  benches: true,
  gifts: true,
  candyCanes: true,
};

export interface SceneModelCatalogItem {
  id: SceneModelId;
  label: string;
  description: string;
}

export interface SceneModelCatalogSection {
  title: string;
  items: SceneModelCatalogItem[];
}

export const SCENE_MODEL_SECTIONS: SceneModelCatalogSection[] = [
  {
    title: 'Globo e Estrutura',
    items: [
      {
        id: 'wheel',
        label: 'Roleta Natalina',
        description: 'Roda gigante dos prêmios, moldura luminosa, estandarte e botão GIRAR.',
      },
      {
        id: 'glassDome',
        label: 'Domo de vidro',
        description: 'Cúpula de vidro congelado e cristalino que envolve toda a vila.',
      },
      {
        id: 'globeBase',
        label: 'Base e laço do globo',
        description: 'Pedestal torneado em madeira, pés, plaqueta dourada e laço vermelho.',
      },
      {
        id: 'ground',
        label: 'Terreno de neve',
        description: 'Chão da praça central e colinas nevadas dentro do globo.',
      },
      {
        id: 'pathways',
        label: 'Caminhos de pedra',
        description: 'Calçadas de tijolos e pedras que ligam a praça às cabanas.',
      },
      {
        id: 'auroraSky',
        label: 'Aurora boreal e estrelas',
        description: 'Céu noturno estrelado, lua e faixas luminosas da aurora boreal.',
      },
      {
        id: 'snowfall',
        label: 'Neve caindo e névoa',
        description: 'Partículas de flocos de neve caindo e névoa baixa ao redor da floresta.',
      },
      {
        id: 'b612Planet',
        label: 'Asteroide B-612 (Pequeno Príncipe)',
        description: 'Planeta celeste com a rosa, vulcão e baobás brilhando no céu ou visto no telescópio.',
      },
    ],
  },
  {
    title: 'Floresta e Construções',
    items: [
      {
        id: 'houses',
        label: 'Cabanas da vila',
        description: 'Oficina, padaria, confeitaria, chalé alpino, correio, pousada e casa da floresta.',
      },
      {
        id: 'pines',
        label: 'Pinheiros da floresta',
        description: 'Troncos, folhagem e camada de neve dos pinheiros ao redor da vila.',
      },
      {
        id: 'pineLights',
        label: 'Luzes e enfeites dos pinheiros',
        description: 'Pisca-piscas animados, estrelas no topo e bolas coloridas nos pinheiros.',
      },
    ],
  },
  {
    title: 'Personagens e Animais',
    items: [
      {
        id: 'elves',
        label: 'Duendes',
        description: 'Duendes animados pela praça, cabanas, trenó e fogueira.',
      },
      {
        id: 'reindeer',
        label: 'Renas',
        description: 'Rudolph, Dasher, Comet e Blitzen (inclusive para alimentar e cavalgar).',
      },
      {
        id: 'snowmen',
        label: 'Bonecos de neve',
        description: 'Bonecos de neve com cartola e cachecol que contam piadas na vila.',
      },
      {
        id: 'foxes',
        label: 'Raposas do Ártico',
        description: 'Raposas que passeiam pelas trilhas nevadas e aceitam carinho.',
      },
      {
        id: 'bunnies',
        label: 'Coelhos da neve',
        description: 'Coelhos saltitantes pela floresta que gostam de cenoura e maçã.',
      },
      {
        id: 'owls',
        label: 'Corujas-das-neves',
        description: 'Corujas empoleiradas nos telhados, placa e postes que contam curiosidades.',
      },
    ],
  },
  {
    title: 'Objetos da Vila',
    items: [
      {
        id: 'sleigh',
        label: 'Trenó e carroça do Noel',
        description: 'Trenó vermelho com dourado e carroça carregada de presentes.',
      },
      {
        id: 'pickupStations',
        label: 'Pontos de coleta e lago',
        description: 'Cocho de cenoura, lago congelado, pomar, mesa de biscoitos, expositor de bengalas e caixa de presentes.',
      },
      {
        id: 'campfire',
        label: 'Fogueira central',
        description: 'Braseiro aceso com lenha e chamas na clareira leste.',
      },
      {
        id: 'telescope',
        label: 'Telescópio e planeta B-612',
        description: 'Luneta de latão na colina sudoeste e o asteroide do Pequeno Príncipe.',
      },
      {
        id: 'signpost',
        label: 'Placa Polo Norte',
        description: 'Poste de madeira entalhado com placas direcionais na praça.',
      },
      {
        id: 'drum',
        label: 'Tambor cerimonial',
        description: 'Tambor festivo ao lado direito da roleta.',
      },
      {
        id: 'lamps',
        label: 'Postes de iluminação',
        description: 'Postes ornamentais com lanternas acesas ao longo das calçadas.',
      },
      {
        id: 'benches',
        label: 'Banquinhos e tocos',
        description: 'Bancos de praça onde é possível sentar e tocos de madeira.',
      },
      {
        id: 'gifts',
        label: 'Caixas de presente',
        description: 'Presentes embrulhados espalhados pela praça e pelas casas.',
      },
      {
        id: 'candyCanes',
        label: 'Bengalas doces gigantes',
        description: 'Bengalas listradas decorando os cantos das calçadas.',
      },
    ],
  },
];

export type RoletaFpsLimit = 'unlimited' | 'vsync' | '144' | '120' | '60';

