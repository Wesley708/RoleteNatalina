import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  DEFAULT_SCENE_MODEL_VISIBILITY,
  SceneModelId,
  SceneModelVisibility,
  WheelSlice,
} from '../types/roleta';
export type { SceneModelId, SceneModelVisibility };
import { roletaAudio } from './roletaAudio';
import {
  createAlpineStoneTexture,
  createCandyStripeTexture,
  createMistSpriteTexture,
  createSnowflakeSpriteTexture,
  createStumpTopTexture,
  createWoodTexture,
} from './roletaTextures';
import {
  AnimatedActor,
  createArcticFox,
  createDrum,
  createElf,
  createInstancedCandyCanes,
  createInstancedGiftBoxes,
  createInstancedStumps,
  createPineArchetype,
  createReindeer,
  createSnowBunny,
  createSnowman,
  createSnowOwl,
  ElfCheerStyle,
  InstancedCandyCaneSpec,
  InstancedGiftBoxSpec,
  InstancedStumpSpec,
  SharedSceneMaterials,
} from './roletaCharacters';
import {
  createLowPolyVillageReindeer,
  type LowPolyHarnessTheme,
  type VillageReindeerModelType,
} from './lowPolyReindeerLoader';
import {
  createAppleOrchardStation,
  createBakeryCookieStation,
  createCampfireBrazier,
  createFrozenPondStation,
  createGiftPickupStation,
  createGiftWagon,
  createInstancedFestiveBenches,
  createInstancedStreetLamps,
  createNorthPoleSignpost,
  createReindeerHitchStation,
  createSantaSleigh,
  createSweetshopCandyStation,
  createVillagePathway,
  InstancedFestiveBenchSpec,
  InstancedStreetLampSpec,
  VillageHouseVariant,
  VillagePickupItem,
  VillagePickupStation,
  createWorkshopCabin,
} from './roletaProps360';
import {
  buildWheelRig,
  WHEEL_CENTER_Y,
  WHEEL_PLAZA_RADIUS,
} from './roletaWheel';
import { createAuroraSky } from './roletaAurora';
import { createGiftRevealRig } from './roletaGiftReveal';
import {
  CircleCollider,
  createFirstPersonController,
  FESTIVE_HAND_ITEMS,
  FirstPersonHandItem,
} from './roletaFirstPerson';
export { FESTIVE_HAND_ITEMS };
export type { FirstPersonHandItem, VillagePickupItem };
import {
  createSnowGlobeEnclosure,
  SNOW_GLOBE_CENTER_Y,
  SNOW_GLOBE_RADIUS,
  SNOW_GLOBE_SPHERE_R,
} from './roletaSnowGlobe';
import {
  B612_PLANET_POS,
  createLittlePrincePlanet,
  createObservatoryTelescope,
  createTelescopeZoomFxRig,
  TELESCOPE_DEFAULT_ZOOM,
  TELESCOPE_MAX_PITCH_OFFSET,
  TELESCOPE_MAX_YAW_OFFSET,
  TELESCOPE_MAX_ZOOM,
  TELESCOPE_MIN_ZOOM,
  TELESCOPE_VILLAGE_POS,
} from './roletaTelescope';

export type RoletaCameraMode = 'firstPerson' | 'outside';
export type RoletaQualityMode = 'medium' | 'high';

export interface HardwareCapabilities {
  isSoftwareGl: boolean;
  isLowEnd: boolean;
  isMobileHardware: boolean;
  recommendedPixelRatio: number;
  recommendedQuality: RoletaQualityMode;
}

let cachedHardwareCapabilities: HardwareCapabilities | null = null;

export function detectHardwareCapabilities(): HardwareCapabilities {
  if (cachedHardwareCapabilities) return cachedHardwareCapabilities;
  if (typeof window === 'undefined') {
    return {
      isSoftwareGl: false,
      isLowEnd: false,
      isMobileHardware: false,
      recommendedPixelRatio: 1,
      recommendedQuality: 'medium',
    };
  }

  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTouchOnly =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    !window.matchMedia('(pointer: fine)').matches;
  const isMobileHardware = isMobileUa || (isTouchOnly && window.innerWidth < 1100);

  let gpu = '';
  let maxTexSize = 4096;
  let hasGl = false;
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const gl =
      probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      probe.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (gl) {
      hasGl = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      gpu = String(gl.getParameter(param) || '');
      maxTexSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    probe.width = 0;
    probe.height = 0;
  } catch {
    hasGl = false;
  }

  if (!hasGl) {
    cachedHardwareCapabilities = {
      isSoftwareGl: true,
      isLowEnd: true,
      isMobileHardware,
      recommendedPixelRatio: 1.0,
      recommendedQuality: 'medium',
    };
    return cachedHardwareCapabilities;
  }

  const cores = navigator.hardwareConcurrency || 4;
  const rawMemory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const memoryGB = typeof rawMemory === 'number' ? rawMemory : null;

  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Microsoft Basic/i.test(
    gpu
  );

  const midDesktopGpu =
    /Iris|UHD|HD\s*\d|GeForce\s*(GT|MX)\s*\d|Radeon\s*(R[2-7]|HD|Vega\s*[368])|GTX\s*(10[56]0|9[56]0|7\d\d)|RX\s*(4\d\d|5[567]0)/i.test(
      gpu
    );
  const strongDesktopGpu =
    /RTX|GTX\s*(10[78]0|16[56]\d|9[78]0)|Radeon\s*RX\s*[56789]\d\d\d?|Radeon\s*Pro|Apple M\d|Arc\s*A\d|Quadro\s*RTX/i.test(
      gpu
    );

  let recommendedQuality: RoletaQualityMode = 'medium';

  if (!isSoftwareGl && maxTexSize >= 4096) {
    if (strongDesktopGpu && cores >= 6 && (memoryGB === null || memoryGB >= 8)) {
      recommendedQuality = 'high';
    } else if (
      !midDesktopGpu &&
      !/Intel/i.test(gpu) &&
      cores >= 8 &&
      memoryGB !== null &&
      memoryGB >= 8 &&
      maxTexSize >= 16384
    ) {
      recommendedQuality = 'high';
    }
  }

  const isLowEnd = recommendedQuality === 'medium';
  const dpr = window.devicePixelRatio || 1;
  const recommendedPixelRatio =
    recommendedQuality === 'medium' ? Math.min(dpr, 1.15) : Math.min(dpr, 1.5);

  cachedHardwareCapabilities = {
    isSoftwareGl,
    isLowEnd,
    isMobileHardware,
    recommendedPixelRatio,
    recommendedQuality,
  };
  return cachedHardwareCapabilities;
}

export interface ElfTipBubbleInfo {
  id: number;
  icon: string;
  title: string;
  text: string;
  elfRole?: string;
}

export type TipBubbleSpeaker = 'elf' | 'owl' | 'snowman';
export type TipBubbleIcon =
  | VillagePickupItem
  | 'heart'
  | 'star'
  | 'moon'
  | 'snowflake'
  | 'note';

export interface CharacterDialogueEntry {
  icon: string;
  bubbleIcon: TipBubbleIcon;
  title: string;
  text: string;
}

export const ELF_GAMEPLAY_TIPS: CharacterDialogueEntry[] = [
  {
    icon: '💡',
    bubbleIcon: 'star',
    title: 'Aurora na Ponta dos Dedos',
    text: 'Aperte F (ou toque no globo lá em cima) para chacoalhar a vila! A aurora boreal dança e a neve ganha brilho mágico.',
  },
  {
    icon: '🍪',
    bubbleIcon: 'cookie',
    title: 'Mimos pela Vila',
    text: 'Pegue cenoura, maçã, peixe, biscoito, bengala ou presente pela vila e entregue aos moradores — nós duendes amamos doces!',
  },
  {
    icon: '🦌',
    bubbleIcon: 'candycane',
    title: 'Galope Turbinado das Renas',
    text: 'Mime a mesma rena 3 vezes com cenoura, maçã ou bengala! Com confiança máxima, monte nela e segure Shift para voar na neve.',
  },
  {
    icon: '🥕',
    bubbleIcon: 'carrot',
    title: 'Saltos sobre a Neve',
    text: 'Enquanto cavalga uma rena, aperte Espaço (ou o botão de pulo) para dar saltos altos sobre os bancos e montes de neve!',
  },
  {
    icon: '🐰',
    bubbleIcon: 'heart',
    title: 'Carinho nos Bichinhos',
    text: 'Com as mãos livres, faça carinho nos coelhos e raposas! E lembre: coelhos adoram cenoura, raposas preferem peixe e corujas amam maçã e peixe.',
  },
  {
    icon: '❄️',
    bubbleIcon: 'snowflake',
    title: 'Guerra de Neve Amigável',
    text: 'Jogue bolas de neve na gente para começar uma brincadeira! Mas fique esperto: alguns duendes devolvem a mira na hora!',
  },
  {
    icon: '🎯',
    bubbleIcon: 'note',
    title: 'Sino Dourado & Placas Secretas',
    text: 'Quer testar a pontaria? Acerte uma bola de neve no sino dourado da roleta ou nas placas de madeira para ouvir um som especial!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'moon',
    title: 'Vozes dos Telhados & Praças',
    text: 'Converse com as corujas nos telhados para ouvir curiosidades do Natal, e com os bonecos de neve para rir de piadas geladas!',
  },
  {
    icon: '🔥',
    bubbleIcon: 'apple',
    title: 'Fogueira & Descanso na Praça',
    text: 'Sente-se nos bancos da praça ou aqueça as mãos na fogueira central! A gente adora se reunir ali para assar guloseimas.',
  },
  {
    icon: '🔭',
    bubbleIcon: 'star',
    title: 'O Pequeno Príncipe no Céu',
    text: 'Espie pela luneta de latão na colina sudoeste! Mova devagar o telescópio para acompanhar o Pequeno Príncipe e a Rosa conversando.',
  },
  {
    icon: '🎪',
    bubbleIcon: 'moon',
    title: 'Passeio Fora do Globo',
    text: 'Aperte Q a qualquer momento para voar pelo lado de fora do domo de vidro e admirar as constelações ao redor da roleta!',
  },
  {
    icon: '🎁',
    bubbleIcon: 'gift',
    title: 'Roleta de Prêmios',
    text: 'Gire a roleta no botão dourado da praça ou pelo menu! Na engrenagem (C), você ainda pode editar todas as fatias e prêmios.',
  },
];

export const OWL_CHRISTMAS_TRIVIA: CharacterDialogueEntry[] = [
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'Árvores de Luzes Antigas',
    text: 'Uhuu! As primeiras árvores de Natal decoradas surgiram na Alemanha no século XVI, enfeitadas com maçãs vermelhas, nozes e velinhas acesas.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'note',
    title: 'Jingle Bells no Espaço',
    text: 'Em 1965, astronautas da missão Gemini 6 tocaram "Jingle Bells" com gaita e guizos em órbita — foi a primeira música tocada fora da Terra!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'gift',
    title: 'O CEP Secreto do Noel',
    text: 'No Canadá existe um código postal oficial só para o Papai Noel: H0H 0H0! Voluntários respondem milhões de cartinhas de crianças do mundo todo.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'moon',
    title: 'Segredo das Corujas-das-Neves',
    text: 'Nós temos penas fofinhas até nos dedos para caminhar no gelo sem sentir frio — e podemos girar a cabeça até 270 graus sem mover o corpo!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'Gigante Flutuante do Brasil',
    text: 'Sabia que o Brasil já entrou para os recordes com a maior árvore de Natal flutuante do mundo, iluminando as águas da Lagoa no Rio de Janeiro?',
  },
  {
    icon: '🦉',
    bubbleIcon: 'gift',
    title: 'Meias Perto da Lareira',
    text: 'Pendurar meias na lareira vem da lenda de São Nicolau, que deixou saquinhos de ouro caírem direto dentro delas pela chaminé durante a noite.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'heart',
    title: 'O Primeiro Cartão de Natal',
    text: 'O primeiro cartão de Natal impresso nasceu em Londres, em 1843, criado por Sir Henry Cole — e desde então já levou bilhões de abraços.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'A História de Rudolph',
    text: 'Rudolph, a rena do nariz vermelho, nasceu em 1939 num livrinho ilustrado de Robert L. May para arrancar sorrisos em noites frias de nevasca.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'apple',
    title: 'Guirlandas de Boas-Vindas',
    text: 'Na antiguidade, ramos verdes em círculo simbolizavam a vida eterna que resiste ao inverno — por isso penduramos guirlandas nas portas!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'snowflake',
    title: 'O Silêncio Mágico da Neve',
    text: 'Quando neva muito, a vila parece em paz absoluta porque os flocos fofos criam milhões de almofadinhas de ar que absorvem o som.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'O Primeiro Presépio da História',
    text: 'Foi São Francisco de Assis quem montou o primeiro presépio vivo do mundo, em 1223, numa gruta na Itália, usando palha, um boi e um jumento reais!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'Luzes Elétricas na Árvore',
    text: 'As primeiras luzinhas elétricas natalinas foram criadas em 1882 por Edward Johnson, sócio de Thomas Edison, aposentando as perigosas velas de cera.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'note',
    title: 'Noite Feliz no Violão',
    text: 'A canção "Noite Feliz" nasceu em 1818 na Áustria. Como o órgão da paróquia quebrou por causa de ratos no fole, a melodia foi composta no violão!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'candycane',
    title: 'Origem da Bengala Doce',
    text: 'A bengala doce listrada foi criada na Alemanha com o formato curvo do cajado dos pastores, para manter o coral de crianças em silêncio na igreja.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'moon',
    title: 'Olhos que Mudam de Cor',
    text: 'As renas do Ártico mudam a cor dos olhos: dourados no verão e azul-escuro profundo no inverno! Isso ajuda a enxergar melhor na escuridão polar.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'cookie',
    title: 'Bonecos de Gengibre Reais',
    text: 'A Rainha Elizabeth I da Inglaterra foi quem popularizou os bonecos de biscoito de gengibre: seus cozinheiros moldavam o doce com o rosto dos convidados!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'snowflake',
    title: 'Cristais Únicos de Neve',
    text: 'Cada floco de neve é uma escultura de gelo hexagonal única! As combinações de umidade e temperatura na nuvem tornam impossível achar dois idênticos.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'A Estrela no Céu Antigo',
    text: 'Astrônomos apontam que a lendária Estrela de Belém pode ter sido uma raríssima conjunção brilhante entre os planetas Júpiter e Saturno no céu noturno.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'cookie',
    title: 'A Lenda do Panetone',
    text: 'Conta a lenda italiana que um humilde ajudante de padaria chamado Toni criou um pão doce com frutas para salvar a ceia de um nobre em Milão: o "Pane di Toni"!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'moon',
    title: 'A Noite Mais Longa do Ano',
    text: 'O solstício de inverno no hemisfério norte é a noite mais longa de todas. As luzes acesas nas janelas eram convites de esperança para o retorno do sol.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'gift',
    title: 'A Trégua de Natal de 1914',
    text: 'Na Primeira Guerra Mundial, soldados inimigos cessaram fogo na véspera de Natal: saíram das trincheiras, cantaram Noite Feliz e trocaram doces na neve.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'Terra Mais Brilhante do Espaço',
    text: 'Imagens de satélites da NASA revelam que cidades do mundo inteiro chegam a ficar até 50% mais iluminadas durante as semanas de celebração do Natal!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'apple',
    title: 'O Rito da Ceia à Meia-Noite',
    text: 'A tradição de cear na véspera (dia 24) veio dos antigos banquetes de vigília sagrada, que só eram servidos após a missa e os sinos tocarem à meia-noite.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'snowflake',
    title: 'Voo 100% Silencioso',
    text: 'Nossas asas têm franjas aveludadas que quebram a turbulência do ar. Podemos voar a centímetros de uma presa na neve sem fazer o menor barulho!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'gift',
    title: 'O Vermelho do Bom Velhinho',
    text: 'Embora muitos achem que o traje vermelho veio de refrigerantes, ele já aparecia em ilustrações de Thomas Nast na década de 1870, inspirado em mantos episcopais.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'heart',
    title: 'O Beijo sob o Visco',
    text: 'A planta de visco verde nos portais vem de antigas lendas celtas e nórdicas: passar sob ela era sinal de amizade e paz duradoura entre famílias.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'O Balé Quebra-Nozes',
    text: 'O famoso balé Quebra-Nozes de Tchaikovsky estreou em 1892 na Rússia. Hoje, é encenado em quase todos os teatros do mundo durante as festas de fim de ano.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'fish',
    title: 'Ceia dos Sete Peixes',
    text: 'Na Itália e em famílias mediterrâneas, a véspera de Natal costuma ter a "Festa dos Sete Peixes", uma refeição farta de frutos do mar antes da missa.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'snowflake',
    title: 'Tradição Curiosa no Japão',
    text: 'No Japão, uma campanha promocional em 1974 transformou baldes de frango frito no prato mais disputado do Natal, com reservas feitas semanas antes!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'candycane',
    title: 'Velocidade Mágica do Trenó',
    text: 'Físicos já calcularam: para visitar todas as crianças no mundo em uma noite, o trenó do Papai Noel precisaria cruzar os fusos horários a mais de 1.000 km/s!',
  },
  {
    icon: '🦉',
    bubbleIcon: 'star',
    title: 'Vila Encantada de Rovaniemi',
    text: 'Na Lapônia finlandesa existe uma vila natalina real no Círculo Polar Ártico, onde visitantes podem cruzar a linha polar e ver auroras boreais quase toda noite.',
  },
  {
    icon: '🦉',
    bubbleIcon: 'apple',
    title: 'Castanhas Quentes na Neve',
    text: 'Assar castanhas portuguesas na brasa ao ar livre é uma das memórias mais antigas de inverno na Europa, aquecendo os dedos e enchendo as ruas de aroma doce.',
  },
];

export const SNOWMAN_CHRISTMAS_JOKES: CharacterDialogueEntry[] = [
  {
    icon: '⛄',
    bubbleIcon: 'carrot',
    title: 'Sumiço Misterioso',
    text: 'Acordar sem nariz não é o pior. O pior é cruzar com um coelho mastigando feliz e fingindo que nunca te viu na vida!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'snowflake',
    title: 'Convite Suspeito',
    text: 'Os duendes vivem me chamando pra "esquentar as mãos" na fogueira da praça. Eu até gosto deles, mas isso já tá com cara de cilada!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'snowflake',
    title: 'Parentes Voando',
    text: 'Eu fico tenso nessa guerra de bolas de neve! Pra vocês é diversão, mas pra mim vocês estão literalmente arremessando meus parentes!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'star',
    title: 'Elegância Incompleta',
    text: 'Me deram cachecol e cartola chique, mas esqueceram das pernas. Se aparecer um cachorro curioso aqui na praça, eu tô indefeso!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'carrot',
    title: 'Terremoto no Globo',
    text: 'Morar num globo de neve é paz pura... até você apertar F, chacoalhar tudo e eu ter que catar meu nariz no meio da nevasca!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'gift',
    title: 'Pedido de Férias',
    text: 'Na cartinha pro Papai Noel, pedi férias na praia do Nordeste. Ele me mandou um balde de plástico e um bilhete: "Nem tente."',
  },
  {
    icon: '⛄',
    bubbleIcon: 'snowflake',
    title: 'Clima no Trabalho',
    text: 'Todo mundo reclama de "clima frio no trabalho", menos eu: se a oficina esquentar dez graus, eu viro poça no meio do expediente!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'heart',
    title: 'Fora Congelante',
    text: 'Tentei puxar papo com a boneca de neve da outra rua e tomei um fora: ela disse que eu sou frio demais e sem coração. Injustiça!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'candycane',
    title: 'Turbinada na Veia',
    text: 'As renas disfarçam, mas depois da terceira cenoura já saem correndo igual quem lembrou na esquina que deixou o fogão ligado!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'cookie',
    title: 'Tentação Perigosa',
    text: 'Falaram que chocolate quente cura qualquer tristeza. Fui cheirar a caneca de perto e quase evaporei antes do primeiro gole!',
  },
  {
    icon: '⛄',
    bubbleIcon: 'moon',
    title: 'Reflexo no Lago',
    text: 'Fui conferir meu visual no lago congelado e levei um susto: "Ué, quem empilhou três bolas de sorvete com uns carvões?!"',
  },
  {
    icon: '⛄',
    bubbleIcon: 'snowflake',
    title: 'Dezembro no Brasil',
    text: 'Enquanto metade do Brasil derrete no calor de dezembro, eu tô aqui num resort vip de ar-condicionado natural. Privilégios!',
  },
];

export interface RoletaViewportHandle {
  spin: () => void;
  setFirstPersonKey: (code: string, down: boolean) => void;
  setFirstPersonMoveStick: (x: number, y: number) => void;
  triggerFirstPersonJump: () => void;
  triggerFirstPersonThrow: () => void;
  setFirstPersonHeldItem: (item: FirstPersonHandItem) => void;
  toggleMountReindeer: () => void;
  interactCarrotOrReindeer: () => void;
  dismissElfTip: () => void;
  exitTelescope: () => void;
  adjustTelescopeZoom: (delta: number) => void;
  setTelescopeZoom: (zoom: number) => void;
  shakeGlobe: (impulse?: number) => void;
  enterFirstPerson: (capturePointer?: boolean) => void;
  setUiBlocked: (blocked: boolean) => void;
  requestPointerLock: () => void;
  exportGlb: () => Promise<void>;
  exportPng: () => void;
}

export type VisualActorKind = 'bunny' | 'fox' | 'owl' | 'reindeer' | 'elf' | 'snowman';

export type VisualToastInfo =
  | {
      kind: 'pickup';
      item: VillagePickupItem;
      targets: VisualActorKind[];
    }
  | {
      kind: 'loved';
      target: VisualActorKind;
      item: VillagePickupItem;
      trustLevel?: number;
    }
  | {
      kind: 'rejected';
      target: VisualActorKind;
      preferred: VillagePickupItem[];
    }
  | {
      kind: 'pet';
      target: 'bunny' | 'fox';
    }
  | {
      kind: 'warm';
      done?: boolean;
    }
  | {
      kind: 'stowed';
    };

export type HoverTargetInfo =
  | { kind: 'pickup'; item: VillagePickupItem }
  | { kind: 'give'; target: VisualActorKind; item: VillagePickupItem }
  | { kind: 'mount' }
  | { kind: 'dismount' }
  | { kind: 'pet'; target: 'bunny' | 'fox' }
  | { kind: 'talk'; target: 'elf' | 'owl' | 'snowman' }
  | { kind: 'telescope' }
  | { kind: 'campfire'; active?: boolean }
  | { kind: 'bench'; sitting?: boolean };

export const ITEM_LOVED_BY: Record<VillagePickupItem, VisualActorKind[]> = {
  carrot: ['bunny', 'reindeer', 'snowman'],
  apple: ['bunny', 'fox', 'owl', 'reindeer', 'elf'],
  fish: ['fox', 'owl'],
  cookie: ['elf', 'fox'],
  candycane: ['elf', 'reindeer'],
  gift: ['elf'],
};

export const ACTOR_PREFERRED_ITEMS: Record<VisualActorKind, VillagePickupItem[]> = {
  bunny: ['carrot', 'apple'],
  fox: ['fish', 'cookie', 'apple'],
  owl: ['fish', 'apple'],
  reindeer: ['carrot', 'apple', 'candycane'],
  elf: ['cookie', 'candycane', 'gift', 'apple'],
  snowman: ['carrot'],
};

export interface ReindeerPromptInfo {
  nearbyName: string | null;
  mountedName: string | null;
  ridingCueVisible: boolean;
  heldItem: FirstPersonHandItem;
  hasCarrot: boolean;
  nearCarrotStation: boolean;
  pickupStationItem: VillagePickupItem | null;
  nearbyTrustLevel: number;
  mountedTrustLevel: number;
  petAnimalKind: 'fox' | 'bunny' | null;
  petAnimalLabel: string | null;
  aimedElf: boolean;
  aimedOwl: boolean;
  aimedSnowman: boolean;
  aimedTelescope: boolean;
  aimedBench?: boolean;
  seatLabel?: string | null;
  isSitting?: boolean;
  aimedCampfire?: boolean;
  isWarming?: boolean;
  isFlying?: boolean;
  telescopeActive: boolean;
  telescopeYawNorm: number;
  telescopePitchNorm: number;
  telescopeZoom?: number;
  telescopeZoomPulse?: number;
  hoverTarget: HoverTargetInfo | null;
  visualToast: VisualToastInfo | null;
}

interface RoletaViewportProps {
  slices: WheelSlice[];
  winner?: WheelSlice | null;
  cameraMode?: RoletaCameraMode;
  qualityMode?: RoletaQualityMode;
  lookSensitivity?: number;
  uiBlocked?: boolean;
  onSpinStart: () => void;
  onSpinComplete: (winner: WheelSlice) => void;
  onHubClick?: () => void;
  onDismissReveal?: () => void;
  onPointerLockChange?: (locked: boolean) => void;
  onTransitionChange?: (transitioning: boolean) => void;
  onReindeerPromptChange?: (prompt: ReindeerPromptInfo) => void;
  onElfTipShow?: (tip: ElfTipBubbleInfo | null) => void;
  onElfTipMove?: (x: number, y: number, visible: boolean) => void;
  onPlayerSnowballHit?: () => void;
  showFps?: boolean;
  onFpsChange?: (fps: number) => void;
  modelVisibility?: SceneModelVisibility;
  reindeerModelStyle?: 'blender' | 'procedural' | 'lowpoly';
}

const INSIDE_WHEEL_SCALE = 1.0;
const OUTSIDE_WHEEL_SCALE = 6.113; // reduced by 5% from 6.435
const OUTSIDE_WHEEL_CENTER_Y =
  0.072 * (1 - OUTSIDE_WHEEL_SCALE) + WHEEL_CENTER_Y * OUTSIDE_WHEEL_SCALE;

const OUTSIDE_CAMERA_VIEW = {
  get pos(): [number, number, number] {
    const isMobile =
      typeof window !== 'undefined' ? detectHardwareCapabilities().isMobileHardware : false;
    return [0, OUTSIDE_WHEEL_CENTER_Y + 1.85, isMobile ? 82.0 : 92.0];
  },
  target: [0, OUTSIDE_WHEEL_CENTER_Y, 0] as [number, number, number],
};

const _transPos = new THREE.Vector3();
const _transLookPos = new THREE.Vector3();
const _transTanBehind = new THREE.Vector3();
const _transTanAhead = new THREE.Vector3();
const _transTurnDelta = new THREE.Vector3();
const _transRight = new THREE.Vector3();
const _transForwardZ = new THREE.Vector3(0, 0, 1);
const _transForwardFallback = new THREE.Vector3(0, 0, -1);
const _transStartQuat = new THREE.Quaternion();
const _transMidQuat = new THREE.Quaternion();
const _transEndQuat = new THREE.Quaternion();
const _transCurQuat = new THREE.Quaternion();
const _transRollQuat = new THREE.Quaternion();
const _transLookMat = new THREE.Matrix4();
const _transUp = new THREE.Vector3(0, 1, 0);
const _globeWorldCenter = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _teleEyeWorld = new THREE.Vector3();
const _teleCamQuat = new THREE.Quaternion();
const _teleEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _deerAxisX = new THREE.Vector3(1, 0, 0);
const _deerAxisZ = new THREE.Vector3(0, 0, 1);
const _deerDeltaQuat = new THREE.Quaternion();

/** Smooth continuous snow ground height function with natural winter micro-contours */
function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  // Circular paved plaza floor & pedestal footprint stays completely planar and grounded
  if (dist <= WHEEL_PLAZA_RADIUS) {
    return 0;
  }
  if (dist <= WHEEL_PLAZA_RADIUS + 0.9) {
    const microDrift =
      (Math.sin(x * 0.72) * Math.cos(z * 0.68) * 0.024 +
        Math.cos((x - z) * 0.85) * 0.016) *
      Math.min(1, Math.max(0, (dist - WHEEL_PLAZA_RADIUS) / 0.9));
    return Math.max(0, microDrift);
  }
  const t = Math.min(1, (dist - (WHEEL_PLAZA_RADIUS + 0.9)) / 9.5);
  const hill =
    (Math.sin(x * 0.24) * Math.cos(z * 0.22) * 0.55 +
      Math.sin((x + z) * 0.14) * 0.35) *
    t;
  const rawHill = Math.max(-0.02, hill);
  if (dist > 34.5) {
    const edgeT = Math.min(1, Math.max(0, (dist - 34.5) / (SNOW_GLOBE_RADIUS - 34.5)));
    const smoothEdge = edgeT * edgeT * (3 - 2 * edgeT);
    return rawHill * (1 - smoothEdge) + 0.08 * smoothEdge;
  }
  return rawHill;
}

export const RoletaViewport = forwardRef<RoletaViewportHandle, RoletaViewportProps>(
  function RoletaViewport(
    {
      slices,
      winner = null,
      cameraMode = 'outside',
      qualityMode = 'medium',
      lookSensitivity = 1.0,
      uiBlocked = false,
      onSpinStart,
      onSpinComplete,
      onHubClick,
      onDismissReveal,
      onPointerLockChange,
      onTransitionChange,
      onReindeerPromptChange,
      onElfTipShow,
      onElfTipMove,
      onPlayerSnowballHit,
      showFps = false,
      onFpsChange,
      modelVisibility = DEFAULT_SCENE_MODEL_VISIBILITY,
      reindeerModelStyle = 'procedural',
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState<string | null>(null);

    const slicesRef = useRef<WheelSlice[]>(slices);
    const winnerRef = useRef<WheelSlice | null>(winner);
    const cameraModeRef = useRef<RoletaCameraMode>(cameraMode);
    const qualityModeRef = useRef<RoletaQualityMode>(qualityMode);
    const lookSensitivityRef = useRef<number>(lookSensitivity);
    const uiBlockedRef = useRef<boolean>(uiBlocked);
    const showFpsRef = useRef<boolean>(showFps);
    const modelVisibilityRef = useRef<SceneModelVisibility>(modelVisibility);
    const reindeerModelStyleRef = useRef<'blender' | 'procedural' | 'lowpoly'>(reindeerModelStyle);
    const onSpinStartRef = useRef(onSpinStart);
    const onSpinCompleteRef = useRef(onSpinComplete);
    const onHubClickRef = useRef(onHubClick);
    const onDismissRevealRef = useRef(onDismissReveal);
    const onPointerLockChangeRef = useRef(onPointerLockChange);
    const onTransitionChangeRef = useRef(onTransitionChange);
    const onReindeerPromptChangeRef = useRef(onReindeerPromptChange);
    const onElfTipShowRef = useRef(onElfTipShow);
    const onElfTipMoveRef = useRef(onElfTipMove);
    const onPlayerSnowballHitRef = useRef(onPlayerSnowballHit);
    const onFpsChangeRef = useRef(onFpsChange);

    slicesRef.current = slices;
    winnerRef.current = winner;
    cameraModeRef.current = cameraMode;
    qualityModeRef.current = qualityMode;
    lookSensitivityRef.current = lookSensitivity;
    uiBlockedRef.current = uiBlocked;
    showFpsRef.current = showFps;
    modelVisibilityRef.current = modelVisibility;
    reindeerModelStyleRef.current = reindeerModelStyle;
    onSpinStartRef.current = onSpinStart;
    onSpinCompleteRef.current = onSpinComplete;
    onHubClickRef.current = onHubClick;
    onDismissRevealRef.current = onDismissReveal;
    onPointerLockChangeRef.current = onPointerLockChange;
    onTransitionChangeRef.current = onTransitionChange;
    onReindeerPromptChangeRef.current = onReindeerPromptChange;
    onElfTipShowRef.current = onElfTipShow;
    onElfTipMoveRef.current = onElfTipMove;
    onPlayerSnowballHitRef.current = onPlayerSnowballHit;
    onFpsChangeRef.current = onFpsChange;

    const actionsRef = useRef<{
      spin: () => void;
      setCameraMode: (mode: RoletaCameraMode) => void;
      setQualityMode: (mode: RoletaQualityMode) => void;
      setLookSensitivity: (sens: number) => void;
      setUiBlocked: (blocked: boolean) => void;
      setModelVisibility: (next: SceneModelVisibility) => void;
      setFirstPersonKey: (code: string, down: boolean) => void;
      setFirstPersonMoveStick: (x: number, y: number) => void;
      triggerFirstPersonJump: () => void;
      triggerFirstPersonThrow: () => void;
      setFirstPersonHeldItem: (item: FirstPersonHandItem) => void;
      toggleMountReindeer: () => void;
      interactCarrotOrReindeer: () => void;
      dismissElfTip: () => void;
      exitTelescope: () => void;
      adjustTelescopeZoom: (delta: number) => void;
      setTelescopeZoom: (zoom: number) => void;
      shakeGlobe: (impulse?: number) => void;
      enterFirstPerson: (capturePointer?: boolean) => void;
      requestPointerLock: () => void;
      exportGlb: () => Promise<void>;
      exportPng: () => void;
      syncSlices: (next: WheelSlice[]) => void;
      setRevealWinner: (next: WheelSlice | null) => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      spin: () => actionsRef.current?.spin(),
      setFirstPersonKey: (code, down) => actionsRef.current?.setFirstPersonKey(code, down),
      setFirstPersonMoveStick: (x, y) => actionsRef.current?.setFirstPersonMoveStick(x, y),
      triggerFirstPersonJump: () => actionsRef.current?.triggerFirstPersonJump(),
      triggerFirstPersonThrow: () => actionsRef.current?.triggerFirstPersonThrow(),
      setFirstPersonHeldItem: (item) => actionsRef.current?.setFirstPersonHeldItem(item),
      toggleMountReindeer: () => actionsRef.current?.toggleMountReindeer(),
      interactCarrotOrReindeer: () => actionsRef.current?.interactCarrotOrReindeer(),
      dismissElfTip: () => actionsRef.current?.dismissElfTip(),
      exitTelescope: () => actionsRef.current?.exitTelescope(),
      adjustTelescopeZoom: (delta) => actionsRef.current?.adjustTelescopeZoom(delta),
      setTelescopeZoom: (zoom) => actionsRef.current?.setTelescopeZoom(zoom),
      shakeGlobe: (impulse) => actionsRef.current?.shakeGlobe(impulse),
      enterFirstPerson: (capturePointer) => actionsRef.current?.enterFirstPerson(capturePointer),
      setUiBlocked: (blocked) => actionsRef.current?.setUiBlocked(blocked),
      requestPointerLock: () => actionsRef.current?.requestPointerLock(),
      exportGlb: async () => {
        if (actionsRef.current) await actionsRef.current.exportGlb();
      },
      exportPng: () => actionsRef.current?.exportPng(),
    }));

    useEffect(() => {
      actionsRef.current?.syncSlices(slices);
    }, [slices]);

    useEffect(() => {
      actionsRef.current?.setRevealWinner(winner ?? null);
    }, [winner]);

    useEffect(() => {
      actionsRef.current?.setCameraMode(cameraMode);
    }, [cameraMode]);

    useEffect(() => {
      actionsRef.current?.setQualityMode(qualityMode);
    }, [qualityMode]);

    useEffect(() => {
      actionsRef.current?.setLookSensitivity(lookSensitivity);
    }, [lookSensitivity]);

    useEffect(() => {
      actionsRef.current?.setUiBlocked(uiBlocked);
    }, [uiBlocked]);

    useEffect(() => {
      actionsRef.current?.setModelVisibility(modelVisibility);
    }, [modelVisibility]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      setWebglError(null);

      const { isSoftwareGl, isMobileHardware } = detectHardwareCapabilities();
      const effectiveTier: RoletaQualityMode = isSoftwareGl ? 'medium' : qualityMode;
      const isLow = effectiveTier !== 'high';
      roletaAudio.setLowPowerMode(isMobileHardware || isLow);
      const getResolutionTiers = (mode: RoletaQualityMode): number[] => {
        const dpr =
          typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
        if (isSoftwareGl) return [1.0];
        const modeNow = isSoftwareGl ? 'medium' : mode;
        const rawTiers =
          modeNow === 'high'
            ? [1.05, 1.25, 1.5]
            : isMobileHardware
              ? [1.0, 1.15, 1.22]
              : [1.0, 1.12, 1.25];
        // Piso mínimo nítido (>= 1.0): nunca subamostra abaixo da grade nativa de pixels CSS
        // para preservar leitura cristalina das fatias e textos da roleta.
        return rawTiers.map((t) => Math.round(Math.min(dpr, t) * 100) / 100);
      };

      const initialTierIndex = (mode: RoletaQualityMode): number => {
        const modeNow = isSoftwareGl ? 'medium' : mode;
        if (modeNow === 'high') return 2;
        return isMobileHardware ? 1 : 2;
      };

      let dynTier = initialTierIndex(qualityMode);
      let dynEmaMs = 16.67;
      const initNow = performance.now();
      let dynWarmupUntil = initNow + 900;
      let dynCooldownUntil = initNow + 1500;
      let dynSlowStreakMs = 0;
      let dynFastStreakMs = 0;
      let dynStepUpBackoff = 1.0;
      let dynLastStepUpAt = -99999;
      const _dynCamDir = new THREE.Vector3();

      const computeTargetPixelRatio = (
        mode: RoletaQualityMode,
        _camMode: RoletaCameraMode,
        transitioning: boolean
      ) => {
        const tiers = getResolutionTiers(mode);
        const clampedIdx = THREE.MathUtils.clamp(dynTier, 0, tiers.length - 1);
        if (transitioning) {
          return tiers[0];
        }
        return tiers[clampedIdx];
      };

      let currentAppliedPr = computeTargetPixelRatio(qualityMode, cameraModeRef.current, false);
      const targetPixelRatio = currentAppliedPr;

      let maybeRenderer: THREE.WebGLRenderer | null = null;
      try {
        maybeRenderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        try {
          maybeRenderer = new THREE.WebGLRenderer({
            antialias: false,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          });
        } catch {
          maybeRenderer = null;
        }
      }

      if (!maybeRenderer) {
        setWebglError('Não foi possível inicializar o contexto WebGL neste navegador.');
        return;
      }
      const renderer: THREE.WebGLRenderer = maybeRenderer;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer.setSize(width, height);
      renderer.setPixelRatio(targetPixelRatio);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isMobileHardware ? 1.25 : 1.15;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.tabIndex = 0;
      renderer.domElement.style.outline = 'none';
      container.appendChild(renderer.domElement);

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        cancelNextFrame();
        setWebglError('Contexto WebGL perdido. Recarregue a página para restaurar a cena 3D.');
      };
      const onContextRestored = () => {
        contextLost = false;
        setWebglError(null);
        lastTime = performance.now();
        nextFrameDue = lastTime;
        if (!disposed) {
          scheduleNextFrame();
        }
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Deep midnight aurora sky & subtle distant horizon haze keeping the entire snow globe crystal clear
      const scene = new THREE.Scene();
      const skyColor = new THREE.Color(0x071923);
      scene.background = skyColor;
      scene.fog = new THREE.Fog(0x071923, 135.0, 270.0);

      const computeResponsiveFov = (w: number, h: number) =>
        w < h ? Math.min(62, 42 * Math.pow(h / Math.max(1, w), 0.32)) : 42;
      let baseCameraFov = computeResponsiveFov(width, height);
      const camera = new THREE.PerspectiveCamera(
        baseCameraFov,
        width / height,
        0.1,
        400
      );
      camera.position.set(0, 3.65, 10.45);
      const telescopeZoomFx = createTelescopeZoomFxRig();
      camera.add(telescopeZoomFx.group);
      scene.add(camera);

      const auroraSky = createAuroraSky(0x071923, {
        isLow,
        qualityTier: effectiveTier,
        pixelRatio: targetPixelRatio,
        isMobile: isMobileHardware,
      });
      scene.add(auroraSky.group);

      let currentHalfBufferHeight = height * targetPixelRatio * 0.5;
      let onBufferHeightSync: (() => void) | null = null;
      const syncBufferMetrics = () => {
        const h = container.clientHeight || window.innerHeight || height;
        currentHalfBufferHeight = h * currentAppliedPr * 0.5;
        onBufferHeightSync?.();
      };

      const syncTargetPixelRatio = (
        camMode: RoletaCameraMode = cameraModeRef.current,
        transitioning: boolean = domeTransition.active
      ) => {
        const nextPr = computeTargetPixelRatio(qualityModeRef.current, camMode, transitioning);
        if (Math.abs(currentAppliedPr - nextPr) > 0.01) {
          currentAppliedPr = nextPr;
          renderer.setPixelRatio(nextPr);
          auroraSky.setPixelRatio(nextPr);
        }
        syncBufferMetrics();
      };

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 3.4, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.rotateSpeed = lookSensitivityRef.current * 0.8;
      controls.enablePan = false;
      controls.minDistance = 5.2;
      controls.maxDistance = 126.0;
      controls.minPolarAngle = 0.15;
      controls.maxPolarAngle = Math.PI * 0.482;
      // Unlocked 360-degree horizontal look so user can inspect all sides & rear village!
      controls.update();

      // Calibrated Studio Environment Reflection (skipped on mobile tile GPUs to eliminate texture bandwidth choke)
      let envTarget: THREE.WebGLRenderTarget | null = null;
      if (!isMobileHardware) {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
        scene.environment = envTarget.texture;
        scene.environmentIntensity = 0.42;
        roomEnv.dispose();
        pmremGenerator.dispose();
      } else {
        scene.environment = null;
      }

      // Cozy Moonlight + Warm Key + Cool Rim Lighting Rig with Soft Ambient Fill
      const hemi = new THREE.HemisphereLight(
        0xb4dfff, // Clear, crisp, glowing celestial moonlight
        0x425e77, // Rich snowy ground reflection bounce
        isMobileHardware ? 1.25 : 0.85
      );
      scene.add(hemi);

      // Generous ambient fill light so shadows and recessed areas are luminous and readable
      const ambientLight = new THREE.AmbientLight(
        0xebf6ff,
        isMobileHardware ? 0.85 : 0.55
      );
      scene.add(ambientLight);

      const getShadowRes = (lowMode: boolean) =>
        lowMode ? (isMobileHardware ? 512 : 768) : 1024;
      let activeShadowRes = getShadowRes(isLow);

      const _shadowUp = new THREE.Vector3(0, 1, 0);
      const _shadowOffset = new THREE.Vector3(11.5 * 1.45, 18.5 * 1.45, 13.5 * 1.45);
      const _shadowLightDir = _shadowOffset.clone().normalize();
      const _shadowBasisRight = new THREE.Vector3()
        .crossVectors(_shadowUp, _shadowLightDir)
        .normalize();
      const _shadowBasisUp = new THREE.Vector3()
        .crossVectors(_shadowLightDir, _shadowBasisRight)
        .normalize();
      const _shadowFocusVec = new THREE.Vector3();
      const _shadowSnappedTarget = new THREE.Vector3();

      const keyLight = new THREE.DirectionalLight(0xfff3df, isMobileHardware ? 2.1 : 1.75);
      keyLight.position.copy(_shadowOffset);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = activeShadowRes;
      keyLight.shadow.mapSize.height = activeShadowRes;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 72;
      keyLight.shadow.bias = isLow ? -0.0008 : -0.0005;
      keyLight.shadow.normalBias = isLow ? 0.025 : 0.02;
      keyLight.shadow.radius = isLow ? 1.15 : 1.8;
      scene.add(keyLight);
      scene.add(keyLight.target);

      let activeShadowHalfW = 0;
      let activeShadowTop = 0;
      let activeShadowBottom = 0;
      let lastShadowSnapU = Number.NaN;
      let lastShadowSnapV = Number.NaN;
      let shadowForceFrames = 2;

      const updateShadowCameraFocus = (
        camMode: RoletaCameraMode,
        isTransitioning: boolean,
        lowMode: boolean,
        fx: number,
        fz: number,
        forceUpdate = false
      ): boolean => {
        if (isSoftwareGl) return false;
        const useWideOutside = camMode === 'outside' || isTransitioning;
        const rawX = useWideOutside ? 0 : fx;
        const rawZ = useWideOutside ? 0 : fz;
        const clampR = 23.0;
        const r = Math.hypot(rawX, rawZ);
        const cx = r > clampR ? (rawX * clampR) / r : rawX;
        const cz = r > clampR ? (rawZ * clampR) / r : rawZ;

        const nextHalfW = useWideOutside ? (lowMode ? 14.5 : 17.5) : lowMode ? 11.5 : 17.0;
        const nextTop = useWideOutside ? (lowMode ? 19.5 : 21.0) : lowMode ? 12.5 : 18.0;
        const nextBottom = useWideOutside ? (lowMode ? -11.5 : -14.0) : lowMode ? -11.5 : -17.0;

        let projChanged = forceUpdate;
        if (
          activeShadowHalfW !== nextHalfW ||
          activeShadowTop !== nextTop ||
          activeShadowBottom !== nextBottom
        ) {
          activeShadowHalfW = nextHalfW;
          activeShadowTop = nextTop;
          activeShadowBottom = nextBottom;
          keyLight.shadow.camera.left = -nextHalfW;
          keyLight.shadow.camera.right = nextHalfW;
          keyLight.shadow.camera.top = nextTop;
          keyLight.shadow.camera.bottom = nextBottom;
          keyLight.shadow.camera.updateProjectionMatrix();
          projChanged = true;
        }

        const texelW = (nextHalfW * 2) / Math.max(1, activeShadowRes);
        const texelH = (nextTop - nextBottom) / Math.max(1, activeShadowRes);
        _shadowFocusVec.set(cx, 0, cz);
        const u = _shadowFocusVec.dot(_shadowBasisRight);
        const v = _shadowFocusVec.dot(_shadowBasisUp);
        const d = _shadowFocusVec.dot(_shadowLightDir);
        const snappedU = Math.round(u / texelW) * texelW;
        const snappedV = Math.round(v / texelH) * texelH;

        const movedTexels =
          projChanged ||
          Number.isNaN(lastShadowSnapU) ||
          Math.abs(snappedU - lastShadowSnapU) > texelW * 0.25 ||
          Math.abs(snappedV - lastShadowSnapV) > texelH * 0.25;

        if (movedTexels) {
          lastShadowSnapU = snappedU;
          lastShadowSnapV = snappedV;
          _shadowSnappedTarget
            .set(0, 0, 0)
            .addScaledVector(_shadowBasisRight, snappedU)
            .addScaledVector(_shadowBasisUp, snappedV)
            .addScaledVector(_shadowLightDir, d);
          keyLight.target.position.copy(_shadowSnappedTarget);
          keyLight.position.copy(_shadowSnappedTarget).add(_shadowOffset);
          keyLight.target.updateMatrixWorld();
          keyLight.updateMatrixWorld();
        }

        return movedTexels;
      };

      updateShadowCameraFocus(cameraModeRef.current, false, isLow, 0, 0, true);

      const rimLight = new THREE.DirectionalLight(0x75d9ff, isMobileHardware ? 1.15 : 0.85);
      rimLight.position.set(-8, 6.5, -9);
      scene.add(rimLight);

      // Procedural Textures & Saturated PBR Materials (anisotropy capped for low-end GPU fill rate)
      const rawAniso = renderer.capabilities.getMaxAnisotropy();
      const maxAniso = isLow ? Math.min(rawAniso, 4) : Math.min(rawAniso, 8);
      let wheelAniso = Math.min(rawAniso, 8);
      const walnutTex = createWoodTexture('#24120a', '#120703', maxAniso);
      const barkTex = createWoodTexture('#2e1c12', '#170d07', maxAniso);
      const stumpTopTex = createStumpTopTexture(maxAniso);
      const candyTex = createCandyStripeTexture(maxAniso);
      const sharedCabinStoneTex = createAlpineStoneTexture(isLow ? 2 : 4);
      const snowFlakeTex = createSnowflakeSpriteTexture();
      const mistTex = createMistSpriteTexture();

      const selectivePropEntries: Array<{
        mesh: THREE.Mesh;
        baseCast: boolean;
        baseRecv: boolean;
      }> = [];
      const registerSelectivePropGroup = (obj: THREE.Object3D, lowModeNow: boolean) => {
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const baseCast = child.castShadow;
            const baseRecv = child.receiveShadow;
            selectivePropEntries.push({ mesh: child, baseCast, baseRecv });
            if (lowModeNow) {
              child.castShadow = false;
              child.receiveShadow = false;
            }
          }
        });
      };
      const syncSelectivePropShadows = (lowMode: boolean) => {
        for (let i = 0; i < selectivePropEntries.length; i++) {
          const entry = selectivePropEntries[i];
          entry.mesh.castShadow = lowMode ? false : entry.baseCast;
          entry.mesh.receiveShadow = lowMode ? false : entry.baseRecv;
        }
      };

      const sharedMats: SharedSceneMaterials = {
        walnut: new THREE.MeshStandardMaterial({
          map: walnutTex,
          roughness: 0.54,
          metalness: 0.06,
        }),
        bark: new THREE.MeshStandardMaterial({
          map: barkTex,
          roughness: 0.88,
          metalness: 0.02,
        }),
        stumpTop: new THREE.MeshStandardMaterial({
          map: stumpTopTex,
          roughness: 0.78,
          metalness: 0.02,
        }),
        brass: new THREE.MeshStandardMaterial({
          color: 0xedbb48,
          roughness: isMobileHardware ? 0.28 : 0.22,
          metalness: isMobileHardware ? 0.65 : 0.94,
          ...(isMobileHardware
            ? {
                emissive: new THREE.Color(0x664614),
                emissiveIntensity: 0.65,
              }
            : {
                envMapIntensity: 1.35,
              }),
        }),
        snow: new THREE.MeshStandardMaterial({
          color: 0xe2effa,
          roughness: 0.88,
          metalness: 0.01,
          envMapIntensity: 0.35,
        }),
        candyStripe: new THREE.MeshStandardMaterial({
          map: candyTex,
          roughness: 0.24,
          metalness: 0.04,
        }),
        pineGreen: new THREE.MeshStandardMaterial({
          color: 0x225538,
          roughness: 0.84,
          metalness: 0.02,
        }),
        elfGreen: new THREE.MeshStandardMaterial({
          color: 0x116332,
          roughness: 0.68,
          metalness: 0.03,
        }),
        festiveRed: new THREE.MeshStandardMaterial({
          color: 0xa8161e,
          roughness: 0.38,
          metalness: 0.04,
        }),
        skin: new THREE.MeshStandardMaterial({
          color: 0xe3af8d,
          roughness: 0.64,
          metalness: 0.01,
        }),
        darkCoal: new THREE.MeshStandardMaterial({
          color: 0x14161b,
          roughness: 0.52,
          metalness: 0.1,
        }),
        furWhite: new THREE.MeshStandardMaterial({
          color: 0xd8dee6,
          roughness: 0.94,
          metalness: 0.0,
          envMapIntensity: 0.22,
        }),
        reindeerBrown: new THREE.MeshStandardMaterial({
          color: 0x6b3a1d,
          roughness: 0.72,
          metalness: 0.03,
        }),
        reindeerCream: new THREE.MeshStandardMaterial({
          color: 0xd9c4a6,
          roughness: 0.86,
          metalness: 0.0,
          envMapIntensity: 0.25,
        }),
        antlerBone: new THREE.MeshStandardMaterial({
          color: 0xe3d6c1,
          roughness: 0.48,
          metalness: 0.04,
        }),
        ribbonGreen: new THREE.MeshStandardMaterial({
          color: 0x14823d,
          roughness: 0.46,
          metalness: 0.12,
        }),
        carrotOrange: new THREE.MeshStandardMaterial({
          color: 0xd95d16,
          roughness: 0.58,
          metalness: 0.02,
        }),
        goldStar: new THREE.MeshStandardMaterial({
          color: 0xf5be28,
          emissive: 0xd97706,
          emissiveIntensity: 0.75,
          roughness: 0.2,
          metalness: 0.92,
        }),
        ornamentGlows: [
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 1.95,
            roughness: 0.22,
          }),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 2.05,
            roughness: 0.22,
          }),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0ea5e9,
            emissiveIntensity: 1.9,
            roughness: 0.22,
          }),
        ],
        lampGlass: new THREE.MeshStandardMaterial({
          color: 0xffe4a0,
          emissive: 0xffad3b,
          emissiveIntensity: 2.25,
          roughness: 0.2,
        }),
        castIron: new THREE.MeshStandardMaterial({
          color: 0x1e242c,
          roughness: 0.56,
          metalness: 0.72,
        }),
      };

      // Circular 360-degree Snow Clearing & Woodland Terrain Disc terminating cleanly at the Snow Globe rim
      const radialRings = isMobileHardware && isLow ? 22 : isLow ? 30 : 44;
      const angularSegs = isMobileHardware && isLow ? 48 : isLow ? 64 : 96;
      const groundPos: number[] = [];
      const groundIdx: number[] = [];
      for (let rIdx = 0; rIdx <= radialRings; rIdx++) {
        const rad = (rIdx / radialRings) * SNOW_GLOBE_RADIUS;
        for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
          const ang = (aIdx / angularSegs) * Math.PI * 2;
          const vx = Math.cos(ang) * rad;
          const vz = Math.sin(ang) * rad;
          groundPos.push(vx, groundHeightAt(vx, vz), vz);
        }
      }
      const ringStride = angularSegs + 1;
      for (let rIdx = 0; rIdx < radialRings; rIdx++) {
        for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
          const a = rIdx * ringStride + aIdx;
          const b = a + 1;
          const c = (rIdx + 1) * ringStride + aIdx;
          const d = c + 1;
          groundIdx.push(a, b, c, b, d, c);
        }
      }
      const groundGeo = new THREE.BufferGeometry();
      groundGeo.setAttribute('position', new THREE.Float32BufferAttribute(groundPos, 3));
      groundGeo.setIndex(groundIdx);
      groundGeo.computeVertexNormals();
      // Pivot rig so the entire Snow Globe (base, bow, dome, ground, village, snow) can rock & shake together
      const GLOBE_PIVOT_Y = -4.0;
      const globePivot = new THREE.Group();
      globePivot.name = 'Globo_Pivo_Balanço';
      globePivot.position.set(0, GLOBE_PIVOT_Y, 0);
      scene.add(globePivot);

      const globeInner = new THREE.Group();
      globeInner.position.set(0, -GLOBE_PIVOT_Y, 0);
      globePivot.add(globeInner);

      const groundMesh = new THREE.Mesh(groundGeo, sharedMats.snow);
      groundMesh.receiveShadow = true;
      globeInner.add(groundMesh);

      const snowGlobe = createSnowGlobeEnclosure({
        groundHeightAt,
        walnutMat: sharedMats.walnut,
        brassMat: sharedMats.brass,
        maxAnisotropy: maxAniso,
        isLow,
        qualityTier: effectiveTier,
        isMobile: isMobileHardware,
      });
      snowGlobe.setInsideView(cameraModeRef.current === 'firstPerson');
      snowGlobe.setDomeEnabled(modelVisibilityRef.current.glassDome);
      snowGlobe.setBaseEnabled(modelVisibilityRef.current.globeBase);
      globeInner.add(snowGlobe.group);

      const dioramaGroup = new THREE.Group();
      dioramaGroup.name = 'Cena_Roleta_Natalina';
      globeInner.add(dioramaGroup);
      roletaAudio.attachScene(camera, dioramaGroup);

      // Hero Wheel Rig
      const wheelRig = buildWheelRig(slicesRef.current, sharedMats, wheelAniso, isLow);
      dioramaGroup.add(wheelRig.root);

      let currentWheelScale =
        cameraModeRef.current === 'outside' ? OUTSIDE_WHEEL_SCALE : INSIDE_WHEEL_SCALE;
      wheelRig.setScale(currentWheelScale);

      // Foreground 3D Gift Box + Golden Coupon Reveal Rig (attached to camera so it stays centered)
      const giftRevealRig = createGiftRevealRig({
        maxAnisotropy: maxAniso,
        isLow,
        isMobile: isMobileHardware,
        onLaunch: () => {
          roletaAudio.playGiftLaunch();
        },
        onShakeStart: () => {
          roletaAudio.playGiftShakePeek();
        },
        onLidBurst: () => {
          roletaAudio.playGiftPopAndReveal();
        },
      });
      camera.add(giftRevealRig.group);
      const isScreenRevealOpen = () => giftRevealRig.isOpen() && !giftRevealRig.isWorldSpace();
      const _wheelHubRevealTmp = new THREE.Vector3();

      const animatedActors: AnimatedActor[] = [];
      const elfSpinTargets: THREE.Object3D[] = [];
      const elfActors: AnimatedActor[] = [];
      const elfGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      const reindeerActors: AnimatedActor[] = [];
      const reindeerGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      const extraTextures: THREE.CanvasTexture[] = [];
      const elfDisposables: Array<{ dispose: () => void }> = [];

      const ELF_CHEER_STYLES: readonly ElfCheerStyle[] = [
        'clap',
        'fistPump',
        'danceTwist',
        'nervousBounce',
        'spinJump',
        'doubleCheer',
      ];
      let elfCheerSpinSeq = 0;

      const elfHeldSnowballGeo = new THREE.IcosahedronGeometry(0.068, 1);
      elfDisposables.push(elfHeldSnowballGeo);

      const registerElf = (
        elf: ReturnType<typeof createElf>,
        baseY: number,
        baseRotY: number,
        phase: number,
        elfRole: AnimatedActor['elfRole'],
        elfSceneRole?: AnimatedActor['elfSceneRole'],
        scenePairSeed = 0,
        waypoints?: Array<[number, number]>,
        startWalk = false
      ) => {
        elfDisposables.push(...elf.disposables);
        if (waypoints && waypoints.length > 1) {
          for (const [wx, wz] of waypoints) {
            markSpot(wx, wz, 1.9);
          }
        }
        const initialCheerStyle = ELF_CHEER_STYLES[elfActors.length % ELF_CHEER_STYLES.length];
        const canRetaliate =
          elfRole !== 'stump' && elfRole !== 'drum' && elfActors.length % 5 !== 4;
        let heldSnowball: THREE.Mesh | undefined;
        if (canRetaliate) {
          heldSnowball = new THREE.Mesh(elfHeldSnowballGeo, sharedMats.snow);
          heldSnowball.position.set(-0.04, -0.03, 0.032);
          heldSnowball.visible = false;
          elf.rightHand.add(heldSnowball);
        }
        const actor: AnimatedActor = {
          group: elf.group,
          torsoGroup: elf.torsoGroup,
          headGroup: elf.headGroup,
          leftArm: elf.leftArm,
          leftForearm: elf.leftForearm,
          leftHand: elf.leftHand,
          rightArm: elf.rightArm,
          rightForearm: elf.rightForearm,
          rightHand: elf.rightHand,
          leftLeg: elf.leftLeg,
          leftKnee: elf.leftKnee,
          leftFoot: elf.leftFoot,
          rightLeg: elf.rightLeg,
          rightKnee: elf.rightKnee,
          rightFoot: elf.rightFoot,
          leftEyelid: elf.leftEyelid,
          rightEyelid: elf.rightEyelid,
          hatTipPivot: elf.hatTipPivot,
          baseY,
          baseRotY,
          phase,
          kind: 'elf',
          elfRole,
          elfSceneRole,
          scenePairSeed,
          cheerWeight: 0,
          extraBounce: 0,
          wanderWaypoints: waypoints,
          wanderIndex: startWalk && waypoints && waypoints.length > 1 ? 1 : 0,
          wanderState: startWalk && waypoints && waypoints.length > 1 ? 'walk' : 'idle',
          wanderTimer: startWalk ? 4.5 + (phase % 3.2) : 2.2 + (phase % 3.4),
          walkSpeed: 0,
          gaitPhase: phase * 1.9,
          elfMoveBlend: 0,
          elfInteractTimer: 0,
          elfInteractCooldown: 3.5 + ((phase * 1.7) % 4.5),
          elfInteractPartner: null,
          elfInteractStyle: 'chat',
          elfCheerStyle: initialCheerStyle,
          elfCanRetaliate: canRetaliate,
          elfThrowQueued: false,
          elfThrowTimer: 0,
          elfThrowDuration: 1.05,
          elfThrowReleased: false,
          elfThrowCooldown: 0,
          elfPlayfulCharges: 0,
          elfHeldSnowball: heldSnowball,
        };
        animatedActors.push(actor);
        elfActors.push(actor);
        elfSpinTargets.push(elf.group);
        elfGroupToActor.set(elf.group, actor);
        return actor;
      };

      // Track occupied spots & solid props so spaced-out trees create natural forest glades around vignettes
      const occupiedSpots: Array<{ x: number; z: number; r: number }> = [
        { x: 0, z: 0, r: 6.8 },     // Keep Roleta plaza & gifts open
        { x: 0, z: 8.4, r: 4.8 },   // Keep player approach sightline spacious and uncluttered
        { x: 0, z: 11.4, r: 3.8 },  // Keep player spawn point open and uncluttered
        { x: -0.5, z: 16.5, r: 3.8 },
        { x: -1.3, z: 19.6, r: 3.8 },
        // Keep woodland brick spur paths clear of pine trunks
        { x: -8.6, z: 0.3, r: 2.2 },
        { x: 9.4, z: -3.5, r: 2.2 },
        { x: -5.0, z: 11.7, r: 2.2 },
        { x: -8.2, z: 12.1, r: 2.2 },
        { x: 5.0, z: 10.6, r: 2.2 },
        { x: 8.2, z: 10.3, r: 2.2 },
      ];
      const extraObstacles: CircleCollider[] = [];
      const modelTaggedObstacles = new Map<SceneModelId, CircleCollider[]>();
      const pushTaggedObstacle = (modelId: SceneModelId | undefined, col: CircleCollider) => {
        extraObstacles.push(col);
        if (modelId) {
          const list = modelTaggedObstacles.get(modelId);
          if (list) list.push(col);
          else modelTaggedObstacles.set(modelId, [col]);
        }
      };
      const markSpot = (
        x: number,
        z: number,
        clearR = 2.6,
        obstacleR = 0,
        modelId?: SceneModelId,
        customHeight?: number,
        customJumpable?: boolean
      ) => {
        occupiedSpots.push({ x, z, r: clearR });
        if (obstacleR > 0) {
          const isJumpable =
            customJumpable !== undefined
              ? customJumpable
              : modelId === 'benches' ||
                modelId === 'campfire' ||
                modelId === 'drum' ||
                modelId === 'snowmen' ||
                modelId === 'signpost' ||
                modelId === 'sleigh';
          const defHeight =
            customHeight !== undefined
              ? customHeight
              : modelId === 'benches'
                ? 0.52
                : modelId === 'campfire'
                  ? 0.70
                  : modelId === 'drum'
                    ? 0.62
                    : modelId === 'snowmen'
                      ? 1.25
                      : modelId === 'signpost'
                        ? 0.75
                        : modelId === 'sleigh'
                          ? 0.85
                          : 4.5;
          pushTaggedObstacle(modelId, {
            x,
            z,
            r: obstacleR,
            height: defHeight,
            jumpable: isJumpable,
          });
        }
      };

      // === COHESIVE BRICK & SANDSTONE VILLAGE PATHWAY NETWORK ===
      const villagePathway = createVillagePathway(groundHeightAt, maxAniso, [
        [-11.8, 15.05, 0.72],
        [-10.5, 14.65, 0.6],
        [-7.82, 10.17, 0.85],
        [11.2, 9.75, 0.6],
        [15.4, 14.8, 0.72],
        [13.32, 13.07, 0.85],
      ]);
      dioramaGroup.add(villagePathway.group);
      for (const sp of villagePathway.pathClearSpots) {
        markSpot(sp.x, sp.z, sp.r, 0);
      }

      // --- Spread-out North Pole Village & Woodland Glades ---
      const snowmanActors: AnimatedActor[] = [];
      const snowmanGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      const instancedGiftSpecs: InstancedGiftBoxSpec[] = [];
      const instancedStumpSpecs: InstancedStumpSpec[] = [];
      const instancedBenchSpecs: InstancedFestiveBenchSpec[] = [];
      const instancedLampSpecs: InstancedStreetLampSpec[] = [];
      const instancedCandySpecs: InstancedCandyCaneSpec[] = [];

      // === ZONE 1: SOUTH-WEST & SOUTH-EAST PINE GLADES (AWAY FROM SPAWN) ===
      // 1. South-West Pine Glade: Gift-Chat Elf Duo + Bench beside the Woodhouse road
      const stumpPlayerX = -11.8;
      const stumpPlayerZ = 15.05;
      const stumpPlayerY = groundHeightAt(stumpPlayerX, stumpPlayerZ);
      instancedStumpSpecs.push({
        pos: [stumpPlayerX, stumpPlayerY, stumpPlayerZ],
        ry: 0.55,
      });
      markSpot(stumpPlayerX, stumpPlayerZ, 2.8, 0.52, 'benches');

      const arrivalFriendX = -10.5;
      const arrivalFriendZ = 14.65;
      const arrivalRightYaw = Math.atan2(stumpPlayerX - arrivalFriendX, stumpPlayerZ - arrivalFriendZ);

      const arrivalFriendY = groundHeightAt(arrivalFriendX, arrivalFriendZ);
      const elfArrivalFriend = createElf(sharedMats, {
        withBeard: false,
        hatGreen: false,
        hairTone: 'chestnut',
        eyeTone: 'emerald',
        coatStyle: 'berry',
      });
      elfArrivalFriend.group.position.set(arrivalFriendX, arrivalFriendY, arrivalFriendZ);
      elfArrivalFriend.group.rotation.y = arrivalRightYaw;
      dioramaGroup.add(elfArrivalFriend.group);
      registerElf(
        elfArrivalFriend,
        arrivalFriendY,
        arrivalRightYaw,
        1.3,
        'ground',
        undefined,
        0.4,
        [
          [arrivalFriendX, arrivalFriendZ],
          [-7.6, 11.4],
          [-5.2, 8.6],
          [-8.6, 9.2],
          [-10.9, 9.3],
        ],
        true
      );
      markSpot(arrivalFriendX, arrivalFriendZ, 2.6);

      instancedGiftSpecs.push({
        pos: [-11.15, groundHeightAt(-11.15, 15.3), 15.3],
        ry: 0.38,
        boxColor: 0xb91c1c,
        ribbonColor: 0xd4af37,
        size: 0.44,
      });
      instancedGiftSpecs.push({
        pos: [-10.75, groundHeightAt(-10.75, 15.65), 15.65],
        ry: -0.32,
        boxColor: 0x0e6b35,
        ribbonColor: 0xd9262e,
        size: 0.34,
      });

      interface InteractiveBenchSeat {
        meshGroup: THREE.Group;
        seatWorldPos: THREE.Vector3;
        exitWorldPos: THREE.Vector3;
        facingYaw: number;
        basePitch: number;
        maxYawOffset: number;
        isFireside: boolean;
        label: string;
        collider: THREE.Mesh;
      }
      const interactiveSeats: InteractiveBenchSeat[] = [];
      const benchPickColliders: THREE.Mesh[] = [];
      const benchColliderToSeat = new Map<THREE.Object3D, InteractiveBenchSeat>();
      const benchColliderGeo = new THREE.BoxGeometry(1.74, 0.96, 0.92);
      const benchColliderMat = new THREE.MeshBasicMaterial({ visible: false });
      const stoolColliderGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.52, 8);

      const registerBenchSeat = (
        benchGroup: THREE.Group,
        x: number,
        y: number,
        z: number,
        rotY: number,
        label: string,
        isFireside = false,
        customExit?: [number, number]
      ) => {
        const collider = new THREE.Mesh(benchColliderGeo, benchColliderMat);
        collider.position.set(0, 0.48, 0);
        benchGroup.add(collider);
        benchPickColliders.push(collider);

        const fwdX = Math.sin(rotY);
        const fwdZ = Math.cos(rotY);
        const seatWorldPos = new THREE.Vector3(x + fwdX * 0.05, y + 0.46, z + fwdZ * 0.05);
        const exitWorldPos = customExit
          ? new THREE.Vector3(customExit[0], y, customExit[1])
          : new THREE.Vector3(x + fwdX * 1.18, y, z + fwdZ * 1.18);

        const seat: InteractiveBenchSeat = {
          meshGroup: benchGroup,
          seatWorldPos,
          exitWorldPos,
          // Local +Z faces outward from backrest; camera looks down (-sin(yaw), -cos(yaw))
          facingYaw: rotY + Math.PI,
          basePitch: isFireside ? -0.05 : 0.03,
          maxYawOffset: 1.55,
          isFireside,
          label,
          collider,
        };
        interactiveSeats.push(seat);
        benchColliderToSeat.set(collider, seat);
      };

      const benchWestX = -7.82;
      const benchWestZ = 10.17;
      const benchWestRot = 0.1031;
      const benchWestY = groundHeightAt(benchWestX, benchWestZ) - 0.02;
      const benchWest = new THREE.Group();
      benchWest.position.set(benchWestX, benchWestY, benchWestZ);
      benchWest.rotation.y = benchWestRot;
      dioramaGroup.add(benchWest);
      instancedBenchSpecs.push({ pos: [benchWestX, benchWestY, benchWestZ], ry: benchWestRot });
      markSpot(benchWestX, benchWestZ, 2.5, 0.72, 'benches');
      registerBenchSeat(benchWest, benchWestX, benchWestY, benchWestZ, benchWestRot, 'Banquinho da Praça');

      instancedGiftSpecs.push({
        pos: [
          benchWestX - 0.45 * Math.cos(benchWestRot),
          benchWestY + 0.485,
          benchWestZ - 0.45 * Math.sin(benchWestRot),
        ],
        ry: benchWestRot - 0.35,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xd4af37,
        size: 0.3,
      });

      // 2. South-East Bakery Glade: Snowman + Waving Guide Elf + Viewing Bench along the SE Road
      const snowmanSE_X = 15.4;
      const snowmanSE_Z = 14.8;
      const snowmanPlayer = createSnowman(sharedMats);
      snowmanPlayer.position.set(snowmanSE_X, groundHeightAt(snowmanSE_X, snowmanSE_Z), snowmanSE_Z);
      snowmanPlayer.rotation.y = -2.42;
      dioramaGroup.add(snowmanPlayer);
      const seSnowActor: AnimatedActor = {
        group: snowmanPlayer,
        baseY: groundHeightAt(snowmanSE_X, snowmanSE_Z),
        phase: 0.8,
        kind: 'snowman',
      };
      animatedActors.push(seSnowActor);
      snowmanActors.push(seSnowActor);
      snowmanGroupToActor.set(snowmanPlayer, seSnowActor);
      markSpot(snowmanSE_X, snowmanSE_Z, 2.7, 0.52, 'snowmen');

      instancedGiftSpecs.push({
        pos: [16.05, groundHeightAt(16.05, 14.5), 14.5],
        ry: -0.42,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xd4af37,
        size: 0.44,
      });

      const elfEastGuideX = 11.2;
      const elfEastGuideZ = 9.75;
      const elfEastGuideY = groundHeightAt(elfEastGuideX, elfEastGuideZ);
      const elfEastGuide = createElf(sharedMats, {
        withBeard: true,
        hatGreen: true,
        eyeTone: 'hazel',
        coatStyle: 'classic',
        wavePose: true,
      });
      elfEastGuide.group.position.set(elfEastGuideX, elfEastGuideY, elfEastGuideZ);
      elfEastGuide.group.rotation.y = -0.78;
      dioramaGroup.add(elfEastGuide.group);
      registerElf(
        elfEastGuide,
        elfEastGuideY,
        -0.78,
        1.9,
        'ground',
        undefined,
        1.1,
        [
          [elfEastGuideX, elfEastGuideZ],
          [8.1, 9.4],
          [5.6, 7.2],
          [7.4, 4.9],
          [10.2, 6.2],
        ],
        false
      );
      markSpot(elfEastGuideX, elfEastGuideZ, 2.6);

      const benchEastX = 13.32;
      const benchEastZ = 13.07;
      const benchEastY = groundHeightAt(benchEastX, benchEastZ) - 0.02;
      const benchEast = new THREE.Group();
      benchEast.position.set(benchEastX, benchEastY, benchEastZ);
      benchEast.rotation.y = 2.7609;
      dioramaGroup.add(benchEast);
      instancedBenchSpecs.push({ pos: [benchEastX, benchEastY, benchEastZ], ry: 2.7609 });
      markSpot(benchEastX, benchEastZ, 2.5, 0.72, 'benches');
      registerBenchSeat(benchEast, benchEastX, benchEastY, benchEastZ, 2.7609, 'Banquinho da Padaria');

      // 3. North Pole Carved Wooden Signpost placed comfortably aside along the West clearing edge
      const signX = -4.65;
      const signZ = 4.8;
      const sign = createNorthPoleSignpost(sharedMats, maxAniso, isLow);
      sign.group.position.set(signX, groundHeightAt(signX, signZ), signZ);
      sign.group.rotation.y = 0.62;
      dioramaGroup.add(sign.group);
      extraTextures.push(...sign.textures);
      markSpot(signX, signZ, 2.4, 0.32, 'signpost');

      // 3B. Brass & Mahogany Observatory Telescope + Little Prince's Planet (Asteroid B-612)
      const teleX = TELESCOPE_VILLAGE_POS.x;
      const teleZ = TELESCOPE_VILLAGE_POS.z;
      const teleY = groundHeightAt(teleX, teleZ) - 0.02;
      const telescope = createObservatoryTelescope(sharedMats, isLow);
      telescope.group.position.set(teleX, teleY, teleZ);
      dioramaGroup.add(telescope.group);
      markSpot(teleX, teleZ, 3.2, 0.92, 'telescope');

      const littlePrincePlanet = createLittlePrincePlanet(isLow);
      littlePrincePlanet.group.position.copy(B612_PLANET_POS);
      littlePrincePlanet.group.visible = modelVisibilityRef.current.b612Planet;
      littlePrincePlanet.setSimplifiedMode(true);
      scene.add(littlePrincePlanet.group);

      dioramaGroup.updateMatrixWorld(true);
      const telePivotWorldPos = new THREE.Vector3();
      telescope.altitudePivot.getWorldPosition(telePivotWorldPos);
      const teleDirVec = new THREE.Vector3()
        .subVectors(B612_PLANET_POS, telePivotWorldPos)
        .normalize();
      const teleBaseYaw = Math.atan2(-teleDirVec.x, -teleDirVec.z);
      const teleBasePitch = THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(teleDirVec.y, -0.95, 0.95)),
        -1.2,
        1.2
      );
      littlePrincePlanet.group.lookAt(telePivotWorldPos);

      let teleActive = false;
      let teleBlend = 0;
      let mountFovBlend = 0;
      let teleZoom = TELESCOPE_DEFAULT_ZOOM;
      let teleTargetZoom = TELESCOPE_DEFAULT_ZOOM;
      let teleZoomPulse = 0;
      let teleZoomDir = 1;
      let teleRelYaw = 0.025;
      let teleRelPitch = -0.015;
      let teleTargetRelYaw = 0.025;
      let teleTargetRelPitch = -0.015;
      let teleStickX = 0;
      let teleStickY = 0;
      const teleKeysDown = new Set<string>();
      const teleSavedPos = new THREE.Vector3();
      const teleSavedQuat = new THREE.Quaternion();
      let teleDragging = false;
      let teleLastDrag = { x: 0, y: 0 };
      const teleTouchPoints = new Map<number, { x: number; y: number }>();
      let telePinchStartDist = 0;
      let telePinchStartZoom = TELESCOPE_DEFAULT_ZOOM;
      let teleLastPinchAudioZoom = TELESCOPE_DEFAULT_ZOOM;
      telescope.setAimAngles(teleBaseYaw + teleRelYaw, teleBasePitch + teleRelPitch);

      // === ZONE 2: HERO ROLETA PLAZA (BREATHABLE FRAMING) ===
      // 4. Right Wheel Flank: Ceremonial Brass Drum
      const drumX = 4.7;
      const drumZ = 2.7;
      const drumY = groundHeightAt(drumX, drumZ);
      const drum = createDrum(sharedMats);
      drum.position.set(drumX, drumY, drumZ);
      dioramaGroup.add(drum);
      markSpot(drumX, drumZ, 2.4, 0.48, 'drum');

      instancedGiftSpecs.push({
        pos: [5.15, groundHeightAt(5.15, 3.1), 3.1],
        ry: -0.45,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xd4af37,
        size: 0.44,
      });
      instancedGiftSpecs.push({
        pos: [-4.55, groundHeightAt(-4.55, 2.9), 2.9],
        ry: 0.35,
        boxColor: 0xb91c1c,
        ribbonColor: 0x16a34a,
        size: 0.34,
      });

      // 5. Wheel-Operator Elf peeking cleanly behind the left flank of the wheel
      const behindWheelX = -4.9;
      const behindWheelZ = -1.6;
      const behindWheelY = groundHeightAt(behindWheelX, behindWheelZ);
      const elfBehindWheel = createElf(sharedMats, {
        withBeard: true,
        hatGreen: false,
        eyeTone: 'hazel',
        coatStyle: 'classic',
      });
      elfBehindWheel.group.position.set(behindWheelX, behindWheelY, behindWheelZ);
      elfBehindWheel.group.rotation.y = 0.44;
      dioramaGroup.add(elfBehindWheel.group);
      registerElf(
        elfBehindWheel,
        behindWheelY,
        0.44,
        3.3,
        'spinner',
        undefined,
        0.7,
        [
          [behindWheelX, behindWheelZ],
          [-5.6, -2.1],
          [-4.4, -2.4],
        ],
        false
      );

      // === ZONE 3: WORKSHOP CABIN & CHRISTMAS VILLAGE HOUSES ===
      const cabinX = -1.2;
      const cabinZ = 24.8;
      const cabinY = groundHeightAt(cabinX, cabinZ);
      const cabin = createWorkshopCabin(sharedMats, !isSoftwareGl && !isMobileHardware, mistTex, 'workshop', {
        isLow,
        puffCount: isLow ? 5 : 18,
        sharedStoneTex: sharedCabinStoneTex,
        castShadows: !isLow,
      });
      cabin.group.position.set(cabinX, cabinY - 0.04, cabinZ);
      cabin.group.rotation.y = Math.PI - 0.05;
      dioramaGroup.add(cabin.group);
      markSpot(cabinX, cabinZ, 5.8, 0);

      const cabinRot = cabin.group.rotation.y;
      const cosC = Math.cos(cabinRot);
      const sinC = Math.sin(cabinRot);
      const cabinToWorld = (lx: number, lz: number): [number, number] => [
        cabinX + lx * cosC + lz * sinC,
        cabinZ - lx * sinC + lz * cosC,
      ];

      interface VillageHouseRecord {
        group: THREE.Group;
        x: number;
        z: number;
        y: number;
        rotY: number;
        cos: number;
        sin: number;
        ridgeY: number;
        variant: VillageHouseVariant;
        updateSmoke: (elapsed: number, halfBufferHeight?: number) => void;
        setCastShadow: (enabled: boolean) => void;
        dispose: () => void;
      }

      const villageHouses: VillageHouseRecord[] = [
        {
          group: cabin.group,
          x: cabinX,
          z: cabinZ,
          y: cabinY - 0.04,
          rotY: cabinRot,
          cos: cosC,
          sin: sinC,
          ridgeY: cabin.ridgeY,
          variant: 'workshop',
          updateSmoke: cabin.updateSmoke,
          setCastShadow: cabin.setCastShadow,
          dispose: cabin.dispose,
        },
      ];

      const extraHouseSpecs: Array<{
        variant: VillageHouseVariant;
        x: number;
        z: number;
        lookAtX: number;
        lookAtZ: number;
      }> = [
        {
          variant: 'bakery',
          x: 21.8,
          z: 15.6,
          lookAtX: 11.5,
          lookAtZ: 10.2,
        },
        {
          variant: 'chalet',
          x: 20.2,
          z: -19.2,
          lookAtX: 9.5,
          lookAtZ: -14.0,
        },
        {
          variant: 'postoffice',
          x: -22.2,
          z: -18.8,
          lookAtX: -11.0,
          lookAtZ: -11.5,
        },
        {
          variant: 'sweetshop',
          x: 24.2,
          z: 1.0,
          lookAtX: 12.5,
          lookAtZ: 2.0,
        },
        {
          variant: 'inn',
          x: -1.6,
          z: -24.6,
          lookAtX: 0.0,
          lookAtZ: -12.5,
        },
        {
          variant: 'woodhouse',
          x: -20.4,
          z: 16.8,
          lookAtX: -10.0,
          lookAtZ: 11.2,
        },
      ];

      for (const spec of extraHouseSpecs) {
        const rotY = Math.atan2(spec.lookAtX - spec.x, spec.lookAtZ - spec.z);
        const centerY = groundHeightAt(spec.x, spec.z);
        const minCornerY = Math.min(
          centerY,
          groundHeightAt(spec.x - 2.3, spec.z - 2.1),
          groundHeightAt(spec.x + 2.3, spec.z - 2.1),
          groundHeightAt(spec.x - 2.3, spec.z + 2.1),
          groundHeightAt(spec.x + 2.3, spec.z + 2.1)
        );
        const houseY = Math.max(centerY - 0.18, minCornerY - 0.02);
        const house = createWorkshopCabin(sharedMats, false, mistTex, spec.variant, {
          isLow,
          puffCount: isLow ? 0 : 12,
          sharedStoneTex: sharedCabinStoneTex,
          castShadows: !isLow,
        });
        house.group.position.set(spec.x, houseY, spec.z);
        house.group.rotation.y = rotY;
        dioramaGroup.add(house.group);
        markSpot(spec.x, spec.z, 5.8, 0);
        villageHouses.push({
          group: house.group,
          x: spec.x,
          z: spec.z,
          y: houseY,
          rotY,
          cos: Math.cos(rotY),
          sin: Math.sin(rotY),
          ridgeY: house.ridgeY,
          variant: spec.variant,
          updateSmoke: house.updateSmoke,
          setCastShadow: house.setCastShadow,
          dispose: house.dispose,
        });
      }

      const cabinCollider: CircleCollider = { x: cabinX, z: cabinZ, r: 3.3, height: Math.max(4.6, cabin.ridgeY + 0.25) };
      const houseColliders: CircleCollider[] = villageHouses.map((h) => ({
        x: h.x,
        z: h.z,
        r: 3.3,
        height: Math.max(4.6, h.ridgeY + 0.25),
      }));

      // Cabin Garden Snowman + Roadside Bench + Conversing Workshop Elf Duo
      const [cSnowX, cSnowZ] = cabinToWorld(2.25, 2.45);
      const cabinSnowman = createSnowman(sharedMats);
      cabinSnowman.scale.setScalar(0.84);
      cabinSnowman.position.set(cSnowX, groundHeightAt(cSnowX, cSnowZ), cSnowZ);
      cabinSnowman.rotation.y = cabinRot - 0.25;
      dioramaGroup.add(cabinSnowman);
      const cabinSnowActor: AnimatedActor = {
        group: cabinSnowman,
        baseY: groundHeightAt(cSnowX, cSnowZ),
        phase: 2.2,
        kind: 'snowman',
      };
      animatedActors.push(cabinSnowActor);
      snowmanActors.push(cabinSnowActor);
      snowmanGroupToActor.set(cabinSnowman, cabinSnowActor);
      markSpot(cSnowX, cSnowZ, 2.3, 0.45, 'snowmen');

      const cBenchX = 1.29;
      const cBenchZ = 17.59;
      const cBenchY = groundHeightAt(cBenchX, cBenchZ) - 0.02;
      const benchCabin = new THREE.Group();
      benchCabin.position.set(cBenchX, cBenchY, cBenchZ);
      benchCabin.rotation.y = -1.6471;
      dioramaGroup.add(benchCabin);
      instancedBenchSpecs.push({ pos: [cBenchX, cBenchY, cBenchZ], ry: -1.6471 });
      markSpot(cBenchX, cBenchZ, 2.3, 0.72, 'benches');
      registerBenchSeat(benchCabin, cBenchX, cBenchY, cBenchZ, -1.6471, 'Banquinho da Cabana');

      const [elfCabAX, elfCabAZ] = cabinToWorld(-1.05, 3.05);
      const [elfCabBX, elfCabBZ] = cabinToWorld(0.85, 3.1);
      const cabAYaw = Math.atan2(elfCabBX - elfCabAX, elfCabBZ - elfCabAZ);
      const cabBYaw = Math.atan2(elfCabAX - elfCabBX, elfCabAZ - elfCabBZ);
      const elfCabAY = groundHeightAt(elfCabAX, elfCabAZ);
      const elfCabinA = createElf(sharedMats, {
        withBeard: false,
        hatGreen: true,
        hairTone: 'ginger',
        eyeTone: 'sapphire',
        coatStyle: 'berry',
      });
      elfCabinA.group.position.set(elfCabAX, elfCabAY, elfCabAZ);
      elfCabinA.group.rotation.y = cabAYaw;
      dioramaGroup.add(elfCabinA.group);
      const [cabWalkL1X, cabWalkL1Z] = cabinToWorld(-1.55, 4.45);
      const [cabWalkR1X, cabWalkR1Z] = cabinToWorld(0.65, 4.65);
      registerElf(
        elfCabinA,
        elfCabAY,
        cabAYaw,
        0.9,
        'cabin',
        'converseA',
        2.2,
        [
          [elfCabAX, elfCabAZ],
          [cabWalkL1X, cabWalkL1Z],
          [-2.8, 13.6],
          [1.6, 13.8],
        ],
        false
      );
      markSpot(elfCabAX, elfCabAZ, 2.2);

      const elfCabBY = groundHeightAt(elfCabBX, elfCabBZ);
      const elfCabinB = createElf(sharedMats, {
        withBeard: true,
        hatGreen: false,
        eyeTone: 'emerald',
        coatStyle: 'classic',
      });
      elfCabinB.group.position.set(elfCabBX, elfCabBY, elfCabBZ);
      elfCabinB.group.rotation.y = cabBYaw;
      dioramaGroup.add(elfCabinB.group);
      registerElf(
        elfCabinB,
        elfCabBY,
        cabBYaw,
        2.0,
        'cabin',
        'converseB',
        2.2,
        [
          [elfCabBX, elfCabBZ],
          [cabWalkR1X, cabWalkR1Z],
          [3.6, 11.4],
          [5.1, 8.6],
        ],
        true
      );
      markSpot(elfCabBX, elfCabBZ, 2.2);

      // === ZONE 4: WEST PINE GLADE SLEIGH & REINDEER YARD ===
      const sleighX = -13.2;
      const sleighZ = -3.6;
      const sleighRot = 0.8;
      const sleighFwdX = Math.sin(sleighRot);
      const sleighFwdZ = Math.cos(sleighRot);
      const sleighRightX = Math.cos(sleighRot);
      const sleighRightZ = -Math.sin(sleighRot);

      const sleighY = groundHeightAt(sleighX, sleighZ) - 0.02;
      const sleigh = createSantaSleigh(sharedMats, isLow);
      sleigh.position.set(sleighX, sleighY, sleighZ);
      sleigh.rotation.y = sleighRot;
      dioramaGroup.add(sleigh);
      markSpot(sleighX, sleighZ, 3.6, 0.95, 'sleigh');

      instancedGiftSpecs.push({
        pos: [sleighX - 0.1, sleighY + 0.43, sleighZ - 0.1],
        ry: 0.4,
        boxColor: 0x0e6b35,
        ribbonColor: 0xd4af37,
        size: 0.44,
      });
      instancedGiftSpecs.push({
        pos: [sleighX + 0.22, sleighY + 0.43, sleighZ + 0.12],
        ry: 1.1,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xef4444,
        size: 0.36,
      });

      // Gift Wagon feeding gifts directly into the Sleigh
      const wagonX = -15.0;
      const wagonZ = -4.75;
      const wagonY = groundHeightAt(wagonX, wagonZ) - 0.02;
      const wagon = createGiftWagon(sharedMats);
      registerSelectivePropGroup(wagon, isLow);
      wagon.position.set(wagonX, wagonY, wagonZ);
      wagon.rotation.y = 0.76;
      dioramaGroup.add(wagon);
      markSpot(wagonX, wagonZ, 3.2, 0.85, 'sleigh');

      instancedGiftSpecs.push({
        pos: [wagonX - 0.14, wagonY + 0.39, wagonZ - 0.12],
        ry: 0.25,
        boxColor: 0x0e6b35,
        ribbonColor: 0xd4af37,
        size: 0.42,
      });
      instancedGiftSpecs.push({
        pos: [wagonX + 0.16, wagonY + 0.39, wagonZ + 0.14],
        ry: -0.4,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xd4af37,
        size: 0.36,
      });

      // Reindeer Hitching & Feeding Rail directly ahead of Santa's Sleigh
      const hitchX = sleighX + sleighFwdX * 3.85;
      const hitchZ = sleighZ + sleighFwdZ * 3.85;
      const hitchStation = createReindeerHitchStation(sharedMats);
      registerSelectivePropGroup(hitchStation.group, isLow);
      hitchStation.group.position.set(hitchX, groundHeightAt(hitchX, hitchZ) - 0.02, hitchZ);
      hitchStation.group.rotation.y = sleighRot;
      dioramaGroup.add(hitchStation.group);
      markSpot(hitchX, hitchZ, 3.0, 0.92, 'pickupStations');

      // 6 Thematic Village Pickup Stations (1 physical item carried at a time)
      const pickupStations: Array<{
        station: VillagePickupStation;
        worldX: number;
        worldZ: number;
      }> = [];

      const hitchCos = Math.cos(sleighRot);
      const hitchSin = Math.sin(sleighRot);
      pickupStations.push({
        station: hitchStation,
        worldX: hitchX + hitchStation.pickupLocalX * hitchCos + hitchStation.pickupLocalZ * hitchSin,
        worldZ: hitchZ - hitchStation.pickupLocalX * hitchSin + hitchStation.pickupLocalZ * hitchCos,
      });

      const registerVillagePickupStation = (
        station: VillagePickupStation,
        wx: number,
        wz: number,
        rotY: number,
        clearR = 2.5,
        obstacleR = 0.65,
        modelId: SceneModelId = 'pickupStations'
      ) => {
        registerSelectivePropGroup(station.group, isLow);
        station.group.position.set(wx, groundHeightAt(wx, wz) - 0.02, wz);
        station.group.rotation.y = rotY;
        dioramaGroup.add(station.group);
        markSpot(wx, wz, clearR, obstacleR, modelId);
        const cs = Math.cos(rotY);
        const sn = Math.sin(rotY);
        pickupStations.push({
          station,
          worldX: wx + station.pickupLocalX * cs + station.pickupLocalZ * sn,
          worldZ: wz - station.pickupLocalX * sn + station.pickupLocalZ * cs,
        });
      };

      // Gift crate beside Santa's Sleigh & Gift Wagon
      registerVillagePickupStation(createGiftPickupStation(sharedMats), -14.35, -2.55, 0.92, 2.4, 0.72);
      // Bakery outdoor cookie pastry table
      registerVillagePickupStation(createBakeryCookieStation(sharedMats), 19.65, 12.15, -2.05, 2.5, 0.65);
      // Sweetshop candy cane display crate
      registerVillagePickupStation(createSweetshopCandyStation(sharedMats), 20.85, 3.45, -1.48, 2.5, 0.62);
      // Workshop cabin apple orchard crate & basket
      const [appleStX, appleStZ] = cabinToWorld(-3.05, 2.85);
      registerVillagePickupStation(createAppleOrchardStation(sharedMats), appleStX, appleStZ, cabinRot + 0.18, 2.4, 0.65);
      // Frozen pond ice-fishing vignette in open East woodland glade
      const pondX = 18.8;
      const pondZ = 6.8;
      const pondStation = createFrozenPondStation(sharedMats, groundHeightAt, pondX, pondZ);
      registerVillagePickupStation(pondStation, pondX, pondZ, 0, 4.1, 0);
      // Open ice surface across the frozen pond (walkable & jumpable with ice slide feel)
      pushTaggedObstacle('pickupStations', {
        x: pondX + pondStation.pickupLocalX,
        z: pondZ + pondStation.pickupLocalZ,
        r: 0.42,
        height: 0.35,
        jumpable: true,
      });

      const teamCenterX = sleighX + sleighFwdX * 2.55;
      const teamCenterZ = sleighZ + sleighFwdZ * 2.55;
      const rudolphX = teamCenterX + sleighRightX * 0.54;
      const rudolphZ = teamCenterZ + sleighRightZ * 0.54;
      const dasherX = teamCenterX - sleighRightX * 0.54;
      const dasherZ = teamCenterZ - sleighRightZ * 0.54;

      // Two Sleigh Crew Elves: Loader between Wagon & Sleigh + Reindeer Handler beside Rudolph
      const loaderX = -13.95;
      const loaderZ = -4.15;
      const loaderY = groundHeightAt(loaderX, loaderZ);
      const elfSleighLoader = createElf(sharedMats, {
        withBeard: true,
        hatGreen: false,
        eyeTone: 'hazel',
        coatStyle: 'berry',
      });
      elfSleighLoader.group.position.set(loaderX, loaderY, loaderZ);
      elfSleighLoader.group.rotation.y = 0.92;
      dioramaGroup.add(elfSleighLoader.group);
      registerElf(
        elfSleighLoader,
        loaderY,
        0.92,
        0.7,
        'ground',
        'converseA',
        4.1,
        [
          [loaderX, loaderZ],
          [-13.4, -5.5],
          [-11.6, -4.9],
          [-11.8, -2.9],
        ],
        false
      );
      markSpot(loaderX, loaderZ, 2.6);

      const tenderX = -10.35;
      const tenderZ = -2.75;
      const tenderY = groundHeightAt(tenderX, tenderZ);
      const tenderYaw = Math.atan2(rudolphX - tenderX, rudolphZ - tenderZ);
      const elfReindeerTender = createElf(sharedMats, {
        withBeard: false,
        hatGreen: true,
        hairTone: 'blonde',
        eyeTone: 'emerald',
        coatStyle: 'classic',
      });
      elfReindeerTender.group.position.set(tenderX, tenderY, tenderZ);
      elfReindeerTender.group.rotation.y = tenderYaw;
      dioramaGroup.add(elfReindeerTender.group);
      registerElf(
        elfReindeerTender,
        tenderY,
        tenderYaw,
        2.3,
        'ground',
        'tendReindeer',
        4.1,
        [
          [tenderX, tenderZ],
          [-9.1, -1.2],
          [-6.9, 0.2],
          [-9.6, 1.5],
        ],
        true
      );
      markSpot(tenderX, tenderZ, 2.6);

      // === ZONE 5: EAST WOODLAND HEARTH & CAMPFIRE CLEARING ===
      const fireX = 13.2;
      const fireZ = -6.4;
      const fireY = groundHeightAt(fireX, fireZ) - 0.03;
      const fireWorldCenter = new THREE.Vector3(fireX, fireY + 0.45, fireZ);
      const brazier = createCampfireBrazier(sharedMats, !isSoftwareGl && !isMobileHardware);
      registerSelectivePropGroup(brazier, isLow);
      brazier.position.set(fireX, fireY, fireZ);
      dioramaGroup.add(brazier);
      markSpot(fireX, fireZ, 3.6, 1.05, 'campfire');
      const brazierCollider: CircleCollider = { x: fireX, z: fireZ, r: 1.25, height: 0.68, jumpable: true };

      const brazierFireGeo = new THREE.CylinderGeometry(0.92, 0.96, 1.25, 10);
      const brazierFireCollider = new THREE.Mesh(brazierFireGeo, benchColliderMat);
      brazierFireCollider.position.set(0, 0.56, 0);
      brazier.add(brazierFireCollider);
      const campfirePickTargets: THREE.Object3D[] = [brazierFireCollider];

      for (let s = 0; s < 3; s++) {
        const ang = s * 2.1 + 0.4;
        const dist = 1.48;
        const sx = fireX + Math.cos(ang) * dist;
        const sz = fireZ + Math.sin(ang) * dist;
        const stoolPickGroup = new THREE.Group();
        stoolPickGroup.position.set(sx, fireY, sz);
        const stoolRotY = Math.atan2(fireX - sx, fireZ - sz);
        stoolPickGroup.rotation.y = stoolRotY;
        dioramaGroup.add(stoolPickGroup);

        const stoolCollider = new THREE.Mesh(stoolColliderGeo, benchColliderMat);
        stoolCollider.position.set(0, 0.25, 0);
        stoolPickGroup.add(stoolCollider);
        benchPickColliders.push(stoolCollider);

        const stoolSeat: InteractiveBenchSeat = {
          meshGroup: stoolPickGroup,
          seatWorldPos: new THREE.Vector3(sx, fireY + 0.42, sz),
          exitWorldPos: new THREE.Vector3(
            fireX + Math.cos(ang) * 2.08,
            fireY,
            fireZ + Math.sin(ang) * 2.08
          ),
          facingYaw: stoolRotY + Math.PI,
          basePitch: -0.09,
          maxYawOffset: Math.PI,
          isFireside: true,
          label: 'Tronco da Fogueira',
          collider: stoolCollider,
        };
        interactiveSeats.push(stoolSeat);
        benchColliderToSeat.set(stoolCollider, stoolSeat);
      }

      // Two Elves facing each other across the warm fire (Storyteller Elder + Listening Friend)
      const elfFireElderX = 14.08;
      const elfFireElderZ = -6.95;
      const elfFireListenX = 12.32;
      const elfFireListenZ = -6.65;
      const fireElderYaw = Math.atan2(elfFireListenX - elfFireElderX, elfFireListenZ - elfFireElderZ);
      const fireListenYaw = Math.atan2(elfFireElderX - elfFireListenX, elfFireElderZ - elfFireListenZ);
      const elfFireElderY = groundHeightAt(elfFireElderX, elfFireElderZ);
      const elfFire = createElf(sharedMats, {
        withBeard: true,
        hatGreen: false,
        eyeTone: 'hazel',
        coatStyle: 'classic',
      });
      elfFire.group.position.set(elfFireElderX, elfFireElderY, elfFireElderZ);
      elfFire.group.rotation.y = fireElderYaw;
      dioramaGroup.add(elfFire.group);
      registerElf(
        elfFire,
        elfFireElderY,
        fireElderYaw,
        1.7,
        'fire',
        'fireStory',
        1.2,
        [
          [elfFireElderX, elfFireElderZ],
          [14.2, -5.45],
          [12.7, -5.0],
          [13.6, -7.8],
        ],
        false
      );
      markSpot(elfFireElderX, elfFireElderZ, 2.6);

      const elfFireListenY = groundHeightAt(elfFireListenX, elfFireListenZ);
      const elfFireListen = createElf(sharedMats, {
        withBeard: false,
        hatGreen: true,
        hairTone: 'ginger',
        eyeTone: 'sapphire',
        coatStyle: 'berry',
      });
      elfFireListen.group.position.set(elfFireListenX, elfFireListenY, elfFireListenZ);
      elfFireListen.group.rotation.y = fireListenYaw;
      dioramaGroup.add(elfFireListen.group);
      registerElf(
        elfFireListen,
        elfFireListenY,
        fireListenYaw,
        2.9,
        'fire',
        'fireListen',
        1.2,
        [
          [elfFireListenX, elfFireListenZ],
          [11.3, -4.8],
          [9.2, -3.5],
          [11.4, -7.7],
        ],
        true
      );
      markSpot(elfFireListenX, elfFireListenZ, 2.6);

      // Hearth Storytelling Bench & Snowman among the East pines
      const benchHearthX = 14.8;
      const benchHearthZ = -5.2;
      const benchHearthY = groundHeightAt(benchHearthX, benchHearthZ) - 0.02;
      const benchHearthRot = Math.atan2(fireX - benchHearthX, fireZ - benchHearthZ);
      const benchHearth = new THREE.Group();
      benchHearth.position.set(benchHearthX, benchHearthY, benchHearthZ);
      benchHearth.rotation.y = benchHearthRot;
      dioramaGroup.add(benchHearth);
      instancedBenchSpecs.push({
        pos: [benchHearthX, benchHearthY, benchHearthZ],
        ry: benchHearthRot,
      });
      markSpot(benchHearthX, benchHearthZ, 2.8, 0.72, 'benches');
      registerBenchSeat(
        benchHearth,
        benchHearthX,
        benchHearthY,
        benchHearthZ,
        benchHearthRot,
        'Banquinho da Fogueira',
        true,
        [14.1, -4.1]
      );

      const snowmanHearth = createSnowman(sharedMats);
      snowmanHearth.position.set(15.5, groundHeightAt(15.5, -7.45), -7.45);
      snowmanHearth.rotation.y = -2.1;
      dioramaGroup.add(snowmanHearth);
      const hearthSnowActor: AnimatedActor = {
        group: snowmanHearth,
        baseY: groundHeightAt(15.5, -7.45),
        phase: 1.4,
        kind: 'snowman',
      };
      animatedActors.push(hearthSnowActor);
      snowmanActors.push(hearthSnowActor);
      snowmanGroupToActor.set(snowmanHearth, hearthSnowActor);
      markSpot(15.5, -7.45, 2.6, 0.52, 'snowmen');

      // === ZONE 5B: DEEP NORTH-WEST & NORTH-EAST FOREST GLADES (AMONG THE TREES) ===
      // NW Post Office Plaza: Cozy Bench along the Northern Boulevard shoulder, Gift & Welcoming Snowman
      const benchNWX = -12.23;
      const benchNWZ = -15.1;
      const benchNWY = groundHeightAt(benchNWX, benchNWZ) - 0.02;
      const benchNWRot = -0.2624;
      const benchNW = new THREE.Group();
      benchNW.position.set(benchNWX, benchNWY, benchNWZ);
      benchNW.rotation.y = benchNWRot;
      dioramaGroup.add(benchNW);
      instancedBenchSpecs.push({ pos: [benchNWX, benchNWY, benchNWZ], ry: benchNWRot });
      markSpot(benchNWX, benchNWZ, 2.6, 0.72, 'benches');
      registerBenchSeat(benchNW, benchNWX, benchNWY, benchNWZ, benchNWRot, 'Banquinho dos Correios');

      instancedGiftSpecs.push({
        pos: [-11.18, groundHeightAt(-11.18, -14.98), -14.98],
        ry: 0.48,
        boxColor: 0xb91c1c,
        ribbonColor: 0xd4af37,
        size: 0.34,
      });

      const snowmanNWX = -16.2;
      const snowmanNWZ = -11.4;
      const snowmanNW = createSnowman(sharedMats);
      snowmanNW.position.set(snowmanNWX, groundHeightAt(snowmanNWX, snowmanNWZ), snowmanNWZ);
      snowmanNW.rotation.y = 0.75;
      dioramaGroup.add(snowmanNW);
      const nwSnowActor: AnimatedActor = {
        group: snowmanNW,
        baseY: groundHeightAt(snowmanNWX, snowmanNWZ),
        phase: 2.7,
        kind: 'snowman',
      };
      animatedActors.push(nwSnowActor);
      snowmanActors.push(nwSnowActor);
      snowmanGroupToActor.set(snowmanNW, nwSnowActor);
      markSpot(snowmanNWX, snowmanNWZ, 2.7, 0.52, 'snowmen');

      // NE Forest Nook: Woodland Stump, Gifts & Chalet Promenade Bench
      const stumpNEX = 10.6;
      const stumpNEZ = -16.8;
      const stumpNEY = groundHeightAt(stumpNEX, stumpNEZ);
      instancedStumpSpecs.push({ pos: [stumpNEX, stumpNEY, stumpNEZ], ry: -0.55 });
      markSpot(stumpNEX, stumpNEZ, 3.0, 0.52, 'benches');

      instancedGiftSpecs.push({
        pos: [11.4, groundHeightAt(11.4, -16.3), -16.3],
        ry: -0.35,
        boxColor: 0x0e6b35,
        ribbonColor: 0xd4af37,
        size: 0.42,
      });
      instancedGiftSpecs.push({
        pos: [9.9, groundHeightAt(9.9, -17.3), -17.3],
        ry: 0.55,
        boxColor: 0x1d4ed8,
        ribbonColor: 0xef4444,
        size: 0.34,
      });

      const benchNEX = 14.84;
      const benchNEZ = -12.75;
      const benchNEY = groundHeightAt(benchNEX, benchNEZ) - 0.02;
      const benchNERot = -2.2409;
      const benchNE = new THREE.Group();
      benchNE.position.set(benchNEX, benchNEY, benchNEZ);
      benchNE.rotation.y = benchNERot;
      dioramaGroup.add(benchNE);
      instancedBenchSpecs.push({
        pos: [benchNEX, benchNEY, benchNEZ],
        ry: benchNERot,
      });
      markSpot(benchNEX, benchNEZ, 2.5, 0.72, 'benches');
      registerBenchSeat(benchNE, benchNEX, benchNEY, benchNEZ, benchNERot, 'Banquinho do Chalé');

      const benchInnX = -2.42;
      const benchInnZ = -16.41;
      const benchInnY = groundHeightAt(benchInnX, benchInnZ) - 0.02;
      const benchInnRot = 1.7073;
      const benchInn = new THREE.Group();
      benchInn.position.set(benchInnX, benchInnY, benchInnZ);
      benchInn.rotation.y = benchInnRot;
      dioramaGroup.add(benchInn);
      instancedBenchSpecs.push({
        pos: [benchInnX, benchInnY, benchInnZ],
        ry: benchInnRot,
      });
      markSpot(benchInnX, benchInnZ, 2.5, 0.72, 'benches');
      registerBenchSeat(benchInn, benchInnX, benchInnY, benchInnZ, benchInnRot, 'Banquinho da Pousada');

      const benchEastCottageX = 18.35;
      const benchEastCottageZ = -0.19;
      const benchEastCottageY = groundHeightAt(benchEastCottageX, benchEastCottageZ) - 0.02;
      const benchEastCottageRot = 0.111;
      const benchEastCottage = new THREE.Group();
      benchEastCottage.position.set(benchEastCottageX, benchEastCottageY, benchEastCottageZ);
      benchEastCottage.rotation.y = benchEastCottageRot;
      dioramaGroup.add(benchEastCottage);
      instancedBenchSpecs.push({
        pos: [benchEastCottageX, benchEastCottageY, benchEastCottageZ],
        ry: benchEastCottageRot,
      });
      markSpot(benchEastCottageX, benchEastCottageZ, 2.5, 0.72, 'benches');
      registerBenchSeat(
        benchEastCottage,
        benchEastCottageX,
        benchEastCottageY,
        benchEastCottageZ,
        benchEastCottageRot,
        'Banquinho do Bosque'
      );

      // === ZONE 6: STREET LAMPS & CANDY CANES ALIGNED ALONG WIDER CURBS & CROSSROADS ===
      const [cabLampLX, cabLampLZ] = cabinToWorld(-2.05, 4.65);
      const [cabLampRX, cabLampRZ] = cabinToWorld(2.05, 4.65);
      const lampSpecs: Array<[number, number, boolean]> = [
        [-2.75, 14.2, false],                         // Main South Boulevard SW Curb (clear of spawn)
        [1.55, 14.2, false],                          // Main South Boulevard SE Curb
        [-2.15, 7.2, false],                          // Main South Boulevard NW Curb
        [2.15, 7.2, false],                           // Main South Boulevard NE Curb
        [-1.95, -8.0, false],                         // Main North Boulevard West Curb (North Gate)
        [1.95, -8.0, false],                          // Main North Boulevard East Curb (North Gate)
        [cabLampLX, cabLampLZ, false],                // Cabin Garden Gate Pair Left
        [cabLampRX, cabLampRZ, false],                // Cabin Garden Gate Pair Right
        [-5.35, 3.1, false],                          // Plaza West Avenue Corner
        [5.45, 1.15, false],                          // Plaza East Avenue Corner
        [-7.9, -2.8, false],                          // West Sleigh -> Post Office Bend
        [11.8, -3.5, false],                          // East Hearth & Connector Junction
        [16.6, 0.55, false],                          // East Sweetshop & Owl Trail Corner
        [1.1, -18.8, false],                          // North Star Inn Porch Curb
        [-10.75, 10.15, !isLow && !isSoftwareGl],     // SW Pine Glade, Bench & Woodhouse Lamp
        [15.2, 10.1, !isLow && !isSoftwareGl],        // SE Bakery & Connector Junction Lamp
        [-19.2, -14.2, !isLow && !isSoftwareGl],      // NW Post Office Plaza Lamp
        [14.2, -17.3, !isLow && !isSoftwareGl],       // NE Chalet Plaza Lamp
      ];
      for (const [lx, lz, hasLight] of lampSpecs) {
        instancedLampSpecs.push({ pos: [lx, groundHeightAt(lx, lz), lz], hasLight });
        markSpot(lx, lz, 2.4, 0.26, 'lamps');
      }

      // === CANDY CANES FRAMING WIDER CURBS, CABIN GATE & FOREST GLADES ===
      const canePositions: Array<[number, number, number, number, number]> = [
        [-2.7, 18.8, 0.25, 0.05, 0.09],    // Cabin Gate Curb Left
        [1.0, 18.9, -0.25, 0.05, -0.09],   // Cabin Gate Curb Right
        [-5.8, 2.95, 0.55, 0.05, 0.09],    // West Avenue Shoulder
        [5.6, 0.75, -0.45, 0.05, -0.09],   // East Avenue Shoulder
        [-11.2, 1.1, 0.68, 0.06, 0.08],    // Deep West Sleigh Glade
        [12.1, -2.8, -0.58, 0.05, -0.08],  // East Hearth Trail Shoulder
        [9.6, -15.9, -0.42, 0.05, -0.07],  // NE Chalet & Stump Nook
      ];
      for (const [cx, cz, ry, rx, rz] of canePositions) {
        instancedCandySpecs.push({
          pos: [cx, groundHeightAt(cx, cz) - 0.02, cz],
          rot: [rx, ry, rz],
        });
        markSpot(cx, cz, 1.8);
      }

      // === 4 INTEGRATED REINDEER (BLENDER / PROCEDURAL / LOW-POLY) ===
      const reindeerCleanups: Array<() => void> = [];
      let refreshReindeerShadows: ((root: THREE.Object3D) => void) | null = null;
      const currentReindeerModelStyle = reindeerModelStyleRef.current ?? 'procedural';

      const registerReindeer = (
        opts: {
          isRudolph?: boolean;
          harnessColor?: LowPolyHarnessTheme;
          antlerVariant?: 'majestic' | 'graceful';
          coatTone?: 'chestnut' | 'caribou' | 'tawny';
        },
        startPos: [number, number],
        rotY: number,
        phase: number,
        waypoints: Array<[number, number]>,
        initialState: 'idle' | 'walk',
        initialTimer: number,
        idleMode: 'look' | 'graze' | 'shake',
        sprintWaypoints?: Array<[number, number]>,
        deerName = 'Rena'
      ) => {
        const y = groundHeightAt(startPos[0], startPos[1]);
        for (const [wx, wz] of waypoints) {
          markSpot(wx, wz, 2.5);
        }
        if (sprintWaypoints) {
          for (const [sx, sz] of sprintWaypoints) {
            markSpot(sx, sz, 2.3);
          }
        }

        if (currentReindeerModelStyle === 'procedural') {
          const deer = createReindeer(sharedMats, {
            isRudolph: opts.isRudolph,
            antlerVariant: opts.antlerVariant ?? (opts.isRudolph ? 'majestic' : 'graceful'),
            harnessColor: opts.harnessColor ?? (opts.isRudolph ? 'crimson' : 'emerald'),
            coatTone: opts.coatTone ?? (opts.isRudolph ? 'chestnut' : 'caribou'),
            hasSaddleBlanket: true,
          });
          deer.group.position.set(startPos[0], y, startPos[1]);
          deer.group.rotation.y = rotY;
          dioramaGroup.add(deer.group);

          const actor: AnimatedActor = {
            group: deer.group,
            bodyGroup: deer.bodyGroup,
            neckGroup: deer.neckGroup,
            headGroup: deer.headGroup,
            tailGroup: deer.tailGroup,
            leftEar: deer.leftEar,
            rightEar: deer.rightEar,
            legs: deer.legs,
            baseY: y,
            baseRotY: rotY,
            phase,
            kind: 'reindeer',
            deerName,
            wanderWaypoints: waypoints,
            sprintWaypoints,
            wanderIndex: initialState === 'walk' ? 1 % waypoints.length : 0,
            wanderState: initialState,
            wanderTimer: initialTimer,
            walkSpeed: initialState === 'walk' ? 0.85 : 0,
            gaitPhase: phase,
            idleMode,
            extraBounce: 0,
            deerSprintTimer: 0,
            deerStartleTimer: 0,
            deerSprintBlend: 0,
            deerBankAngle: 0,
            deerJingleCooldown: 0,
          };
          animatedActors.push(actor);
          reindeerActors.push(actor);
          reindeerGroupToActor.set(deer.group, actor);
          return;
        }

        const deer = createLowPolyVillageReindeer(
          {
            isRudolph: opts.isRudolph,
            harnessColor: opts.harnessColor,
            modelType: currentReindeerModelStyle === 'lowpoly' ? 'lowpoly' : 'blender',
          },
          (loadedActor) => {
            refreshReindeerShadows?.(loadedActor.group);
          }
        );
        deer.group.position.set(startPos[0], y, startPos[1]);
        deer.group.rotation.y = rotY;
        dioramaGroup.add(deer.group);

        const actor: AnimatedActor = {
          group: deer.group,
          bodyGroup: deer.bodyGroup,
          baseY: y,
          baseRotY: rotY,
          phase,
          kind: 'reindeer',
          deerName,
          wanderWaypoints: waypoints,
          sprintWaypoints,
          wanderIndex: initialState === 'walk' ? 1 % waypoints.length : 0,
          wanderState: initialState,
          wanderTimer: initialTimer,
          walkSpeed: initialState === 'walk' ? 0.85 : 0,
          gaitPhase: phase,
          idleMode,
          extraBounce: 0,
          deerSprintTimer: 0,
          deerStartleTimer: 0,
          deerSprintBlend: 0,
          deerBankAngle: 0,
          deerJingleCooldown: 0,
        };
        reindeerCleanups.push(deer.attachToActor(actor));
        animatedActors.push(actor);
        reindeerActors.push(actor);
        reindeerGroupToActor.set(deer.group, actor);
      };

      // Reindeer team positions (teamCenter/rudolph/dasher already computed above in Zone 4)

      // 1. Rudolph (Lead Right Sleigh Team beside the Reindeer Handler Elf & Hitching Post)
      registerReindeer(
        {
          isRudolph: true,
          harnessColor: 'crimson',
          antlerVariant: 'majestic',
          coatTone: 'chestnut',
        },
        [rudolphX, rudolphZ],
        sleighRot,
        0.6,
        [[rudolphX, rudolphZ]],
        'idle',
        4.2,
        'look',
        [
          [rudolphX, rudolphZ],
          [-8.0, -1.5],
          [-7.8, -5.4],
          [-11.2, -8.8],
          [-16.2, -8.2],
          [-17.6, -3.6],
          [-14.8, 1.4],
          [-9.8, 1.6],
          [-8.0, -1.5],
        ],
        'Rudolph'
      );

      // 2. Dasher (Lead Left Sleigh Team grazing at the carrot & hay trough)
      registerReindeer(
        {
          isRudolph: false,
          harnessColor: 'emerald',
          antlerVariant: 'graceful',
          coatTone: 'caribou',
        },
        [dasherX, dasherZ],
        sleighRot,
        2.1,
        [[dasherX, dasherZ]],
        'idle',
        3.4,
        'graze',
        [
          [dasherX, dasherZ],
          [-14.4, -0.4],
          [-17.4, -2.6],
          [-17.0, -7.2],
          [-12.4, -8.8],
          [-8.4, -6.2],
          [-8.6, 1.0],
          [-13.4, 2.2],
          [-14.4, -0.4],
        ],
        'Dasher'
      );

      // 3. Comet (Scenic Cabin Meadow & South-East Forest Clearing Trail)
      registerReindeer(
        {
          isRudolph: false,
          harnessColor: 'gold',
          antlerVariant: 'majestic',
          coatTone: 'tawny',
        },
        [5.8, 13.8],
        -0.45,
        3.1,
        [
          [5.8, 13.8],
          [9.8, 14.8],
          [7.6, 19.6],
          [3.6, 17.4],
        ],
        'walk',
        5.2,
        'look',
        undefined,
        'Comet'
      );

      // 4. Blitzen (North Clearing Meadow & Northern Pine Glades)
      registerReindeer(
        {
          isRudolph: false,
          harnessColor: 'crimson',
          antlerVariant: 'graceful',
          coatTone: 'chestnut',
        },
        [2.4, -13.6],
        1.95,
        1.8,
        [
          [2.4, -13.6],
          [8.2, -13.4],
          [5.8, -18.8],
          [-3.8, -15.4],
        ],
        'idle',
        2.4,
        'shake',
        undefined,
        'Blitzen'
      );

      // === QUIET WOODLAND WILDLIFE & NATURAL FOREST VIGNETTES ===
      const stumpOwlX = 15.0;
      const stumpOwlZ = 3.8;
      const stumpOwlY = groundHeightAt(stumpOwlX, stumpOwlZ);
      instancedStumpSpecs.push({ pos: [stumpOwlX, stumpOwlY, stumpOwlZ], ry: -0.65 });
      markSpot(stumpOwlX, stumpOwlZ, 2.8, 0.52, 'benches');

      // Build InstancedMesh batches for all repeated village props (dramatically lowers draw calls)
      const instancedGiftBatch = createInstancedGiftBoxes(instancedGiftSpecs, isLow);
      const instancedBenchBatch = createInstancedFestiveBenches(sharedMats, instancedBenchSpecs, isLow);
      const instancedStumpBatch = createInstancedStumps(sharedMats, instancedStumpSpecs, isLow);
      const instancedLampBatch = createInstancedStreetLamps(sharedMats, instancedLampSpecs, isLow);
      const instancedCandyBatch = createInstancedCandyCanes(sharedMats, instancedCandySpecs, isLow);
      dioramaGroup.add(
        instancedGiftBatch.group,
        instancedBenchBatch.group,
        instancedStumpBatch.group,
        instancedLampBatch.group,
        instancedCandyBatch.group
      );

      const foxSpecs: Array<{
        waypoints: Array<[number, number]>;
        phase: number;
        startWalk: boolean;
      }> = [
        // 1. South-West Pine Edge -> Deep SW Outer Woods (r=34.5m) -> West Woods
        {
          waypoints: [
            [-7.6, 14.6],
            [-15.4, 18.8],
            [-24.2, 22.8],
            [-29.0, 18.6],
            [-23.8, 9.8],
            [-16.4, 8.2],
          ],
          phase: 0.6,
          startWalk: true,
        },
        // 2. East Woodland Shade -> Deep East Pine Ridge (r=35m) -> South-East Glade
        {
          waypoints: [
            [11.4, 1.8],
            [17.6, 6.6],
            [27.4, 9.8],
            [34.2, 4.4],
            [26.8, -5.8],
            [16.6, -3.4],
          ],
          phase: 1.7,
          startWalk: false,
        },
        // 3. North-East Clearing -> Deep NE Pines (r=34.8m) -> North Timberline
        {
          waypoints: [
            [8.4, -10.8],
            [14.2, -20.8],
            [23.8, -24.6],
            [16.2, -30.8],
            [7.4, -24.2],
            [4.2, -16.2],
          ],
          phase: 2.9,
          startWalk: true,
        },
        // 4. West Woods -> Far West Meadow (r=34.5m) -> North-West Pines (clear of Sleigh Yard)
        {
          waypoints: [
            [-17.8, -8.4],
            [-24.2, -10.8],
            [-32.4, -12.4],
            [-33.2, -2.4],
            [-25.4, 4.2],
            [-18.4, 1.2],
          ],
          phase: 0.9,
          startWalk: true,
        },
        // 5. Rear Cabin Timberline -> Deep South Woods (r=35.2m) -> SE Woods
        {
          waypoints: [
            [9.6, 20.4],
            [16.8, 27.6],
            [10.4, 33.8],
            [-2.8, 34.4],
            [-12.6, 28.8],
            [-7.4, 18.8],
          ],
          phase: 2.1,
          startWalk: false,
        },
        // 6. North-West Deep Pines -> Far North Trail (r=35m)
        {
          waypoints: [
            [-11.8, -14.4],
            [-19.6, -21.8],
            [-14.4, -31.8],
            [-3.6, -34.2],
            [-0.6, -27.2],
            [-7.2, -17.2],
          ],
          phase: 3.4,
          startWalk: true,
        },
      ];
      const foxCoats: Array<'red' | 'silver' | 'golden' | 'white'> = [
        'red',
        'silver',
        'golden',
        'white',
        'red',
        'silver',
      ];
      const foxGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      for (const [foxIdx, spec] of foxSpecs.entries()) {
        const [fx, fz] = spec.waypoints[0];
        const [nx, nz] = spec.waypoints[1];
        const ry = Math.atan2(nx - fx, nz - fz);
        const fox = createArcticFox(sharedMats, {
          coatTone: foxCoats[foxIdx % foxCoats.length],
        });
        elfDisposables.push(...fox.disposables);
        const fy = groundHeightAt(fx, fz);
        fox.group.position.set(fx, fy, fz);
        fox.group.rotation.y = ry;
        dioramaGroup.add(fox.group);
        markSpot(fx, fz, 2.0);
        const foxActor: AnimatedActor = {
          group: fox.group,
          bodyGroup: fox.bodyGroup,
          foxNeck: fox.neckGroup,
          headGroup: fox.headGroup,
          tailGroup: fox.tailGroup,
          leftEar: fox.leftEar,
          rightEar: fox.rightEar,
          foxLegs: fox.legs,
          baseY: fy,
          phase: spec.phase,
          kind: 'fox',
          wanderWaypoints: spec.waypoints,
          wanderIndex: 1,
          wanderState: spec.startWalk ? 'walk' : 'idle',
          wanderTimer: spec.startWalk ? 6.2 + (spec.phase % 2.4) : 2.1 + (spec.phase % 1.8),
          walkSpeed: spec.startWalk ? 1.4 : 0,
          gaitPhase: spec.phase * 2.1,
        };
        animatedActors.push(foxActor);
        foxGroupToActor.set(fox.group, foxActor);
      }

      const bunnySpecs: Array<{
        waypoints: Array<[number, number]>;
        phase: number;
        startWalk: boolean;
      }> = [
        // 1. South-West Promenade Edge -> Far SW Glade (r=33.8m)
        {
          waypoints: [
            [-4.6, 11.2],
            [-11.8, 16.4],
            [-20.4, 23.6],
            [-25.6, 22.0],
            [-17.2, 13.8],
            [-9.6, 9.4],
          ],
          phase: 0.3,
          startWalk: true,
        },
        // 2. South-East Pines -> Deep SE Woods (r=34.2m)
        {
          waypoints: [
            [9.2, 13.6],
            [14.2, 16.4],
            [24.6, 21.8],
            [28.4, 17.8],
            [21.4, 10.6],
            [15.8, 7.6],
          ],
          phase: 1.8,
          startWalk: false,
        },
        // 3. West Pine Glade -> Far West Pines (r=34.6m)
        {
          waypoints: [
            [-10.2, 5.8],
            [-18.4, 7.2],
            [-28.4, 9.6],
            [-33.8, 4.2],
            [-25.6, -2.6],
            [-17.2, 1.4],
          ],
          phase: 2.3,
          startWalk: true,
        },
        // 4. Far East Pines -> Deep East Woodland (r=34.8m)
        {
          waypoints: [
            [16.6, -3.2],
            [22.6, -6.8],
            [31.8, -11.4],
            [34.0, -3.2],
            [26.2, 3.6],
            [16.2, -0.4],
          ],
          phase: 3.2,
          startWalk: true,
        },
        // 5. North-West Pines -> Deep NW Timberline (r=34.4m)
        {
          waypoints: [
            [-6.6, -12.6],
            [-12.8, -19.8],
            [-21.2, -26.8],
            [-24.8, -20.2],
            [-14.6, -11.4],
            [-10.8, -10.4],
          ],
          phase: 1.1,
          startWalk: false,
        },
        // 6. North-East Clearing -> Far North Pines (r=34.2m)
        {
          waypoints: [
            [6.4, -13.4],
            [11.4, -20.8],
            [14.8, -30.6],
            [6.2, -33.4],
            [4.2, -26.4],
            [3.2, -17.2],
          ],
          phase: 2.7,
          startWalk: true,
        },
        // 7. Rear Cabin South Pines -> Deep South Ridge (r=34.6m)
        {
          waypoints: [
            [7.4, 21.8],
            [13.6, 29.2],
            [5.8, 34.0],
            [-6.4, 33.6],
            [-11.8, 25.4],
            [-6.8, 17.8],
          ],
          phase: 0.9,
          startWalk: false,
        },
      ];
      const bunnyCoats: Array<'brown' | 'cream' | 'silver' | 'spotted' | 'white'> = [
        'brown',
        'cream',
        'silver',
        'spotted',
        'white',
        'brown',
        'silver',
      ];
      const bunnyGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      for (const [bunnyIdx, spec] of bunnySpecs.entries()) {
        const [bx, bz] = spec.waypoints[0];
        const [nx, nz] = spec.waypoints[1];
        const ry = Math.atan2(nx - bx, nz - bz);
        const bunny = createSnowBunny(sharedMats, {
          coatTone: bunnyCoats[bunnyIdx % bunnyCoats.length],
        });
        elfDisposables.push(...bunny.disposables);
        const by = groundHeightAt(bx, bz);
        bunny.group.position.set(bx, by, bz);
        bunny.group.rotation.y = ry;
        dioramaGroup.add(bunny.group);
        markSpot(bx, bz, 2.0);
        const bunnyActor: AnimatedActor = {
          group: bunny.group,
          bodyGroup: bunny.bodyGroup,
          headGroup: bunny.headGroup,
          tailGroup: bunny.tailGroup,
          leftEar: bunny.leftEar,
          rightEar: bunny.rightEar,
          noseGroup: bunny.noseGroup,
          frontPaws: bunny.frontPaws,
          bunnyFrontLegs: bunny.frontLegs,
          bunnyHindLegs: bunny.hindLegs,
          baseY: by,
          phase: spec.phase,
          kind: 'bunny',
          wanderWaypoints: spec.waypoints,
          wanderIndex: 1,
          wanderState: spec.startWalk ? 'walk' : 'idle',
          wanderTimer: spec.startWalk ? 4.8 + (spec.phase % 2.2) : 1.9 + (spec.phase % 1.9),
          walkSpeed: spec.startWalk ? 1.1 : 0,
          gaitPhase: spec.phase * 1.9,
        };
        animatedActors.push(bunnyActor);
        bunnyGroupToActor.set(bunny.group, bunnyActor);
      }

      const owlPerches: Array<{ x: number; y: number; z: number; rotY: number }> = [
        { x: signX, y: groundHeightAt(signX, signZ) + 2.93, z: signZ, rotY: 0.62 },
        { x: stumpOwlX, y: stumpOwlY + 0.68, z: stumpOwlZ, rotY: -0.85 },
        ...lampSpecs.map(([lx, lz], idx) => ({
          x: lx,
          y: groundHeightAt(lx, lz) + 3.925,
          z: lz,
          rotY: Math.atan2(-lx, -lz) + (idx % 2 === 0 ? 0.35 : -0.35),
        })),
        ...villageHouses.map((h) => {
          const localZ = h.variant === 'postoffice' || h.variant === 'inn' ? -1.35 : 0;
          return {
            x: h.x + localZ * h.sin,
            y: h.y + h.ridgeY,
            z: h.z + localZ * h.cos,
            rotY: h.rotY + 0.4,
          };
        }),
      ];
      const owlActors: AnimatedActor[] = [];
      const owlGroupToActor = new Map<THREE.Object3D, AnimatedActor>();
      const initialOwlSlots: Array<[number, number, 'tawny' | 'barred' | 'ash' | 'snowy']> = [
        [0, 0.2, 'tawny'],
        [1, 1.6, 'barred'],
        [16, 2.2, 'ash'],
        [18, 2.8, 'snowy'],
      ];
      owlActors.length = 0;
      for (let slotIdx = 0; slotIdx < initialOwlSlots.length; slotIdx++) {
        const [perchIdx, phase, plumageTone] = initialOwlSlots[slotIdx];
        const perch = owlPerches[perchIdx];
        const owl = createSnowOwl(sharedMats, { plumageTone });
        elfDisposables.push(...owl.disposables);
        owl.group.position.set(perch.x, perch.y, perch.z);
        owl.group.rotation.y = perch.rotY;
        dioramaGroup.add(owl.group);
        const actor: AnimatedActor = {
          group: owl.group,
          bodyGroup: owl.bodyGroup,
          headGroup: owl.headGroup,
          leftWing: owl.leftWing,
          rightWing: owl.rightWing,
          owlWingOuterL: owl.leftWingOuter,
          owlWingOuterR: owl.rightWingOuter,
          tailGroup: owl.tailGroup,
          owlLegsGroup: owl.legsGroup,
          leftEyelid: owl.leftEyelid,
          rightEyelid: owl.rightEyelid,
          leftEar: owl.leftEar,
          rightEar: owl.rightEar,
          baseY: perch.y,
          baseRotY: perch.rotY,
          phase,
          kind: 'owl',
          owlPerchIndex: perchIdx,
          owlAlertTimer: 0,
          owlWingFold: 0,
          owlWingSettleTimer: 0,
          owlIdleBehavior: slotIdx % 2 === 0 ? 'scan' : 'tilt',
          owlIdleTimer: 1.5 + slotIdx * 1.15,
          owlIdleDuration: 3.6,
          owlTargetHeadYaw: 0,
          owlTargetHeadPitch: -0.04,
          owlTargetHeadRoll: 0,
          owlNextSaccadeTimer: 0.45 + slotIdx * 0.4,
          owlBlinkTimer: 1.2 + slotIdx * 0.85,
          owlBlinkPhase: 0,
          owlStretchSide: slotIdx % 2 === 0 ? 1 : -1,
          owlFlight: null,
        };
        animatedActors.push(actor);
        owlActors.push(actor);
        owlGroupToActor.set(owl.group, actor);
      }

      interface ActorShadowEntry {
        root: THREE.Object3D;
        kind: AnimatedActor['kind'] | 'drum';
        heroMeshes: THREE.Mesh[];
        detailMeshes: THREE.Mesh[];
        receiveMeshes: THREE.Mesh[];
        baseHeroCast: boolean[];
        baseDetailCast: boolean[];
        baseReceive: boolean[];
        activeCast: boolean;
      }

      const actorShadowEntries: ActorShadowEntry[] = [];
      const registerShadowEntry = (root: THREE.Object3D, kind: ActorShadowEntry['kind']) => {
        const heroMeshes: THREE.Mesh[] = [];
        const detailMeshes: THREE.Mesh[] = [];
        const receiveMeshes: THREE.Mesh[] = [];
        const baseHeroCast: boolean[] = [];
        const baseDetailCast: boolean[] = [];
        const baseReceive: boolean[] = [];
        const supportsHeroShadow =
          kind === 'elf' || kind === 'reindeer' || kind === 'snowman' || kind === 'drum';

        root.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          if (child.receiveShadow) {
            receiveMeshes.push(child);
            baseReceive.push(true);
          }
          if (supportsHeroShadow && child.userData?.heroShadow === true) {
            heroMeshes.push(child);
            baseHeroCast.push(child.castShadow);
          } else {
            detailMeshes.push(child);
            baseDetailCast.push(child.castShadow);
          }
        });

        actorShadowEntries.push({
          root,
          kind,
          heroMeshes,
          detailMeshes,
          receiveMeshes,
          baseHeroCast,
          baseDetailCast,
          baseReceive,
          activeCast: true,
        });
      };

      for (let i = 0; i < animatedActors.length; i++) {
        registerShadowEntry(animatedActors[i].group, animatedActors[i].kind);
      }
      registerShadowEntry(drum, 'drum');

      const _actorShadowDist = new Float32Array(actorShadowEntries.length);
      const _actorShadowOrder = actorShadowEntries.map((_, idx) => idx);
      const houseShadowActive = villageHouses.map(() => !isLow);
      let lastSelectiveShadowLow: boolean | null = null;
      let lastSelectiveCamMode: RoletaCameraMode | null = null;
      let lastSelectiveTransitioning: boolean | null = null;
      let lastSelectiveFocusX = Number.NaN;
      let lastSelectiveFocusZ = Number.NaN;
      let lastSelectiveFrame = -999;

      refreshReindeerShadows = (root: THREE.Object3D) => {
        const entry = actorShadowEntries.find((e) => e.root === root);
        if (!entry) return;
        entry.heroMeshes.length = 0;
        entry.detailMeshes.length = 0;
        entry.receiveMeshes.length = 0;
        entry.baseHeroCast.length = 0;
        entry.baseDetailCast.length = 0;
        entry.baseReceive.length = 0;
        root.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          if (child.receiveShadow) {
            entry.receiveMeshes.push(child);
            entry.baseReceive.push(true);
          }
          if (child.userData?.heroShadow === true) {
            entry.heroMeshes.push(child);
            entry.baseHeroCast.push(child.castShadow);
          } else {
            entry.detailMeshes.push(child);
            entry.baseDetailCast.push(child.castShadow);
          }
        });
        lastSelectiveFrame = -999;
      };

      const syncSelectiveShadows = (
        lowMode: boolean,
        camMode: RoletaCameraMode,
        isTransitioning: boolean,
        fx: number,
        fz: number
      ): boolean => {
        let changed = false;

        if (!lowMode || isSoftwareGl) {
          const castAllowed = !isSoftwareGl;
          for (let i = 0; i < actorShadowEntries.length; i++) {
            const entry = actorShadowEntries[i];
            for (let m = 0; m < entry.heroMeshes.length; m++) {
              const targetCast = castAllowed && entry.baseHeroCast[m];
              if (entry.heroMeshes[m].castShadow !== targetCast) {
                entry.heroMeshes[m].castShadow = targetCast;
                changed = true;
              }
            }
            for (let m = 0; m < entry.detailMeshes.length; m++) {
              const targetCast = castAllowed && entry.baseDetailCast[m];
              if (entry.detailMeshes[m].castShadow !== targetCast) {
                entry.detailMeshes[m].castShadow = targetCast;
                changed = true;
              }
            }
            for (let m = 0; m < entry.receiveMeshes.length; m++) {
              const targetRecv = entry.baseReceive[m];
              if (entry.receiveMeshes[m].receiveShadow !== targetRecv) {
                entry.receiveMeshes[m].receiveShadow = targetRecv;
                changed = true;
              }
            }
            entry.activeCast = castAllowed;
          }
          for (let h = 0; h < villageHouses.length; h++) {
            if (houseShadowActive[h] !== castAllowed) {
              houseShadowActive[h] = castAllowed;
              villageHouses[h].setCastShadow(castAllowed);
              changed = true;
            }
          }
          return changed;
        }

        const useWideOutside = camMode === 'outside' || isTransitioning;
        const focusX = useWideOutside ? 0 : fx;
        const focusZ = useWideOutside ? 0 : fz;
        const maxActorDistSq = useWideOutside
          ? 13.5 * 13.5
          : (isMobileHardware ? 11.5 : 13.0) ** 2;
        const maxHeroCasters = isMobileHardware ? 5 : 8;

        for (let i = 0; i < actorShadowEntries.length; i++) {
          const entry = actorShadowEntries[i];
          if (entry.heroMeshes.length === 0) {
            _actorShadowDist[i] = Infinity;
            continue;
          }
          const dx = entry.root.position.x - focusX;
          const dz = entry.root.position.z - focusZ;
          const distSq = dx * dx + dz * dz;
          _actorShadowDist[i] = distSq <= maxActorDistSq ? distSq : Infinity;
        }

        _actorShadowOrder.sort((a, b) => _actorShadowDist[a] - _actorShadowDist[b]);

        let enabledCount = 0;
        for (let o = 0; o < _actorShadowOrder.length; o++) {
          const entry = actorShadowEntries[_actorShadowOrder[o]];
          const canCast =
            _actorShadowDist[_actorShadowOrder[o]] < Infinity && enabledCount < maxHeroCasters;
          if (canCast) enabledCount++;

          for (let m = 0; m < entry.heroMeshes.length; m++) {
            const targetCast = canCast && entry.baseHeroCast[m];
            if (entry.heroMeshes[m].castShadow !== targetCast) {
              entry.heroMeshes[m].castShadow = targetCast;
              changed = true;
            }
          }
          for (let m = 0; m < entry.detailMeshes.length; m++) {
            if (entry.detailMeshes[m].castShadow) {
              entry.detailMeshes[m].castShadow = false;
              changed = true;
            }
          }
          for (let m = 0; m < entry.receiveMeshes.length; m++) {
            if (entry.receiveMeshes[m].receiveShadow) {
              entry.receiveMeshes[m].receiveShadow = false;
              changed = true;
            }
          }
          entry.activeCast = canCast;
        }

        let closestHouseIdx = -1;
        let closestHouseDistSq = 16.5 * 16.5;
        if (!useWideOutside) {
          for (let h = 0; h < villageHouses.length; h++) {
            const dx = villageHouses[h].x - focusX;
            const dz = villageHouses[h].z - focusZ;
            const dSq = dx * dx + dz * dz;
            if (dSq < closestHouseDistSq) {
              closestHouseDistSq = dSq;
              closestHouseIdx = h;
            }
          }
        }
        for (let h = 0; h < villageHouses.length; h++) {
          const allowHouse = !useWideOutside && h === closestHouseIdx;
          if (houseShadowActive[h] !== allowHouse) {
            houseShadowActive[h] = allowHouse;
            villageHouses[h].setCastShadow(allowHouse);
            changed = true;
          }
        }

        return changed;
      };

      const maybeSyncSelectiveShadows = (
        lowMode: boolean,
        camMode: RoletaCameraMode,
        isTransitioning: boolean,
        fx: number,
        fz: number,
        frameNow: number,
        force = false
      ): boolean => {
        const focusMove = Math.hypot(fx - lastSelectiveFocusX, fz - lastSelectiveFocusZ);
        const periodicRefresh =
          lowMode &&
          frameNow - lastSelectiveFrame >= (camMode === 'outside' ? 16 : 10);
        if (
          !force &&
          lowMode === lastSelectiveShadowLow &&
          camMode === lastSelectiveCamMode &&
          isTransitioning === lastSelectiveTransitioning &&
          !(camMode === 'firstPerson' && focusMove > 0.85) &&
          !periodicRefresh
        ) {
          return false;
        }
        lastSelectiveShadowLow = lowMode;
        lastSelectiveCamMode = camMode;
        lastSelectiveTransitioning = isTransitioning;
        lastSelectiveFocusX = fx;
        lastSelectiveFocusZ = fz;
        lastSelectiveFrame = frameNow;
        return syncSelectiveShadows(lowMode, camMode, isTransitioning, fx, fz);
      };

      maybeSyncSelectiveShadows(isLow, cameraModeRef.current, false, 0, 0, 0, true);

      // Spatial 3D proximity creature audio helpers (distance-culled & routed through Three.js PositionalAudio)
      const _audioFwd = new THREE.Vector3();
      const _audioWorldPos = new THREE.Vector3();
      const _fireAudioPos = new THREE.Vector3();
      const _wheelAudioPos = new THREE.Vector3(0, 3.2, 0);
      const actorSoundTimers = animatedActors.map(
        (_, idx) => 0.4 + ((idx * 0.73 + Math.random() * 1.4) % 2.8)
      );

      const computeSpatialPointAudio = (
        px: number,
        py: number,
        pz: number,
        refDist: number,
        maxDist: number
      ): { pan: number; vol: number } | null => {
        camera.getWorldDirection(_audioFwd);
        let rx = -_audioFwd.z;
        let rz = _audioFwd.x;
        const rLen = Math.hypot(rx, rz);
        if (rLen > 0.001) {
          rx /= rLen;
          rz /= rLen;
        } else {
          rx = 1;
          rz = 0;
        }
        const dx = px - camera.position.x;
        const dy = py - camera.position.y;
        const dz = pz - camera.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist >= maxDist) return null;
        const norm = THREE.MathUtils.clamp(1 - (dist - refDist) / (maxDist - refDist), 0, 1);
        const vol = norm * norm;
        if (vol <= 0.015) return null;
        const pan = THREE.MathUtils.clamp((dx * rx + dz * rz) / Math.max(dist, 0.45), -0.92, 0.92);
        return { pan, vol };
      };

      const computeSpatialActorAudio = (
        actor: AnimatedActor,
        refDist: number,
        maxDist: number
      ): { pan: number; vol: number } | null =>
        computeSpatialPointAudio(
          actor.group.position.x,
          actor.group.position.y + 0.55,
          actor.group.position.z,
          refDist,
          maxDist
        );

      const triggerActorSoundNow = (
        actor: AnimatedActor,
        isReaction = false,
        isFestive = false
      ): boolean => {
        if (!roletaAudio.isReady() || !actor.group.visible) return false;
        _audioWorldPos.set(actor.group.position.x, actor.group.position.y + 0.55, actor.group.position.z);
        if (actor.kind === 'elf') {
          const sp = computeSpatialActorAudio(actor, 1.8, 8.2);
          if (!sp) return false;
          const pitchMul = 0.86 + ((Math.abs(actor.phase) * 1.37) % 1) * 0.32;
          const isSocial =
            (actor.elfInteractTimer ?? 0) > 0 ||
            actor.elfSceneRole === 'converseA' ||
            actor.elfSceneRole === 'converseB' ||
            actor.elfSceneRole === 'fireStory' ||
            actor.elfSceneRole === 'fireListen';
          const mood: 'whisper' | 'mumble' | 'chuckle' | 'startle' = isReaction
            ? 'startle'
            : isFestive
              ? 'chuckle'
              : isSocial
                ? Math.random() < 0.48
                  ? 'whisper'
                  : Math.random() < 0.82
                    ? 'mumble'
                    : 'chuckle'
                : Math.random() < 0.45
                  ? 'whisper'
                  : 'mumble';
          roletaAudio.playElfMurmur(sp.pan, sp.vol, pitchMul, mood, _audioWorldPos);
          return true;
        } else if (actor.kind === 'reindeer') {
          const sp = computeSpatialActorAudio(actor, 2.0, 10.5);
          if (!sp) return false;
          const deerPitchMul = 0.86 + ((Math.abs(actor.phase) * 1.19) % 1) * 0.28;
          if (isReaction) {
            roletaAudio.playReindeerSound(
              sp.pan,
              sp.vol,
              Math.random() < 0.45 ? 'snort' : Math.random() < 0.75 ? 'call' : 'grunt',
              deerPitchMul,
              1,
              true,
              _audioWorldPos
            );
            roletaAudio.playReindeerSound(
              sp.pan,
              sp.vol * 0.9,
              'jingle',
              deerPitchMul,
              1,
              true,
              _audioWorldPos
            );
            return true;
          }
          const variant =
            actor.wanderState === 'walk'
              ? Math.random() < 0.52
                ? 'jingle'
                : Math.random() < 0.75
                  ? 'snort'
                  : 'call'
              : actor.idleMode === 'shake'
                ? 'jingle'
                : Math.random() < 0.48
                  ? 'snort'
                  : Math.random() < 0.78
                    ? 'grunt'
                    : 'call';
          roletaAudio.playReindeerSound(sp.pan, sp.vol, variant, deerPitchMul, 1, false, _audioWorldPos);
          return true;
        } else if (actor.kind === 'fox') {
          const sp = computeSpatialActorAudio(actor, 1.9, 9.2);
          if (!sp) return false;
          const variant = isReaction || Math.random() < 0.55 ? 'yip' : 'chirp';
          roletaAudio.playFoxSound(sp.pan, sp.vol, variant, _audioWorldPos);
          return true;
        } else if (actor.kind === 'bunny') {
          const sp = computeSpatialActorAudio(actor, 1.4, 6.8);
          if (!sp) return false;
          const variant = isReaction
            ? 'squeak'
            : actor.wanderState === 'walk'
              ? Math.random() < 0.62
                ? 'hop'
                : 'squeak'
              : Math.random() < 0.52
                ? 'sniff'
                : 'squeak';
          roletaAudio.playBunnySound(sp.pan, sp.vol, variant, _audioWorldPos);
          return true;
        } else if (actor.kind === 'owl') {
          const sp = computeSpatialActorAudio(actor, 2.4, 12.5);
          if (!sp) return false;
          const variant = isReaction
            ? 'hoot'
            : actor.owlFlight
              ? Math.random() < 0.72
                ? 'flap'
                : 'hoot'
              : 'hoot';
          roletaAudio.playOwlSound(sp.pan, sp.vol, variant, _audioWorldPos);
          return true;
        }
        return false;
      };

      let owlRelocateCursor = 0;
      let owlAutoHopTimer = 6.5;
      let hearthCrackleTimer = 0.85;
      let wheelSparkleTimer = 4.2;
      let globalActorAudioCooldown = 0;
      const launchOwlFlight = (
        owl: AnimatedActor,
        targetPerchIdx: number,
        delay = 0.26,
        bankSide = 1,
        extraArc = 0
      ) => {
        const target = owlPerches[targetPerchIdx];
        const fromX = owl.group.position.x;
        const fromY = owl.group.position.y;
        const fromZ = owl.group.position.z;
        const dx = target.x - fromX;
        const dz = target.z - fromZ;
        const flatDist = Math.max(0.4, Math.hypot(dx, dz));
        const fwdX = dx / flatDist;
        const fwdZ = dz / flatDist;
        const perpX = -fwdZ;
        const perpZ = fwdX;
        const arcH = Math.min(4.2, 1.9 + flatDist * 0.17) + extraArc;
        const curveSway = bankSide * Math.min(1.35, flatDist * 0.11);

        const c1x = fromX + fwdX * flatDist * 0.28 + perpX * curveSway;
        const c1y = Math.max(fromY, target.y) + arcH * 1.06;
        const c1z = fromZ + fwdZ * flatDist * 0.28 + perpZ * curveSway;

        const approachDist = Math.min(2.6, flatDist * 0.3);
        const c2x = target.x - fwdX * approachDist + perpX * curveSway * 0.42;
        const c2y = target.y + Math.max(0.95, arcH * 0.62);
        const c2z = target.z - fwdZ * approachDist + perpZ * curveSway * 0.42;

        owl.owlPerchIndex = targetPerchIdx;
        owl.owlWingSettleTimer = 0;
        owl.owlFlight = {
          fromX,
          fromY,
          fromZ,
          fromRotY: owl.group.rotation.y,
          c1x,
          c1y,
          c1z,
          c2x,
          c2y,
          c2z,
          toX: target.x,
          toY: target.y,
          toZ: target.z,
          toRotY: target.rotY,
          t: 0,
          duration: THREE.MathUtils.clamp(flatDist / 4.8, 1.75, 2.95),
          delay,
          bankSide,
          startFlap: 0,
        };
      };

      const triggerOwlRelocateFlight = (hitOwl: AnimatedActor) => {
        hitOwl.extraBounce = 0.85;
        hitOwl.owlAlertTimer = 1.25;
        roletaAudio.unlock();
        triggerActorSoundNow(hitOwl, true);
        if (hitOwl.owlFlight) return;

        const freeIndices: number[] = [];
        for (let pIdx = 0; pIdx < owlPerches.length; pIdx++) {
          if (!owlActors.some((o) => o.owlPerchIndex === pIdx)) {
            freeIndices.push(pIdx);
          }
        }
        if (freeIndices.length === 0) return;

        const fromX = hitOwl.group.position.x;
        const fromZ = hitOwl.group.position.z;
        freeIndices.sort((a, b) => {
          const da = Math.hypot(owlPerches[a].x - fromX, owlPerches[a].z - fromZ);
          const db = Math.hypot(owlPerches[b].x - fromX, owlPerches[b].z - fromZ);
          return Math.abs(da - 8.2) - Math.abs(db - 8.2);
        });
        const poolCount = Math.min(freeIndices.length, 4);
        const targetIdx = freeIndices[owlRelocateCursor % poolCount];
        owlRelocateCursor++;
        const target = owlPerches[targetIdx];
        const bankSide = target.x - fromX >= 0 ? 1 : -1;
        launchOwlFlight(hitOwl, targetIdx, 0.22, bankSide, 0.2);
      };

      const triggerReindeerGallop = (deer: AnimatedActor) => {
        if (deer.isMounted) return;
        deer.extraBounce = 1.0;
        deer.deerStartleTimer = 0.26;
        deer.deerSprintTimer = 4.8;
        deer.deerJingleCooldown = 0.36;
        roletaAudio.unlock();
        triggerActorSoundNow(deer, true);
        const activePath =
          deer.sprintWaypoints && deer.sprintWaypoints.length > 1
            ? deer.sprintWaypoints
            : deer.wanderWaypoints;
        if (activePath && activePath.length > 1) {
          deer.wanderState = 'walk';
          if (deer.sprintWaypoints && deer.sprintWaypoints.length > 1) {
            if ((deer.wanderIndex ?? 0) === 0) {
              deer.wanderIndex = 1;
            }
          } else {
            deer.wanderIndex = ((deer.wanderIndex ?? 0) + 1) % activePath.length;
          }
          deer.wanderTimer = 9.0;
        }
      };

      const triggerWildlifeFlee = (animal: AnimatedActor) => {
        animal.extraBounce = 1.0;
        animal.wildlifeStartleTimer = 0.28;
        animal.wildlifeFleeTimer = 5.0;
        roletaAudio.unlock();
        triggerActorSoundNow(animal, true);
        const ax = animal.group.position.x;
        const az = animal.group.position.z;
        const awayXRaw = ax - camera.position.x;
        const awayZRaw = az - camera.position.z;
        const awayLen = Math.hypot(awayXRaw, awayZRaw);
        const awayX = awayLen > 0.001 ? awayXRaw / awayLen : Math.sin(animal.group.rotation.y);
        const awayZ = awayLen > 0.001 ? awayZRaw / awayLen : Math.cos(animal.group.rotation.y);
        spawnDeerHoofDust(ax, animal.baseY, az, awayX, awayZ, isLow ? 3 : 5);

        const waypoints = animal.wanderWaypoints;
        if (waypoints && waypoints.length > 1) {
          animal.wanderState = 'walk';
          let bestIdx = ((animal.wanderIndex ?? 0) + 1) % waypoints.length;
          let bestScore = -Infinity;
          for (let i = 0; i < waypoints.length; i++) {
            const [wx, wz] = waypoints[i];
            const dx = wx - ax;
            const dz = wz - az;
            const d = Math.hypot(dx, dz);
            if (d < 3.0) continue;
            const dot = (dx / d) * awayX + (dz / d) * awayZ;
            const score = dot * 2.4 + Math.min(d, 14) * 0.08;
            if (score > bestScore) {
              bestScore = score;
              bestIdx = i;
            }
          }
          animal.wanderIndex = bestIdx;
          animal.wanderTimer = 8.5;
        }
      };

      // --- Dense Yet Breathable 360-Degree Pine Forest (5 Instanced Rings out to Horizon) ---
      const pineArchetypes = [
        createPineArchetype(11, isLow),
        createPineArchetype(29, isLow),
        createPineArchetype(47, isLow),
      ];

      const ringSpecs: Array<{
        count: number;
        angOffset: number;
        baseR: number;
        rStep: number;
        rJitter: number;
        baseScale: number;
        castShadow: boolean;
        allowDecoration: 'all' | 'fairy' | 'none';
      }> = [
        // Ring 0: Inner woodland border framing the clearing
        {
          count: isLow ? 16 : 22,
          angOffset: 0.07,
          baseR: 12.6,
          rStep: 2.2,
          rJitter: 1.1,
          baseScale: 0.88,
          castShadow: !isSoftwareGl,
          allowDecoration: 'all',
        },
        // Ring 1: Mid snowy woods wrapping 360 deg including the rear clearing
        {
          count: isLow ? 22 : 28,
          angOffset: 0.19,
          baseR: 18.0,
          rStep: 2.5,
          rJitter: 1.3,
          baseScale: 0.98,
          castShadow: false,
          allowDecoration: 'all',
        },
        // Ring 2: Outer walkable forest behind the cabin and around the glades
        {
          count: isLow ? 26 : 34,
          angOffset: 0.31,
          baseR: 23.2,
          rStep: 2.3,
          rJitter: 1.2,
          baseScale: 1.08,
          castShadow: false,
          allowDecoration: 'fairy',
        },
        // Ring 3: Perimeter pines framing the inside edge of the snow globe glass
        {
          count: isLow ? 26 : 36,
          angOffset: 0.11,
          baseR: 29.8,
          rStep: 1.7,
          rJitter: 0.9,
          baseScale: 1.16,
          castShadow: false,
          allowDecoration: isLow ? 'none' : 'fairy',
        },
      ];

      // Batched GPU-Driven Pisca-Pisca & Bauble Materials (zero PBR fragment cost, 1 draw call per archetype!)
      const treePiscaMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
      });
      const treeBaubleMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
      });
      const treeStarMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial = isLow
        ? new THREE.MeshLambertMaterial({
            color: 0xffd24d,
            emissive: 0xffa800,
            emissiveIntensity: 3.4,
          })
        : sharedMats.goldStar.clone();
      if (!isLow) {
        treeStarMat.emissiveIntensity = 4.5;
      }
      const treeWindUniforms = {
        uWindTime: { value: 0 },
        uGustTime: { value: 0 },
        uWindStrength: { value: 1.0 },
        uShakeSwirl: { value: 0.0 },
        uWhipX: { value: 0.0 },
        uWhipZ: { value: 0.0 },
      };

      const applyTreeWindShader = (
        mat: THREE.Material,
        lightMode: 'none' | 'pisca' | 'bauble' = 'none'
      ) => {
        mat.customProgramCacheKey = () =>
          lightMode === 'none' ? 'pine-wind-v2' : `pine-wind-${lightMode}-v1`;
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uWindTime = treeWindUniforms.uWindTime;
          shader.uniforms.uGustTime = treeWindUniforms.uGustTime;
          shader.uniforms.uWindStrength = treeWindUniforms.uWindStrength;
          shader.uniforms.uShakeSwirl = treeWindUniforms.uShakeSwirl;
          shader.uniforms.uWhipX = treeWindUniforms.uWhipX;
          shader.uniforms.uWhipZ = treeWindUniforms.uWhipZ;

          const extraVertAttr =
            lightMode !== 'none' ? '\nattribute float aPiscaChannel;' : '';
          const extraVertTwinkle =
            lightMode === 'pisca'
              ? `
  #ifdef USE_COLOR
    float ch = aPiscaChannel;
    float pFreq = ch < 0.5 ? 5.4 : (ch < 1.5 ? 4.8 : (ch < 2.5 ? 6.4 : (ch < 3.5 ? 5.2 : 5.8)));
    float pPhase = ch * 1.35 + treeHash * 0.45;
    float pWave = max(0.0, sin(uWindTime * pFreq + pPhase));
    float pTwinkle = 2.2 + 2.9 * (pWave * pWave);
    vColor.rgb *= pTwinkle;
  #endif`
              : lightMode === 'bauble'
                ? `
  #ifdef USE_COLOR
    float bPulse = 2.0 + 1.15 * sin(uWindTime * 3.4 + aPiscaChannel * 2.1 + treeHash * 0.3);
    float bRim = 0.68 + 0.42 * max(0.0, normal.y * 0.65 + 0.45);
    vColor.rgb *= bPulse * bRim;
  #endif`
                : '';

          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
uniform float uWindTime;
uniform float uGustTime;
uniform float uWindStrength;
uniform float uShakeSwirl;
uniform float uWhipX;
uniform float uWhipZ;${extraVertAttr}`
            )
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec2 treeWorldXZ = instanceMatrix[3].xz;
  float treeHash = fract(sin(dot(treeWorldXZ, vec2(12.9898, 78.233))) * 43758.5453) * 6.283185;

  // Stiff rooted base below y=0.35, smooth Euler-Bernoulli cantilever beam bend up the pine spine
  float uH = clamp((transformed.y - 0.35) / 4.91, 0.0, 1.0);
  float bendF = uH * uH * (1.5 - 0.5 * uH);
  float bendSlopeY = (3.0 * uH - 1.5 * uH * uH) / 4.91;

  // Slow, cohesive valley breeze with rolling gusts (eliminates rubbery gelatin ripples)
  float gustField = 0.58 + 0.42 * sin(dot(treeWorldXZ, vec2(0.09, -0.06)) - uGustTime * 0.68 + treeHash * 0.2);
  float swayMain =
    sin(dot(treeWorldXZ, vec2(0.13, 0.08)) - uWindTime * 0.88 + treeHash * 0.45) * 0.072 +
    cos(uWindTime * 0.52 + treeHash * 1.3) * 0.024 +
    0.022;
  float swayCross =
    sin(uWindTime * 0.66 + treeHash * 2.1 + dot(treeWorldXZ, vec2(-0.07, 0.11))) * 0.028 +
    cos(uWindTime * 0.41 + treeHash * 0.7) * 0.012;

  float worldRLen = length(treeWorldXZ);
  vec2 tangDir = worldRLen > 0.1 ? vec2(-treeWorldXZ.y, treeWorldXZ.x) / worldRLen : vec2(1.0, 0.0);
  float swirlCycle = 0.65 + 0.35 * sin(uWindTime * 1.45 + treeHash * 1.7);
  vec2 tipWorldXZ =
    (vec2(0.86, 0.51) * (swayMain * gustField) + vec2(-0.51, 0.86) * (swayCross * gustField)) * uWindStrength +
    tangDir * (uShakeSwirl * 0.14 * swirlCycle) +
    vec2(uWhipX, uWhipZ);

  vec2 col0 = instanceMatrix[0].xz;
  vec2 col2 = instanceMatrix[2].xz;
  float invS2 = 1.0 / max(0.01, dot(col0, col0));
  vec2 tipLocalXZ = vec2(dot(tipWorldXZ, col0), dot(tipWorldXZ, col2)) * invS2;

  vec2 localDispXZ = tipLocalXZ * bendF;
  vec2 localTiltXZ = tipLocalXZ * bendSlopeY;

  // Rotate each branch whorl rigidly with trunk curvature so boughs stay woody instead of shearing
  float tiltDrop = dot(localTiltXZ, transformed.xz);
  float arcDrop = 0.5 * dot(localDispXZ, localDispXZ) / max(0.8, transformed.y);
  float radialOuter = smoothstep(0.42, 1.55, length(transformed.xz));
  float boughBreath = sin(uWindTime * 1.25 + treeHash) * 0.008 * radialOuter * gustField * uWindStrength;

  transformed.xz += localDispXZ;
  transformed.y -= (tiltDrop + arcDrop);
  transformed.y += boughBreath;${extraVertTwinkle}
#endif`
            );
        };
      };

      const treeBarkMat = sharedMats.bark.clone();
      const treeFoliageMat = sharedMats.pineGreen.clone();
      const treeSnowMat = sharedMats.snow.clone();
      const treeDepthMat = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
      });

      const treeExtraMats: THREE.Material[] = [
        treeBarkMat,
        treeFoliageMat,
        treeSnowMat,
        treeDepthMat,
        treeStarMat,
      ];
      treeExtraMats.forEach((m) => applyTreeWindShader(m, 'none'));
      applyTreeWindShader(treePiscaMat, 'pisca');
      applyTreeWindShader(treeBaubleMat, 'bauble');
      treeExtraMats.push(treePiscaMat, treeBaubleMat);

      interface TreeInstanceSpec {
        matrix: THREE.Matrix4;
        decoration: 'full' | 'fairy' | 'none';
        castShadow: boolean;
      }
      const perArchSpecs: TreeInstanceSpec[][] = [[], [], []];
      const _treeDummy = new THREE.Object3D();
      const placedTrees: Array<{ x: number; z: number }> = [];
      const treeColliders: CircleCollider[] = [];
      const MIN_TREE_PAIR_SPACING = 4.1;

      let treeGlobalIdx = 0;
      for (let ringIdx = 0; ringIdx < ringSpecs.length; ringIdx++) {
        const ring = ringSpecs[ringIdx];
        for (let idx = 0; idx < ring.count; idx++) {
          const i = treeGlobalIdx++;
          const angJitter = Math.sin(idx * 3.7 + ringIdx * 2.1) * 0.095;
          const baseAng = (idx / ring.count) * Math.PI * 2 + ring.angOffset + angJitter;

          const baseRadius =
            ring.baseR + (idx % 3) * ring.rStep + Math.sin(idx * 2.3 + ringIdx) * ring.rJitter;
          const tx = Math.cos(baseAng) * baseRadius;
          const tz = Math.sin(baseAng) * baseRadius;
          if (Math.hypot(tx, tz) > SNOW_GLOBE_RADIUS - 2.5) continue;

          // Keep the front arrival/orbit sightline between player & wheel clear
          if (Math.abs(tx) < 4.4 && tz > 0 && tz < 10.5) continue;
          // Keep the promenade between player arrival (0, 8.4) and Cabin (-1.2, 24.8) clear
          if (Math.abs(tx + 0.7) < 3.2 && tz >= 7.8 && tz <= 24.8) continue;

          // Skip if too close to any actor, prop, reindeer path, or plaza
          let overlapsSpot = false;
          for (let s = 0; s < occupiedSpots.length; s++) {
            const sp = occupiedSpots[s];
            if (Math.hypot(tx - sp.x, tz - sp.z) < sp.r) {
              overlapsSpot = true;
              break;
            }
          }
          if (overlapsSpot) continue;

          // Enforce generous minimum spacing between every pair of trees
          let tooCloseToTree = false;
          for (let t = 0; t < placedTrees.length; t++) {
            const pt = placedTrees[t];
            if (Math.hypot(tx - pt.x, tz - pt.z) < MIN_TREE_PAIR_SPACING) {
              tooCloseToTree = true;
              break;
            }
          }
          if (tooCloseToTree) continue;

          const scale = ring.baseScale + ((i * 37) % 10) * 0.044;
          placedTrees.push({ x: tx, z: tz });
          treeColliders.push({ x: tx, z: tz, r: 0.45 * scale, height: Math.max(3.8, scale * 4.8) });

          const decoration: 'full' | 'fairy' | 'none' =
            ring.allowDecoration === 'none'
              ? 'none'
              : ring.allowDecoration === 'fairy'
                ? i % 2 === 0
                  ? 'fairy'
                  : 'none'
                : ringIdx === 0
                  ? i % 3 === 2
                    ? 'fairy'
                    : 'full'
                  : i % 2 === 0
                    ? 'full'
                    : 'fairy';

          _treeDummy.position.set(tx, groundHeightAt(tx, tz) - 0.05, tz);
          _treeDummy.rotation.set(0, i * 1.37, Math.sin(i * 1.9) * 0.022);
          _treeDummy.scale.setScalar(scale);
          _treeDummy.updateMatrix();

          perArchSpecs[i % pineArchetypes.length].push({
            matrix: _treeDummy.matrix.clone(),
            decoration,
            castShadow: ring.castShadow,
          });
        }
      }

      const innerTreeCasterMeshes: THREE.InstancedMesh[] = [];
      const outerTreeReceiverMeshes: THREE.InstancedMesh[] = [];
      const pineBodyMeshes: THREE.InstancedMesh[] = [];
      const pineDecorMeshes: THREE.InstancedMesh[] = [];
      const buildInstancedPart = (
        geo: THREE.BufferGeometry,
        mat: THREE.Material,
        specs: TreeInstanceSpec[],
        castShadow: boolean,
        receiveShadow: boolean,
        attachDepthMat = false
      ): THREE.InstancedMesh | null => {
        if (specs.length === 0) return null;
        const inst = new THREE.InstancedMesh(geo, mat, specs.length);
        for (let k = 0; k < specs.length; k++) {
          inst.setMatrixAt(k, specs[k].matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        inst.castShadow = castShadow;
        inst.receiveShadow = receiveShadow;
        if (castShadow || attachDepthMat) {
          inst.customDepthMaterial = treeDepthMat;
        }
        dioramaGroup.add(inst);
        return inst;
      };

      for (let a = 0; a < pineArchetypes.length; a++) {
        const arch = pineArchetypes[a];
        const all = perArchSpecs[a];
        const shadowTrees = all.filter((s) => s.castShadow);
        const nonShadowTrees = all.filter((s) => !s.castShadow);
        const fairyTrees = all.filter((s) => s.decoration !== 'none');
        const fullTrees = all.filter((s) => s.decoration === 'full');

        const innerTrunk = buildInstancedPart(
          arch.trunkGeo,
          treeBarkMat,
          shadowTrees,
          !isLow && !isSoftwareGl,
          true,
          !isSoftwareGl
        );
        if (innerTrunk) {
          innerTreeCasterMeshes.push(innerTrunk);
          pineBodyMeshes.push(innerTrunk);
        }

        const outerTrunk = buildInstancedPart(
          arch.trunkGeo,
          treeBarkMat,
          nonShadowTrees,
          false,
          !isLow
        );
        if (outerTrunk) {
          outerTreeReceiverMeshes.push(outerTrunk);
          pineBodyMeshes.push(outerTrunk);
        }

        const innerFoliage = buildInstancedPart(
          arch.foliageGeo,
          treeFoliageMat,
          shadowTrees,
          !isLow && !isSoftwareGl,
          true,
          !isSoftwareGl
        );
        if (innerFoliage) {
          innerTreeCasterMeshes.push(innerFoliage);
          pineBodyMeshes.push(innerFoliage);
        }

        const outerFoliage = buildInstancedPart(
          arch.foliageGeo,
          treeFoliageMat,
          nonShadowTrees,
          false,
          !isLow
        );
        if (outerFoliage) {
          outerTreeReceiverMeshes.push(outerFoliage);
          pineBodyMeshes.push(outerFoliage);
        }

        const innerSnow = buildInstancedPart(arch.snowGeo, treeSnowMat, shadowTrees, false, true);
        if (innerSnow) pineBodyMeshes.push(innerSnow);
        const outerSnow = buildInstancedPart(
          arch.snowGeo,
          treeSnowMat,
          nonShadowTrees,
          false,
          !isLow
        );
        if (outerSnow) {
          outerTreeReceiverMeshes.push(outerSnow);
          pineBodyMeshes.push(outerSnow);
        }
        const fairyInst = buildInstancedPart(arch.fairyLightGeo, treePiscaMat, fairyTrees, false, false);
        if (fairyInst) pineDecorMeshes.push(fairyInst);
        const starInst = buildInstancedPart(arch.starGeo, treeStarMat, fullTrees, false, false);
        if (starInst) pineDecorMeshes.push(starInst);
        const baubleInst = buildInstancedPart(arch.baubleGeo, treeBaubleMat, fullTrees, false, false);
        if (baubleInst) pineDecorMeshes.push(baubleInst);
      }

      // Low-lying Drifting Winter Mist Ring framing the inside perimeter of the snow globe
      const mistCount = isMobileHardware ? 0 : isLow ? 8 : 16;
      const mistPositions = new Float32Array(mistCount * 3);
      for (let i = 0; i < mistCount; i++) {
        const ang = (i / mistCount) * Math.PI * 2 + (i % 3) * 0.12;
        const rad = 29.2 + (i % 4) * 1.45;
        mistPositions[i * 3] = Math.cos(ang) * rad;
        mistPositions[i * 3 + 1] = 0.8 + (i % 4) * 0.45;
        mistPositions[i * 3 + 2] = Math.sin(ang) * rad;
      }
      const mistGeo = new THREE.BufferGeometry();
      mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
      const mistPointsMat = new THREE.PointsMaterial({
        map: mistTex,
        size: 7.4,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        color: 0x4b7790,
      });
      const mistPoints = new THREE.Points(mistGeo, mistPointsMat);
      mistPoints.visible = mistCount > 0;
      globeInner.add(mistPoints);

      // GPU-driven Falling Snow Particles distributed uniformly throughout the entire 3D Snow Globe interior
      const sampleDomeRoofAt = (rad: number) =>
        Math.min(
          41.8,
          SNOW_GLOBE_CENTER_Y +
            Math.sqrt(Math.max(1, SNOW_GLOBE_SPHERE_R * SNOW_GLOBE_SPHERE_R - rad * rad)) -
            2.1
        );

      const SNOW_GPU_VERT = /* glsl */ `
        uniform float uTime;
        uniform float uFallTime;
        uniform float uSwirl;
        uniform float uExtraIntensity;
        uniform float uBaseSize;
        uniform float uHalfBufferHeight;
        uniform float uMaxPointSize;
        uniform float uOpacity;

        attribute vec4 aSnowParams; // x: domeRoof, y: fallSpeed, z: seed, w: sizeJitter

        varying float vAlpha;

        void main() {
          float domeRoof = aSnowParams.x;
          float fallSpeed = aSnowParams.y;
          float seed = aSnowParams.z;
          float sizeJitter = aSnowParams.w;

          float span = max(1.0, domeRoof - 0.2);
          float yFrac = fract(position.y - (uFallTime * fallSpeed) / span);
          float px = position.x;
          float py = 0.2 + yFrac * span;
          float pz = position.z;

          float flutterAmp = 0.28 + uExtraIntensity * 0.24;
          px += sin(uTime * 1.25 + seed * 1.73) * flutterAmp;
          pz += cos(uTime * 1.05 + seed * 2.11) * flutterAmp;

          if (uSwirl > 0.01) {
            float eddyX = sin(py * 0.21 + pz * 0.14 + uTime * 1.55 + seed * 0.77);
            float eddyZ = cos(py * 0.19 - px * 0.15 + uTime * 1.45 + seed * 1.13);
            float eddyY = sin(px * 0.17 + pz * 0.17 + uTime * 1.65 + seed * 0.59);
            float swirlAmp = uSwirl * 1.55;
            px += eddyX * swirlAmp;
            pz += eddyZ * swirlAmp;
            py += eddyY * (swirlAmp * 0.65) + uSwirl * 1.1;
            py = 0.2 + mod(max(0.0, py - 0.2), span);
          }

          vec3 fromCenter = vec3(px, py - 6.2, pz);
          float dist3D = length(fromCenter);
          if (dist3D > 36.75) {
            fromCenter *= (36.75 / dist3D);
          }
          vec3 localPos = vec3(fromCenter.x, max(0.16, 6.2 + fromCenter.y), fromCenter.z);

          vec4 mvPosition = modelViewMatrix * vec4(localPos, 1.0);
          float viewDist = -mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;

          if (viewDist <= 0.1) {
            vAlpha = 0.0;
            gl_PointSize = 0.0;
          } else {
            float nearFade = smoothstep(0.45, 1.75, viewDist);
            float groundFade = smoothstep(0.16, 0.52, localPos.y);
            float sparkle = 0.84 + 0.16 * sin(uTime * 2.1 + seed * 4.3);
            vAlpha = uOpacity * nearFade * groundFade * sparkle;

            float rawSize = (uBaseSize * sizeJitter) * (uHalfBufferHeight / max(0.3, viewDist));
            gl_PointSize = clamp(rawSize, 1.0, uMaxPointSize);
          }
        }
      `;

      const SNOW_GPU_FRAG = /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float d2 = dot(c, c);
          if (d2 > 0.25) discard;
          float radial = 1.0 - d2 * 4.0;
          float alpha = radial * radial * vAlpha;
          gl_FragColor = vec4(uColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `;

      const buildSnowBuffer = (count: number, minSpeed: number, speedSpan: number) => {
        const pos = new Float32Array(count * 3);
        const params = new Float32Array(count * 4);
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (SNOW_GLOBE_RADIUS - 2.6);
          const domeRoof = sampleDomeRoofAt(rad);
          pos[i * 3] = Math.cos(ang) * rad;
          pos[i * 3 + 1] = Math.random();
          pos[i * 3 + 2] = Math.sin(ang) * rad;
          params[i * 4] = domeRoof;
          params[i * 4 + 1] = minSpeed + Math.random() * speedSpan;
          params[i * 4 + 2] = Math.random() * 64.0;
          params[i * 4 + 3] = 0.82 + Math.random() * 0.36;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aSnowParams', new THREE.BufferAttribute(params, 4));
        geo.boundingSphere = new THREE.Sphere(
          new THREE.Vector3(0, SNOW_GLOBE_CENTER_Y, 0),
          SNOW_GLOBE_SPHERE_R
        );
        return geo;
      };

      const snowMaxCount = isMobileHardware ? 260 : 680;
      const snowGeo = buildSnowBuffer(snowMaxCount, 0.72, 0.9);
      const getSnowActiveCount = (lowMode: boolean) =>
        isMobileHardware ? (lowMode ? 160 : 260) : lowMode ? 320 : 680;
      snowGeo.setDrawRange(0, getSnowActiveCount(isLow));

      const snowBaseSize = isMobileHardware ? 0.45 : 0.403;
      const snowMaxPtSize = isMobileHardware ? 20.0 : 34.0;
      const snowPointsMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uFallTime: { value: 0 },
          uSwirl: { value: 0 },
          uExtraIntensity: { value: 0 },
          uBaseSize: { value: snowBaseSize },
          uHalfBufferHeight: { value: currentHalfBufferHeight },
          uMaxPointSize: { value: snowMaxPtSize },
          uOpacity: { value: 0.85 },
          uColor: { value: new THREE.Color(0xdbeafe) },
        },
        vertexShader: SNOW_GPU_VERT,
        fragmentShader: SNOW_GPU_FRAG,
        transparent: true,
        depthWrite: false,
      });
      const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
      globeInner.add(snowPoints);

      // Extra snow layer awakened when the snow globe is shaken (100% GPU-driven, hidden when dormant)
      const extraSnowMaxCount = isMobileHardware ? 520 : 1850;
      const extraSnowGeo = buildSnowBuffer(extraSnowMaxCount, 0.82, 1.05);
      const getExtraSnowActiveCount = (lowMode: boolean) =>
        isMobileHardware ? (lowMode ? 300 : 520) : lowMode ? 720 : 1850;
      extraSnowGeo.setDrawRange(0, getExtraSnowActiveCount(isLow));

      const extraSnowPointsMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uFallTime: { value: 0 },
          uSwirl: { value: 0 },
          uExtraIntensity: { value: 0 },
          uBaseSize: { value: 0.442 },
          uHalfBufferHeight: { value: currentHalfBufferHeight },
          uMaxPointSize: { value: isMobileHardware ? 22.0 : 38.0 },
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color(0xffffff) },
        },
        vertexShader: SNOW_GPU_VERT,
        fragmentShader: SNOW_GPU_FRAG,
        transparent: true,
        depthWrite: false,
      });
      const extraSnowPoints = new THREE.Points(extraSnowGeo, extraSnowPointsMat);
      extraSnowPoints.visible = false;
      globeInner.add(extraSnowPoints);

      onBufferHeightSync = () => {
        snowPointsMat.uniforms.uHalfBufferHeight.value = currentHalfBufferHeight;
        extraSnowPointsMat.uniforms.uHalfBufferHeight.value = currentHalfBufferHeight;
      };

      // Pooled powdery snow spray kicked up behind galloping reindeer hooves
      const deerDustCount = isMobileHardware && isLow ? 24 : isLow ? 36 : 96;
      const deerDustPositions = new Float32Array(deerDustCount * 3);
      const deerDustVelocities = new Float32Array(deerDustCount * 3);
      const deerDustLives = new Float32Array(deerDustCount);
      for (let i = 0; i < deerDustCount; i++) {
        deerDustPositions[i * 3 + 1] = -999;
      }
      const deerDustGeo = new THREE.BufferGeometry();
      deerDustGeo.setAttribute('position', new THREE.BufferAttribute(deerDustPositions, 3));
      const deerDustMat = new THREE.PointsMaterial({
        map: snowFlakeTex,
        size: 0.34,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        color: 0xeff6ff,
      });
      const deerDustPoints = new THREE.Points(deerDustGeo, deerDustMat);
      deerDustPoints.frustumCulled = false;
      deerDustPoints.visible = false;
      globeInner.add(deerDustPoints);

      let deerDustCursor = 0;
      const spawnDeerHoofDust = (
        x: number,
        y: number,
        z: number,
        fwdX: number,
        fwdZ: number,
        count = 3
      ) => {
        if (isMobileHardware && cameraModeRef.current === 'outside' && !domeTransition.active) {
          return;
        }
        const n = isMobileHardware ? Math.min(count, 2) : count;
        for (let k = 0; k < n; k++) {
          const idx = deerDustCursor;
          deerDustCursor = (deerDustCursor + 1) % deerDustCount;
          const p3 = idx * 3;
          const sideSpread = (Math.random() - 0.5) * 0.45;
          const rightX = -fwdZ;
          const rightZ = fwdX;
          deerDustPositions[p3] = x - fwdX * (0.28 + Math.random() * 0.36) + rightX * sideSpread;
          deerDustPositions[p3 + 1] = y + 0.12 + Math.random() * 0.14;
          deerDustPositions[p3 + 2] = z - fwdZ * (0.28 + Math.random() * 0.36) + rightZ * sideSpread;
          deerDustVelocities[p3] = -fwdX * (1.2 + Math.random() * 1.1) + rightX * (Math.random() - 0.5) * 1.1;
          deerDustVelocities[p3 + 1] = 1.45 + Math.random() * 1.35;
          deerDustVelocities[p3 + 2] = -fwdZ * (1.2 + Math.random() * 1.1) + rightZ * (Math.random() - 0.5) * 1.1;
          deerDustLives[idx] = 0.36 + Math.random() * 0.24;
        }
        deerDustPoints.visible = true;
        (deerDustGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      const spawnElfSnowPuff = (elf: AnimatedActor, count = 7) => {
        const ex = elf.group.position.x;
        const ey = elf.group.position.y;
        const ez = elf.group.position.z;
        const n = isMobileHardware ? Math.min(count, 4) : count;
        for (let k = 0; k < n; k++) {
          const idx = deerDustCursor;
          deerDustCursor = (deerDustCursor + 1) % deerDustCount;
          const p3 = idx * 3;
          const ang = (k / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.55;
          const rad = 0.16 + Math.random() * 0.18;
          deerDustPositions[p3] = ex + Math.cos(ang) * rad;
          deerDustPositions[p3 + 1] = ey + 0.54 + Math.random() * 0.32;
          deerDustPositions[p3 + 2] = ez + Math.sin(ang) * rad;
          const speed = 1.15 + Math.random() * 1.45;
          deerDustVelocities[p3] = Math.cos(ang) * speed;
          deerDustVelocities[p3 + 1] = 1.2 + Math.random() * 1.35;
          deerDustVelocities[p3 + 2] = Math.sin(ang) * speed;
          deerDustLives[idx] = 0.34 + Math.random() * 0.22;
        }
        deerDustPoints.visible = true;
        (deerDustGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      // Pooled golden sparkles when feeding carrots to reindeer or galloping with trusted reindeer
      const feedSparkleCount = isMobileHardware && isLow ? 20 : isLow ? 28 : 56;
      const feedSparklePositions = new Float32Array(feedSparkleCount * 3);
      const feedSparkleVelocities = new Float32Array(feedSparkleCount * 3);
      const feedSparkleLives = new Float32Array(feedSparkleCount);
      for (let i = 0; i < feedSparkleCount; i++) {
        feedSparklePositions[i * 3 + 1] = -999;
      }
      const feedSparkleGeo = new THREE.BufferGeometry();
      feedSparkleGeo.setAttribute('position', new THREE.BufferAttribute(feedSparklePositions, 3));
      const feedSparkleMat = new THREE.PointsMaterial({
        map: snowFlakeTex,
        size: 0.28,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xfde047,
      });
      const feedSparklePoints = new THREE.Points(feedSparkleGeo, feedSparkleMat);
      feedSparklePoints.frustumCulled = false;
      feedSparklePoints.visible = false;
      globeInner.add(feedSparklePoints);

      let feedSparkleCursor = 0;
      const spawnReindeerHappySparkles = (x: number, y: number, z: number, count = 16) => {
        const n = isMobileHardware ? Math.min(count, 10) : count;
        for (let k = 0; k < n; k++) {
          const idx = feedSparkleCursor;
          feedSparkleCursor = (feedSparkleCursor + 1) % feedSparkleCount;
          const p3 = idx * 3;
          const ang = (k / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.5;
          const rad = 0.22 + Math.random() * 0.42;
          feedSparklePositions[p3] = x + Math.cos(ang) * rad;
          feedSparklePositions[p3 + 1] = y + 0.85 + Math.random() * 0.55;
          feedSparklePositions[p3 + 2] = z + Math.sin(ang) * rad;
          const spreadSpeed = 0.45 + Math.random() * 0.85;
          feedSparkleVelocities[p3] = Math.cos(ang) * spreadSpeed;
          feedSparkleVelocities[p3 + 1] = 1.05 + Math.random() * 1.15;
          feedSparkleVelocities[p3 + 2] = Math.sin(ang) * spreadSpeed;
          feedSparkleLives[idx] = 0.65 + Math.random() * 0.5;
        }
        feedSparklePoints.visible = true;
        (feedSparkleGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      // Procedural canvas heart texture & pooled floating hearts when petting foxes or bunnies
      const heartCanvas = document.createElement('canvas');
      heartCanvas.width = 64;
      heartCanvas.height = 64;
      const hCtx = heartCanvas.getContext('2d');
      if (hCtx) {
        hCtx.clearRect(0, 0, 64, 64);
        const hGrad = hCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
        hGrad.addColorStop(0, 'rgba(255, 228, 236, 1)');
        hGrad.addColorStop(0.55, 'rgba(251, 113, 133, 0.96)');
        hGrad.addColorStop(1, 'rgba(225, 29, 72, 0.85)');
        hCtx.fillStyle = hGrad;
        hCtx.beginPath();
        hCtx.moveTo(32, 54);
        hCtx.bezierCurveTo(10, 40, 6, 20, 18, 13);
        hCtx.bezierCurveTo(25, 9, 30, 15, 32, 20);
        hCtx.bezierCurveTo(34, 15, 39, 9, 46, 13);
        hCtx.bezierCurveTo(58, 20, 54, 40, 32, 54);
        hCtx.closePath();
        hCtx.fill();
      }
      const heartTex = new THREE.CanvasTexture(heartCanvas);
      heartTex.colorSpace = THREE.SRGBColorSpace;
      const petHeartCount = isMobileHardware && isLow ? 10 : isLow ? 14 : 24;
      const petHeartPositions = new Float32Array(petHeartCount * 3);
      const petHeartVelocities = new Float32Array(petHeartCount * 3);
      const petHeartLives = new Float32Array(petHeartCount);
      for (let i = 0; i < petHeartCount; i++) {
        petHeartPositions[i * 3 + 1] = -999;
      }
      const petHeartGeo = new THREE.BufferGeometry();
      petHeartGeo.setAttribute('position', new THREE.BufferAttribute(petHeartPositions, 3));
      const petHeartMat = new THREE.PointsMaterial({
        map: heartTex,
        size: 0.23,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        color: 0xffd6e0,
      });
      const petHeartPoints = new THREE.Points(petHeartGeo, petHeartMat);
      petHeartPoints.frustumCulled = false;
      petHeartPoints.visible = false;
      globeInner.add(petHeartPoints);

      let petHeartCursor = 0;
      const spawnPetHearts = (x: number, y: number, z: number, count = 9) => {
        const n = isMobileHardware ? Math.min(count, 6) : count;
        for (let k = 0; k < n; k++) {
          const idx = petHeartCursor;
          petHeartCursor = (petHeartCursor + 1) % petHeartCount;
          const p3 = idx * 3;
          const ang = (k / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.55;
          const rad = 0.08 + Math.random() * 0.28;
          petHeartPositions[p3] = x + Math.cos(ang) * rad;
          petHeartPositions[p3 + 1] = y + Math.random() * 0.25;
          petHeartPositions[p3 + 2] = z + Math.sin(ang) * rad;
          const outSpeed = 0.22 + Math.random() * 0.45;
          petHeartVelocities[p3] = Math.cos(ang) * outSpeed;
          petHeartVelocities[p3 + 1] = 0.72 + Math.random() * 0.75;
          petHeartVelocities[p3 + 2] = Math.sin(ang) * outSpeed;
          petHeartLives[idx] = 0.9 + Math.random() * 0.65;
        }
        petHeartPoints.visible = true;
        (petHeartGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      // 3D Procedural Storybook Speech Bubble (Billboarded Mesh in 3D scene)
      const tipCanvas = document.createElement('canvas');
      tipCanvas.width = 1024;
      tipCanvas.height = 560;
      const tipTexture = new THREE.CanvasTexture(tipCanvas);
      tipTexture.colorSpace = THREE.SRGBColorSpace;
      tipTexture.generateMipmaps = true;
      tipTexture.minFilter = THREE.LinearMipmapLinearFilter;
      tipTexture.magFilter = THREE.LinearFilter;
      tipTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      extraTextures.push(tipTexture);

      const drawBubbleMiniItem = (
        ctx: CanvasRenderingContext2D,
        kind: VillagePickupItem | 'heart' | 'star' | 'moon' | 'snowflake' | 'note',
        cx: number,
        cy: number,
        r: number
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        if (kind === 'heart') {
          ctx.beginPath();
          ctx.moveTo(0, r * 0.65);
          ctx.bezierCurveTo(-r * 1.15, -r * 0.05, -r * 0.65, -r * 0.95, 0, -r * 0.32);
          ctx.bezierCurveTo(r * 0.65, -r * 0.95, r * 1.15, -r * 0.05, 0, r * 0.65);
          ctx.closePath();
          ctx.fillStyle = '#f43f5e';
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
        } else if (kind === 'star') {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const ang = (i * Math.PI) / 5 - Math.PI / 2;
            const rad = i % 2 === 0 ? r * 0.9 : r * 0.42;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
        } else if (kind === 'moon') {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.78, -Math.PI * 0.35, Math.PI * 0.85, false);
          ctx.arc(r * 0.34, -r * 0.14, r * 0.62, Math.PI * 0.72, -Math.PI * 0.42, true);
          ctx.closePath();
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
        } else if (kind === 'snowflake') {
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI) / 3);
            ctx.beginPath();
            ctx.moveTo(-r * 0.8, 0);
            ctx.lineTo(r * 0.8, 0);
            ctx.stroke();
            ctx.restore();
          }
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = '#bae6fd';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
        } else if (kind === 'note') {
          ctx.fillStyle = '#0ea5e9';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(-r * 0.22, r * 0.36, r * 0.28, r * 0.2, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(r * 0.02, r * 0.32);
          ctx.lineTo(r * 0.02, -r * 0.58);
          ctx.lineTo(r * 0.48, -r * 0.4);
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#0ea5e9';
          ctx.stroke();
        } else if (kind === 'carrot') {
          ctx.beginPath();
          ctx.moveTo(-r * 0.45, -r * 0.25);
          ctx.lineTo(r * 0.72, r * 0.45);
          ctx.lineTo(-r * 0.15, r * 0.45);
          ctx.closePath();
          ctx.fillStyle = '#f97316';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-r * 0.35, -r * 0.1);
          ctx.lineTo(-r * 0.78, -r * 0.55);
          ctx.moveTo(-r * 0.25, -r * 0.15);
          ctx.lineTo(-r * 0.32, -r * 0.78);
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else if (kind === 'apple') {
          ctx.beginPath();
          ctx.arc(-r * 0.14, r * 0.08, r * 0.52, 0, Math.PI * 2);
          ctx.arc(r * 0.14, r * 0.08, r * 0.52, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.38);
          ctx.quadraticCurveTo(r * 0.2, -r * 0.78, r * 0.52, -r * 0.6);
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else if (kind === 'fish') {
          ctx.beginPath();
          ctx.ellipse(-r * 0.08, 0, r * 0.62, r * 0.36, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(r * 0.45, 0);
          ctx.lineTo(r * 0.85, -r * 0.36);
          ctx.lineTo(r * 0.85, r * 0.36);
          ctx.closePath();
          ctx.fillStyle = '#0ea5e9';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-r * 0.36, -r * 0.08, r * 0.08, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
        } else if (kind === 'cookie') {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
          ctx.fillStyle = '#d97706';
          ctx.fill();
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();
          ctx.fillStyle = '#451a03';
          for (const [dx, dy] of [[-0.25, -0.22], [0.24, -0.14], [-0.08, 0.25], [0.28, 0.26]]) {
            ctx.beginPath();
            ctx.arc(dx * r, dy * r, r * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (kind === 'candycane') {
          ctx.beginPath();
          ctx.arc(0, -r * 0.22, r * 0.32, Math.PI, 0, false);
          ctx.lineTo(r * 0.32, r * 0.65);
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.setLineDash([7, 7]);
          ctx.strokeStyle = '#ef4444';
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (kind === 'gift') {
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.fillRect(-r * 0.56, -r * 0.42, r * 1.12, r * 1.02);
          ctx.strokeRect(-r * 0.56, -r * 0.42, r * 1.12, r * 1.02);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-r * 0.12, -r * 0.42, r * 0.24, r * 1.02);
          ctx.fillRect(-r * 0.56, -r * 0.04, r * 1.12, r * 0.24);
          ctx.beginPath();
          ctx.ellipse(-r * 0.22, -r * 0.58, r * 0.22, r * 0.14, -0.35, 0, Math.PI * 2);
          ctx.ellipse(r * 0.22, -r * 0.58, r * 0.22, r * 0.14, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };

      const renderTipCanvas = (opts: {
        speaker: TipBubbleSpeaker;
        title: string;
        text: string;
        iconItem: TipBubbleIcon;
        pageLabel?: string;
      }) => {
        const ctx = tipCanvas.getContext('2d');
        if (!ctx) return;
        const W = tipCanvas.width;
        const H = tipCanvas.height;
        ctx.clearRect(0, 0, W, H);

        const palette =
          opts.speaker === 'owl'
            ? {
                top: '#f8fbff',
                bottom: '#e0f2fe',
                accent: '#1d4ed8',
                medallionBg: '#dbeafe',
                speakerLabel: 'CORUJA SÁBIA',
              }
            : opts.speaker === 'snowman'
              ? {
                  top: '#f5feff',
                  bottom: '#cffafe',
                  accent: '#0284c7',
                  medallionBg: '#e0f2fe',
                  speakerLabel: 'BONECO DE NEVE',
                }
              : {
                  top: '#fffdf4',
                  bottom: '#fef3c7',
                  accent: '#15803d',
                  medallionBg: '#fef08a',
                  speakerLabel: 'DUENDE DA VILA',
                };

        const bx = 26;
        const by = 18;
        const bw = W - 52;
        const bh = H - 116;
        const br = 44;
        const tailBaseX = W * 0.5;
        const tailTipY = by + bh + 74;

        const traceBubblePath = () => {
          ctx.beginPath();
          ctx.moveTo(bx + br, by);
          ctx.lineTo(bx + bw - br, by);
          ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
          ctx.lineTo(bx + bw, by + bh - br);
          ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
          ctx.lineTo(tailBaseX + 32, by + bh);
          ctx.quadraticCurveTo(tailBaseX + 20, by + bh + 38, tailBaseX, tailTipY);
          ctx.quadraticCurveTo(tailBaseX - 20, by + bh + 38, tailBaseX - 32, by + bh);
          ctx.lineTo(bx + br, by + bh);
          ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
          ctx.lineTo(bx, by + br);
          ctx.quadraticCurveTo(bx, by, bx + br, by);
          ctx.closePath();
        };

        // Soft outer shadow + warm storybook gradient fill
        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.52)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        traceBubblePath();
        const grad = ctx.createLinearGradient(0, by, 0, by + bh);
        grad.addColorStop(0, palette.top);
        grad.addColorStop(0.65, palette.top);
        grad.addColorStop(1, palette.bottom);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();

        // Crisp ink outer contour + colored accent border
        ctx.save();
        traceBubblePath();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 11;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = palette.accent;
        ctx.stroke();
        ctx.restore();

        // Inner satin gloss highlight
        ctx.save();
        const inPad = 12;
        const ibx = bx + inPad;
        const iby = by + inPad;
        const ibw = bw - inPad * 2;
        const ibh = bh - inPad * 2;
        const ibr = br - 10;
        ctx.beginPath();
        ctx.moveTo(ibx + ibr, iby);
        ctx.lineTo(ibx + ibw - ibr, iby);
        ctx.quadraticCurveTo(ibx + ibw, iby, ibx + ibw, iby + ibr);
        ctx.lineTo(ibx + ibw, iby + ibh - ibr);
        ctx.quadraticCurveTo(ibx + ibw, iby + ibh, ibx + ibw - ibr, iby + ibh);
        ctx.lineTo(ibx + ibr, iby + ibh);
        ctx.quadraticCurveTo(ibx, iby + ibh, ibx, iby + ibh - ibr);
        ctx.lineTo(ibx, iby + ibr);
        ctx.quadraticCurveTo(ibx, iby, ibx + ibr, iby);
        ctx.closePath();
        ctx.clip();
        const sheen = ctx.createLinearGradient(0, iby, 0, iby + 70);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(ibx, iby, ibw, 70);
        ctx.restore();

        // Miniature illustration medallion on top-left of header
        const medX = bx + 78;
        const medY = by + 72;
        ctx.save();
        ctx.beginPath();
        ctx.arc(medX, medY, 42, 0, Math.PI * 2);
        ctx.fillStyle = palette.medallionBg;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = palette.accent;
        ctx.stroke();
        drawBubbleMiniItem(ctx, opts.iconItem, medX, medY, 29);
        ctx.restore();

        // Speaker kicker & dialogue title
        const headX = medX + 60;
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '800 18px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(`✦ ${palette.speakerLabel}`, headX, by + 31);

        ctx.font = '800 31px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(opts.title, headX, by + 58, bw - 190);
        ctx.restore();

        // Subtle divider line below header
        const dividerY = by + 128;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bx + 36, dividerY);
        ctx.lineTo(bx + bw - 36, dividerY);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = 0.24;
        ctx.stroke();
        ctx.restore();

        // Auto-fitted wrapped spoken dialogue text
        const textAreaTop = dividerY + 18;
        const textAreaBottom = by + bh - 26;
        const textAreaH = textAreaBottom - textAreaTop;
        const maxTextW = bw - 88;

        const wrapLines = (fontPx: number) => {
          ctx.font = `700 ${fontPx}px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif`;
          const words = opts.text.split(' ');
          const lines: string[] = [];
          let cur = '';
          for (let i = 0; i < words.length; i++) {
            const candidate = cur + words[i] + ' ';
            if (ctx.measureText(candidate).width > maxTextW && cur.length > 0) {
              lines.push(cur.trimEnd());
              cur = words[i] + ' ';
            } else {
              cur = candidate;
            }
          }
          if (cur.trim().length > 0) lines.push(cur.trimEnd());
          return lines;
        };

        const presets: Array<{ px: number; lh: number }> = [
          { px: 40, lh: 52 },
          { px: 36, lh: 47 },
          { px: 32, lh: 42 },
          { px: 28, lh: 37 },
          { px: 24, lh: 32 },
        ];
        let chosenPx = 24;
        let chosenLh = 32;
        let lines = wrapLines(chosenPx);
        for (const preset of presets) {
          const candidate = wrapLines(preset.px);
          if (candidate.length <= 5 && candidate.length * preset.lh <= textAreaH) {
            chosenPx = preset.px;
            chosenLh = preset.lh;
            lines = candidate;
            break;
          }
        }

        const blockH = lines.length * chosenLh;
        const startY = textAreaTop + Math.max(0, (textAreaH - blockH) * 0.44);

        ctx.save();
        ctx.font = `700 ${chosenPx}px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif`;
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const centerX = bx + bw * 0.5;
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], centerX, startY + i * chosenLh);
        }
        ctx.restore();

        if (opts.pageLabel) {
          ctx.save();
          ctx.font = '800 20px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif';
          ctx.fillStyle = palette.accent;
          ctx.globalAlpha = 0.72;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(opts.pageLabel, bx + bw - 34, by + bh - 16);
          ctx.restore();
        }

        tipTexture.needsUpdate = true;
      };

      const tipBubbleGeo = new THREE.PlaneGeometry(2.55, 1.395);
      const tipBubbleMat = new THREE.MeshBasicMaterial({
        map: tipTexture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const tipBubbleMesh = new THREE.Mesh(tipBubbleGeo, tipBubbleMat);
      tipBubbleMesh.visible = false;
      tipBubbleMesh.renderOrder = 30;
      dioramaGroup.add(tipBubbleMesh);
      elfDisposables.push(tipBubbleGeo);
      elfDisposables.push(tipBubbleMat);

      let elfHitSeq = 0;
      const _elfHitCamLocal = new THREE.Vector3();
      const _elfThrowCamLocal = new THREE.Vector3();
      const _elfThrowHandWorld = new THREE.Vector3();
      const _snowImpactLocal = new THREE.Vector3();
      const _carrotCamLocal = new THREE.Vector3();
      const _carrotCamDir = new THREE.Vector3();
      const _petCamLocal = new THREE.Vector3();
      const _petCamDir = new THREE.Vector3();
      const _aimWorldPos = new THREE.Vector3();
      const _aimFilterTargets: THREE.Object3D[] = [];
      const isObjectChainVisible = (obj: THREE.Object3D | null): boolean => {
        let cur = obj;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      };
      const filterCandidatesByRay = (
        candidates: THREE.Object3D[],
        maxDist: number,
        radiusPad = 2.4
      ): THREE.Object3D[] => {
        _aimFilterTargets.length = 0;
        const ro = _raycaster.ray.origin;
        const rd = _raycaster.ray.direction;
        const maxCheckSq = (maxDist + radiusPad) * (maxDist + radiusPad);
        const coneLimitSq = (radiusPad + 0.6) * (radiusPad + 0.6);
        for (let i = 0; i < candidates.length; i++) {
          const obj = candidates[i];
          if (!isObjectChainVisible(obj)) continue;
          obj.getWorldPosition(_aimWorldPos);
          const dx = _aimWorldPos.x - ro.x;
          const dy = _aimWorldPos.y - ro.y;
          const dz = _aimWorldPos.z - ro.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          if (distSq > maxCheckSq) continue;
          const proj = dx * rd.x + dy * rd.y + dz * rd.z;
          if (proj < -radiusPad) continue;
          const perpSq = distSq - proj * proj;
          if (perpSq <= coneLimitSq) {
            _aimFilterTargets.push(obj);
          }
        }
        return _aimFilterTargets;
      };
      const triggerElfSnowballReaction = (elf: AnimatedActor) => {
        const duration = 1.65;
        elf.elfHitDuration = duration;
        elf.elfHitTimer = duration;
        elf.elfHitVariant = elfHitSeq % 3;
        elfHitSeq++;
        elf.elfHitPuffed = false;
        elf.extraBounce = 1.0;

        if (elf.elfCanRetaliate && firstPerson.isActive()) {
          elf.elfThrowQueued = true;
          elf.elfPlayfulCharges = Math.min(2, (elf.elfPlayfulCharges ?? 0) + 1);
        }

        camera.getWorldPosition(_elfHitCamLocal);
        dioramaGroup.worldToLocal(_elfHitCamLocal);
        const dx = _elfHitCamLocal.x - elf.group.position.x;
        const dz = _elfHitCamLocal.z - elf.group.position.z;
        elf.elfHitFromYaw =
          dx * dx + dz * dz > 0.01 ? Math.atan2(dx, dz) : elf.group.rotation.y;

        if (elf.elfInteractPartner) {
          if (elf.elfInteractPartner.elfInteractPartner === elf) {
            elf.elfInteractPartner.elfInteractPartner = null;
            elf.elfInteractPartner.elfInteractTimer = 0;
          }
          elf.elfInteractPartner = null;
        }
        elf.elfInteractTimer = 0;

        roletaAudio.unlock();
        triggerActorSoundNow(elf, true);
        spawnElfSnowPuff(elf, 6);
      };

      // Precompile only the gift chest & coupon shaders so opening the present never triggers mid-spin compilation stalls
      if (!isSoftwareGl) {
        giftRevealRig.prewarmShaders(renderer, camera, scene);
      }

      // Spin Physics + Elf Crank Windup + Clapper Spring + Camera Damping State
      let wheelAngle = 0;
      let wheelVel = 0;
      let spinPhase: 'idle' | 'windup' | 'spinning' = 'idle';
      let spinWindupTime = 0;
      let spinFollowThrough = 0;
      let celebrateTimer = 0;
      let lastSectorIndex = 0;

      let clapperAngle = 0;
      let clapperVel = 0;
      let activeTargetCameraMode: RoletaCameraMode = cameraModeRef.current;
      let outsideVisualBlend = cameraModeRef.current === 'outside' ? 1 : 0;
      let lastGlassInsideState = cameraModeRef.current === 'firstPerson';

      const domeTransition: {
        active: boolean;
        targetMode: RoletaCameraMode;
        elapsed: number;
        duration: number;
        curve: THREE.CatmullRomCurve3 | null;
        lookCurve: THREE.CatmullRomCurve3 | null;
        startQuat: THREE.Quaternion;
        endQuat: THREE.Quaternion;
        midLookTarget: THREE.Vector3;
        startWheelScale: number;
        targetWheelScale: number;
        startOutsideVisual: number;
        targetOutsideVisual: number;
      } = {
        active: false,
        targetMode: cameraModeRef.current,
        elapsed: 0,
        duration: 1.65,
        curve: null,
        lookCurve: null,
        startQuat: new THREE.Quaternion(),
        endQuat: new THREE.Quaternion(),
        midLookTarget: new THREE.Vector3(0, 5.0, 0),
        startWheelScale: currentWheelScale,
        targetWheelScale: currentWheelScale,
        startOutsideVisual: outsideVisualBlend,
        targetOutsideVisual: outsideVisualBlend,
      };

      const setDomeTransitionActive = (next: boolean) => {
        if (domeTransition.active === next) return;
        domeTransition.active = next;
        onTransitionChangeRef.current?.(next);
      };

      let frameId = 0;
      let frameCount = 0;
      let disposed = false;
      let lastTime = performance.now();
      let nextFrameDue = lastTime;
      let totalElapsed = 0;
      let fpsFrames = 0;
      let fpsWindowStart = lastTime;
      let lastReportedFps = -1;

      const getCurrentSliceIndex = (rotZ: number, count: number): number => {
        const n = Math.max(1, count);
        const arc = (Math.PI * 2) / n;
        const cw = ((rotZ % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(cw / arc) % n;
      };

      const handleControlsStart = () => {
        if (domeTransition.active) return;
      };
      controls.addEventListener('start', handleControlsStart);

      // Click directly on the 3D GIRAR hub OR any Elf to spin; click a Reindeer or Owl to move/swap perches
      const interactiveTargets: THREE.Object3D[] = [
        wheelRig.hubMesh,
        ...sign.plankHitTargets,
        ...elfSpinTargets,
        ...reindeerActors.map((r) => r.group),
        ...owlActors.map((o) => o.group),
        ...snowmanActors.map((s) => s.group),
      ];
      // Outside the dome, clicking anywhere on the enlarged wheel assembly spins it; clicking elsewhere on the globe shakes it
      const outsideWheelTargets: THREE.Object3D[] = [wheelRig.hubMesh, wheelRig.wheelAssembly];
      let pointerDown = { x: 0, y: 0 };
      let revealPointerDown: { x: number; y: number } | null = null;
      let revealWalkTimer = 0;
      let lastHoverCheck = 0;
      let isPointerDown = false;
      let isDraggingLook = false;
      let lookPointerId: number | null = null;
      let lastDragPos = { x: 0, y: 0 };
      let pointerNdcX = 0;
      let pointerNdcY = 0;
      const _revealViewerPos = new THREE.Vector3();

      // Snow-globe shake dynamics (for outside-dome view & button/drag shaking)
      let shakeEnergy = 0;
      let shakePhase = 0;
      let snowFallTime = 0;
      let snowSwirl = 0;
      let extraSnowIntensity = 0;
      let manualTiltX = 0;
      let manualTiltZ = 0;
      let manualBounceY = 0;
      let isDragShaking = false;
      let dragShakeLastPos = { x: 0, y: 0 };
      let lastShakeSoundAt = 0;
      let treeWindPhase = 0;
      let treeGustPhase = 0;
      let treeWhipX = 0;
      let treeWhipZ = 0;
      let treeWhipVelX = 0;
      let treeWhipVelZ = 0;

      const triggerGlobeShake = (impulse = 1.0) => {
        shakeEnergy = Math.min(1.7, shakeEnergy + impulse);
        snowSwirl = Math.min(2.6, snowSwirl + impulse * 1.35);
        extraSnowIntensity = Math.min(1.15, extraSnowIntensity + impulse * 1.1);
        auroraSky.boost(impulse);

        const nowMs = performance.now();
        if (nowMs - lastShakeSoundAt > 240) {
          lastShakeSoundAt = nowMs;
          roletaAudio.playSnowGlobeShake();
        }

        // Strong snow-globe shake startles resting owls & launches 1–2 into swirling flight
        if (impulse >= 0.7) {
          let launchedCount = 0;
          const maxLaunch = impulse >= 0.95 ? 2 : 1;
          for (const owl of owlActors) {
            owl.owlAlertTimer = 1.65;
            if (!owl.owlFlight && launchedCount < maxLaunch) {
              const freeIndices: number[] = [];
              for (let pIdx = 0; pIdx < owlPerches.length; pIdx++) {
                if (!owlActors.some((o) => o.owlPerchIndex === pIdx)) {
                  freeIndices.push(pIdx);
                }
              }
              if (freeIndices.length > 0) {
                const targetIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];
                const target = owlPerches[targetIdx];
                const bankSide = target.x - owl.group.position.x >= 0 ? 1 : -1;
                launchOwlFlight(owl, targetIdx, 0.18 + launchedCount * 0.14, bankSide, 0.35);
                launchedCount++;
              }
            }
          }
        }
      };

      const findActorInMap = (
        obj: THREE.Object3D,
        map: Map<THREE.Object3D, AnimatedActor>
      ): AnimatedActor | null => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          const found = map.get(cur);
          if (found) return found;
          cur = cur.parent;
        }
        return null;
      };

      const firstPerson = createFirstPersonController({
        camera,
        scene,
        dioramaGroup,
        actors: animatedActors,
        reindeerActors,
        treeColliders,
        extraObstacles,
        cabinCollider,
        cabinColliders: houseColliders,
        brazierCollider,
        isWheelVisible: () => wheelRig.root.visible,
        groundHeightAt,
        isLow,
        isMobile: isMobileHardware,
        getGiftCollider: () => giftRevealRig.getWorldCollider(),
        testGiftSnowballHit: (prevPos, currPos, radius) =>
          giftRevealRig.testSegmentHit(prevPos, currPos, radius),
        testSignpostSnowballHit: (prevPos, currPos, radius) =>
          sign.group.visible ? sign.testSegmentHit(prevPos, currPos, radius) : null,
        onHitWheelCenter: () => {
          actionsRef.current?.spin();
        },
        onHitGiftReveal: () => {
          giftRevealRig.close();
          onDismissRevealRef.current?.();
        },
        onHitSignpostPlank: (plankIndex, impulseDir) => {
          sign.hitPlank(plankIndex, impulseDir);
        },
        onHitActor: (actor) => {
          if (actor.kind === 'owl') {
            triggerOwlRelocateFlight(actor);
            return;
          }
          if (actor.kind === 'reindeer') {
            triggerReindeerGallop(actor);
            return;
          }
          if (actor.kind === 'elf') {
            triggerElfSnowballReaction(actor);
            return;
          }
          if (actor.kind === 'fox' || actor.kind === 'bunny') {
            triggerWildlifeFlee(actor);
            return;
          }
          actor.extraBounce = 1.0;
          triggerActorSoundNow(actor, true);
        },
        onHitSceneObject: (hitObj) => {
          const hitElf = findActorInMap(hitObj, elfGroupToActor);
          if (hitElf) {
            triggerElfSnowballReaction(hitElf);
            return;
          }
          const hitOwl = findActorInMap(hitObj, owlGroupToActor);
          if (hitOwl) {
            triggerOwlRelocateFlight(hitOwl);
            return;
          }
          const hitDeer = findActorInMap(hitObj, reindeerGroupToActor);
          if (hitDeer) {
            triggerReindeerGallop(hitDeer);
            return;
          }
          const hitFox = findActorInMap(hitObj, foxGroupToActor);
          if (hitFox) {
            triggerWildlifeFlee(hitFox);
            return;
          }
          const hitBunny = findActorInMap(hitObj, bunnyGroupToActor);
          if (hitBunny) {
            triggerWildlifeFlee(hitBunny);
          }
        },
        onSnowballSurfaceImpact: (worldPos) => {
          if (!firstPerson.isActive() || uiBlockedRef.current || isScreenRevealOpen()) return;
          _snowImpactLocal.copy(worldPos);
          dioramaGroup.worldToLocal(_snowImpactLocal);
          let bestElf: AnimatedActor | null = null;
          let bestDistSq = 3.25 * 3.25;
          for (let e = 0; e < elfActors.length; e++) {
            const elf = elfActors[e];
            if (
              !elf.elfCanRetaliate ||
              (elf.elfHitTimer ?? 0) > 0 ||
              (elf.elfThrowTimer ?? 0) > 0 ||
              (elf.elfThrowCooldown ?? 0) > 0 ||
              elf.elfThrowQueued
            ) {
              continue;
            }
            const dx = elf.group.position.x - _snowImpactLocal.x;
            const dz = elf.group.position.z - _snowImpactLocal.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestElf = elf;
            }
          }
          if (bestElf && Math.random() < 0.65) {
            bestElf.extraBounce = Math.max(bestElf.extraBounce ?? 0, 0.65);
            bestElf.elfThrowQueued = true;
            bestElf.elfPlayfulCharges = Math.max(bestElf.elfPlayfulCharges ?? 0, 1);
            triggerActorSoundNow(bestElf, false, true);
          }
        },
        onHitByElfSnowball: () => {
          onPlayerSnowballHitRef.current?.();
        },
      });

      const initialFp = cameraModeRef.current === 'firstPerson';
      roletaAudio.setInsideDome(initialFp);
      firstPerson.setActive(initialFp);
      if (initialFp) {
        firstPerson.resetPose();
      } else {
        camera.position.set(...OUTSIDE_CAMERA_VIEW.pos);
        controls.target.set(...OUTSIDE_CAMERA_VIEW.target);
        controls.minDistance = 46.5;
        controls.maxDistance = 152.0;
        controls.maxPolarAngle = Math.PI * 0.68;
        controls.update();
      }
      controls.enabled = !initialFp && !uiBlockedRef.current;

      const reindeerMeshes: THREE.Object3D[] = reindeerActors.map((r) => r.group);
      const pettableAnimals: AnimatedActor[] = [
        ...Array.from(foxGroupToActor.values()),
        ...Array.from(bunnyGroupToActor.values()),
      ];
      const petAnimalMeshes: THREE.Object3D[] = pettableAnimals.map((a) => a.group);
      const deerHoofCooldowns = new Map<AnimatedActor, number>();
      const carrotStationCenterX = hitchX + sleighRightX * 0.25;
      const carrotStationCenterZ = hitchZ + sleighRightZ * 0.25;
      let lastPromptNearby: string | null = null;
      let lastPromptMounted: string | null = null;
      let lastPromptRidingCue = false;
      let lastPromptHeldItem: FirstPersonHandItem = 'snowball';
      let lastPromptHasCarrot = false;
      let lastPromptNearStation = false;
      let lastPromptPickupStationItem: VillagePickupItem | null = null;
      let lastPromptNearbyTrust = 0;
      let lastPromptMountedTrust = 0;
      let lastPromptPetKind: 'fox' | 'bunny' | null = null;
      let lastPromptPetLabel: string | null = null;
      let lastPromptFeedToast: VisualToastInfo | null = null;
      let lastMountedActor: AnimatedActor | null = null;
      let mountedCueGraceTimer = 0;
      let mountedCueDismissed = false;
      let activeFeedToast: VisualToastInfo | null = null;
      let activeFeedToastTimer = 0;

      const setVisualToast = (toast: VisualToastInfo | null, duration = 3.2) => {
        activeFeedToast = toast;
        activeFeedToastTimer = toast ? duration : 0;
      };

      let lastPromptAimedElf = false;
      let lastPromptAimedOwl = false;
      let lastPromptAimedSnowman = false;
      let lastPromptAimedTelescope = false;
      let lastPromptAimedBench = false;
      let lastPromptSeatLabel: string | null = null;
      let lastPromptIsSitting = false;
      let lastPromptAimedCampfire = false;
      let lastPromptIsWarming = false;
      let lastPromptIsFlying = false;
      let lastPromptTelescopeActive = false;
      let lastPromptTelescopeYaw = 0;
      let lastPromptTelescopePitch = 0;
      let lastPromptTelescopeZoom = TELESCOPE_DEFAULT_ZOOM;
      let lastPromptTelescopeZoomPulse = 0;
      let lastPromptHoverHint: HoverTargetInfo | null = null;
      let unlockedHoverTarget: HoverTargetInfo | null = null;
      let unlockedHoverKey = '';
      const setUnlockedHoverTarget = (key: string, make: () => HoverTargetInfo | null) => {
        if (key === unlockedHoverKey) return;
        unlockedHoverKey = key;
        unlockedHoverTarget = key ? make() : null;
      };
      let lastCrosshairProbeFrame = -99;
      let lastProbedSitting = false;
      let lastProbedWarming = false;
      let lastProbedFlying = false;
      let cachedAimedStation: VillagePickupStation | null = null;
      let cachedAimedTelescope = false;

      const emitReindeerPrompt = (
        nearbyName: string | null,
        mountedName: string | null,
        ridingCueVisible: boolean,
        hasCarrot: boolean,
        nearCarrotStation: boolean,
        nearbyTrustLevel: number,
        mountedTrustLevel: number,
        petAnimalKind: 'fox' | 'bunny' | null,
        petAnimalLabel: string | null,
        aimedElf: boolean,
        aimedOwl: boolean,
        aimedSnowman: boolean,
        hoverTarget: HoverTargetInfo | null,
        visualToast: VisualToastInfo | null,
        aimedTelescope = false,
        telescopeActive = false,
        telescopeYawNorm = 0,
        telescopePitchNorm = 0,
        telescopeZoom = TELESCOPE_DEFAULT_ZOOM,
        telescopeZoomPulse = 0,
        heldItem: FirstPersonHandItem = 'snowball',
        pickupStationItem: VillagePickupItem | null = null,
        aimedBench = false,
        isSitting = false,
        seatLabel: string | null = null,
        aimedCampfire = false,
        isWarming = false
      ) => {
        const isFlying = firstPerson.isFlying();
        if (
          nearbyName === lastPromptNearby &&
          mountedName === lastPromptMounted &&
          ridingCueVisible === lastPromptRidingCue &&
          heldItem === lastPromptHeldItem &&
          hasCarrot === lastPromptHasCarrot &&
          nearCarrotStation === lastPromptNearStation &&
          pickupStationItem === lastPromptPickupStationItem &&
          nearbyTrustLevel === lastPromptNearbyTrust &&
          mountedTrustLevel === lastPromptMountedTrust &&
          petAnimalKind === lastPromptPetKind &&
          petAnimalLabel === lastPromptPetLabel &&
          aimedElf === lastPromptAimedElf &&
          aimedOwl === lastPromptAimedOwl &&
          aimedSnowman === lastPromptAimedSnowman &&
          aimedTelescope === lastPromptAimedTelescope &&
          aimedBench === lastPromptAimedBench &&
          isSitting === lastPromptIsSitting &&
          seatLabel === lastPromptSeatLabel &&
          aimedCampfire === lastPromptAimedCampfire &&
          isWarming === lastPromptIsWarming &&
          isFlying === lastPromptIsFlying &&
          telescopeActive === lastPromptTelescopeActive &&
          telescopeYawNorm === lastPromptTelescopeYaw &&
          telescopePitchNorm === lastPromptTelescopePitch &&
          telescopeZoom === lastPromptTelescopeZoom &&
          telescopeZoomPulse === lastPromptTelescopeZoomPulse &&
          hoverTarget === lastPromptHoverHint &&
          visualToast === lastPromptFeedToast
        ) {
          return;
        }
        lastPromptNearby = nearbyName;
        lastPromptMounted = mountedName;
        lastPromptRidingCue = ridingCueVisible;
        lastPromptHeldItem = heldItem;
        lastPromptHasCarrot = hasCarrot;
        lastPromptNearStation = nearCarrotStation;
        lastPromptPickupStationItem = pickupStationItem;
        lastPromptNearbyTrust = nearbyTrustLevel;
        lastPromptMountedTrust = mountedTrustLevel;
        lastPromptPetKind = petAnimalKind;
        lastPromptPetLabel = petAnimalLabel;
        lastPromptAimedElf = aimedElf;
        lastPromptAimedOwl = aimedOwl;
        lastPromptAimedSnowman = aimedSnowman;
        lastPromptAimedTelescope = aimedTelescope;
        lastPromptAimedBench = aimedBench;
        lastPromptIsSitting = isSitting;
        lastPromptSeatLabel = seatLabel;
        lastPromptAimedCampfire = aimedCampfire;
        lastPromptIsWarming = isWarming;
        lastPromptIsFlying = isFlying;
        lastPromptTelescopeActive = telescopeActive;
        lastPromptTelescopeYaw = telescopeYawNorm;
        lastPromptTelescopePitch = telescopePitchNorm;
        lastPromptTelescopeZoom = telescopeZoom;
        lastPromptTelescopeZoomPulse = telescopeZoomPulse;
        lastPromptHoverHint = hoverTarget;
        lastPromptFeedToast = visualToast;
        onReindeerPromptChangeRef.current?.({
          nearbyName,
          mountedName,
          ridingCueVisible,
          heldItem,
          hasCarrot,
          nearCarrotStation,
          pickupStationItem,
          nearbyTrustLevel,
          mountedTrustLevel,
          petAnimalKind,
          petAnimalLabel,
          aimedElf,
          aimedOwl,
          aimedSnowman,
          aimedTelescope,
          aimedBench,
          seatLabel,
          isSitting,
          aimedCampfire,
          isWarming,
          isFlying,
          telescopeActive,
          telescopeYawNorm,
          telescopePitchNorm,
          telescopeZoom,
          telescopeZoomPulse,
          hoverTarget,
          visualToast,
        });
      };

      const findNearbyPettableAnimal = (maxDist = 2.65): AnimatedActor | null => {
        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        camera.getWorldDirection(_petCamDir);
        const maxDistSq = maxDist * maxDist;
        let best: AnimatedActor | null = null;
        let bestScore = Infinity;

        for (let i = 0; i < pettableAnimals.length; i++) {
          const animal = pettableAnimals[i];
          if (!animal.group.visible) continue;
          if ((animal.wildlifeStartleTimer ?? 0) > 0 || (animal.wildlifeFleeTimer ?? 0) > 0.35) {
            continue;
          }
          const dx = animal.group.position.x - _petCamLocal.x;
          const dz = animal.group.position.z - _petCamLocal.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > maxDistSq) continue;
          const d = Math.max(0.01, Math.sqrt(dSq));
          const dot = (dx * _petCamDir.x + dz * _petCamDir.z) / d;
          if (d > 1.35 && dot < -0.15) continue;
          const score = d - dot * 0.45;
          if (score < bestScore) {
            bestScore = score;
            best = animal;
          }
        }
        return best;
      };

      const findAimedPettableAnimal = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 3.7
      ): { animal: AnimatedActor | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(petAnimalMeshes, maxDist, 1.8);
        if (candidates.length === 0) return { animal: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const hitAnimal =
            findActorInMap(hits[0].object, foxGroupToActor) ??
            findActorInMap(hits[0].object, bunnyGroupToActor);
          if (hitAnimal) {
            return { animal: hitAnimal, distance: hits[0].distance };
          }
        }
        return { animal: null, distance: Infinity };
      };

      const findAimedReindeer = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.5
      ): { deer: AnimatedActor | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(reindeerMeshes, maxDist, 2.4);
        if (candidates.length === 0) return { deer: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const hitDeer = findActorInMap(hits[0].object, reindeerGroupToActor);
          if (hitDeer) {
            return { deer: hitDeer, distance: hits[0].distance };
          }
        }
        return { deer: null, distance: Infinity };
      };

      const findAimedElf = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.2
      ): { elf: AnimatedActor | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(elfSpinTargets, maxDist, 2.0);
        if (candidates.length === 0) return { elf: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const hitElf = findActorInMap(hits[0].object, elfGroupToActor);
          if (hitElf) {
            return { elf: hitElf, distance: hits[0].distance };
          }
        }
        return { elf: null, distance: Infinity };
      };

      const owlMeshes: THREE.Object3D[] = owlActors.map((o) => o.group);
      const snowmanMeshes: THREE.Object3D[] = snowmanActors.map((s) => s.group);

      const findAimedOwl = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 6.2
      ): { owl: AnimatedActor | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(owlMeshes, maxDist, 1.8);
        if (candidates.length === 0) return { owl: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const hitOwl = findActorInMap(hits[0].object, owlGroupToActor);
          if (hitOwl) {
            return { owl: hitOwl, distance: hits[0].distance };
          }
        }
        return { owl: null, distance: Infinity };
      };

      const findAimedSnowman = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.6
      ): { snowman: AnimatedActor | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(snowmanMeshes, maxDist, 2.2);
        if (candidates.length === 0) return { snowman: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const hitSnowman = findActorInMap(hits[0].object, snowmanGroupToActor);
          if (hitSnowman) {
            return { snowman: hitSnowman, distance: hits[0].distance };
          }
        }
        return { snowman: null, distance: Infinity };
      };

      const findAimedTelescope = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.6
      ): { hit: boolean; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(telescope.pickTargets, maxDist, 2.4);
        if (candidates.length === 0) return { hit: false, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, true);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          return { hit: true, distance: hits[0].distance };
        }
        return { hit: false, distance: Infinity };
      };

      const findAimedCampfire = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.6
      ): { hit: boolean; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(campfirePickTargets, maxDist, 1.8);
        if (candidates.length === 0) return { hit: false, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, false);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          return { hit: true, distance: hits[0].distance };
        }
        return { hit: false, distance: Infinity };
      };

      const findAimedBench = (
        aimNdcX = 0,
        aimNdcY = 0,
        maxDist = 4.2
      ): { seat: InteractiveBenchSeat | null; distance: number } => {
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);
        const candidates = filterCandidatesByRay(benchPickColliders, maxDist, 1.8);
        if (candidates.length === 0) return { seat: null, distance: Infinity };
        _raycaster.far = maxDist;
        const hits = _raycaster.intersectObjects(candidates, false);
        _raycaster.far = Infinity;
        if (hits.length > 0 && hits[0].distance <= maxDist) {
          const seat = benchColliderToSeat.get(hits[0].object) ?? null;
          if (seat) {
            return { seat, distance: hits[0].distance };
          }
        }
        return { seat: null, distance: Infinity };
      };

      // Persistent non-repeating trivia & dialogue decks (never restarts from beginning when clicked again or on reload)
      const getNextOwlTrivia = () => {
        const TOTAL = OWL_CHRISTMAS_TRIVIA.length;
        let cursor = 0;
        let order: number[] = [];
        try {
          const storedCursor = localStorage.getItem('roleta_owl_trivia_cursor_v3');
          if (storedCursor !== null) {
            const parsed = parseInt(storedCursor, 10);
            if (!isNaN(parsed) && parsed >= 0) cursor = parsed;
          }
          const rawOrder = localStorage.getItem('roleta_owl_trivia_order_v3');
          if (rawOrder) {
            const parsedOrder = JSON.parse(rawOrder);
            if (Array.isArray(parsedOrder) && parsedOrder.length === TOTAL) {
              order = parsedOrder;
            }
          }
        } catch {
          // ignore localStorage access limitations
        }

        if (order.length !== TOTAL) {
          order = Array.from({ length: TOTAL }, (_, i) => i);
          for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
          cursor = 0;
        }

        if (cursor >= TOTAL) {
          const lastIndex = order[TOTAL - 1];
          order = Array.from({ length: TOTAL }, (_, i) => i);
          for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
          if (order[0] === lastIndex && TOTAL > 1) {
            [order[0], order[1]] = [order[1], order[0]];
          }
          cursor = 0;
        }

        const chosenIdx = order[cursor];
        const displayStep = cursor + 1;
        cursor++;

        try {
          localStorage.setItem('roleta_owl_trivia_cursor_v3', String(cursor));
          localStorage.setItem('roleta_owl_trivia_order_v3', JSON.stringify(order));
        } catch {}

        return {
          entry: OWL_CHRISTMAS_TRIVIA[chosenIdx],
          step: displayStep,
          total: TOTAL,
        };
      };

      const getNextSnowmanJoke = () => {
        const TOTAL = SNOWMAN_CHRISTMAS_JOKES.length;
        let cursor = 0;
        let order: number[] = [];
        try {
          const storedCursor = localStorage.getItem('roleta_snowman_joke_cursor_v3');
          if (storedCursor !== null) {
            const parsed = parseInt(storedCursor, 10);
            if (!isNaN(parsed) && parsed >= 0) cursor = parsed;
          }
          const rawOrder = localStorage.getItem('roleta_snowman_joke_order_v3');
          if (rawOrder) {
            const parsedOrder = JSON.parse(rawOrder);
            if (Array.isArray(parsedOrder) && parsedOrder.length === TOTAL) {
              order = parsedOrder;
            }
          }
        } catch {}

        if (order.length !== TOTAL) {
          order = Array.from({ length: TOTAL }, (_, i) => i);
          for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
          cursor = 0;
        }

        if (cursor >= TOTAL) {
          const lastIndex = order[TOTAL - 1];
          order = Array.from({ length: TOTAL }, (_, i) => i);
          for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
          if (order[0] === lastIndex && TOTAL > 1) {
            [order[0], order[1]] = [order[1], order[0]];
          }
          cursor = 0;
        }

        const chosenIdx = order[cursor];
        const displayStep = cursor + 1;
        cursor++;

        try {
          localStorage.setItem('roleta_snowman_joke_cursor_v3', String(cursor));
          localStorage.setItem('roleta_snowman_joke_order_v3', JSON.stringify(order));
        } catch {}

        return {
          entry: SNOWMAN_CHRISTMAS_JOKES[chosenIdx],
          step: displayStep,
          total: TOTAL,
        };
      };

      const getNextElfTip = () => {
        const TOTAL = ELF_GAMEPLAY_TIPS.length;
        let cursor = 0;
        try {
          const stored = localStorage.getItem('roleta_elf_tip_cursor_v3');
          if (stored !== null) {
            const parsed = parseInt(stored, 10);
            if (!isNaN(parsed) && parsed >= 0) cursor = parsed;
          }
        } catch {}
        const chosenIdx = cursor % TOTAL;
        cursor = (cursor + 1) % TOTAL;
        try {
          localStorage.setItem('roleta_elf_tip_cursor_v3', String(cursor));
        } catch {}
        return {
          entry: ELF_GAMEPLAY_TIPS[chosenIdx],
          step: chosenIdx + 1,
          total: TOTAL,
        };
      };

      let activeTipActor: AnimatedActor | null = null;
      let activeTipTimer = 0;

      const triggerElfGameplayTip = (elf: AnimatedActor): boolean => {
        if (elf.kind !== 'elf') return false;
        elf.wanderState = 'idle';
        elf.wanderTimer = Math.max(elf.wanderTimer ?? 0, 5.5);
        elf.extraBounce = 0.95;
        elf.cheerWeight = 1.0;
        elf.elfCheerStyle =
          elf.phase % 2 === 0 ? 'danceTwist' : elf.phase % 3 === 0 ? 'spinJump' : 'doubleCheer';

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        const dx = _petCamLocal.x - elf.group.position.x;
        const dz = _petCamLocal.z - elf.group.position.z;
        elf.baseRotY = Math.atan2(dx, dz);
        elf.group.rotation.y = elf.baseRotY;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(elf, 1.8, 9.5) ?? { pan: 0, vol: 0.92 };
        const pitchMul = 0.92 + ((Math.abs(elf.phase) * 1.45) % 1) * 0.28;
        _audioWorldPos.set(elf.group.position.x, elf.group.position.y + 0.85, elf.group.position.z);
        roletaAudio.playElfMurmur(sp.pan, sp.vol, pitchMul, 'chuckle', _audioWorldPos);

        spawnReindeerHappySparkles(
          elf.group.position.x,
          elf.group.position.y + 0.85,
          elf.group.position.z,
          isLow ? 8 : 14
        );

        const tip = getNextElfTip();

        activeTipActor = elf;
        activeTipTimer = 8.5;
        renderTipCanvas({
          speaker: 'elf',
          title: tip.entry.title,
          text: tip.entry.text,
          iconItem: tip.entry.bubbleIcon,
          pageLabel: `${tip.step}/${tip.total}`,
        });
        tipBubbleMesh.visible = true;

        onElfTipShowRef.current?.(null);

        return true;
      };

      const triggerOwlTrivia = (owl: AnimatedActor): boolean => {
        if (owl.kind !== 'owl') return false;
        owl.owlAlertTimer = 2.2;
        owl.extraBounce = 0.85;

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        const dx = _petCamLocal.x - owl.group.position.x;
        const dz = _petCamLocal.z - owl.group.position.z;
        const desiredWorldYaw = Math.atan2(dx, dz);
        let relYaw = desiredWorldYaw - (owl.baseRotY ?? owl.group.rotation.y);
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        owl.owlTargetHeadYaw = THREE.MathUtils.clamp(relYaw, -1.6, 1.6);
        owl.owlTargetHeadPitch = -0.14;
        owl.owlTargetHeadRoll = 0.12;
        owl.owlIdleBehavior = 'tilt';
        owl.owlIdleTimer = 3.2;
        owl.owlIdleDuration = 3.2;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(owl, 2.0, 12.0) ?? { pan: 0, vol: 0.9 };
        _audioWorldPos.set(owl.group.position.x, owl.group.position.y + 0.5, owl.group.position.z);
        roletaAudio.playOwlSound(sp.pan, sp.vol, 'hoot', _audioWorldPos);

        spawnReindeerHappySparkles(
          owl.group.position.x,
          owl.group.position.y + 0.65,
          owl.group.position.z,
          isLow ? 8 : 12
        );

        const trivia = getNextOwlTrivia();

        activeTipActor = owl;
        activeTipTimer = 8.5;
        renderTipCanvas({
          speaker: 'owl',
          title: trivia.entry.title,
          text: trivia.entry.text,
          iconItem: trivia.entry.bubbleIcon,
          pageLabel: `${trivia.step}/${trivia.total}`,
        });
        tipBubbleMesh.visible = true;

        onElfTipShowRef.current?.(null);

        return true;
      };

      const triggerSnowmanJoke = (snowman: AnimatedActor): boolean => {
        if (snowman.kind !== 'snowman') return false;
        snowman.extraBounce = 0.95;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(snowman, 1.8, 10.5) ?? { pan: 0, vol: 0.92 };
        _audioWorldPos.set(snowman.group.position.x, snowman.group.position.y + 1.25, snowman.group.position.z);
        roletaAudio.playElfMurmur(sp.pan, sp.vol * 0.88, 0.72, 'chuckle', _audioWorldPos);
        roletaAudio.playMagicalSparkle(sp.pan, sp.vol * 0.85, _audioWorldPos);

        spawnReindeerHappySparkles(
          snowman.group.position.x,
          snowman.group.position.y + 1.6 * snowman.group.scale.y,
          snowman.group.position.z,
          isLow ? 8 : 14
        );

        const joke = getNextSnowmanJoke();

        activeTipActor = snowman;
        activeTipTimer = 8.5;
        renderTipCanvas({
          speaker: 'snowman',
          title: joke.entry.title,
          text: joke.entry.text,
          iconItem: joke.entry.bubbleIcon,
          pageLabel: `${joke.step}/${joke.total}`,
        });
        tipBubbleMesh.visible = true;

        onElfTipShowRef.current?.(null);

        return true;
      };

      const dismissElfTip = () => {
        activeTipActor = null;
        activeTipTimer = 0;
        tipBubbleMesh.visible = false;
        onElfTipShowRef.current?.(null);
      };

      const petWildlifeAnimal = (animal: AnimatedActor): boolean => {
        if (animal.kind !== 'fox' && animal.kind !== 'bunny') return false;
        animal.wildlifeStartleTimer = 0;
        animal.wildlifeFleeTimer = 0;
        animal.wildlifePetTimer = 2.55;
        animal.wildlifePetCount = (animal.wildlifePetCount ?? 0) + 1;
        animal.extraBounce = 0.72;
        animal.wanderState = 'idle';
        animal.wanderTimer = Math.max(animal.wanderTimer ?? 0, 2.8);

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        animal.wildlifePetSourceYaw = Math.atan2(
          _petCamLocal.x - animal.group.position.x,
          _petCamLocal.z - animal.group.position.z
        );

        firstPerson.triggerPetGesture();

        const ax = animal.group.position.x;
        const ay = animal.group.position.y;
        const az = animal.group.position.z;
        spawnPetHearts(ax, ay + (animal.kind === 'fox' ? 0.56 : 0.44), az, isLow ? 7 : 12);
        spawnReindeerHappySparkles(ax, ay - 0.35, az, isLow ? 6 : 10);

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(animal, 1.5, 10.5) ?? { pan: 0, vol: 0.88 };
        const vol = Math.min(1, Math.max(0.7, sp.vol));
        _audioWorldPos.set(ax, ay + 0.45, az);
        if (animal.kind === 'fox') {
          roletaAudio.playFoxSound(sp.pan, vol, 'pet', _audioWorldPos);
          setVisualToast({ kind: 'pet', target: 'fox' }, 2.4);
        } else {
          roletaAudio.playBunnySound(sp.pan, vol, 'pet', _audioWorldPos);
          setVisualToast({ kind: 'pet', target: 'bunny' }, 2.4);
        }
        return true;
      };

      const findAimedPickupStation = (
        aimNdcX = 0,
        aimNdcY = 0
      ): { station: VillagePickupStation; distance: number } | null => {
        camera.getWorldPosition(_carrotCamLocal);
        dioramaGroup.worldToLocal(_carrotCamLocal);
        camera.getWorldDirection(_carrotCamDir);
        _pointer.set(aimNdcX, aimNdcY);
        _raycaster.setFromCamera(_pointer, camera);

        const heldNow = firstPerson.getHeldItem();
        let best: { station: VillagePickupStation; distance: number } | null = null;

        for (let i = 0; i < pickupStations.length; i++) {
          const entry = pickupStations[i];
          if (!entry.station.group.visible) continue;
          if (entry.station.item === heldNow) continue;
          const dx = entry.worldX - _carrotCamLocal.x;
          const dz = entry.worldZ - _carrotCamLocal.z;
          const distSq = dx * dx + dz * dz;
          if (distSq > 5.4 * 5.4) continue;

          const stationHits = _raycaster.intersectObjects(entry.station.pickTargets, true);
          let hitDist = Infinity;
          if (stationHits.length > 0 && stationHits[0].distance <= 4.6) {
            hitDist = stationHits[0].distance;
          } else if (distSq <= 2.9 * 2.9) {
            const dist = Math.max(0.01, Math.sqrt(distSq));
            const dot = (dx * _carrotCamDir.x + dz * _carrotCamDir.z) / dist;
            if (dot > 0.78) hitDist = dist;
          }

          if (hitDist < (best?.distance ?? Infinity)) {
            best = { station: entry.station, distance: hitDist };
          }
        }
        return best;
      };

      const selectPlayerHeldItem = (item: FirstPersonHandItem, playSound = true, withGesture = true) => {
        firstPerson.setHeldItem(item, withGesture);
        const slotIdx = Math.max(
          0,
          FESTIVE_HAND_ITEMS.findIndex((entry) => entry.id === item)
        );
        if (playSound) {
          roletaAudio.unlock();
          roletaAudio.playItemSelect(slotIdx);
        }
      };

      const feedTreatToWildlife = (animal: AnimatedActor, item: FirstPersonHandItem): boolean => {
        if (animal.kind !== 'fox' && animal.kind !== 'bunny') return false;

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        animal.wildlifePetSourceYaw = Math.atan2(
          _petCamLocal.x - animal.group.position.x,
          _petCamLocal.z - animal.group.position.z
        );
        animal.wildlifeStartleTimer = 0;
        animal.wildlifeFleeTimer = 0;
        animal.wanderState = 'idle';
        animal.wanderTimer = Math.max(animal.wanderTimer ?? 0, 2.4);

        const ax = animal.group.position.x;
        const ay = animal.group.position.y;
        const az = animal.group.position.z;
        const sp = computeSpatialActorAudio(animal, 1.5, 10.5) ?? { pan: 0, vol: 0.88 };
        const vol = Math.min(1, Math.max(0.7, sp.vol));
        _audioWorldPos.set(ax, ay + 0.45, az);
        roletaAudio.unlock();

        if (animal.kind === 'bunny') {
          const loved = item === 'carrot' || item === 'apple';
          if (loved) {
            firstPerson.consumeHeldItem('give');
            animal.treatEatTimer = 1.85;
            animal.treatHappyTimer = 3.0;
            animal.wildlifePetCount = (animal.wildlifePetCount ?? 0) + 1;
            animal.extraBounce = 0.85;
            spawnPetHearts(ax, ay + 0.46, az, isLow ? 7 : 12);
            spawnReindeerHappySparkles(ax, ay + 0.1, az, isLow ? 7 : 12);
            roletaAudio.playTreatMunch(sp.pan, vol, true, _audioWorldPos);
            roletaAudio.playBunnySound(sp.pan, vol, 'pet', _audioWorldPos);
            setVisualToast({ kind: 'loved', target: 'bunny', item: item as VillagePickupItem }, 2.8);
          } else {
            firstPerson.triggerItemGesture('give');
            roletaAudio.playBunnySound(sp.pan, vol, 'sniff', _audioWorldPos);
            setVisualToast(
              { kind: 'rejected', target: 'bunny', preferred: ACTOR_PREFERRED_ITEMS.bunny },
              2.8
            );
          }
          return true;
        }

        // Fox
        const loved = item === 'fish' || item === 'cookie' || item === 'apple';
        if (loved) {
          firstPerson.consumeHeldItem('give');
          animal.treatEatTimer = 1.85;
          animal.treatHappyTimer = 3.0;
          animal.wildlifePetCount = (animal.wildlifePetCount ?? 0) + 1;
          animal.extraBounce = 0.85;
          spawnPetHearts(ax, ay + 0.58, az, isLow ? 7 : 12);
          spawnReindeerHappySparkles(ax, ay + 0.15, az, isLow ? 7 : 12);
          roletaAudio.playTreatMunch(sp.pan, vol, item === 'apple' || item === 'cookie', _audioWorldPos);
          roletaAudio.playFoxSound(sp.pan, vol, 'pet', _audioWorldPos);
          setVisualToast({ kind: 'loved', target: 'fox', item: item as VillagePickupItem }, 2.8);
        } else {
          firstPerson.triggerItemGesture('give');
          roletaAudio.playFoxSound(sp.pan, vol, 'chirp', _audioWorldPos);
          setVisualToast(
            { kind: 'rejected', target: 'fox', preferred: ACTOR_PREFERRED_ITEMS.fox },
            2.8
          );
        }
        return true;
      };

      const offerTreatToOwl = (owl: AnimatedActor, item: FirstPersonHandItem): boolean => {
        if (owl.kind !== 'owl') return false;
        owl.owlAlertTimer = 2.6;
        owl.extraBounce = 0.95;

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        const dx = _petCamLocal.x - owl.group.position.x;
        const dz = _petCamLocal.z - owl.group.position.z;
        const desiredWorldYaw = Math.atan2(dx, dz);
        let relYaw = desiredWorldYaw - (owl.baseRotY ?? owl.group.rotation.y);
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        owl.owlTargetHeadYaw = THREE.MathUtils.clamp(relYaw, -1.6, 1.6);
        owl.owlTargetHeadPitch = -0.14;
        owl.owlTargetHeadRoll = 0.16;
        owl.owlIdleBehavior = 'tilt';
        owl.owlIdleTimer = 2.8;
        owl.owlIdleDuration = 2.8;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(owl, 2.0, 12.0) ?? { pan: 0, vol: 0.9 };
        _audioWorldPos.set(owl.group.position.x, owl.group.position.y + 0.5, owl.group.position.z);
        const loved = item === 'fish' || item === 'apple';
        if (loved) {
          firstPerson.consumeHeldItem('give');
          roletaAudio.playTreatMunch(sp.pan, sp.vol, item === 'apple', _audioWorldPos);
          roletaAudio.playOwlSound(sp.pan, sp.vol, 'hoot', _audioWorldPos);
          roletaAudio.playMagicalSparkle(sp.pan, sp.vol * 0.75, _audioWorldPos);
          spawnPetHearts(owl.group.position.x, owl.group.position.y + 0.72, owl.group.position.z, isLow ? 6 : 10);
          spawnReindeerHappySparkles(
            owl.group.position.x,
            owl.group.position.y + 0.65,
            owl.group.position.z,
            isLow ? 8 : 14
          );
          setVisualToast({ kind: 'loved', target: 'owl', item: item as VillagePickupItem }, 2.8);
        } else {
          firstPerson.triggerItemGesture('give');
          roletaAudio.playOwlSound(sp.pan, sp.vol * 0.82, 'flap', _audioWorldPos);
          setVisualToast(
            { kind: 'rejected', target: 'owl', preferred: ACTOR_PREFERRED_ITEMS.owl },
            2.8
          );
        }
        return true;
      };

      const giftItemToElf = (elf: AnimatedActor, item: FirstPersonHandItem): boolean => {
        if (elf.kind !== 'elf') return false;
        elf.wanderState = 'idle';
        elf.wanderTimer = Math.max(elf.wanderTimer ?? 0, 5.2);
        elf.extraBounce = 1.0;
        elf.cheerWeight = 1.0;
        elf.elfCheerStyle =
          elf.phase % 2 === 0 ? 'spinJump' : elf.phase % 3 === 0 ? 'doubleCheer' : 'danceTwist';

        camera.getWorldPosition(_petCamLocal);
        dioramaGroup.worldToLocal(_petCamLocal);
        const dx = _petCamLocal.x - elf.group.position.x;
        const dz = _petCamLocal.z - elf.group.position.z;
        elf.baseRotY = Math.atan2(dx, dz);
        elf.group.rotation.y = elf.baseRotY;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(elf, 1.8, 9.5) ?? { pan: 0, vol: 0.92 };
        const pitchMul = 0.96 + ((Math.abs(elf.phase) * 1.45) % 1) * 0.28;
        _audioWorldPos.set(elf.group.position.x, elf.group.position.y + 0.85, elf.group.position.z);
        roletaAudio.playElfMurmur(sp.pan, sp.vol, pitchMul, 'chuckle', _audioWorldPos);

        const loved =
          item === 'cookie' || item === 'candycane' || item === 'gift' || item === 'apple';
        const giftCount = (elf.elfGiftsReceived ?? 0) + (loved ? 1 : 0);
        elf.elfGiftsReceived = giftCount;

        if (loved) {
          firstPerson.consumeHeldItem('give');
          roletaAudio.playMagicalSparkle(sp.pan, sp.vol * 0.9, _audioWorldPos);
          spawnPetHearts(elf.group.position.x, elf.group.position.y + 1.15, elf.group.position.z, isLow ? 6 : 10);
          spawnReindeerHappySparkles(
            elf.group.position.x,
            elf.group.position.y + 0.95,
            elf.group.position.z,
            isLow ? 10 : 18
          );
          setVisualToast({ kind: 'loved', target: 'elf', item: item as VillagePickupItem }, 2.8);
        } else {
          firstPerson.triggerItemGesture('give');
          setVisualToast(
            { kind: 'rejected', target: 'elf', preferred: ACTOR_PREFERRED_ITEMS.elf },
            2.8
          );
        }
        return true;
      };

      const offerTreatToSnowman = (snowman: AnimatedActor, item: FirstPersonHandItem): boolean => {
        if (snowman.kind !== 'snowman') return false;
        snowman.extraBounce = 0.95;

        roletaAudio.unlock();
        const sp = computeSpatialActorAudio(snowman, 1.8, 10.5) ?? { pan: 0, vol: 0.92 };
        _audioWorldPos.set(snowman.group.position.x, snowman.group.position.y + 1.25, snowman.group.position.z);
        roletaAudio.playElfMurmur(sp.pan, sp.vol * 0.88, 0.72, 'chuckle', _audioWorldPos);
        roletaAudio.playMagicalSparkle(sp.pan, sp.vol * 0.82, _audioWorldPos);

        spawnReindeerHappySparkles(
          snowman.group.position.x,
          snowman.group.position.y + 1.55 * snowman.group.scale.y,
          snowman.group.position.z,
          isLow ? 8 : 14
        );

        const accepted = item === 'carrot';
        if (accepted) {
          firstPerson.consumeHeldItem('give');
          setVisualToast({ kind: 'loved', target: 'snowman', item: 'carrot' }, 2.8);
        } else {
          firstPerson.triggerItemGesture('give');
          setVisualToast(
            { kind: 'rejected', target: 'snowman', preferred: ACTOR_PREFERRED_ITEMS.snowman },
            2.8
          );
        }
        return true;
      };

      const feedCarrotToReindeer = (targetDeer: AnimatedActor): boolean => {
        const held = firstPerson.getHeldItem();
        if (held === 'snowball') return false;
        const loved = held === 'carrot' || held === 'apple' || held === 'candycane';

        if (!loved) {
          firstPerson.triggerItemGesture('feed');
          roletaAudio.unlock();
          const pitchMul = 0.86 + ((Math.abs(targetDeer.phase) * 1.19) % 1) * 0.28;
          const sp = computeSpatialActorAudio(targetDeer, 1.8, 13.0) ?? { pan: 0, vol: 0.75 };
          _audioWorldPos.set(targetDeer.group.position.x, targetDeer.group.position.y + 0.8, targetDeer.group.position.z);
          roletaAudio.playReindeerSound(sp.pan, Math.min(0.85, sp.vol), 'snort', pitchMul, 0.8, true, _audioWorldPos);
          setVisualToast(
            { kind: 'rejected', target: 'reindeer', preferred: ACTOR_PREFERRED_ITEMS.reindeer },
            2.9
          );
          return true;
        }

        firstPerson.consumeHeldItem('feed');

        const nextFed = (targetDeer.deerCarrotsFed ?? 0) + 1;
        targetDeer.deerCarrotsFed = nextFed;
        targetDeer.deerEatTimer = 1.65;
        targetDeer.deerHappyTimer = 3.2;
        targetDeer.extraBounce = 0.85;
        targetDeer.deerJingleCooldown = 0.7;

        const fwdX = Math.sin(targetDeer.group.rotation.y);
        const fwdZ = Math.cos(targetDeer.group.rotation.y);
        spawnReindeerHappySparkles(
          targetDeer.group.position.x + fwdX * 0.52,
          targetDeer.group.position.y + 0.35,
          targetDeer.group.position.z + fwdZ * 0.52,
          isLow ? 10 : 18
        );

        roletaAudio.unlock();
        const pitchMul = 0.86 + ((Math.abs(targetDeer.phase) * 1.19) % 1) * 0.28;
        const sp = computeSpatialActorAudio(targetDeer, 1.8, 13.0) ?? { pan: 0, vol: 0.85 };
        _audioWorldPos.set(targetDeer.group.position.x, targetDeer.group.position.y + 0.8, targetDeer.group.position.z);
        roletaAudio.playReindeerSound(
          sp.pan,
          Math.min(1, Math.max(0.65, sp.vol)),
          'happyFeed',
          pitchMul,
          1.0,
          true,
          _audioWorldPos
        );

        const trustStars = Math.min(3, nextFed);
        setVisualToast(
          {
            kind: 'loved',
            target: 'reindeer',
            item: held as VillagePickupItem,
            trustLevel: trustStars,
          },
          3.2
        );
        return true;
      };

      const pickFromStation = (station: VillagePickupStation): boolean => {
        if (firstPerson.getHeldItem() === station.item) return false;
        selectPlayerHeldItem(station.item, false, false);
        firstPerson.triggerItemGesture('pick');
        station.triggerPick();
        roletaAudio.unlock();
        if (station.item === 'carrot' || station.item === 'apple') {
          roletaAudio.playCarrotPickup();
        } else {
          const slotIdx = Math.max(
            1,
            FESTIVE_HAND_ITEMS.findIndex((entry) => entry.id === station.item)
          );
          roletaAudio.playItemSelect(slotIdx);
          roletaAudio.playCarrotPickup();
        }
        setVisualToast(
          { kind: 'pickup', item: station.item, targets: ITEM_LOVED_BY[station.item] },
          3.0
        );
        return true;
      };

      const tryToggleMountReindeer = (aimNdcX = 0, aimNdcY = 0): boolean => {
        if (!firstPerson.isActive() || uiBlockedRef.current || domeTransition.active) {
          return false;
        }
        if (firstPerson.isMounted()) {
          const prevMounted = firstPerson.getMountedReindeer();
          if (firstPerson.dismountReindeer()) {
            roletaAudio.unlock();
            const pitchMul = prevMounted
              ? 0.86 + ((Math.abs(prevMounted.phase) * 1.19) % 1) * 0.28
              : 1.04;
            roletaAudio.playReindeerSound(0, 0.42, 'snort', pitchMul, 0.65, true);
            roletaAudio.playReindeerSound(0, 0.44, 'jingle', pitchMul, 0.8, true);
            return true;
          }
          return false;
        }

        const { deer: aimedDeer } = findAimedReindeer(aimNdcX, aimNdcY, 4.5);
        if (!aimedDeer) return false;

        if (firstPerson.mountReindeer(aimedDeer)) {
          roletaAudio.unlock();
          const pitchMul = 0.86 + ((Math.abs(aimedDeer.phase) * 1.19) % 1) * 0.28;
          roletaAudio.playReindeerSound(0, 0.68, 'call', pitchMul, 1, true);
          roletaAudio.playReindeerSound(0, 0.72, 'jingle', pitchMul, 1, true);
          aimedDeer.deerJingleCooldown = 0.45;
          return true;
        }
        return false;
      };

      const setTelescopeZoomLevel = (nextZoom: number, playAudio = true) => {
        const clamped = THREE.MathUtils.clamp(nextZoom, TELESCOPE_MIN_ZOOM, TELESCOPE_MAX_ZOOM);
        if (Math.abs(clamped - teleTargetZoom) < 0.01) return;
        teleZoomDir = clamped >= teleTargetZoom ? 1 : -1;
        teleTargetZoom = clamped;
        teleZoomPulse = Math.min(1, teleZoomPulse + 0.85);
        if (playAudio && teleActive) {
          const norm = (clamped - TELESCOPE_MIN_ZOOM) / (TELESCOPE_MAX_ZOOM - TELESCOPE_MIN_ZOOM);
          roletaAudio.playTelescopeZoom(teleZoomDir > 0, norm);
        }
      };

      const enterTelescope = (): boolean => {
        if (!firstPerson.isActive() || teleActive || uiBlockedRef.current || domeTransition.active) {
          return false;
        }
        if (firstPerson.isMounted()) {
          firstPerson.dismountReindeer();
        }
        dismissElfTip();
        teleActive = true;
        teleZoom = TELESCOPE_DEFAULT_ZOOM;
        teleTargetZoom = TELESCOPE_DEFAULT_ZOOM;
        teleTouchPoints.clear();
        telePinchStartDist = 0;
        telePinchStartZoom = TELESCOPE_DEFAULT_ZOOM;
        teleLastPinchAudioZoom = TELESCOPE_DEFAULT_ZOOM;
        teleZoomPulse = 0.72;
        teleZoomDir = 1;
        teleSavedPos.copy(camera.position);
        teleSavedQuat.copy(camera.quaternion);
        teleTargetRelYaw = 0.025;
        teleTargetRelPitch = -0.015;
        teleRelYaw = 0.025;
        teleRelPitch = -0.015;
        telescope.setAimAngles(teleBaseYaw + teleRelYaw, teleBasePitch + teleRelPitch);
        firstPerson.setTelescopeOverride(true);
        littlePrincePlanet.resetDialogue();
        roletaAudio.unlock();
        roletaAudio.playTelescopeZoom(true, 0.45);
        return true;
      };

      const exitTelescope = (immediate = false) => {
        if (!teleActive && teleBlend <= 0.002 && !immediate) return;
        teleActive = false;
        teleDragging = false;
        teleTouchPoints.clear();
        telePinchStartDist = 0;
        teleStickX = 0;
        teleStickY = 0;
        teleZoomPulse = 0;
        telescopeZoomFx.update(0, 0, 1, 0);
        teleKeysDown.clear();
        snowGlobe.setTelescopeHidden(false);
        telescope.opticalTubeGroup.visible = true;
        if (immediate) {
          teleBlend = 0;
          teleZoom = TELESCOPE_DEFAULT_ZOOM;
          teleTargetZoom = TELESCOPE_DEFAULT_ZOOM;
          camera.fov = baseCameraFov;
          camera.updateProjectionMatrix();
          firstPerson.setTelescopeOverride(false);
        }
      };

      const applyTelescopeLookDelta = (dx: number, dy: number) => {
        const zoomPanScale = 8.0 / Math.max(4.0, teleZoom);
        const sens = lookSensitivityRef.current * zoomPanScale;
        teleTargetRelYaw = THREE.MathUtils.clamp(
          teleTargetRelYaw - dx * 0.00044 * sens,
          -TELESCOPE_MAX_YAW_OFFSET,
          TELESCOPE_MAX_YAW_OFFSET
        );
        teleTargetRelPitch = THREE.MathUtils.clamp(
          teleTargetRelPitch - dy * 0.00044 * sens,
          -TELESCOPE_MAX_PITCH_OFFSET,
          TELESCOPE_MAX_PITCH_OFFSET
        );
      };

      const tryInteractCarrotOrReindeer = (aimNdcX = 0, aimNdcY = 0): boolean => {
        if (!firstPerson.isActive() || uiBlockedRef.current || domeTransition.active) {
          return false;
        }
        if (teleActive) {
          exitTelescope(false);
          roletaAudio.playUiClick();
          return true;
        }
        if (firstPerson.isMounted()) {
          return tryToggleMountReindeer(aimNdcX, aimNdcY);
        }

        if (firstPerson.isWarmingAtFire()) {
          roletaAudio.unlock();
          firstPerson.stopWarmingAtFire(true);
          setVisualToast({ kind: 'warm', done: true }, 1.8);
          return true;
        }

        const isSeatedNow = firstPerson.isSitting();
        const isFiresideSeat = firstPerson.isSittingFireside();

        const { deer: aimedDeer, distance: aimedDeerDist } = findAimedReindeer(aimNdcX, aimNdcY, 4.5);
        const { animal: aimedPet, distance: aimedPetDist } = findAimedPettableAnimal(aimNdcX, aimNdcY, 3.7);
        const { elf: aimedElf, distance: aimedElfDist } = findAimedElf(aimNdcX, aimNdcY, 4.2);
        const { owl: aimedOwl, distance: aimedOwlDist } = findAimedOwl(aimNdcX, aimNdcY, 6.2);
        const { snowman: aimedSnowman, distance: aimedSnowmanDist } = findAimedSnowman(aimNdcX, aimNdcY, 4.6);
        const { hit: aimedTeleHit, distance: aimedTeleDist } = findAimedTelescope(aimNdcX, aimNdcY, 4.6);
        const aimedStation = findAimedPickupStation(aimNdcX, aimNdcY);
        const stationHitDist = aimedStation ? aimedStation.distance : Infinity;
        const { hit: aimedFireHit, distance: aimedFireDist } =
          !isSeatedNow || isFiresideSeat
            ? findAimedCampfire(aimNdcX, aimNdcY, 4.6)
            : { hit: false, distance: Infinity };
        const { seat: aimedBench, distance: aimedBenchDist } = !isSeatedNow
          ? findAimedBench(aimNdcX, aimNdcY, 4.2)
          : { seat: null, distance: Infinity };

        if (isSeatedNow) {
          if (isFiresideSeat && aimedFireHit && aimedFireDist <= Math.min(aimedElfDist, aimedPetDist)) {
            roletaAudio.unlock();
            if (firstPerson.startWarmingAtFire(fireWorldCenter)) {
              setVisualToast({ kind: 'warm', done: false }, 2.4);
              return true;
            }
          }
          roletaAudio.unlock();
          firstPerson.standUp(true);
          return true;
        }

        // Player must be aiming directly at an interactable element
        const minDist = Math.min(
          aimedDeerDist,
          aimedPetDist,
          aimedElfDist,
          aimedOwlDist,
          aimedSnowmanDist,
          aimedTeleDist,
          stationHitDist,
          aimedFireDist,
          aimedBenchDist
        );
        if (!isFinite(minDist)) {
          return false;
        }

        // 0. Aimed Telescope -> Enter optical telescope view
        if (aimedTeleHit && aimedTeleDist === minDist) {
          return enterTelescope();
        }

        const heldItem = firstPerson.getHeldItem();

        // 1. Aimed Elf -> Give treat/gift if holding one, otherwise show gameplay tip
        if (aimedElf && aimedElfDist === minDist) {
          if (heldItem !== 'snowball') {
            return giftItemToElf(aimedElf, heldItem);
          }
          return triggerElfGameplayTip(aimedElf);
        }

        // 2. Aimed Owl -> Offer treat if holding one, otherwise show Christmas trivia
        if (aimedOwl && aimedOwlDist === minDist) {
          if (heldItem !== 'snowball') {
            return offerTreatToOwl(aimedOwl, heldItem);
          }
          return triggerOwlTrivia(aimedOwl);
        }

        // 3. Aimed Snowman -> Offer treat reaction if holding one, otherwise tell Christmas joke
        if (aimedSnowman && aimedSnowmanDist === minDist) {
          if (heldItem !== 'snowball') {
            return offerTreatToSnowman(aimedSnowman, heldItem);
          }
          return triggerSnowmanJoke(aimedSnowman);
        }

        // 4. Aimed Fox or Bunny -> Feed if holding a treat/gift, otherwise pet
        if (aimedPet && aimedPetDist === minDist) {
          if (heldItem !== 'snowball') {
            return feedTreatToWildlife(aimedPet, heldItem);
          }
          return petWildlifeAnimal(aimedPet);
        }

        // 5. Aimed Village Pickup Station -> Pick or swap item
        if (aimedStation && stationHitDist === minDist) {
          return pickFromStation(aimedStation.station);
        }

        // 6. Aimed Reindeer -> Feed if holding a treat/gift, or mount if holding snowball
        if (aimedDeer && aimedDeerDist === minDist) {
          if (heldItem !== 'snowball') {
            return feedCarrotToReindeer(aimedDeer);
          }
          return tryToggleMountReindeer(aimNdcX, aimNdcY);
        }

        // 7. Aimed Campfire -> Warm both hands over the hearth embers
        if (aimedFireHit && aimedFireDist === minDist) {
          roletaAudio.unlock();
          if (firstPerson.startWarmingAtFire(fireWorldCenter)) {
            setVisualToast({ kind: 'warm', done: false }, 2.4);
            return true;
          }
        }

        // 8. Aimed Bench or Campfire Log Stool -> Sit down comfortably
        if (aimedBench && aimedBenchDist === minDist) {
          roletaAudio.unlock();
          if (firstPerson.sitOnSeat(aimedBench)) {
            return true;
          }
        }

        if (aimedStation) {
          return pickFromStation(aimedStation.station);
        }

        return false;
      };

      const onPointerDown = (e: PointerEvent) => {
        roletaAudio.unlock();
        if (uiBlockedRef.current || domeTransition.active) return;
        if (isScreenRevealOpen()) {
          if (firstPerson.isActive()) {
            if (e.button === 0 && e.pointerType !== 'touch') {
              const isLocked = document.pointerLockElement === renderer.domElement;
              if (!isLocked) {
                try {
                  const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                    | Promise<void>
                    | undefined;
                  if (lockPromise && typeof lockPromise.catch === 'function') {
                    lockPromise.catch(() => {});
                  }
                } catch {
                  // Ignore pointer lock rejection in sandboxed iframes
                }
              }
              revealPointerDown = { x: e.clientX, y: e.clientY };
              return;
            }
            isDraggingLook = true;
            lastDragPos = { x: e.clientX, y: e.clientY };
            if (e.pointerType === 'touch') {
              revealPointerDown = { x: e.clientX, y: e.clientY };
            }
            return;
          }
          revealPointerDown = { x: e.clientX, y: e.clientY };
          return;
        }

        if (firstPerson.isActive()) {
          renderer.domElement.focus?.();

          if (teleActive) {
            if (e.pointerType !== 'touch') {
              const isLocked = document.pointerLockElement === renderer.domElement;
              if (e.button === 2) {
                exitTelescope(false);
                roletaAudio.playUiClick();
                return;
              }
              if (e.button === 0) {
                teleDragging = true;
                teleLastDrag = { x: e.clientX, y: e.clientY };
                if (!isLocked) {
                  try {
                    const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                      | Promise<void>
                      | undefined;
                    if (lockPromise && typeof lockPromise.catch === 'function') {
                      lockPromise.catch(() => {});
                    }
                  } catch {
                    // Ignore pointer lock rejection in sandboxed iframes
                  }
                }
              }
              return;
            }
            teleTouchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (teleTouchPoints.size >= 2) {
              teleDragging = false;
              lookPointerId = null;
              const pts = Array.from(teleTouchPoints.values());
              telePinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
              telePinchStartZoom = teleTargetZoom;
              teleLastPinchAudioZoom = teleTargetZoom;
            } else if (lookPointerId === null) {
              lookPointerId = e.pointerId;
              teleDragging = true;
              teleLastDrag = { x: e.clientX, y: e.clientY };
            }
            return;
          }

          // Mouse on Desktop: right-click picks/feeds carrots or mounts/dismounts nearby reindeer; left-click locks or throws snowball
          if (e.pointerType !== 'touch') {
            const isLocked = document.pointerLockElement === renderer.domElement;
            if (e.button === 2) {
              const rect = renderer.domElement.getBoundingClientRect();
              const ndcX =
                isLocked || rect.width <= 0 ? 0 : ((e.clientX - rect.left) / rect.width) * 2 - 1;
              const ndcY =
                isLocked || rect.height <= 0 ? 0 : -((e.clientY - rect.top) / rect.height) * 2 + 1;
              const interacted = tryInteractCarrotOrReindeer(ndcX, ndcY);
              if (interacted && !isLocked) {
                try {
                  const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                    | Promise<void>
                    | undefined;
                  if (lockPromise && typeof lockPromise.catch === 'function') {
                    lockPromise.catch(() => {});
                  }
                } catch {
                  // Ignore pointer lock rejection in sandboxed iframes
                }
              }
              return;
            }

            if (!isLocked) {
              // FIRST CLICK: request pointer lock and take control (no throw)
              try {
                const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                  | Promise<void>
                  | undefined;
                if (lockPromise && typeof lockPromise.catch === 'function') {
                  lockPromise.catch(() => {});
                }
              } catch {
                // Ignore pointer lock rejection in sandboxed iframes
              }
              return;
            }

            // Pointer IS locked: left click fires a snowball!
            if (e.button === 0) {
              firstPerson.triggerThrow(0, 0);
            }
            return;
          }

          // Touch on Mobile: drag to look around
          if (lookPointerId === null) {
            lookPointerId = e.pointerId;
            isDraggingLook = true;
            lastDragPos = { x: e.clientX, y: e.clientY };
          }
          return;
        }

        isPointerDown = true;
        pointerDown = { x: e.clientX, y: e.clientY };

        if (cameraModeRef.current === 'outside' && (e.button === 2 || e.shiftKey)) {
          isDragShaking = true;
          dragShakeLastPos = { x: e.clientX, y: e.clientY };
          controls.enabled = false;
        }
      };

      const makeCustomCursor = (strokeHex: string, innerSvg: string) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13.5" fill="#090d16" fill-opacity="0.78" stroke="${strokeHex}" stroke-width="2" stroke-dasharray="4 2"/>${innerSvg}</svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 16 16, pointer`;
      };
      const OWL_HOVER_CURSOR = makeCustomCursor(
        '#fbbf24',
        '<path d="M10 11.5h12a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-4.5L14 23.5v-3H10a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" fill="#fef3c7" stroke="#090d16" stroke-width="1.3"/><circle cx="13" cy="16" r="1.2" fill="#d97706"/><circle cx="16" cy="16" r="1.2" fill="#d97706"/><circle cx="19" cy="16" r="1.2" fill="#d97706"/>'
      );
      const SNOWMAN_HOVER_CURSOR = makeCustomCursor(
        '#67e8f9',
        '<path d="M10 11.5h12a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-4.5L14 23.5v-3H10a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" fill="#ecfeff" stroke="#090d16" stroke-width="1.3"/><circle cx="13" cy="16" r="1.2" fill="#0891b2"/><circle cx="16" cy="16" r="1.2" fill="#0891b2"/><circle cx="19" cy="16" r="1.2" fill="#0891b2"/>'
      );
      const ELF_HOVER_CURSOR = makeCustomCursor(
        '#38bdf8',
        '<path d="M10 11.5h12a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-4.5L14 23.5v-3H10a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" fill="#e0f2fe" stroke="#090d16" stroke-width="1.3"/><circle cx="13" cy="16" r="1.2" fill="#0284c7"/><circle cx="16" cy="16" r="1.2" fill="#0284c7"/><circle cx="19" cy="16" r="1.2" fill="#0284c7"/>'
      );
      const CARROT_HAND_CURSOR = makeCustomCursor(
        '#f97316',
        '<path d="M18 9l3 3-8 8c-1.5 1.5-3.5.5-2.5-1.5L18 9z" fill="#fb923c" stroke="#090d16" stroke-width="1.2"/><path d="M19 8l3-1M21 10l2-1" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/><path d="M9.5 19c1.5-1.8 3.8-1.5 4.8.2.8 1.4-.2 3.3-2 3.8l-3.3.5.5-4.5z" fill="#fde68a" stroke="#090d16" stroke-width="1.2"/>'
      );
      const REINDEER_CARROT_CURSOR = makeCustomCursor(
        '#fb923c',
        '<path d="M11 10l-1.5-3M11 10l2-2M17 10l1.5-3M17 10l-2-2" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="14" cy="16" rx="4.5" ry="4" fill="#d97706" stroke="#090d16" stroke-width="1.2"/><path d="M19 16l5-2-3 5-2-3z" fill="#fb923c" stroke="#090d16" stroke-width="1.1"/><path d="M23 13.5l2-1" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round"/>'
      );
      const REINDEER_MOUNT_CURSOR = makeCustomCursor(
        '#10b981',
        '<path d="M12 10l-2-3.5M12 10l2-2M20 10l2-3.5M20 10l-2-2" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="16" cy="15.5" rx="4.8" ry="4" fill="#d97706" stroke="#090d16" stroke-width="1.2"/><path d="M13 22l3-2.8 3 2.8" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
      );
      const PET_HAND_CURSOR = makeCustomCursor(
        '#ec4899',
        '<path d="M16 22.5s-5.2-3.3-5.2-6.8a3 3 0 0 1 5.2-2 3 3 0 0 1 5.2 2c0 3.5-5.2 6.8-5.2 6.8z" fill="#f43f5e" stroke="#090d16" stroke-width="1.3"/>'
      );
      const TELESCOPE_HOVER_CURSOR = makeCustomCursor(
        '#38bdf8',
        '<rect x="8.5" y="13.5" width="12.5" height="4.8" rx="1.4" transform="rotate(-24 15 16)" fill="#fde047" stroke="#090d16" stroke-width="1.2"/><circle cx="22.5" cy="11.8" r="2.2" fill="#38bdf8" stroke="#090d16" stroke-width="1.1"/><path d="M13.5 18.2l-2.5 5M15.5 18.2l2.5 5" stroke="#e2e8f0" stroke-width="1.5" stroke-linecap="round"/>'
      );
      const FIRE_HOVER_CURSOR = makeCustomCursor(
        '#f97316',
        '<path d="M16 8.5c2.2 2.8 4.4 5 4.4 8.1a4.4 4.4 0 0 1-8.8 0c0-2 1-3.6 2.1-5 .3 1.4 1.1 2.2 1.8 2.4-.2-2 .1-3.8.5-5.5z" fill="#fb923c" stroke="#090d16" stroke-width="1.2"/><path d="M16 14.2c1.2 1.4 2 2.4 2 3.8a2 2 0 0 1-4 0c0-1.1.7-2.2 2-3.8z" fill="#fde047"/><path d="M11 22.8l10-1.6M11 21.2l10 1.6" stroke="#92400e" stroke-width="1.7" stroke-linecap="round"/>'
      );
      const BENCH_HOVER_CURSOR = makeCustomCursor(
        '#fbbf24',
        '<path d="M9.5 14h13v3.2h-13zM8.5 18.2h15v2.2h-15z" fill="#d97706" stroke="#090d16" stroke-width="1.1" stroke-linejoin="round"/><path d="M10.5 20.4v3.4M21.5 20.4v3.4M10.5 11.8v2.2M21.5 11.8v2.2" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round"/>'
      );

      const onPointerMove = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        }
        if (uiBlockedRef.current || domeTransition.active) {
          renderer.domElement.style.cursor = domeTransition.active ? 'default' : '';
          isDraggingLook = false;
          teleDragging = false;
          teleTouchPoints.clear();
          telePinchStartDist = 0;
          isDragShaking = false;
          setUnlockedHoverTarget('', () => null);
          return;
        }

        if (firstPerson.isActive()) {
          const isLocked = document.pointerLockElement === renderer.domElement;
          const sens = lookSensitivityRef.current;
          if (teleActive) {
            if (e.pointerType === 'touch') {
              if (teleTouchPoints.has(e.pointerId)) {
                teleTouchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
              }
              if (teleTouchPoints.size >= 2) {
                const pts = Array.from(teleTouchPoints.values());
                const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                if (telePinchStartDist > 12 && dist > 1) {
                  const nextZoom = telePinchStartZoom * (dist / telePinchStartDist);
                  const playAudio = Math.abs(nextZoom - teleLastPinchAudioZoom) >= 1.25;
                  setTelescopeZoomLevel(nextZoom, playAudio);
                  if (playAudio) {
                    teleLastPinchAudioZoom = teleTargetZoom;
                  }
                }
                setUnlockedHoverTarget('', () => null);
                return;
              }
            }
            if (isLocked) {
              applyTelescopeLookDelta(e.movementX, e.movementY);
              renderer.domElement.style.cursor = 'crosshair';
            } else if (
              teleDragging &&
              (e.pointerType !== 'touch' || lookPointerId === null || e.pointerId === lookPointerId)
            ) {
              const dx = e.clientX - teleLastDrag.x;
              const dy = e.clientY - teleLastDrag.y;
              teleLastDrag = { x: e.clientX, y: e.clientY };
              applyTelescopeLookDelta(dx * 1.81, dy * 1.81);
              renderer.domElement.style.cursor = 'grabbing';
            } else {
              renderer.domElement.style.cursor = 'grab';
            }
            setUnlockedHoverTarget('', () => null);
            return;
          }
          if (isLocked) {
            firstPerson.applyLookDelta(e.movementX * sens, e.movementY * sens);
            renderer.domElement.style.cursor = isScreenRevealOpen() ? 'pointer' : 'crosshair';
            setUnlockedHoverTarget('', () => null);
          } else if (
            e.pointerType === 'touch' &&
            isDraggingLook &&
            (lookPointerId === null || e.pointerId === lookPointerId)
          ) {
            const dx = e.clientX - lastDragPos.x;
            const dy = e.clientY - lastDragPos.y;
            lastDragPos = { x: e.clientX, y: e.clientY };
            firstPerson.applyLookDelta(dx * 2.0625 * sens, dy * 2.0625 * sens);
            renderer.domElement.style.cursor = 'default';
            setUnlockedHoverTarget('', () => null);
          } else {
            if (isScreenRevealOpen()) {
              renderer.domElement.style.cursor = 'pointer';
              setUnlockedHoverTarget('', () => null);
            } else if (firstPerson.isMounted()) {
              renderer.domElement.style.cursor = 'pointer';
              setUnlockedHoverTarget('dismount', () => ({ kind: 'dismount' }));
            } else if (firstPerson.isWarmingAtFire()) {
              renderer.domElement.style.cursor = 'pointer';
              setUnlockedHoverTarget('campfire:active', () => ({ kind: 'campfire', active: true }));
            } else {
              const now = performance.now();
              if (now - lastHoverCheck >= 85) {
                lastHoverCheck = now;
                const isSeatedHover = firstPerson.isSitting();
                const isFiresideHover = firstPerson.isSittingFireside();
                if (isSeatedHover && !isFiresideHover) {
                  renderer.domElement.style.cursor = 'pointer';
                  setUnlockedHoverTarget('bench:sitting', () => ({ kind: 'bench', sitting: true }));
                } else {
                  const { hit: hoverFire, distance: dFire } = findAimedCampfire(
                    pointerNdcX,
                    pointerNdcY,
                    4.6
                  );
                  if (isSeatedHover) {
                    if (hoverFire) {
                      renderer.domElement.style.cursor = FIRE_HOVER_CURSOR;
                      setUnlockedHoverTarget('campfire:idle', () => ({ kind: 'campfire', active: false }));
                    } else {
                      renderer.domElement.style.cursor = 'pointer';
                      setUnlockedHoverTarget('bench:sitting', () => ({ kind: 'bench', sitting: true }));
                    }
                  } else {
                    const { owl: hoverOwl, distance: dOwl } = findAimedOwl(pointerNdcX, pointerNdcY, 6.2);
                    const { snowman: hoverSnowman, distance: dSnow } = findAimedSnowman(pointerNdcX, pointerNdcY, 4.6);
                    const { elf: hoverElf, distance: dElf } = findAimedElf(pointerNdcX, pointerNdcY, 4.2);
                    const { hit: hoverTele, distance: dTele } = findAimedTelescope(pointerNdcX, pointerNdcY, 4.6);
                    const { animal: hoverPet, distance: dPet } = findAimedPettableAnimal(pointerNdcX, pointerNdcY, 3.7);
                    const { deer: hoverDeer, distance: dDeer } = findAimedReindeer(pointerNdcX, pointerNdcY, 4.5);
                    const hoverStation = findAimedPickupStation(pointerNdcX, pointerNdcY);
                    const { seat: hoverBench, distance: dBench } = findAimedBench(pointerNdcX, pointerNdcY, 4.2);
                    const dStation = hoverStation ? hoverStation.distance : Infinity;
                    const minD = Math.min(dOwl, dSnow, dElf, dTele, dPet, dDeer, dStation, dFire, dBench);
                    const heldNow = firstPerson.getHeldItem();
                    if (!isFinite(minD)) {
                      renderer.domElement.style.cursor = 'default';
                      setUnlockedHoverTarget('', () => null);
                    } else if (hoverTele && dTele === minD) {
                      renderer.domElement.style.cursor = TELESCOPE_HOVER_CURSOR;
                      setUnlockedHoverTarget('telescope', () => ({ kind: 'telescope' }));
                    } else if (hoverOwl && dOwl === minD) {
                      renderer.domElement.style.cursor = OWL_HOVER_CURSOR;
                      if (heldNow !== 'snowball') {
                        setUnlockedHoverTarget(`give:owl:${heldNow}`, () => ({
                          kind: 'give',
                          target: 'owl',
                          item: heldNow as VillagePickupItem,
                        }));
                      } else {
                        setUnlockedHoverTarget('talk:owl', () => ({ kind: 'talk', target: 'owl' }));
                      }
                    } else if (hoverSnowman && dSnow === minD) {
                      renderer.domElement.style.cursor = SNOWMAN_HOVER_CURSOR;
                      if (heldNow !== 'snowball') {
                        setUnlockedHoverTarget(`give:snowman:${heldNow}`, () => ({
                          kind: 'give',
                          target: 'snowman',
                          item: heldNow as VillagePickupItem,
                        }));
                      } else {
                        setUnlockedHoverTarget('talk:snowman', () => ({ kind: 'talk', target: 'snowman' }));
                      }
                    } else if (hoverElf && dElf === minD) {
                      renderer.domElement.style.cursor = ELF_HOVER_CURSOR;
                      if (heldNow !== 'snowball') {
                        setUnlockedHoverTarget(`give:elf:${heldNow}`, () => ({
                          kind: 'give',
                          target: 'elf',
                          item: heldNow as VillagePickupItem,
                        }));
                      } else {
                        setUnlockedHoverTarget('talk:elf', () => ({ kind: 'talk', target: 'elf' }));
                      }
                    } else if (hoverStation && dStation === minD) {
                      const stationItem = hoverStation.station.item;
                      renderer.domElement.style.cursor = CARROT_HAND_CURSOR;
                      setUnlockedHoverTarget(`pickup:${stationItem}`, () => ({
                        kind: 'pickup',
                        item: stationItem,
                      }));
                    } else if (hoverDeer && dDeer === minD) {
                      if (heldNow !== 'snowball') {
                        renderer.domElement.style.cursor = REINDEER_CARROT_CURSOR;
                        setUnlockedHoverTarget(`give:reindeer:${heldNow}`, () => ({
                          kind: 'give',
                          target: 'reindeer',
                          item: heldNow as VillagePickupItem,
                        }));
                      } else {
                        renderer.domElement.style.cursor = REINDEER_MOUNT_CURSOR;
                        setUnlockedHoverTarget('mount', () => ({ kind: 'mount' }));
                      }
                    } else if (hoverPet && dPet === minD) {
                      const petKind: 'fox' | 'bunny' = hoverPet.kind === 'fox' ? 'fox' : 'bunny';
                      renderer.domElement.style.cursor = PET_HAND_CURSOR;
                      if (heldNow !== 'snowball') {
                        setUnlockedHoverTarget(`give:${petKind}:${heldNow}`, () => ({
                          kind: 'give',
                          target: petKind,
                          item: heldNow as VillagePickupItem,
                        }));
                      } else {
                        setUnlockedHoverTarget(`pet:${petKind}`, () => ({
                          kind: 'pet',
                          target: petKind,
                        }));
                      }
                    } else if (hoverFire && dFire === minD) {
                      renderer.domElement.style.cursor = FIRE_HOVER_CURSOR;
                      setUnlockedHoverTarget('campfire:idle', () => ({ kind: 'campfire', active: false }));
                    } else if (hoverBench && dBench === minD) {
                      renderer.domElement.style.cursor = BENCH_HOVER_CURSOR;
                      setUnlockedHoverTarget('bench:idle', () => ({ kind: 'bench', sitting: false }));
                    } else {
                      renderer.domElement.style.cursor = 'pointer';
                      setUnlockedHoverTarget('', () => null);
                    }
                  }
                }
              }
            }
          }
          return;
        }

        if (isDragShaking && cameraModeRef.current === 'outside') {
          const dx = e.clientX - dragShakeLastPos.x;
          const dy = e.clientY - dragShakeLastPos.y;
          dragShakeLastPos = { x: e.clientX, y: e.clientY };
          manualTiltZ = THREE.MathUtils.clamp(manualTiltZ - dx * 0.0024, -0.24, 0.24);
          manualTiltX = THREE.MathUtils.clamp(manualTiltX + dy * 0.0018, -0.18, 0.18);
          manualBounceY = THREE.MathUtils.clamp(manualBounceY - dy * 0.025, -1.6, 2.8);
          const speed = Math.hypot(dx, dy);
          if (speed > 2.5) {
            triggerGlobeShake(Math.min(0.45, speed * 0.012));
          }
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }

        if (isScreenRevealOpen()) {
          renderer.domElement.style.cursor = 'pointer';
          isDraggingLook = false;
          lookPointerId = null;
          return;
        }

        if (isPointerDown || e.pointerType === 'touch') return;
        const now = performance.now();
        if (now - lastHoverCheck < 110) return;
        lastHoverCheck = now;

        _pointer.set(pointerNdcX, pointerNdcY);
        _raycaster.setFromCamera(_pointer, camera);

        if (cameraModeRef.current === 'outside') {
          const wheelHits = _raycaster
            .intersectObjects(outsideWheelTargets, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (wheelHits.length > 0) {
            renderer.domElement.style.cursor = 'pointer';
            return;
          }
          const globeHits = _raycaster
            .intersectObject(snowGlobe.group, true)
            .filter((h) => isObjectChainVisible(h.object));
          renderer.domElement.style.cursor = globeHits.length > 0 ? 'pointer' : 'grab';
          return;
        }

        const hits = _raycaster
          .intersectObjects(interactiveTargets, true)
          .filter((h) => isObjectChainVisible(h.object));
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : '';
      };

      const onPointerUp = (e: PointerEvent) => {
        if (isScreenRevealOpen()) {
          isDraggingLook = false;
          lookPointerId = null;
          isPointerDown = false;
          if (!uiBlockedRef.current && revealPointerDown && (e.button === 0 || e.pointerType === 'touch')) {
            const dx = e.clientX - revealPointerDown.x;
            const dy = e.clientY - revealPointerDown.y;
            revealPointerDown = null;
            if (dx * dx + dy * dy <= 100) {
              onDismissRevealRef.current?.();
            }
          } else {
            revealPointerDown = null;
          }
          return;
        }
        if (firstPerson.isActive()) {
          if (e.pointerType === 'touch') {
            teleTouchPoints.delete(e.pointerId);
            if (teleTouchPoints.size < 2) {
              telePinchStartDist = 0;
            }
            if (teleActive && teleTouchPoints.size === 1) {
              const [remId, remPos] = Array.from(teleTouchPoints.entries())[0];
              lookPointerId = remId;
              teleDragging = true;
              teleLastDrag = { x: remPos.x, y: remPos.y };
              return;
            }
          }
          teleDragging = false;
          if (lookPointerId === null || e.pointerId === lookPointerId) {
            isDraggingLook = false;
            lookPointerId = null;
          }
          return;
        }
        if (isDragShaking) {
          isDragShaking = false;
          isPointerDown = false;
          controls.enabled = !uiBlockedRef.current;
          return;
        }
        isPointerDown = false;
        if (uiBlockedRef.current || domeTransition.active) return;
        const dx = e.clientX - pointerDown.x;
        const dy = e.clientY - pointerDown.y;
        if (dx * dx + dy * dy > 25) return;

        const rect = renderer.domElement.getBoundingClientRect();
        _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointer, camera);

        if (cameraModeRef.current === 'outside') {
          const wheelHits = _raycaster
            .intersectObjects(outsideWheelTargets, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (wheelHits.length > 0) {
            onHubClickRef.current?.();
            actionsRef.current?.spin();
            return;
          }
          const globeHits = _raycaster
            .intersectObject(snowGlobe.group, true)
            .filter((h) => isObjectChainVisible(h.object));
          if (globeHits.length > 0) {
            triggerGlobeShake(1.05);
          }
          return;
        }

        const hits = _raycaster
          .intersectObjects(interactiveTargets, true)
          .filter((h) => isObjectChainVisible(h.object));
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          if (hitObj === wheelRig.hubMesh || hitObj.parent === wheelRig.hubMesh) {
            onHubClickRef.current?.();
            actionsRef.current?.spin();
            return;
          }
          if (isScreenRevealOpen()) return;

          const hitDeer = findActorInMap(hitObj, reindeerGroupToActor);
          if (hitDeer) {
            // Clicking a reindeer makes it perk up & trot to its next scenic spot
            triggerActorSoundNow(hitDeer, true);
            if (hitDeer.wanderWaypoints && hitDeer.wanderWaypoints.length > 1) {
              hitDeer.wanderState = 'walk';
              hitDeer.wanderIndex = ((hitDeer.wanderIndex ?? 0) + 1) % hitDeer.wanderWaypoints.length;
              hitDeer.wanderTimer = 4.5;
              hitDeer.extraBounce = 1.0;
            }
            return;
          }

          const hitOwl = findActorInMap(hitObj, owlGroupToActor);
          if (hitOwl) {
            return triggerOwlTrivia(hitOwl);
          }

          const hitSnowman = findActorInMap(hitObj, snowmanGroupToActor);
          if (hitSnowman) {
            return triggerSnowmanJoke(hitSnowman);
          }

          const hitPlankIdx = sign.hitPlankFromObject(hitObj, hits[0].point);
          if (hitPlankIdx !== null) {
            roletaAudio.unlock();
            dioramaGroup.worldToLocal(_audioWorldPos.copy(hits[0].point));
            roletaAudio.playSignpostHit(hitPlankIdx === 0, _audioWorldPos);
            return;
          }

          const hitElf = findActorInMap(hitObj, elfGroupToActor);
          if (hitElf) {
            triggerElfSnowballReaction(hitElf);
          }
          actionsRef.current?.spin();
        }
      };

      const onContextMenu = (e: MouseEvent) => {
        if (firstPerson.isActive() || cameraModeRef.current === 'outside') {
          e.preventDefault();
        }
      };

      const onPointerLockChange = () => {
        const locked = document.pointerLockElement === renderer.domElement;
        onPointerLockChangeRef.current?.(locked);
      };

      const onKeyDown = (e: KeyboardEvent) => {
        roletaAudio.unlock();
        if (uiBlockedRef.current) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.code === 'Space' && firstPerson.isActive()) {
          e.preventDefault();
        }
        if (teleActive && firstPerson.isActive() && !domeTransition.active) {
          if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'KeyE') {
            e.preventDefault();
            setTelescopeZoomLevel(teleTargetZoom + 1.5);
          } else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.code === 'KeyQ') {
            e.preventDefault();
            setTelescopeZoomLevel(teleTargetZoom - 1.5);
          }
        } else if (
          firstPerson.isActive() &&
          !domeTransition.active &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.repeat &&
          e.code === 'KeyG' &&
          firstPerson.getHeldItem() !== 'snowball'
        ) {
          e.preventDefault();
          selectPlayerHeldItem('snowball', false, false);
          roletaAudio.playUiClick();
          setVisualToast({ kind: 'stowed' }, 1.6);
        } else if (
          firstPerson.isActive() &&
          !domeTransition.active &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.repeat &&
          e.code === 'KeyE'
        ) {
          const isLockedNow = document.pointerLockElement === renderer.domElement;
          const aimX = isLockedNow ? 0 : pointerNdcX;
          const aimY = isLockedNow ? 0 : pointerNdcY;
          if (tryInteractCarrotOrReindeer(aimX, aimY)) {
            e.preventDefault();
          }
        }
        teleKeysDown.add(e.code);
        firstPerson.setKey(e.code, true);
      };

      const onWheel = (e: WheelEvent) => {
        if (uiBlockedRef.current || !firstPerson.isActive() || domeTransition.active) {
          return;
        }
        if (teleActive) {
          e.preventDefault();
          roletaAudio.unlock();
          const step = e.deltaY < 0 ? 1.5 : -1.5;
          setTelescopeZoomLevel(teleTargetZoom + step);
        }
      };

      const onPointerLockError = () => {
        // Pointer lock blocked or unavailable in iframe sandbox; fallback to drag-look
      };

      const onKeyUp = (e: KeyboardEvent) => {
        teleKeysDown.delete(e.code);
        firstPerson.setKey(e.code, false);
      };

      const onWindowBlur = () => {
        teleKeysDown.clear();
        firstPerson.clearKeys();
        isDraggingLook = false;
        teleDragging = false;
        teleTouchPoints.clear();
        telePinchStartDist = 0;
        lookPointerId = null;
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      renderer.domElement.addEventListener('contextmenu', onContextMenu);
      document.addEventListener('pointerlockchange', onPointerLockChange);
      document.addEventListener('pointerlockerror', onPointerLockError);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onWindowBlur);

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;
        baseCameraFov = computeResponsiveFov(w, h);
        camera.fov = domeTransition.active || teleActive || teleBlend > 0.002 ? camera.fov : baseCameraFov;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        dynWarmupUntil = Math.max(dynWarmupUntil, performance.now() + 550);
        dynSlowStreakMs = 0;
        dynFastStreakMs = 0;
        syncTargetPixelRatio();
      });
      resizeObserver.observe(container);

      function afterDraw(cb: () => void) {
        if (disposed || contextLost) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || contextLost || gl.isContextLost()) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const FPS_60_INTERVAL_MS = 1000 / 60;
      const FPS_60_TOLERANCE_MS = 1.5;

      function cancelNextFrame() {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      }

      function scheduleNextFrame() {
        if (disposed || contextLost) return;
        if (isSoftwareGl) {
          afterDraw(tick);
          return;
        }
        if (typeof document !== 'undefined' && document.hidden) {
          frameId = window.setTimeout(tick, 200);
          return;
        }
        frameId = requestAnimationFrame(tick);
      }

      const WINDUP_DURATION = 0.24;

      const dampAngle = (current: number, target: number, lambda: number, dt: number): number => {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * (1 - Math.exp(-lambda * dt));
      };

      // Zero-GC steering + tree/prop/peer avoidance for village elves
      const stepElfMover = (
        actor: AnimatedActor,
        targetX: number,
        targetZ: number,
        moveSpeed: number,
        turnRate: number,
        dt: number
      ): { dist: number; yaw: number } => {
        const ax = actor.group.position.x;
        const az = actor.group.position.z;
        const dx = targetX - ax;
        const dz = targetZ - az;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.001 && moveSpeed > 0.001) {
          let dirX = dx / dist;
          let dirZ = dz / dist;

          for (let t = 0; t < treeColliders.length; t++) {
            const tr = treeColliders[t];
            const ox = tr.x - ax;
            const oz = tr.z - az;
            if (ox * ox + oz * oz > 9.0) continue;
            const proj = ox * dirX + oz * dirZ;
            if (proj < -0.2 || proj > 2.8) continue;
            const perp = ox * -dirZ + oz * dirX;
            const safeR = tr.r + 0.72;
            if (Math.abs(perp) < safeR) {
              const side = perp >= 0 ? -1 : 1;
              const weight = (1 - Math.max(0, proj) / 2.8) * (safeR - Math.abs(perp)) * 1.4;
              dirX += -dirZ * side * weight;
              dirZ += dirX * side * weight;
            }
          }

          for (let o = 0; o < extraObstacles.length; o++) {
            const ob = extraObstacles[o];
            const ox = ob.x - ax;
            const oz = ob.z - az;
            if (ox * ox + oz * oz > 7.8) continue;
            const proj = ox * dirX + oz * dirZ;
            if (proj < -0.2 || proj > 2.4) continue;
            const perp = ox * -dirZ + oz * dirX;
            const safeR = ob.r + 0.62;
            if (Math.abs(perp) < safeR) {
              const side = perp >= 0 ? -1 : 1;
              const weight = (1 - Math.max(0, proj) / 2.4) * (safeR - Math.abs(perp)) * 1.5;
              dirX += -dirZ * side * weight;
              dirZ += dirX * side * weight;
            }
          }

          // Steer smoothly around the Roleta pedestal & gifts
          const hubProj = -ax * dirX + -az * dirZ;
          if (hubProj > -0.4 && Math.hypot(ax, az) < 6.8) {
            const hubPerp = -ax * -dirZ + -az * dirX;
            if (Math.abs(hubPerp) < 4.6) {
              const side = hubPerp >= 0 ? -1 : 1;
              dirX += -dirZ * side * 1.35;
              dirZ += dirX * side * 1.35;
            }
          }

          // Soft social spacing around other elves
          for (let e = 0; e < elfActors.length; e++) {
            const other = elfActors[e];
            if (other === actor) continue;
            const ex = other.group.position.x - ax;
            const ez = other.group.position.z - az;
            const dSq = ex * ex + ez * ez;
            if (dSq > 3.6 || dSq < 0.0001) continue;
            const proj = ex * dirX + ez * dirZ;
            if (proj > -0.1 && proj < 1.8) {
              const perp = ex * -dirZ + ez * dirX;
              if (Math.abs(perp) < 0.92) {
                const side = perp >= 0 ? -1 : 1;
                dirX += -dirZ * side * 0.95;
                dirZ += dirX * side * 0.95;
              }
            }
          }

          const desiredYaw = Math.atan2(dirX, dirZ);
          actor.group.rotation.y = dampAngle(actor.group.rotation.y, desiredYaw, turnRate, dt);

          const step = Math.min(dist, moveSpeed * dt);
          let nx = ax + Math.sin(actor.group.rotation.y) * step;
          let nz = az + Math.cos(actor.group.rotation.y) * step;

          // Hard push-out from trees, solid village props, hub, cabin walls, reindeer, and peers
          for (let t = 0; t < treeColliders.length; t++) {
            const tr = treeColliders[t];
            const tdx = nx - tr.x;
            const tdz = nz - tr.z;
            const tdist = Math.hypot(tdx, tdz);
            const minD = tr.r + 0.36;
            if (tdist < minD && tdist > 0.0001) {
              const push = minD / tdist;
              nx = tr.x + tdx * push;
              nz = tr.z + tdz * push;
            }
          }
          for (let o = 0; o < extraObstacles.length; o++) {
            const ob = extraObstacles[o];
            const odx = nx - ob.x;
            const odz = nz - ob.z;
            const odist = Math.hypot(odx, odz);
            const minD = ob.r + 0.34;
            if (odist < minD && odist > 0.0001) {
              const push = minD / odist;
              nx = ob.x + odx * push;
              nz = ob.z + odz * push;
            }
          }
          for (let r = 0; r < reindeerActors.length; r++) {
            const deer = reindeerActors[r];
            const rdx = nx - deer.group.position.x;
            const rdz = nz - deer.group.position.z;
            const rdist = Math.hypot(rdx, rdz);
            if (rdist < 0.92 && rdist > 0.0001) {
              const push = 0.92 / rdist;
              nx = deer.group.position.x + rdx * push;
              nz = deer.group.position.z + rdz * push;
            }
          }
          for (let e = 0; e < elfActors.length; e++) {
            const other = elfActors[e];
            if (other === actor || other.elfRole === 'stump' || other.elfRole === 'drum') continue;
            const edx = nx - other.group.position.x;
            const edz = nz - other.group.position.z;
            const edist = Math.hypot(edx, edz);
            if (edist < 0.78 && edist > 0.0001) {
              const push = 0.78 / edist;
              nx = other.group.position.x + edx * push;
              nz = other.group.position.z + edz * push;
            }
          }

          // Village house timber walls & porch clearance (allowing elves right up to the front yard)
          for (let h = 0; h < villageHouses.length; h++) {
            const house = villageHouses[h];
            const relX = nx - house.x;
            const relZ = nz - house.z;
            const cabLocX = relX * house.cos - relZ * house.sin;
            const cabLocZ = relX * house.sin + relZ * house.cos;
            if (Math.abs(cabLocX) < 3.05 && cabLocZ > -2.35 && cabLocZ < 2.65) {
              const pushZ = 2.65;
              nx = house.x + cabLocX * house.cos + pushZ * house.sin;
              nz = house.z - cabLocX * house.sin + pushZ * house.cos;
            }
          }

          const pdist = Math.hypot(nx, nz);
          if (pdist < 4.9 && pdist > 0.0001) {
            const push = 4.9 / pdist;
            nx *= push;
            nz *= push;
          } else if (pdist > 28.0) {
            const pull = 28.0 / pdist;
            nx *= pull;
            nz *= pull;
          }

          actor.group.position.x = nx;
          actor.group.position.z = nz;
          actor.baseY = groundHeightAt(nx, nz);
        }

        return { dist, yaw: actor.group.rotation.y };
      };

      // Zero-GC steering + tree/prop avoidance for woodland foxes & bunnies
      const stepWoodlandMover = (
        actor: AnimatedActor,
        targetX: number,
        targetZ: number,
        moveSpeed: number,
        turnRate: number,
        dt: number
      ): { dist: number; yaw: number } => {
        const ax = actor.group.position.x;
        const az = actor.group.position.z;
        const dx = targetX - ax;
        const dz = targetZ - az;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.001 && moveSpeed > 0.001) {
          let dirX = dx / dist;
          let dirZ = dz / dist;

          // Predictive tree-weaving steering across nearby pine trunks
          for (let t = 0; t < treeColliders.length; t++) {
            const tr = treeColliders[t];
            const ox = tr.x - ax;
            const oz = tr.z - az;
            const dSq = ox * ox + oz * oz;
            if (dSq > 14.4) continue; // > 3.8m
            const proj = ox * dirX + oz * dirZ;
            if (proj < -0.25 || proj > 3.5) continue;
            const perp = ox * -dirZ + oz * dirX;
            const safeR = tr.r + 1.05;
            if (Math.abs(perp) < safeR) {
              const side = perp >= 0 ? -1 : 1;
              const weight = ((1 - Math.max(0, proj) / 3.5) * (safeR - Math.abs(perp))) * 1.45;
              dirX += -dirZ * side * weight;
              dirZ += dirX * side * weight;
            }
          }

          // Gently steer around Central Wheel Plaza (0,0) & Workshop Cabin
          const plazaProj = -ax * dirX + -az * dirZ;
          if (plazaProj > -1.0 && Math.hypot(ax, az) < 11.8) {
            const plazaPerp = -ax * -dirZ + -az * dirX;
            if (Math.abs(plazaPerp) < 8.8) {
              const side = plazaPerp >= 0 ? -1 : 1;
              dirX += -dirZ * side * 1.35;
              dirZ += dirX * side * 1.35;
            }
          }
          for (let h = 0; h < villageHouses.length; h++) {
            const house = villageHouses[h];
            const cOx = house.x - ax;
            const cOz = house.z - az;
            if (cOx * cOx + cOz * cOz < 49) {
              const cProj = cOx * dirX + cOz * dirZ;
              if (cProj > -0.5) {
                const cPerp = cOx * -dirZ + cOz * dirX;
                if (Math.abs(cPerp) < 4.5) {
                  const side = cPerp >= 0 ? -1 : 1;
                  dirX += -dirZ * side * 1.3;
                  dirZ += dirX * side * 1.3;
                }
              }
            }
          }

          const desiredYaw = Math.atan2(dirX, dirZ);
          let yawDiff = desiredYaw - actor.group.rotation.y;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          actor.group.rotation.y += yawDiff * (1 - Math.exp(-turnRate * dt));

          const step = Math.min(dist, moveSpeed * dt);
          let nx = ax + Math.sin(actor.group.rotation.y) * step;
          let nz = az + Math.cos(actor.group.rotation.y) * step;

          // Hard collision push-out from pine trees, village props, cabin, and central plaza
          for (let t = 0; t < treeColliders.length; t++) {
            const tr = treeColliders[t];
            const tdx = nx - tr.x;
            const tdz = nz - tr.z;
            const tdist = Math.hypot(tdx, tdz);
            const minD = tr.r + 0.42;
            if (tdist < minD && tdist > 0.0001) {
              const push = minD / tdist;
              nx = tr.x + tdx * push;
              nz = tr.z + tdz * push;
            }
          }
          for (let o = 0; o < extraObstacles.length; o++) {
            const ob = extraObstacles[o];
            const odx = nx - ob.x;
            const odz = nz - ob.z;
            const odist = Math.hypot(odx, odz);
            const minD = ob.r + 0.36;
            if (odist < minD && odist > 0.0001) {
              const push = minD / odist;
              nx = ob.x + odx * push;
              nz = ob.z + odz * push;
            }
          }
          for (let h = 0; h < villageHouses.length; h++) {
            const house = villageHouses[h];
            const cdx = nx - house.x;
            const cdz = nz - house.z;
            const cdist = Math.hypot(cdx, cdz);
            if (cdist < 3.65 && cdist > 0.0001) {
              const push = 3.65 / cdist;
              nx = house.x + cdx * push;
              nz = house.z + cdz * push;
            }
          }
          const pdist = Math.hypot(nx, nz);
          if (pdist < 8.4 && pdist > 0.0001) {
            const push = 8.4 / pdist;
            nx *= push;
            nz *= push;
          } else if (pdist > 38.5) {
            const pull = 38.5 / pdist;
            nx *= pull;
            nz *= pull;
          }

          const gy = groundHeightAt(nx, nz);
          actor.group.position.x = nx;
          actor.group.position.z = nz;
          actor.baseY = gy;
        }

        return { dist, yaw: actor.group.rotation.y };
      };

      function tick() {
        if (disposed || contextLost) return;

        const now = performance.now();
        if (!isSoftwareGl && !(typeof document !== 'undefined' && document.hidden)) {
          if (now + FPS_60_TOLERANCE_MS < nextFrameDue) {
            scheduleNextFrame();
            return;
          }
          if (now - nextFrameDue > FPS_60_INTERVAL_MS) {
            nextFrameDue = now + FPS_60_INTERVAL_MS;
          } else {
            nextFrameDue += FPS_60_INTERVAL_MS;
          }
        } else {
          nextFrameDue = now + FPS_60_INTERVAL_MS;
        }

        const isLowMode = qualityModeRef.current !== 'high' || isSoftwareGl;
        if (uiBlockedRef.current) {
          keyLight.shadow.autoUpdate = false;
        }
        const rawDeltaMs = now - lastTime;
        const frameDt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
        const dt = frameDt;
        lastTime = now;
        totalElapsed += dt;
        const isOutsideResting = cameraModeRef.current === 'outside' && !domeTransition.active;

        // Resolução dinâmica inteligente com piso mínimo nítido (>= 1.0) e proteção à legibilidade da roleta
        if (!isSoftwareGl && !domeTransition.active) {
          if (rawDeltaMs > 250 || rawDeltaMs < 1.5) {
            dynSlowStreakMs = 0;
            dynFastStreakMs = 0;
            dynWarmupUntil = Math.max(dynWarmupUntil, now + 500);
          } else if (now >= dynWarmupUntil) {
            const tiers = getResolutionTiers(qualityModeRef.current);
            const maxIdx = tiers.length - 1;
            const hasScaleHeadroom = maxIdx > 0 && tiers[maxIdx] > tiers[0] + 0.015;
            if (hasScaleHeadroom) {
              const sampleMs = Math.min(rawDeltaMs, 65);
              dynEmaMs = dynEmaMs * 0.88 + sampleMs * 0.12;

              let roletaFocus = spinPhase !== 'idle';
              if (!roletaFocus && cameraModeRef.current === 'firstPerson' && !teleActive) {
                camera.getWorldDirection(_dynCamDir);
                const dx = -camera.position.x;
                const dy = 3.52 - camera.position.y;
                const dz = -camera.position.z;
                const distSq = dx * dx + dy * dy + dz * dz;
                if (distSq < 14.5 * 14.5) {
                  const invDist = 1 / Math.max(0.1, Math.sqrt(distSq));
                  const lookDot = (dx * _dynCamDir.x + dy * _dynCamDir.y + dz * _dynCamDir.z) * invDist;
                  if (lookDot > 0.52) {
                    roletaFocus = true;
                  }
                }
              }

              const downThreshMs = roletaFocus && dynTier === 1 ? 24.5 : 21.2;
              const urgentThreshMs = 29.0;
              const upThreshMs = 17.9;

              if (dynEmaMs > downThreshMs) {
                dynSlowStreakMs += sampleMs;
                dynFastStreakMs = Math.max(0, dynFastStreakMs - sampleMs * 1.5);
              } else if (dynEmaMs < upThreshMs && sampleMs < 22.0) {
                dynFastStreakMs += sampleMs;
                dynSlowStreakMs = Math.max(0, dynSlowStreakMs - sampleMs * 1.5);
              } else {
                dynSlowStreakMs = Math.max(0, dynSlowStreakMs - sampleMs * 0.5);
                dynFastStreakMs = Math.max(0, dynFastStreakMs - sampleMs * 0.5);
              }

              if (now >= dynCooldownUntil) {
                if (
                  (dynSlowStreakMs >= 950 || (dynEmaMs > urgentThreshMs && dynSlowStreakMs >= 420)) &&
                  dynTier > 0
                ) {
                  dynTier -= 1;
                  if (now - dynLastStepUpAt < 4500) {
                    dynStepUpBackoff = Math.min(4.0, dynStepUpBackoff * 1.8);
                  }
                  dynSlowStreakMs = 0;
                  dynFastStreakMs = 0;
                  dynCooldownUntil = now + 2000;
                  syncTargetPixelRatio();
                } else if (dynFastStreakMs >= 2800 * dynStepUpBackoff && dynTier < maxIdx) {
                  dynTier += 1;
                  dynLastStepUpAt = now;
                  dynSlowStreakMs = 0;
                  dynFastStreakMs = 0;
                  dynCooldownUntil = now + 2600;
                  syncTargetPixelRatio();
                }
              }
            }
          }
        }

        // Smoothly adapt wheel scale between inside village (1.0x) and outside snow globe view (5.85x)
        if (!domeTransition.active) {
          const targetWheelScale =
            cameraModeRef.current === 'outside' ? OUTSIDE_WHEEL_SCALE : INSIDE_WHEEL_SCALE;
          if (Math.abs(currentWheelScale - targetWheelScale) > 0.001) {
            currentWheelScale = THREE.MathUtils.damp(currentWheelScale, targetWheelScale, 6.0, dt);
            wheelRig.setScale(currentWheelScale);
          }
          const targetOutVisual = cameraModeRef.current === 'outside' ? 1 : 0;
          outsideVisualBlend = THREE.MathUtils.damp(outsideVisualBlend, targetOutVisual, 6.0, dt);
        }

        // 1. Elf-cranked windup -> wheel spin integration & peg-clapper spring collision
        if (spinPhase === 'windup') {
          spinWindupTime += dt;
          const p = Math.min(1, spinWindupTime / WINDUP_DURATION);
          // Subtle anticipatory rock-back on the rim before the elf heaves it upward
          const rockBack = Math.sin(p * Math.PI) * 0.055;
          wheelRig.wheelDiscGroup.rotation.z = wheelAngle - rockBack;

          if (spinWindupTime >= WINDUP_DURATION) {
            spinPhase = 'spinning';
            spinFollowThrough = 0.42;
            wheelVel = 15.5 + Math.random() * 6.5;
            lastSectorIndex = getCurrentSliceIndex(wheelAngle, slicesRef.current.length);
            roletaAudio.playPegTick(0.65);
          }
        } else if (spinPhase === 'spinning') {
          wheelAngle += wheelVel * dt;
          wheelVel *= Math.exp(-0.92 * dt);
          wheelRig.wheelDiscGroup.rotation.z = wheelAngle;

          const sector = getCurrentSliceIndex(wheelAngle, slicesRef.current.length);
          if (sector !== lastSectorIndex) {
            lastSectorIndex = sector;
            clapperVel = -Math.min(18, 6 + wheelVel * 0.9);
            roletaAudio.playPegTick(Math.min(1, wheelVel / 14));
          }

          if (wheelVel < 0.08) {
            wheelVel = 0;
            spinPhase = 'idle';
            celebrateTimer = 3.2;
            shadowForceFrames = Math.max(shadowForceFrames, 1);
            const winIdx = getCurrentSliceIndex(wheelAngle, slicesRef.current.length);
            const winner = slicesRef.current[winIdx];
            roletaAudio.playWinChime();
            if (winner) onSpinCompleteRef.current(winner);
          }
        }

        if (spinFollowThrough > 0) {
          spinFollowThrough = Math.max(0, spinFollowThrough - dt);
        }
        if (celebrateTimer > 0) {
          celebrateTimer = Math.max(0, celebrateTimer - dt);
        }

        const springForce = -260 * clapperAngle - 18 * clapperVel;
        clapperVel += springForce * dt;
        clapperAngle = THREE.MathUtils.clamp(clapperAngle + clapperVel * dt, -0.62, 0.35);
        wheelRig.clapperPivot.rotation.z = clapperAngle;

        // 2. Aurora borealis sky flow & marquee bulbs twinkle / chase
        if (auroraSky.group.visible) {
          auroraSky.update(totalElapsed);
        }
        if (wheelRig.root.visible) {
          wheelRig.updateMarquee(totalElapsed, spinPhase === 'spinning');
        }

        // Christmas tree star shimmer (pisca-pisca & baubles now run 100% on GPU vertex shader)
        if (
          modelVisibilityRef.current.pines &&
          modelVisibilityRef.current.pineLights &&
          (!isLowMode || frameCount % 4 === 0)
        ) {
          treeStarMat.emissiveIntensity = 4.0 + 2.0 * Math.sin(totalElapsed * 4.5);
        }

        // Update 3D flat billboard speech bubble position, responsive scale, and camera orientation
        if (activeTipActor && activeTipTimer > 0) {
          activeTipTimer -= dt;
          if (activeTipTimer <= 0) {
            dismissElfTip();
          } else {
            camera.getWorldPosition(_petCamLocal);
            dioramaGroup.worldToLocal(_petCamLocal);
            const camDist = Math.max(1.8, _petCamLocal.distanceTo(activeTipActor.group.position));
            const maxPortraitScale =
              camera.aspect < 1
                ? (camDist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 2 * camera.aspect * 0.88) / 2.55
                : 1.42;
            const bubbleScale = THREE.MathUtils.clamp(
              camDist / 3.85,
              0.56,
              Math.max(0.56, maxPortraitScale)
            );
            tipBubbleMesh.scale.setScalar(bubbleScale);
            const halfH = 0.6975 * bubbleScale;
            const headTopY =
              activeTipActor.kind === 'owl'
                ? 0.58
                : activeTipActor.kind === 'snowman'
                  ? 2.2 * activeTipActor.group.scale.y
                  : 1.82;
            tipBubbleMesh.position.set(
              activeTipActor.group.position.x,
              activeTipActor.group.position.y + headTopY + halfH,
              activeTipActor.group.position.z
            );
            tipBubbleMesh.lookAt(camera.position);
          }
        } else {
          tipBubbleMesh.visible = false;
        }

        // 3. Expressive character animations (organic elf strolls, social interactions, wheel-crank & cheering)
        const isCheering = spinPhase === 'spinning' || celebrateTimer > 0;
        const isCelebrating = celebrateTimer > 0;
        const isSuspense = spinPhase === 'spinning' && wheelVel < 4.8;
        const canElfSnowFight =
          firstPerson.isActive() &&
          !uiBlockedRef.current &&
          !domeTransition.active &&
          !isScreenRevealOpen();
        if (canElfSnowFight) {
          camera.getWorldPosition(_elfThrowCamLocal);
          dioramaGroup.worldToLocal(_elfThrowCamLocal);
        }

        // Dynamic Elf-to-Elf Social Encounter Detection (only evaluated when walking inside the village)
        if (!isOutsideResting && modelVisibilityRef.current.elves) {
          for (let i = 0; i < elfActors.length; i++) {
            const actor = elfActors[i];
            if (!actor.group.visible) continue;
            actor.elfInteractCooldown = Math.max(0, (actor.elfInteractCooldown ?? 0) - dt);
            if (
              isCheering ||
              (actor.elfRole === 'spinner' && spinPhase === 'windup') ||
              (actor.elfHitTimer ?? 0) > 0 ||
              (actor.elfThrowTimer ?? 0) > 0 ||
              actor.elfThrowQueued
            ) {
              actor.elfInteractTimer = 0;
              actor.elfInteractPartner = null;
              continue;
            }
            if ((actor.elfInteractTimer ?? 0) > 0) {
              actor.elfInteractTimer = Math.max(0, (actor.elfInteractTimer ?? 0) - dt);
              if ((actor.elfInteractTimer ?? 0) <= 0) {
                actor.elfInteractPartner = null;
                actor.elfInteractCooldown = 8.5 + Math.random() * 5.5;
                if (actor.wanderWaypoints && actor.wanderWaypoints.length > 1) {
                  actor.wanderState = Math.random() < 0.72 ? 'walk' : 'idle';
                  actor.wanderTimer = 3.6 + Math.random() * 4.0;
                }
              }
              continue;
            }
            const runElfSocial = frameCount % 4 === 0;
            if (
              !runElfSocial ||
              !actor.wanderWaypoints ||
              actor.wanderWaypoints.length < 2 ||
              (actor.elfInteractCooldown ?? 0) > 0
            ) {
              continue;
            }
            for (let j = 0; j < elfActors.length; j++) {
              const other = elfActors[j];
              if (other === actor || !other.group.visible) continue;
              if (
                (other.elfInteractTimer ?? 0) > 0 ||
                (other.elfInteractCooldown ?? 0) > 0 ||
                (other.elfHitTimer ?? 0) > 0
              ) {
                continue;
              }
              if (other.elfRole === 'spinner' && spinPhase === 'windup') continue;

              const dx = other.group.position.x - actor.group.position.x;
              const dz = other.group.position.z - actor.group.position.z;
              const dSq = dx * dx + dz * dz;
              const triggerR = other.elfRole === 'stump' || other.elfRole === 'drum' ? 2.25 : 2.05;
              if (dSq > 0.65 * 0.65 && dSq < triggerR * triggerR) {
                const dur = 4.4 + Math.random() * 2.4;
                const roll = Math.random();
                const style: AnimatedActor['elfInteractStyle'] =
                  other.elfRole === 'stump' || other.elfRole === 'drum'
                    ? roll < 0.48
                      ? 'wave'
                      : 'chat'
                    : roll < 0.45
                      ? 'chat'
                      : roll < 0.74
                        ? 'laugh'
                        : roll < 0.9
                          ? 'wave'
                          : 'highfive';
                actor.elfInteractPartner = other;
                other.elfInteractPartner = actor;
                actor.elfInteractTimer = dur;
                other.elfInteractTimer = dur;
                actor.elfInteractStyle = style;
                other.elfInteractStyle = style;
                actor.scenePairSeed = totalElapsed;
                other.scenePairSeed = totalElapsed;
                actor.wanderState = 'idle';
                if (other.wanderWaypoints) other.wanderState = 'idle';
                triggerActorSoundNow(actor, false, style === 'laugh' || style === 'highfive');
                break;
              }
            }
          }
        }

        const trackPlayerPetProximity =
          firstPerson.isActive() && !firstPerson.isMounted() && !uiBlockedRef.current;
        if (!isOutsideResting) {
          camera.getWorldPosition(_petCamLocal);
          dioramaGroup.worldToLocal(_petCamLocal);
        }

        for (let i = 0; i < animatedActors.length; i++) {
          const actor = animatedActors[i];
          if (!actor.group.visible) continue;
          let actorStride = 1;
          if (isOutsideResting) {
            const isHeroSpinner =
              actor.kind === 'elf' && actor.elfRole === 'spinner';
            if (!isHeroSpinner) {
              actorStride = isMobileHardware ? 4 : actor.kind === 'elf' ? 3 : 2;
              if ((i + frameCount) % actorStride !== 0) {
                continue;
              }
            }
          } else if (actor.kind === 'elf') {
            const isElfUrgent =
              isCheering ||
              (actor.elfRole === 'spinner' && spinPhase === 'windup') ||
              (actor.elfHitTimer ?? 0) > 0 ||
              (actor.elfThrowTimer ?? 0) > 0;
            if (!isElfUrgent) {
              const dSq = actor.group.position.distanceToSquared(_petCamLocal);
              if (dSq > 25.0 * 25.0) {
                actorStride = 3;
              } else if (dSq > 15.0 * 15.0) {
                actorStride = 2;
              }
              if (actorStride > 1 && (i + frameCount) % actorStride !== 0) {
                continue;
              }
            }
          } else if (isMobileHardware && firstPerson.isActive()) {
            const dSq = actor.group.position.distanceToSquared(_petCamLocal);
            if (dSq > 18.0 * 18.0) {
              actorStride = 2;
              if ((i + frameCount) % actorStride !== 0) {
                continue;
              }
            }
          }
          const dt = actorStride > 1 ? Math.min(0.08, frameDt * actorStride) : frameDt;
          const t = totalElapsed * 2.1 + actor.phase;

          if (actor.kind === 'elf') {
            const baseRotY = actor.baseRotY ?? actor.group.rotation.y;
            const targetCheer = isCheering ? 1 : 0;
            actor.cheerWeight = THREE.MathUtils.damp(actor.cheerWeight ?? 0, targetCheer, 7.5, dt);
            const cw = actor.cheerWeight;

            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 2.2);
            }
            if ((actor.elfHitTimer ?? 0) > 0) {
              actor.elfHitTimer = Math.max(0, (actor.elfHitTimer ?? 0) - dt);
            }
            if ((actor.elfThrowCooldown ?? 0) > 0) {
              actor.elfThrowCooldown = Math.max(0, (actor.elfThrowCooldown ?? 0) - dt);
            }
            if ((actor.elfThrowTimer ?? 0) > 0) {
              actor.elfThrowTimer = Math.max(0, (actor.elfThrowTimer ?? 0) - dt);
            }

            const isDrumElf = actor.elfRole === 'drum';
            const isFireElf = actor.elfRole === 'fire';
            const isSpinner = actor.elfRole === 'spinner';
            const isPerched = actor.elfRole === 'stump' || isDrumElf;
            const p = actor.phase;

            if (!canElfSnowFight || isCheering || (isSpinner && spinPhase === 'windup')) {
              actor.elfThrowQueued = false;
              actor.elfPlayfulCharges = 0;
              actor.elfThrowTimer = 0;
            } else if (
              actor.elfCanRetaliate &&
              (actor.elfThrowTimer ?? 0) <= 0 &&
              (actor.elfThrowCooldown ?? 0) <= 0 &&
              (actor.elfHitTimer ?? 0) <= 0.16 &&
              (actor.elfThrowQueued || (actor.elfPlayfulCharges ?? 0) > 0)
            ) {
              const pDx = _elfThrowCamLocal.x - actor.group.position.x;
              const pDz = _elfThrowCamLocal.z - actor.group.position.z;
              const pDist = Math.hypot(pDx, pDz);
              if (pDist >= 2.2 && pDist <= 22.0) {
                actor.elfThrowQueued = false;
                actor.elfPlayfulCharges = Math.max(0, (actor.elfPlayfulCharges ?? 1) - 1);
                actor.elfThrowDuration = 1.05;
                actor.elfThrowTimer = 1.05;
                actor.elfThrowReleased = false;
                actor.elfThrowCooldown = 3.1 + Math.random() * 1.4;
                actor.elfInteractTimer = 0;
                actor.elfInteractPartner = null;
                actor.walkSpeed = 0;
              } else if (pDist > 22.0) {
                actor.elfThrowQueued = false;
                actor.elfPlayfulCharges = 0;
              }
            }

            const isHitReacting = (actor.elfHitTimer ?? 0) > 0;
            const isThrowing = (actor.elfThrowTimer ?? 0) > 0;
            const pokeEnv = isHitReacting || isThrowing ? 0 : actor.extraBounce ?? 0;
            const pokeHop = Math.sin(pokeEnv * Math.PI) * 0.16;

            // --- Autonomous Wandering & Peer Facing ---
            const partner = (actor.elfInteractTimer ?? 0) > 0 ? actor.elfInteractPartner ?? null : null;
            const isInteracting = partner !== null;
            let isActuallyWalking = false;

            if (
              actor.wanderWaypoints &&
              actor.wanderWaypoints.length > 1 &&
              !isCheering &&
              !(isSpinner && spinPhase === 'windup') &&
              !isInteracting &&
              !isHitReacting &&
              !isThrowing
            ) {
              actor.wanderTimer = (actor.wanderTimer ?? 2.5) - dt;
              if ((actor.wanderTimer ?? 0) <= 0) {
                if (actor.wanderState === 'walk') {
                  actor.wanderState = 'idle';
                  actor.wanderTimer = 2.6 + Math.random() * 3.8;
                } else {
                  actor.wanderState = 'walk';
                  actor.wanderTimer = 4.8 + Math.random() * 5.2;
                  const len = actor.wanderWaypoints.length;
                  actor.wanderIndex = ((actor.wanderIndex ?? 0) + 1 + (Math.random() < 0.35 && len > 2 ? 1 : 0)) % len;
                }
              }

              if (actor.wanderState === 'walk') {
                const [tx, tz] = actor.wanderWaypoints[actor.wanderIndex ?? 0];
                const cruiseSpeed = isSpinner ? 0.92 : isFireElf ? 0.96 : 1.18 + (p % 0.18);
                actor.walkSpeed = THREE.MathUtils.damp(actor.walkSpeed ?? 0, cruiseSpeed, 5.5, dt);
                const moved = stepElfMover(actor, tx, tz, actor.walkSpeed, 5.4, dt);
                isActuallyWalking = actor.walkSpeed > 0.15;
                if (moved.dist < 0.42) {
                  actor.wanderState = 'idle';
                  actor.wanderTimer = 2.4 + Math.random() * 3.4;
                }
              } else {
                actor.walkSpeed = THREE.MathUtils.damp(actor.walkSpeed ?? 0, 0, 7.5, dt);
              }
            } else {
              actor.walkSpeed = THREE.MathUtils.damp(actor.walkSpeed ?? 0, 0, 9.0, dt);
            }

            const moveTarget = isActuallyWalking && !isCheering && !isHitReacting && !isThrowing ? 1 : 0;
            actor.elfMoveBlend = THREE.MathUtils.damp(actor.elfMoveBlend ?? 0, moveTarget, 8.2, dt);
            const mb = actor.elfMoveBlend;
            if (mb > 0.01) {
              actor.gaitPhase = (actor.gaitPhase ?? 0) + Math.max(0.45, actor.walkSpeed ?? 0.9) * dt * 4.2;
            }
            const gp = actor.gaitPhase ?? 0;

            // --- A. Organic Multi-Harmonic Idle + Rich Social Interaction Gestures ---
            const breath = Math.sin(totalElapsed * 1.65 + p) + Math.sin(totalElapsed * 0.82 + p * 1.4) * 0.28;
            const weightShift = Math.tanh(
              (Math.sin(totalElapsed * 0.44 + p * 1.3) + Math.sin(totalElapsed * 0.27 + p * 2.1) * 0.65) * 1.4
            );
            const glanceNoise =
              Math.sin(totalElapsed * 0.52 + p * 1.3) * 0.62 +
              Math.sin(totalElapsed * 0.87 + p * 2.7) * 0.38;

            const interactStyle = actor.elfInteractStyle ?? 'chat';
            const pairSeed = actor.scenePairSeed ?? 0;
            const isPrimaryTalker = isInteracting
              ? (actor.elfInteractPartner?.phase ?? 0) > actor.phase
              : actor.elfSceneRole === 'converseA' || actor.elfSceneRole === 'fireStory';
            const talkWave = Math.sin(totalElapsed * 1.15 + pairSeed);
            const speakWeight = isInteracting
              ? isPrimaryTalker
                ? THREE.MathUtils.smoothstep(talkWave, -0.15, 0.35)
                : THREE.MathUtils.smoothstep(-talkWave, -0.15, 0.35)
              : isFireElf
                ? THREE.MathUtils.smoothstep(talkWave, -0.18, 0.32)
                : 0;
            const listenWeight = isInteracting || isFireElf ? 1 - speakWeight : 0;

            const pokeCrouch = pokeEnv > 0.65 ? (pokeEnv - 0.65) * 0.9 : 0;
            let idleLeftHipX = Math.max(0, weightShift) * -0.14 - pokeCrouch * 0.32;
            let idleLeftKneeX = Math.max(0, weightShift) * 0.28 + pokeCrouch * 0.64;
            let idleLeftFootX = -(idleLeftHipX + idleLeftKneeX);
            let idleRightHipX = Math.max(0, -weightShift) * -0.14 - pokeCrouch * 0.32;
            let idleRightKneeX = Math.max(0, -weightShift) * 0.28 + pokeCrouch * 0.64;
            let idleRightFootX = -(idleRightHipX + idleRightKneeX);

            const tapTrigger = Math.pow(Math.max(0, Math.sin(totalElapsed * 0.62 + p * 1.9)), 8);
            const toeTap = tapTrigger * Math.max(0, Math.sin(totalElapsed * 10.5 + p)) * 0.24;
            if (isDrumElf && !isInteracting) {
              const drumBeat = totalElapsed * 3.8 + p;
              const lBounce = 0.14 + Math.max(0, Math.sin(drumBeat)) * 0.22;
              const rBounce = 0.14 + Math.max(0, -Math.sin(drumBeat)) * 0.22;
              idleLeftHipX = -lBounce * 0.5;
              idleLeftKneeX = lBounce;
              idleLeftFootX = -lBounce * 0.5;
              idleRightHipX = -rBounce * 0.5;
              idleRightKneeX = rBounce;
              idleRightFootX = -rBounce * 0.5;
            } else if (weightShift > 0.35) {
              idleLeftFootX -= toeTap;
            } else if (weightShift < -0.35) {
              idleRightFootX -= toeTap;
            }

            const kneeDrop = (Math.max(idleLeftKneeX, idleRightKneeX) - 0.08) * 0.055;
            const drumBounceY = isDrumElf ? Math.abs(Math.sin(totalElapsed * 3.8 + p)) * 0.022 : 0;
            const laughBounceY =
              isInteracting && interactStyle === 'laugh'
                ? Math.abs(Math.sin(totalElapsed * 7.2 + p)) * 0.026
                : 0;
            const idleY = actor.baseY + pokeHop + drumBounceY + laughBounceY - Math.max(0, kneeDrop);

            // Facing target when idle or interacting
            let idleBodyRotY = actor.group.rotation.y;
            if (isInteracting && partner) {
              const toPartnerYaw = Math.atan2(
                partner.group.position.x - actor.group.position.x,
                partner.group.position.z - actor.group.position.z
              );
              idleBodyRotY = toPartnerYaw + weightShift * 0.04;
            } else if (isPerched) {
              idleBodyRotY = baseRotY + weightShift * 0.07;
            } else if (!actor.wanderWaypoints) {
              idleBodyRotY = baseRotY + weightShift * 0.07;
            } else if (actor.wanderState === 'idle') {
              // Subtle natural look-around sway while pausing on a stroll
              idleBodyRotY = actor.group.rotation.y + Math.sin(totalElapsed * 0.48 + p) * 0.004;
            }

            const idleTorsoY = 0.45 + breath * 0.008;
            let idleTorsoRotX = 0.025 + breath * 0.016 + pokeCrouch * 0.22;
            let idleTorsoRotY = glanceNoise * 0.11 + weightShift * 0.06;
            let idleTorsoRotZ = weightShift * 0.045;

            let idleHeadRotY = glanceNoise * 0.26;
            let idleHeadRotZ = -weightShift * 0.055 + Math.sin(totalElapsed * 0.66 + p * 0.8) * 0.06;
            let idleHeadRotX = -0.02 + Math.sin(totalElapsed * 1.1 + p) * 0.042;

            let idleLeftArmX = -0.10 + Math.cos(totalElapsed * 0.88 + p) * 0.06;
            let idleLeftArmY = 0.08 + weightShift * 0.06;
            let idleLeftArmZ = -0.30 - weightShift * 0.05;
            let idleLeftElbowX = -0.52 - breath * 0.07;
            let idleLeftElbowZ = 0.06;
            let idleLeftHandX = 0.08 + Math.cos(totalElapsed * 0.88 + p - 0.45) * 0.08;
            let idleLeftHandY = 0;
            let idleLeftHandZ = 0.06;

            let idleRightArmX = -0.10 - Math.cos(totalElapsed * 0.88 + p) * 0.06;
            let idleRightArmY = -0.08 + weightShift * 0.06;
            let idleRightArmZ = 0.30 - weightShift * 0.05;
            let idleRightElbowX = -0.52 + breath * 0.07;
            let idleRightElbowZ = -0.06;
            let idleRightHandX = 0.08 - Math.cos(totalElapsed * 0.88 + p - 0.45) * 0.08;
            let idleRightHandY = 0;
            let idleRightHandZ = -0.06;

            if (isInteracting && partner) {
              // Social interaction choreography (chatting, waving, laughing, or celebratory high-five)
              const gWave = Math.sin(totalElapsed * 3.8 + p);
              const gLag = Math.sin(totalElapsed * 3.8 + p - 0.36);
              const gWrist = Math.sin(totalElapsed * 3.8 + p - 0.68);
              const heightPitch = THREE.MathUtils.clamp(
                (actor.baseY - partner.baseY) * 0.28,
                -0.16,
                0.18
              );

              if (interactStyle === 'wave') {
                const waveT = totalElapsed * 6.4 + p;
                idleTorsoRotX = 0.02 + breath * 0.02;
                idleTorsoRotZ = Math.sin(waveT * 0.5) * 0.06;
                idleHeadRotY = Math.sin(waveT * 0.4) * 0.12;
                idleHeadRotX = -0.04 + heightPitch;
                idleHeadRotZ = 0.09;
                idleRightArmZ = 2.02 + Math.sin(waveT) * 0.18;
                idleRightArmX = -0.32;
                idleRightArmY = -0.18;
                idleRightElbowX = -0.56 - Math.sin(waveT - 0.25) * 0.28;
                idleRightHandZ = -0.25 + Math.sin(waveT - 0.5) * 0.34;
                idleLeftArmZ = -0.34;
                idleLeftElbowX = -0.68;
              } else if (interactStyle === 'laugh') {
                const chuckT = totalElapsed * 7.2 + p;
                idleTorsoRotX = -0.05 + Math.sin(chuckT) * 0.07;
                idleTorsoRotZ = Math.sin(chuckT * 0.5) * 0.07;
                idleHeadRotX = -0.08 + heightPitch + Math.sin(chuckT) * 0.08;
                idleHeadRotY = Math.sin(chuckT * 0.5) * 0.14;
                idleHeadRotZ = Math.cos(chuckT * 0.5) * 0.1;
                idleLeftArmX = -0.62 + Math.sin(chuckT) * 0.14;
                idleLeftArmY = 0.34;
                idleLeftArmZ = -0.18;
                idleLeftElbowX = -0.96 - Math.cos(chuckT) * 0.18;
                idleRightArmX = -0.62 - Math.sin(chuckT) * 0.14;
                idleRightArmY = -0.34;
                idleRightArmZ = 0.18;
                idleRightElbowX = -0.96 + Math.cos(chuckT) * 0.18;
              } else if (interactStyle === 'highfive') {
                const clapT = totalElapsed * 5.2 + pairSeed;
                const reach = Math.max(0, Math.sin(clapT));
                idleTorsoRotX = 0.06 * reach;
                idleHeadRotX = -0.04 + heightPitch;
                idleRightArmX = -0.45 - reach * 0.92;
                idleRightArmZ = 0.42 + reach * 0.78;
                idleRightElbowX = -0.65 + reach * 0.38;
                idleRightHandX = -0.12 - reach * 0.24;
                idleLeftArmX = -0.22;
                idleLeftElbowX = -0.76;
              } else {
                // Turn-taking warm conversation with nodding & expressive hands
                idleTorsoRotX = 0.03 + breath * 0.018 + speakWeight * 0.07;
                idleTorsoRotY = speakWeight * Math.sin(totalElapsed * 1.9 + p) * 0.15;
                idleTorsoRotZ = weightShift * 0.045 + speakWeight * gWave * 0.04;
                idleHeadRotY =
                  speakWeight * Math.sin(totalElapsed * 2.2 + p) * 0.16 +
                  listenWeight * Math.sin(totalElapsed * 0.85 + p) * 0.12;
                const listenNod = Math.pow(Math.max(0, Math.sin(totalElapsed * 2.6 + pairSeed)), 8) * 0.14;
                idleHeadRotX =
                  heightPitch +
                  speakWeight * Math.sin(totalElapsed * 4.0 + p) * 0.06 +
                  listenWeight * (0.02 + listenNod);
                idleHeadRotZ = listenWeight * (0.12 * Math.sin(totalElapsed * 0.7 + pairSeed)) + speakWeight * gLag * 0.06;

                idleRightArmX = -0.18 - speakWeight * (0.56 + gWave * 0.2);
                idleRightArmY = -0.12 - speakWeight * (0.16 - gWave * 0.22);
                idleRightArmZ = 0.28 + speakWeight * (0.34 + Math.max(0, gWave) * 0.22);
                idleRightElbowX = -0.58 - speakWeight * (0.4 + gLag * 0.2);
                idleRightElbowZ = -0.1 - speakWeight * 0.14;
                idleRightHandX = 0.08 - speakWeight * (0.24 + gWrist * 0.3);
                idleRightHandY = speakWeight * (-0.32 + gWrist * 0.2);

                const twoHandW = speakWeight * 0.55;
                idleLeftArmX = -0.14 - twoHandW * (0.42 - gWave * 0.16) - listenWeight * 0.12;
                idleLeftArmY = 0.14 + twoHandW * 0.2;
                idleLeftArmZ = -0.28 - twoHandW * (0.26 + Math.max(0, -gWave) * 0.16);
                idleLeftElbowX = -0.64 - twoHandW * (0.32 - gLag * 0.16) - listenWeight * 0.2;
                idleLeftElbowZ = 0.12 + listenWeight * 0.14;
              }
            } else if (isFireElf && Math.hypot(actor.group.position.x - fireX, actor.group.position.z - fireZ) < 2.15) {
              // Warming hands warmly near the campfire brazier when standing beside the fire
              const rubPhase = totalElapsed * 5.6 + p;
              idleTorsoRotX = 0.1 + breath * 0.02;
              idleHeadRotX = 0.04 + Math.sin(totalElapsed * 1.4 + p) * 0.04;
              idleLeftArmX = -0.76 + Math.sin(rubPhase) * 0.04;
              idleLeftArmY = 0.34;
              idleLeftArmZ = -0.14;
              idleLeftElbowX = -0.78 + Math.cos(rubPhase) * 0.08;
              idleLeftElbowZ = 0.24;
              idleLeftHandX = -0.24 + Math.sin(rubPhase - 0.4) * 0.14;
              idleLeftHandY = -0.34;

              idleRightArmX = -0.76 - Math.sin(rubPhase) * 0.04;
              idleRightArmY = -0.34;
              idleRightArmZ = 0.14;
              idleRightElbowX = -0.78 - Math.cos(rubPhase) * 0.08;
              idleRightElbowZ = -0.24;
              idleRightHandX = -0.24 - Math.sin(rubPhase - 0.4) * 0.14;
              idleRightHandY = 0.34;
            } else if (actor.elfSceneRole === 'tendReindeer' && actor.wanderState === 'idle' && Math.hypot(actor.group.position.x - rudolphX, actor.group.position.z - rudolphZ) < 2.2) {
              const petT = totalElapsed * 2.35 + p;
              const strokePhase = Math.sin(petT);
              const strokeLag = Math.sin(petT - 0.45);
              idleTorsoRotX = 0.08 + Math.max(0, strokePhase) * 0.04;
              idleHeadRotX = 0.03 + strokePhase * 0.04;
              idleRightArmX = -0.8 + strokePhase * 0.22;
              idleRightArmY = -0.2 + strokePhase * 0.1;
              idleRightArmZ = 0.4 + Math.cos(petT) * 0.1;
              idleRightElbowX = -0.44 + strokeLag * 0.22;
              idleLeftArmX = -0.18;
              idleLeftElbowX = -0.76;
            } else if (isDrumElf) {
              const beat = totalElapsed * 3.8 + p;
              const beatLag = totalElapsed * 3.8 + p - 0.38;
              idleTorsoRotX = 0.05 + Math.abs(Math.sin(beat)) * 0.05;
              idleTorsoRotY = Math.sin(beat) * 0.12;
              idleTorsoRotZ = Math.sin(beat) * 0.07;
              idleHeadRotX = Math.sin(beat * 2) * 0.05;
              idleHeadRotY = Math.sin(beat * 0.5) * 0.18;
              idleLeftArmX = -0.45 - Math.sin(beat) * 0.28;
              idleLeftArmZ = -0.44 - Math.cos(beat) * 0.12;
              idleLeftElbowX = -0.72 + Math.sin(beatLag) * 0.32;
              idleLeftHandX = Math.sin(beatLag - 0.35) * 0.35;
              idleRightArmX = -0.45 + Math.sin(beat) * 0.28;
              idleRightArmZ = 0.44 + Math.cos(beat) * 0.12;
              idleRightElbowX = -0.72 - Math.sin(beatLag) * 0.32;
              idleRightHandX = -Math.sin(beatLag - 0.35) * 0.35;
            } else if (isSpinner) {
              const rubT = totalElapsed * 5.0 + p;
              const rubEnv = THREE.MathUtils.smoothstep(Math.sin(totalElapsed * 0.65 + p), 0.15, 0.65);
              idleLeftArmX = THREE.MathUtils.lerp(idleLeftArmX, -0.66, rubEnv);
              idleLeftArmY = THREE.MathUtils.lerp(idleLeftArmY, 0.34, rubEnv);
              idleLeftElbowX = THREE.MathUtils.lerp(idleLeftElbowX, -0.8 + Math.sin(rubT) * 0.1, rubEnv);
              idleRightArmX = THREE.MathUtils.lerp(idleRightArmX, -0.66, rubEnv);
              idleRightArmY = THREE.MathUtils.lerp(idleRightArmY, -0.34, rubEnv);
              idleRightElbowX = THREE.MathUtils.lerp(idleRightElbowX, -0.8 - Math.sin(rubT) * 0.1, rubEnv);
            } else {
              // Curious village idle with periodic friendly wave & gentle breathing
              const waveSignal = Math.sin(totalElapsed * 0.4 + p * 1.9);
              const waveEnv = THREE.MathUtils.smoothstep(waveSignal, 0.48, 0.8);
              const wavePhase = totalElapsed * 5.4 + p;
              const wristWave = Math.sin(wavePhase - 0.48);
              idleRightArmZ = THREE.MathUtils.lerp(idleRightArmZ, 1.92 + Math.sin(wavePhase) * 0.16, waveEnv);
              idleRightArmX = THREE.MathUtils.lerp(idleRightArmX, -0.34, waveEnv);
              idleRightArmY = THREE.MathUtils.lerp(idleRightArmY, -0.18, waveEnv);
              idleRightElbowX = THREE.MathUtils.lerp(idleRightElbowX, -0.62 - Math.sin(wavePhase - 0.22) * 0.28, waveEnv);
              idleRightHandZ = THREE.MathUtils.lerp(idleRightHandZ, -0.26 + wristWave * 0.34, waveEnv);
              idleHeadRotZ += waveEnv * 0.09;
            }

            // --- A2. Organic Walking Stride Kinematics (swing knee clearance, spine counter-twist, arm lag) ---
            const walkLeftSwing = Math.sin(gp);
            const walkRightSwing = Math.sin(gp + Math.PI);
            const walkLeftLift = Math.max(0, Math.cos(gp));
            const walkRightLift = Math.max(0, -Math.cos(gp));

            const walkY = actor.baseY + Math.abs(Math.sin(gp)) * 0.036 + pokeHop;
            const walkTorsoY = 0.45 + Math.abs(Math.cos(gp)) * 0.012;
            const walkTorsoRotX = 0.075 + Math.sin(gp * 2) * 0.02;
            const walkTorsoRotY = -walkLeftSwing * 0.13;
            const walkTorsoRotZ = Math.cos(gp) * 0.048;
            const walkHeadRotY = walkLeftSwing * 0.06 + Math.sin(totalElapsed * 0.7 + p) * 0.16;
            const walkHeadRotZ = -Math.cos(gp) * 0.035;
            const walkHeadRotX = -0.02 + Math.cos(gp * 2) * 0.03;

            const walkLeftHipX = -walkLeftSwing * 0.54;
            const walkLeftKneeX = 0.08 + walkLeftLift * 0.68 + Math.max(0, walkLeftSwing) * 0.16;
            const walkLeftFootX = -walkLeftLift * 0.32 - Math.max(0, -walkLeftSwing) * 0.22;

            const walkRightHipX = -walkRightSwing * 0.54;
            const walkRightKneeX = 0.08 + walkRightLift * 0.68 + Math.max(0, walkRightSwing) * 0.16;
            const walkRightFootX = -walkRightLift * 0.32 - Math.max(0, -walkRightSwing) * 0.22;

            const walkLeftArmX = -0.08 + walkRightSwing * 0.44;
            const walkLeftArmY = 0.06 - walkRightSwing * 0.06;
            const walkLeftArmZ = -0.32;
            const walkLeftElbowX = -0.44 - Math.max(0, walkRightSwing) * 0.34;
            const walkLeftHandX = 0.06 + Math.sin(gp + Math.PI - 0.5) * 0.16;

            const walkRightArmX = -0.08 + walkLeftSwing * 0.44;
            const walkRightArmY = -0.06 + walkLeftSwing * 0.06;
            const walkRightArmZ = 0.32;
            const walkRightElbowX = -0.44 - Math.max(0, walkLeftSwing) * 0.34;
            const walkRightHandX = 0.06 + Math.sin(gp - 0.5) * 0.16;

            // Blend Idle/Interact <-> Walking cleanly
            const poseY = THREE.MathUtils.lerp(idleY, walkY, mb);
            const poseBodyRotY = mb > 0.15 ? actor.group.rotation.y : idleBodyRotY;
            const poseTorsoY = THREE.MathUtils.lerp(idleTorsoY, walkTorsoY, mb);
            const poseTorsoRotX = THREE.MathUtils.lerp(idleTorsoRotX, walkTorsoRotX, mb);
            const poseTorsoRotY = THREE.MathUtils.lerp(idleTorsoRotY, walkTorsoRotY, mb);
            const poseTorsoRotZ = THREE.MathUtils.lerp(idleTorsoRotZ, walkTorsoRotZ, mb);
            const poseHeadRotY = THREE.MathUtils.lerp(idleHeadRotY, walkHeadRotY, mb);
            const poseHeadRotZ = THREE.MathUtils.lerp(idleHeadRotZ, walkHeadRotZ, mb);
            const poseHeadRotX = THREE.MathUtils.lerp(idleHeadRotX, walkHeadRotX, mb);

            const poseLeftArmX = THREE.MathUtils.lerp(idleLeftArmX, walkLeftArmX, mb);
            const poseLeftArmY = THREE.MathUtils.lerp(idleLeftArmY, walkLeftArmY, mb);
            const poseLeftArmZ = THREE.MathUtils.lerp(idleLeftArmZ, walkLeftArmZ, mb);
            const poseLeftElbowX = THREE.MathUtils.lerp(idleLeftElbowX, walkLeftElbowX, mb);
            const poseLeftElbowZ = THREE.MathUtils.lerp(idleLeftElbowZ, 0.05, mb);
            const poseLeftHandX = THREE.MathUtils.lerp(idleLeftHandX, walkLeftHandX, mb);

            const poseRightArmX = THREE.MathUtils.lerp(idleRightArmX, walkRightArmX, mb);
            const poseRightArmY = THREE.MathUtils.lerp(idleRightArmY, walkRightArmY, mb);
            const poseRightArmZ = THREE.MathUtils.lerp(idleRightArmZ, walkRightArmZ, mb);
            const poseRightElbowX = THREE.MathUtils.lerp(idleRightElbowX, walkRightElbowX, mb);
            const poseRightElbowZ = THREE.MathUtils.lerp(idleRightElbowZ, -0.05, mb);
            const poseRightHandX = THREE.MathUtils.lerp(idleRightHandX, walkRightHandX, mb);

            const poseLeftHipX = THREE.MathUtils.lerp(idleLeftHipX, walkLeftHipX, mb);
            const poseLeftKneeX = THREE.MathUtils.lerp(idleLeftKneeX, walkLeftKneeX, mb);
            const poseLeftFootX = THREE.MathUtils.lerp(idleLeftFootX, walkLeftFootX, mb);
            const poseRightHipX = THREE.MathUtils.lerp(idleRightHipX, walkRightHipX, mb);
            const poseRightKneeX = THREE.MathUtils.lerp(idleRightKneeX, walkRightKneeX, mb);
            const poseRightFootX = THREE.MathUtils.lerp(idleRightFootX, walkRightFootX, mb);

            // --- B. Diverse Per-Elf Cheering & Victory Choreography ---
            const cheerStyle: ElfCheerStyle = actor.elfCheerStyle ?? 'doubleCheer';
            const cheerRate = isCelebrating ? 7.4 : isSuspense ? 8.0 : 6.2;
            const ct = totalElapsed * cheerRate + p * 1.7;
            const perchJumpScale = isPerched ? 0.72 : 1.0;

            const toWheelX = -actor.group.position.x;
            const toWheelZ = -actor.group.position.z;
            const wheelFocusRotY = Math.atan2(toWheelX, toWheelZ);

            let cheerY = actor.baseY + pokeHop;
            let cheerBodyRotY = wheelFocusRotY;
            let cheerTorsoY = 0.45;
            let cheerTorsoRotX = 0;
            let cheerTorsoRotY = 0;
            let cheerTorsoRotZ = 0;
            let cheerHeadRotY = 0;
            let cheerHeadRotZ = 0;
            let cheerHeadRotX = -0.14;

            let cheerLeftArmZ = -2.12;
            let cheerLeftArmX = -0.34;
            let cheerLeftArmY = 0.22;
            let cheerLeftElbowX = -0.54;
            let cheerLeftElbowZ = 0;
            let cheerLeftHandX = -0.22;
            let cheerLeftHandY = 0;
            let cheerLeftHandZ = 0;

            let cheerRightArmZ = 2.12;
            let cheerRightArmX = -0.34;
            let cheerRightArmY = -0.22;
            let cheerRightElbowX = -0.54;
            let cheerRightElbowZ = 0;
            let cheerRightHandX = -0.22;
            let cheerRightHandY = 0;
            let cheerRightHandZ = 0;

            let cheerLeftHipX = 0;
            let cheerLeftKneeX = 0;
            let cheerLeftFootX = 0;
            let cheerRightHipX = 0;
            let cheerRightKneeX = 0;
            let cheerRightFootX = 0;

            if (cheerStyle === 'clap') {
              // Enthusiastic rhythmic clapping with eager knee bounce & joyful head nod
              const clapWave = Math.sin(ct * 1.35);
              const clapClose = Math.pow(Math.max(0, clapWave), 1.6);
              const clapGap = 1 - clapClose;
              const kneeBounce = Math.abs(Math.sin(ct * 0.675));
              const hopLift = isCelebrating ? Math.max(0, kneeBounce - 0.35) * 0.17 : Math.max(0, kneeBounce - 0.55) * 0.09;

              cheerY = actor.baseY + hopLift * perchJumpScale - (1 - kneeBounce) * 0.024 + pokeHop;
              cheerBodyRotY = wheelFocusRotY + Math.sin(ct * 0.35) * 0.09;
              cheerTorsoY = 0.45 + Math.cos(ct * 1.35) * 0.012;
              cheerTorsoRotX = (isCelebrating ? -0.02 : 0.14) + clapClose * 0.05;
              cheerTorsoRotY = Math.sin(ct * 0.35) * 0.08;
              cheerTorsoRotZ = Math.sin(ct * 0.675) * 0.06;
              cheerHeadRotX = -0.1 + clapClose * 0.09;
              cheerHeadRotY = Math.sin(ct * 0.4) * 0.1;
              cheerHeadRotZ = Math.sin(ct * 0.675) * 0.11;

              const armHeightX = isCelebrating ? -1.24 : -0.84;
              cheerLeftArmX = armHeightX + clapGap * 0.1;
              cheerLeftArmY = 0.12;
              cheerLeftArmZ = 0.36 - clapGap * 0.32;
              cheerLeftElbowX = -0.88 - clapClose * 0.16;
              cheerLeftElbowZ = 0.44 - clapGap * 0.34;
              cheerLeftHandX = -0.14;
              cheerLeftHandY = -0.18;
              cheerLeftHandZ = 0.24 - clapGap * 0.18;

              cheerRightArmX = armHeightX + clapGap * 0.1;
              cheerRightArmY = -0.12;
              cheerRightArmZ = -0.36 + clapGap * 0.32;
              cheerRightElbowX = -0.88 - clapClose * 0.16;
              cheerRightElbowZ = -0.44 + clapGap * 0.34;
              cheerRightHandX = -0.14;
              cheerRightHandY = 0.18;
              cheerRightHandZ = -0.24 + clapGap * 0.18;

              const bend = (1 - kneeBounce) * 0.36;
              cheerLeftHipX = -bend * 0.55;
              cheerLeftKneeX = bend;
              cheerLeftFootX = -bend * 0.45;
              cheerRightHipX = -bend * 0.55;
              cheerRightKneeX = bend;
              cheerRightFootX = -bend * 0.45;
            } else if (cheerStyle === 'fistPump') {
              // Alternating single-fist pumps high overhead while opposite hand pulls down to hip
              const beat = ct * 0.85;
              const sideSway = Math.sin(beat);
              const leftPunch = THREE.MathUtils.smoothstep(sideSway, -0.15, 0.75);
              const rightPunch = THREE.MathUtils.smoothstep(-sideSway, -0.15, 0.75);
              const punchHop = Math.pow(Math.abs(sideSway), 1.4) * (isCelebrating ? 0.19 : 0.11) * perchJumpScale;
              const crouch = (1 - Math.abs(sideSway)) * 0.32;

              cheerY = actor.baseY + punchHop - crouch * 0.08 + pokeHop;
              cheerBodyRotY = wheelFocusRotY + sideSway * 0.24;
              cheerTorsoY = 0.45 + Math.abs(sideSway) * 0.015;
              cheerTorsoRotX = -0.05 + crouch * 0.35;
              cheerTorsoRotY = sideSway * 0.26;
              cheerTorsoRotZ = -sideSway * 0.14;
              cheerHeadRotY = -sideSway * 0.1;
              cheerHeadRotZ = sideSway * 0.12;
              cheerHeadRotX = -0.16 + Math.abs(sideSway) * 0.08;

              cheerLeftArmZ = THREE.MathUtils.lerp(-0.42, -2.52, leftPunch);
              cheerLeftArmX = THREE.MathUtils.lerp(-0.22, -0.44, leftPunch);
              cheerLeftArmY = THREE.MathUtils.lerp(0.08, 0.26, leftPunch);
              cheerLeftElbowX = THREE.MathUtils.lerp(-1.26, -0.24, leftPunch);
              cheerLeftElbowZ = THREE.MathUtils.lerp(-0.1, 0.05, leftPunch);
              cheerLeftHandX = THREE.MathUtils.lerp(0.1, -0.26, leftPunch);

              cheerRightArmZ = THREE.MathUtils.lerp(0.42, 2.52, rightPunch);
              cheerRightArmX = THREE.MathUtils.lerp(-0.22, -0.44, rightPunch);
              cheerRightArmY = THREE.MathUtils.lerp(-0.08, -0.26, rightPunch);
              cheerRightElbowX = THREE.MathUtils.lerp(-1.26, -0.24, rightPunch);
              cheerRightElbowZ = THREE.MathUtils.lerp(0.1, -0.05, rightPunch);
              cheerRightHandX = THREE.MathUtils.lerp(0.1, -0.26, rightPunch);

              cheerLeftHipX = -crouch * 0.5 - leftPunch * 0.26;
              cheerLeftKneeX = crouch + leftPunch * 0.36;
              cheerLeftFootX = -(cheerLeftHipX + cheerLeftKneeX) * 0.85;
              cheerRightHipX = -crouch * 0.5 - rightPunch * 0.26;
              cheerRightKneeX = crouch + rightPunch * 0.36;
              cheerRightFootX = -(cheerRightHipX + cheerRightKneeX) * 0.85;
            } else if (cheerStyle === 'danceTwist') {
              // Jolly festive hip-twist jig with counter-rotating shoulders & alternating knee steps
              const jig = ct * 0.78;
              const twist = Math.sin(jig);
              const groove = Math.cos(jig);
              const stepPulse = Math.abs(Math.sin(jig));

              cheerY = actor.baseY + stepPulse * (isCelebrating ? 0.12 : 0.08) * perchJumpScale + pokeHop;
              cheerBodyRotY = wheelFocusRotY + twist * 0.44;
              cheerTorsoY = 0.45 + stepPulse * 0.018;
              cheerTorsoRotX = 0.04 + groove * 0.07;
              cheerTorsoRotY = -twist * 0.32;
              cheerTorsoRotZ = groove * 0.16;
              cheerHeadRotY = twist * 0.18;
              cheerHeadRotZ = -groove * 0.16;
              cheerHeadRotX = -0.1 + Math.sin(jig * 2) * 0.06;

              // Both arms groove rhythmically side-to-side together at chest/shoulder height
              cheerLeftArmZ = -0.92 - twist * 0.46;
              cheerLeftArmX = -0.58 + groove * 0.28;
              cheerLeftArmY = 0.24 - twist * 0.22;
              cheerLeftElbowX = -0.95 - Math.max(0, twist) * 0.36;
              cheerLeftHandZ = 0.2 + groove * 0.25;

              cheerRightArmZ = 0.92 - twist * 0.46;
              cheerRightArmX = -0.58 - groove * 0.28;
              cheerRightArmY = -0.24 - twist * 0.22;
              cheerRightElbowX = -0.95 - Math.max(0, -twist) * 0.36;
              cheerRightHandZ = -0.2 + groove * 0.25;

              const lLift = Math.max(0, twist);
              const rLift = Math.max(0, -twist);
              cheerLeftHipX = -0.14 - lLift * 0.38;
              cheerLeftKneeX = 0.24 + lLift * 0.68;
              cheerLeftFootX = -0.1 - lLift * 0.24;
              cheerRightHipX = -0.14 - rLift * 0.38;
              cheerRightKneeX = 0.24 + rLift * 0.68;
              cheerRightFootX = -0.1 - rLift * 0.24;
            } else if (cheerStyle === 'nervousBounce') {
              // Anxious tippy-toe rooting during the spin -> huge arms-flung-wide relief burst on win
              if (isCelebrating) {
                const winJump = Math.max(0, Math.sin(ct * 0.58));
                cheerY = actor.baseY + Math.pow(winJump, 1.2) * 0.24 * perchJumpScale + pokeHop;
                cheerBodyRotY = wheelFocusRotY + Math.sin(ct * 0.4) * 0.16;
                cheerTorsoRotX = -0.11 + Math.cos(ct * 1.1) * 0.06;
                cheerTorsoRotZ = Math.sin(ct * 0.5) * 0.1;
                cheerHeadRotX = -0.22;
                cheerHeadRotZ = Math.sin(ct * 0.55) * 0.12;

                cheerLeftArmZ = -2.22 - Math.sin(ct) * 0.26;
                cheerLeftArmX = -0.28;
                cheerLeftArmY = 0.26;
                cheerLeftElbowX = -0.4;
                cheerRightArmZ = 2.22 + Math.sin(ct) * 0.26;
                cheerRightArmX = -0.28;
                cheerRightArmY = -0.26;
                cheerRightElbowX = -0.4;

                cheerLeftHipX = -winJump * 0.24;
                cheerLeftKneeX = (1 - winJump) * 0.34;
                cheerLeftFootX = -(cheerLeftHipX + cheerLeftKneeX) * 0.7;
                cheerRightHipX = -winJump * 0.24;
                cheerRightKneeX = (1 - winJump) * 0.34;
                cheerRightFootX = -(cheerRightHipX + cheerRightKneeX) * 0.7;
              } else {
                const tippy = ct * 1.45;
                const shift = Math.sin(tippy);
                const bounce = Math.abs(Math.cos(tippy));

                cheerY = actor.baseY + bounce * 0.065 * perchJumpScale + pokeHop;
                cheerBodyRotY = wheelFocusRotY + shift * 0.07;
                cheerTorsoY = 0.445 + bounce * 0.01;
                cheerTorsoRotX = 0.23 + Math.sin(tippy * 2) * 0.04;
                cheerTorsoRotZ = shift * 0.07;
                cheerHeadRotX = -0.22 + Math.sin(tippy * 0.5) * 0.05;
                cheerHeadRotZ = Math.sin(ct * 0.45) * 0.15;
                cheerHeadRotY = Math.sin(ct * 0.35) * 0.12;

                // Mittens clasped nervously close to chin/chest
                const tremble = Math.sin(ct * 2.4) * 0.05;
                cheerLeftArmX = -1.04 + tremble;
                cheerLeftArmY = 0.22;
                cheerLeftArmZ = 0.32;
                cheerLeftElbowX = -1.16;
                cheerLeftElbowZ = 0.34;
                cheerLeftHandX = -0.32;
                cheerLeftHandY = -0.22;
                cheerLeftHandZ = 0.18;

                cheerRightArmX = -1.04 - tremble;
                cheerRightArmY = -0.22;
                cheerRightArmZ = -0.32;
                cheerRightElbowX = -1.16;
                cheerRightElbowZ = -0.34;
                cheerRightHandX = -0.32;
                cheerRightHandY = 0.22;
                cheerRightHandZ = -0.18;

                const lTip = Math.max(0, shift);
                const rTip = Math.max(0, -shift);
                cheerLeftHipX = -0.18 - lTip * 0.18;
                cheerLeftKneeX = 0.34 + lTip * 0.28;
                cheerLeftFootX = -0.12 + bounce * 0.18;
                cheerRightHipX = -0.18 - rTip * 0.18;
                cheerRightKneeX = 0.34 + rTip * 0.28;
                cheerRightFootX = -0.12 + bounce * 0.18;
              }
            } else if (cheerStyle === 'spinJump') {
              // High star-jumps with heel-kick knees & celebratory 360° pirouettes
              const rawJump = Math.sin(ct * 0.54);
              const hopAir = Math.max(0, Math.abs(rawJump) - 0.18) / 0.82;
              const crouchAmt = 1 - Math.min(1, Math.abs(rawJump) / 0.24);
              const jumpAmp = (isCelebrating ? 0.26 : isSuspense ? 0.14 : 0.19) * perchJumpScale;

              cheerY = actor.baseY + Math.pow(hopAir, 1.15) * jumpAmp - crouchAmt * 0.036 + pokeHop;
              const twirlSpeed = isCelebrating ? 3.2 : 1.7;
              cheerBodyRotY = wheelFocusRotY + (cw > 0.35 ? totalElapsed * twirlSpeed + p * 2.1 : 0);
              cheerTorsoY = 0.45 + hopAir * 0.018;
              cheerTorsoRotX = crouchAmt * 0.2 - hopAir * 0.08;
              cheerTorsoRotZ = Math.sin(ct * 0.54) * 0.1;
              cheerHeadRotX = -0.14 - hopAir * 0.08;
              cheerHeadRotZ = Math.sin(ct * 0.54) * 0.1;

              // Star-jump wide arms opening overhead at jump apex
              const armSpan = 1.48 + hopAir * 0.88;
              cheerLeftArmZ = -armSpan;
              cheerLeftArmX = -0.2 + hopAir * 0.08;
              cheerLeftArmY = 0.26;
              cheerLeftElbowX = -0.58 + hopAir * 0.32;

              cheerRightArmZ = armSpan;
              cheerRightArmX = -0.2 + hopAir * 0.08;
              cheerRightArmY = -0.26;
              cheerRightElbowX = -0.58 + hopAir * 0.32;

              // Mid-air heel-kick knees
              cheerLeftHipX = -crouchAmt * 0.3 + hopAir * 0.14;
              cheerLeftKneeX = crouchAmt * 0.62 + hopAir * 0.54;
              cheerLeftFootX = -(cheerLeftHipX + cheerLeftKneeX) * (1 - hopAir * 0.65) + hopAir * 0.2;
              cheerRightHipX = -crouchAmt * 0.3 + hopAir * 0.14;
              cheerRightKneeX = crouchAmt * 0.62 + hopAir * 0.54;
              cheerRightFootX = -(cheerRightHipX + cheerRightKneeX) * (1 - hopAir * 0.65) + hopAir * 0.2;
            } else {
              // 'doubleCheer': Classic knee-cushioned two-arms-up crowd wave
              const rawHop = Math.sin(ct * 0.5);
              const hopAir = Math.max(0, Math.abs(rawHop) - 0.22) / 0.78;
              const crouchAmt = 1 - Math.min(1, Math.abs(rawHop) / 0.28);
              const cheerJumpAmp = (isCelebrating ? 0.24 : isSuspense ? 0.12 : 0.17) * perchJumpScale;
              cheerY = actor.baseY + Math.pow(hopAir, 1.25) * cheerJumpAmp - crouchAmt * 0.032 + pokeHop;

              cheerBodyRotY = wheelFocusRotY + Math.sin(ct * 0.5) * (isCelebrating ? 0.20 : 0.10);
              cheerTorsoY = 0.45 + Math.cos(ct) * 0.015;
              cheerTorsoRotX = (isSuspense ? 0.14 : -0.04) + crouchAmt * 0.16 + Math.sin(ct) * 0.08;
              cheerTorsoRotY = Math.sin(ct * 0.5) * 0.16;
              cheerTorsoRotZ = Math.sin(ct * 0.5) * 0.09;
              cheerHeadRotY = Math.sin(ct * 0.45) * 0.14;
              cheerHeadRotZ = Math.sin(ct * 0.6) * 0.11;
              cheerHeadRotX = -0.15 + Math.sin(ct - 0.3) * 0.10;

              const altWave = i % 2 === 0 ? 0.45 : Math.PI;
              cheerLeftArmZ = -2.12 - Math.sin(ct) * 0.30;
              cheerLeftArmX = -0.34 + Math.cos(ct) * 0.20;
              cheerLeftArmY = 0.22;
              cheerLeftElbowX = -0.54 - Math.abs(Math.sin(ct - 0.25)) * 0.48;
              cheerLeftHandX = -0.22 + Math.sin(ct - 0.5) * 0.28;

              cheerRightArmZ = 2.12 + Math.sin(ct + altWave) * 0.30;
              cheerRightArmX = -0.34 + Math.cos(ct + altWave) * 0.20;
              cheerRightArmY = -0.22;
              cheerRightElbowX = -0.54 - Math.abs(Math.sin(ct + altWave - 0.25)) * 0.48;
              cheerRightHandX = -0.22 + Math.sin(ct + altWave - 0.5) * 0.28;

              cheerLeftHipX = -crouchAmt * 0.28 - hopAir * Math.max(0, Math.sin(ct * 0.5)) * 0.26;
              cheerLeftKneeX = crouchAmt * 0.56 + hopAir * Math.max(0, -Math.sin(ct * 0.5)) * 0.36;
              cheerLeftFootX = -(cheerLeftHipX + cheerLeftKneeX) * (1 - hopAir * 0.6) + hopAir * 0.18;

              cheerRightHipX = -crouchAmt * 0.28 - hopAir * Math.max(0, -Math.sin(ct * 0.5)) * 0.26;
              cheerRightKneeX = crouchAmt * 0.56 + hopAir * Math.max(0, Math.sin(ct * 0.5)) * 0.36;
              cheerRightFootX = -(cheerRightHipX + cheerRightKneeX) * (1 - hopAir * 0.6) + hopAir * 0.18;
            }

            // Blend Idle/Walk <-> Cheering smoothly
            let finalY = THREE.MathUtils.lerp(poseY, cheerY, cw);
            let finalBodyRotY = cw > 0.02 ? dampAngle(poseBodyRotY, cheerBodyRotY, cw * 14, dt) : poseBodyRotY;
            let finalTorsoY = THREE.MathUtils.lerp(poseTorsoY, cheerTorsoY, cw);
            let finalTorsoRotX = THREE.MathUtils.lerp(poseTorsoRotX, cheerTorsoRotX, cw);
            let finalTorsoRotY = THREE.MathUtils.lerp(poseTorsoRotY, cheerTorsoRotY, cw);
            let finalTorsoRotZ = THREE.MathUtils.lerp(poseTorsoRotZ, cheerTorsoRotZ, cw);
            let finalHeadRotY = THREE.MathUtils.lerp(poseHeadRotY, cheerHeadRotY, cw);
            let finalHeadRotZ = THREE.MathUtils.lerp(poseHeadRotZ, cheerHeadRotZ, cw);
            let finalHeadRotX = THREE.MathUtils.lerp(poseHeadRotX, cheerHeadRotX, cw);

            let finalLeftArmZ = THREE.MathUtils.lerp(poseLeftArmZ, cheerLeftArmZ, cw);
            let finalLeftArmX = THREE.MathUtils.lerp(poseLeftArmX, cheerLeftArmX, cw);
            let finalLeftArmY = THREE.MathUtils.lerp(poseLeftArmY, cheerLeftArmY, cw);
            let finalLeftElbowX = THREE.MathUtils.lerp(poseLeftElbowX, cheerLeftElbowX, cw);
            let finalLeftElbowZ = THREE.MathUtils.lerp(poseLeftElbowZ, cheerLeftElbowZ, cw);
            let finalLeftHandX = THREE.MathUtils.lerp(poseLeftHandX, cheerLeftHandX, cw);
            let finalLeftHandY = THREE.MathUtils.lerp(idleLeftHandY * (1 - mb), cheerLeftHandY, cw);
            let finalLeftHandZ = THREE.MathUtils.lerp(idleLeftHandZ * (1 - mb), cheerLeftHandZ, cw);

            let finalRightArmZ = THREE.MathUtils.lerp(poseRightArmZ, cheerRightArmZ, cw);
            let finalRightArmX = THREE.MathUtils.lerp(poseRightArmX, cheerRightArmX, cw);
            let finalRightArmY = THREE.MathUtils.lerp(poseRightArmY, cheerRightArmY, cw);
            let finalRightElbowX = THREE.MathUtils.lerp(poseRightElbowX, cheerRightElbowX, cw);
            let finalRightElbowZ = THREE.MathUtils.lerp(poseRightElbowZ, cheerRightElbowZ, cw);
            let finalRightHandX = THREE.MathUtils.lerp(poseRightHandX, cheerRightHandX, cw);
            let finalRightHandY = THREE.MathUtils.lerp(idleRightHandY * (1 - mb), cheerRightHandY, cw);
            let finalRightHandZ = THREE.MathUtils.lerp(idleRightHandZ * (1 - mb), cheerRightHandZ, cw);

            let finalLeftHipX = THREE.MathUtils.lerp(poseLeftHipX, cheerLeftHipX, cw);
            let finalLeftKneeX = THREE.MathUtils.lerp(poseLeftKneeX, cheerLeftKneeX, cw);
            let finalLeftFootX = THREE.MathUtils.lerp(poseLeftFootX, cheerLeftFootX, cw);
            let finalRightHipX = THREE.MathUtils.lerp(poseRightHipX, cheerRightHipX, cw);
            let finalRightKneeX = THREE.MathUtils.lerp(poseRightKneeX, cheerRightKneeX, cw);
            let finalRightFootX = THREE.MathUtils.lerp(poseRightFootX, cheerRightFootX, cw);

            // --- C. Spinner Elf Physical Wheel-Crank Windup & Knee-Driven Launch ---
            if (isSpinner && (spinPhase === 'windup' || spinFollowThrough > 0)) {
              const crankWeight =
                spinPhase === 'windup'
                  ? THREE.MathUtils.smoothstep(spinWindupTime / WINDUP_DURATION, 0, 0.35)
                  : THREE.MathUtils.smoothstep(spinFollowThrough / 0.42, 0, 1);

              let targetBodyY = finalY;
              const targetRotY = Math.atan2(-actor.group.position.x, -actor.group.position.z);
              let targetTorsoY = 0.45;
              let targetTorsoX = 0.25;
              let targetTorsoYRot = 0.22;
              let targetTorsoZ = -0.14;
              let targetLArmZ = -0.78;
              let targetLArmX = -0.82;
              let targetLElbowX = -0.75;
              let targetRArmZ = 0.95;
              let targetRArmX = -0.88;
              let targetRElbowX = -0.72;
              let targetKneeBend = 0;

              if (spinPhase === 'windup') {
                const wp = Math.min(1, spinWindupTime / WINDUP_DURATION);
                if (wp < 0.55) {
                  const g = wp / 0.55;
                  targetKneeBend = 0.48 * g;
                  targetBodyY = actor.baseY - 0.03 * g;
                  targetTorsoY = 0.45 - 0.04 * g;
                  targetTorsoX = 0.32 * g;
                  targetTorsoYRot = 0.26 * g;
                  targetTorsoZ = -0.16 * g;
                  targetLArmZ = THREE.MathUtils.lerp(-0.32, -0.78, g);
                  targetLArmX = THREE.MathUtils.lerp(-0.14, -0.85, g);
                  targetLElbowX = THREE.MathUtils.lerp(-0.56, -0.88, g);
                  targetRArmZ = THREE.MathUtils.lerp(0.32, 0.98, g);
                  targetRArmX = THREE.MathUtils.lerp(-0.16, -0.92, g);
                  targetRElbowX = THREE.MathUtils.lerp(-0.58, -0.85, g);
                } else {
                  const h = (wp - 0.55) / 0.45;
                  targetKneeBend = 0.48 * (1 - h);
                  targetBodyY = actor.baseY + Math.sin(h * Math.PI * 0.5) * 0.15;
                  targetTorsoY = THREE.MathUtils.lerp(0.41, 0.47, h);
                  targetTorsoX = THREE.MathUtils.lerp(0.32, -0.16, h);
                  targetTorsoYRot = THREE.MathUtils.lerp(0.26, -0.1, h);
                  targetTorsoZ = THREE.MathUtils.lerp(-0.16, 0.12, h);
                  targetLArmZ = THREE.MathUtils.lerp(-0.78, -2.28, h);
                  targetLArmX = THREE.MathUtils.lerp(-0.85, -0.35, h);
                  targetLElbowX = THREE.MathUtils.lerp(-0.88, -0.42, h);
                  targetRArmZ = THREE.MathUtils.lerp(0.98, 2.32, h);
                  targetRArmX = THREE.MathUtils.lerp(-0.92, -0.35, h);
                  targetRElbowX = THREE.MathUtils.lerp(-0.85, -0.42, h);
                }
              } else {
                const ft = spinFollowThrough / 0.42;
                targetBodyY = actor.baseY + ft * 0.12;
                targetTorsoY = 0.45 + ft * 0.02;
                targetTorsoX = -0.15 * ft;
                targetTorsoYRot = -0.08 * ft;
                targetTorsoZ = 0.1 * ft;
                targetLArmZ = -2.28;
                targetLArmX = -0.35;
                targetLElbowX = -0.48;
                targetRArmZ = 2.32;
                targetRArmX = -0.35;
                targetRElbowX = -0.48;
              }

              finalY = THREE.MathUtils.lerp(finalY, targetBodyY, crankWeight);
              finalBodyRotY = dampAngle(finalBodyRotY, targetRotY, crankWeight * 16, dt);
              finalTorsoY = THREE.MathUtils.lerp(finalTorsoY, targetTorsoY, crankWeight);
              finalTorsoRotX = THREE.MathUtils.lerp(finalTorsoRotX, targetTorsoX, crankWeight);
              finalTorsoRotY = THREE.MathUtils.lerp(finalTorsoRotY, targetTorsoYRot, crankWeight);
              finalTorsoRotZ = THREE.MathUtils.lerp(finalTorsoRotZ, targetTorsoZ, crankWeight);
              finalLeftArmZ = THREE.MathUtils.lerp(finalLeftArmZ, targetLArmZ, crankWeight);
              finalLeftArmX = THREE.MathUtils.lerp(finalLeftArmX, targetLArmX, crankWeight);
              finalLeftElbowX = THREE.MathUtils.lerp(finalLeftElbowX, targetLElbowX, crankWeight);
              finalRightArmZ = THREE.MathUtils.lerp(finalRightArmZ, targetRArmZ, crankWeight);
              finalRightArmX = THREE.MathUtils.lerp(finalRightArmX, targetRArmX, crankWeight);
              finalRightElbowX = THREE.MathUtils.lerp(finalRightElbowX, targetRElbowX, crankWeight);
              finalLeftHipX = THREE.MathUtils.lerp(finalLeftHipX, -targetKneeBend * 0.5, crankWeight);
              finalLeftKneeX = THREE.MathUtils.lerp(finalLeftKneeX, targetKneeBend, crankWeight);
              finalLeftFootX = THREE.MathUtils.lerp(finalLeftFootX, -targetKneeBend * 0.5, crankWeight);
              finalRightHipX = THREE.MathUtils.lerp(finalRightHipX, -targetKneeBend * 0.5, crankWeight);
              finalRightKneeX = THREE.MathUtils.lerp(finalRightKneeX, targetKneeBend, crankWeight);
              finalRightFootX = THREE.MathUtils.lerp(finalRightFootX, -targetKneeBend * 0.5, crankWeight);
            }

            // --- D. Expressive Snowball-Hit Reaction Choreography ---
            let hitWinceAmt = 0;
            let hitHatWhipX = 0;
            let hitHatWhipZ = 0;
            if (isHitReacting) {
              const hitDur = actor.elfHitDuration ?? 1.65;
              const u = THREE.MathUtils.clamp(1 - (actor.elfHitTimer ?? 0) / hitDur, 0, 1);
              const hitBlend =
                THREE.MathUtils.smoothstep(u, 0.0, 0.06) *
                (1 - THREE.MathUtils.smoothstep(u, 0.78, 1.0));
              const hitAirScale = isPerched ? 0.56 : 1.0;
              const fromYaw = actor.elfHitFromYaw ?? finalBodyRotY;
              const variant = actor.elfHitVariant ?? 0;

              let hitY = actor.baseY;
              let hitBodyRotY = fromYaw;
              let hitTorsoY = 0.45;
              let hitTorsoRotX = 0;
              let hitTorsoRotY = 0;
              let hitTorsoRotZ = 0;
              let hitHeadRotX = 0;
              let hitHeadRotY = 0;
              let hitHeadRotZ = 0;

              let hitLArmZ = -0.34;
              let hitLArmX = -0.18;
              let hitLArmY = 0.14;
              let hitLElbowX = -0.62;
              let hitLElbowZ = 0.08;
              let hitLHandX = 0;
              let hitLHandZ = 0.08;

              let hitRArmZ = 0.34;
              let hitRArmX = -0.18;
              let hitRArmY = -0.14;
              let hitRElbowX = -0.62;
              let hitRElbowZ = -0.08;
              let hitRHandX = 0;
              let hitRHandZ = -0.08;

              let hitLHipX = 0;
              let hitLKneeX = 0;
              let hitLFootX = 0;
              let hitRHipX = 0;
              let hitRKneeX = 0;
              let hitRFootX = 0;

              if (u < 0.24) {
                // Phase 1: Startled leap, backward recoil, arms flung wide, eyes squeezed shut
                const p1 = u / 0.24;
                const leap = Math.sin(p1 * Math.PI);
                hitY = actor.baseY + leap * 0.28 * hitAirScale;
                hitBodyRotY = fromYaw;
                hitTorsoY = 0.45 + leap * 0.02;
                hitTorsoRotX = -0.38 * leap;
                hitTorsoRotZ = (variant === 1 ? 0.16 : -0.14) * leap;
                hitHeadRotX = -0.34 * leap;
                hitHeadRotZ = -hitTorsoRotZ * 0.8;

                hitLArmZ = -0.45 - leap * 1.85;
                hitLArmX = -0.25 + leap * 0.15;
                hitLArmY = 0.28;
                hitLElbowX = -0.48 + leap * 0.16;

                hitRArmZ = 0.45 + leap * 1.85;
                hitRArmX = -0.25 + leap * 0.15;
                hitRArmY = -0.28;
                hitRElbowX = -0.48 + leap * 0.16;

                hitLHipX = -0.36 * leap;
                hitLKneeX = 0.64 * leap;
                hitLFootX = -0.18 * leap;
                hitRHipX = -0.36 * leap;
                hitRKneeX = 0.64 * leap;
                hitRFootX = -0.18 * leap;

                hitWinceAmt = leap * 0.96;
                hitHatWhipX = 0.48 * Math.sin(p1 * Math.PI * 1.4);
                hitHatWhipZ = -hitTorsoRotZ * 1.4;
              } else if (u < 0.72) {
                // Phase 2: Shake off snow (shimmy / 360 pirouette / dramatic hat-shield duck)
                if (u >= 0.30 && !actor.elfHitPuffed) {
                  actor.elfHitPuffed = true;
                  spawnElfSnowPuff(actor, 8);
                }
                const p2 = (u - 0.24) / 0.48;
                const env = Math.sin(p2 * Math.PI);

                if (variant === 1) {
                  // Comical 360-degree spin + dizzy head wobble at end
                  const spinEase = THREE.MathUtils.smoothstep(p2, 0.0, 0.78);
                  const bounce = Math.sin(p2 * Math.PI);
                  hitY = actor.baseY + bounce * 0.16 * hitAirScale;
                  hitBodyRotY = isPerched
                    ? fromYaw + Math.sin(p2 * Math.PI * 4) * 0.58
                    : fromYaw + spinEase * Math.PI * 2;
                  hitTorsoRotX = -0.08 * bounce;
                  hitTorsoRotZ = Math.sin(p2 * Math.PI * 3) * 0.22 * env;
                  hitHeadRotZ =
                    p2 > 0.65
                      ? Math.sin((p2 - 0.65) * Math.PI * 9) * 0.28
                      : -hitTorsoRotZ * 0.7;
                  hitHeadRotX = -0.1;

                  hitLArmZ = -1.68 * env - 0.34 * (1 - env);
                  hitLArmX = -0.22;
                  hitLElbowX = -0.45;
                  hitRArmZ = 1.68 * env + 0.34 * (1 - env);
                  hitRArmX = -0.22;
                  hitRElbowX = -0.45;

                  hitLHipX = -0.22 * bounce;
                  hitLKneeX = 0.42 * bounce;
                  hitLFootX = -0.18 * bounce;
                  hitRHipX = -0.22 * bounce;
                  hitRKneeX = 0.42 * bounce;
                  hitRFootX = -0.18 * bounce;

                  hitWinceAmt = Math.max(0, 1 - p2 * 2.2) * 0.65;
                  hitHatWhipX = 0.32 * env;
                  hitHatWhipZ = Math.cos(p2 * Math.PI * 4) * 0.42 * env;
                } else if (variant === 2) {
                  // Dramatic duck shielding hat, then quick peek toward thrower
                  const duckEnv = Math.sin(Math.min(1, p2 * 1.25) * Math.PI);
                  hitY = actor.baseY - duckEnv * 0.045 * hitAirScale;
                  hitBodyRotY = fromYaw + Math.sin(p2 * Math.PI * 3) * 0.16;
                  hitTorsoY = 0.45 - duckEnv * 0.03;
                  hitTorsoRotX = 0.34 * duckEnv;
                  hitTorsoRotZ = Math.sin(p2 * Math.PI * 5) * 0.14 * env;
                  hitHeadRotX = 0.22 * duckEnv - (p2 > 0.68 ? 0.18 : 0);
                  hitHeadRotY = p2 > 0.68 ? Math.sin(p2 * Math.PI * 4) * 0.18 : 0;

                  hitLArmX = -1.38 * duckEnv - 0.2 * (1 - duckEnv);
                  hitLArmZ = -0.58;
                  hitLArmY = 0.36;
                  hitLElbowX = -1.32 * duckEnv - 0.55 * (1 - duckEnv);
                  hitRArmX = -1.38 * duckEnv - 0.2 * (1 - duckEnv);
                  hitRArmZ = 0.58;
                  hitRArmY = -0.36;
                  hitRElbowX = -1.32 * duckEnv - 0.55 * (1 - duckEnv);

                  const kneeDuck = 0.56 * duckEnv;
                  hitLHipX = -kneeDuck * 0.52;
                  hitLKneeX = kneeDuck;
                  hitLFootX = -kneeDuck * 0.48;
                  hitRHipX = -kneeDuck * 0.52;
                  hitRKneeX = kneeDuck;
                  hitRFootX = -kneeDuck * 0.48;

                  hitWinceAmt = duckEnv * 0.85;
                  hitHatWhipX = -0.28 * duckEnv;
                  hitHatWhipZ = Math.sin(p2 * Math.PI * 5) * 0.32;
                } else {
                  // Variant 0: Brisk snow-brush shimmy shake-off!
                  const shimmy = Math.sin(p2 * Math.PI * 7);
                  const shimmyCos = Math.cos(p2 * Math.PI * 7);
                  const bounce = Math.abs(Math.sin(p2 * Math.PI * 3.5));
                  hitY = actor.baseY + bounce * 0.055 * hitAirScale;
                  hitBodyRotY = fromYaw + shimmy * 0.22 * env;
                  hitTorsoY = 0.45 + bounce * 0.015;
                  hitTorsoRotX = 0.12 * env;
                  hitTorsoRotY = shimmyCos * 0.32 * env;
                  hitTorsoRotZ = shimmy * 0.26 * env;
                  hitHeadRotZ = -shimmy * 0.34 * env;
                  hitHeadRotY = -shimmyCos * 0.22 * env;
                  hitHeadRotX = -0.06;

                  // Mittens alternating brushing snow off jacket
                  hitLArmX = -0.78 + shimmy * 0.36;
                  hitLArmY = 0.28;
                  hitLArmZ = -0.44 - Math.abs(shimmy) * 0.2;
                  hitLElbowX = -1.16 + shimmyCos * 0.25;
                  hitLHandX = -0.24;

                  hitRArmX = -0.78 - shimmy * 0.36;
                  hitRArmY = -0.28;
                  hitRArmZ = 0.44 + Math.abs(shimmy) * 0.2;
                  hitRElbowX = -1.16 - shimmyCos * 0.25;
                  hitRHandX = -0.24;

                  const kneeBounce = 0.22 + bounce * 0.22;
                  hitLHipX = -kneeBounce * 0.5;
                  hitLKneeX = kneeBounce;
                  hitLFootX = -kneeBounce * 0.5;
                  hitRHipX = -kneeBounce * 0.5;
                  hitRKneeX = kneeBounce;
                  hitRFootX = -kneeBounce * 0.5;

                  hitWinceAmt = Math.max(0, 0.55 - p2 * 0.8);
                  hitHatWhipX = shimmyCos * 0.24 * env;
                  hitHatWhipZ = -shimmy * 0.48 * env;
                }
              } else {
                // Phase 3: Happy recovery hop & cheeky wave back at the thrower
                const p3 = (u - 0.72) / 0.28;
                const hop = Math.sin(p3 * Math.PI);
                const wave = Math.sin(p3 * Math.PI * 3.5);
                const waveLag = Math.sin(p3 * Math.PI * 3.5 - 0.45);
                hitY = actor.baseY + hop * 0.08 * hitAirScale;
                hitBodyRotY = fromYaw;
                hitTorsoRotX = -0.04;
                hitTorsoRotZ = 0.08 * hop;
                hitHeadRotX = -0.08;
                hitHeadRotZ = 0.16;

                hitLArmZ = -0.36;
                hitLArmX = -0.14;
                hitLElbowX = -0.58;

                hitRArmZ = 2.02 + wave * 0.22;
                hitRArmX = -0.34;
                hitRArmY = -0.18;
                hitRElbowX = -0.62 - waveLag * 0.24;
                hitRHandZ = -0.22 + waveLag * 0.36;

                const landBend = Math.max(0, 1 - p3 * 2.4) * 0.28;
                hitLHipX = -landBend * 0.5;
                hitLKneeX = landBend;
                hitLFootX = -landBend * 0.5;
                hitRHipX = -landBend * 0.5;
                hitRKneeX = landBend;
                hitRFootX = -landBend * 0.5;

                hitHatWhipX = -0.12 * hop;
                hitHatWhipZ = -0.18;
              }

              finalY = THREE.MathUtils.lerp(finalY, hitY, hitBlend);
              finalBodyRotY = dampAngle(actor.group.rotation.y, hitBodyRotY, hitBlend * 22, dt);
              finalTorsoY = THREE.MathUtils.lerp(finalTorsoY, hitTorsoY, hitBlend);
              finalTorsoRotX = THREE.MathUtils.lerp(finalTorsoRotX, hitTorsoRotX, hitBlend);
              finalTorsoRotY = THREE.MathUtils.lerp(finalTorsoRotY, hitTorsoRotY, hitBlend);
              finalTorsoRotZ = THREE.MathUtils.lerp(finalTorsoRotZ, hitTorsoRotZ, hitBlend);
              finalHeadRotY = THREE.MathUtils.lerp(finalHeadRotY, hitHeadRotY, hitBlend);
              finalHeadRotZ = THREE.MathUtils.lerp(finalHeadRotZ, hitHeadRotZ, hitBlend);
              finalHeadRotX = THREE.MathUtils.lerp(finalHeadRotX, hitHeadRotX, hitBlend);

              finalLeftArmZ = THREE.MathUtils.lerp(finalLeftArmZ, hitLArmZ, hitBlend);
              finalLeftArmX = THREE.MathUtils.lerp(finalLeftArmX, hitLArmX, hitBlend);
              finalLeftArmY = THREE.MathUtils.lerp(finalLeftArmY, hitLArmY, hitBlend);
              finalLeftElbowX = THREE.MathUtils.lerp(finalLeftElbowX, hitLElbowX, hitBlend);
              finalLeftElbowZ = THREE.MathUtils.lerp(finalLeftElbowZ, hitLElbowZ, hitBlend);
              finalLeftHandX = THREE.MathUtils.lerp(finalLeftHandX, hitLHandX, hitBlend);
              finalLeftHandZ = THREE.MathUtils.lerp(finalLeftHandZ, hitLHandZ, hitBlend);

              finalRightArmZ = THREE.MathUtils.lerp(finalRightArmZ, hitRArmZ, hitBlend);
              finalRightArmX = THREE.MathUtils.lerp(finalRightArmX, hitRArmX, hitBlend);
              finalRightArmY = THREE.MathUtils.lerp(finalRightArmY, hitRArmY, hitBlend);
              finalRightElbowX = THREE.MathUtils.lerp(finalRightElbowX, hitRElbowX, hitBlend);
              finalRightElbowZ = THREE.MathUtils.lerp(finalRightElbowZ, hitRElbowZ, hitBlend);
              finalRightHandX = THREE.MathUtils.lerp(finalRightHandX, hitRHandX, hitBlend);
              finalRightHandZ = THREE.MathUtils.lerp(finalRightHandZ, hitRHandZ, hitBlend);

              finalLeftHipX = THREE.MathUtils.lerp(finalLeftHipX, hitLHipX, hitBlend);
              finalLeftKneeX = THREE.MathUtils.lerp(finalLeftKneeX, hitLKneeX, hitBlend);
              finalLeftFootX = THREE.MathUtils.lerp(finalLeftFootX, hitLFootX, hitBlend);
              finalRightHipX = THREE.MathUtils.lerp(finalRightHipX, hitRHipX, hitBlend);
              finalRightKneeX = THREE.MathUtils.lerp(finalRightKneeX, hitRKneeX, hitBlend);
              finalRightFootX = THREE.MathUtils.lerp(finalRightFootX, hitRFootX, hitBlend);
            }

            // --- E. Playful Snowball-Fight Throw Choreography ---
            if (isThrowing && !isHitReacting) {
              const throwDur = actor.elfThrowDuration ?? 1.05;
              const u = THREE.MathUtils.clamp(1 - (actor.elfThrowTimer ?? 0) / throwDur, 0, 1);
              const throwBlend =
                THREE.MathUtils.smoothstep(u, 0.0, 0.12) *
                (1 - THREE.MathUtils.smoothstep(u, 0.84, 1.0));
              const toPlayerYaw = Math.atan2(
                _elfThrowCamLocal.x - actor.group.position.x,
                _elfThrowCamLocal.z - actor.group.position.z
              );

              let throwY = actor.baseY;
              let throwTorsoY = 0.45;
              let throwTorsoRotX = 0;
              let throwTorsoRotY = 0;
              let throwTorsoRotZ = 0;
              let throwHeadRotX = -0.06;
              let throwHeadRotY = 0;
              let throwHeadRotZ = 0;

              let throwLArmX = -0.24;
              let throwLArmY = 0.12;
              let throwLArmZ = -0.36;
              let throwLElbowX = -0.58;
              let throwRArmX = -0.24;
              let throwRArmY = -0.12;
              let throwRArmZ = 0.36;
              let throwRElbowX = -0.58;
              let throwKneeBend = 0.14;

              if (u < 0.28) {
                const p1 = u / 0.28;
                const scoop = Math.sin(p1 * Math.PI);
                throwKneeBend = 0.12 + 0.48 * scoop;
                throwY = actor.baseY - 0.045 * scoop;
                throwTorsoY = 0.45 - 0.03 * scoop;
                throwTorsoRotX = 0.44 * scoop;
                throwTorsoRotY = 0.16 * scoop;
                throwHeadRotX = 0.18 * scoop;
                throwRArmX = -0.88 * scoop;
                throwRArmZ = 0.18;
                throwRElbowX = -0.45 - 0.35 * scoop;
                throwLArmX = -0.35 * scoop;
                throwLArmZ = -0.42;
              } else if (u < 0.54) {
                const p2 = (u - 0.28) / 0.26;
                const wind = Math.sin(p2 * Math.PI * 0.5);
                throwKneeBend = 0.2 * (1 - wind * 0.5);
                throwTorsoRotX = -0.15 * wind;
                throwTorsoRotY = -0.38 * wind;
                throwTorsoRotZ = -0.08 * wind;
                throwHeadRotY = 0.34 * wind;
                throwHeadRotX = -0.08;
                throwHeadRotZ = 0.08 * wind;
                throwLArmX = -0.96 * wind;
                throwLArmY = 0.18;
                throwLArmZ = -0.4;
                throwLElbowX = -0.38;
                throwRArmX = -2.32 * wind;
                throwRArmY = -0.2;
                throwRArmZ = 0.54;
                throwRElbowX = -1.04 * wind;
                hitHatWhipX = 0.18 * wind;
              } else {
                if (!actor.elfThrowReleased && canElfSnowFight) {
                  actor.elfThrowReleased = true;
                  actor.group.updateMatrixWorld(true);
                  if (actor.rightHand) {
                    actor.rightHand.getWorldPosition(_elfThrowHandWorld);
                  } else {
                    actor.group.getWorldPosition(_elfThrowHandWorld);
                    _elfThrowHandWorld.y += 0.96;
                  }
                  const launched = firstPerson.spawnElfSnowball(_elfThrowHandWorld, 1.0);
                  if (launched && roletaAudio.isReady()) {
                    const sp = computeSpatialActorAudio(actor, 2.0, 16.0);
                    if (sp) {
                      _audioWorldPos.set(actor.group.position.x, actor.group.position.y + 0.85, actor.group.position.z);
                      roletaAudio.playElfSnowballThrow(sp.pan, sp.vol, _audioWorldPos);
                      const pitchMul = 0.88 + ((Math.abs(actor.phase) * 1.37) % 1) * 0.28;
                      roletaAudio.playElfMurmur(sp.pan, sp.vol * 0.72, pitchMul, 'chuckle', _audioWorldPos);
                    }
                  }
                }
                const p3 = (u - 0.54) / 0.46;
                const snap = Math.min(1, p3 / 0.28);
                const easeSnap = 1 - Math.pow(1 - snap, 2);
                const hop = Math.sin(Math.min(1, p3 * 1.15) * Math.PI);
                throwY = actor.baseY + hop * 0.06;
                throwKneeBend = 0.16 * (1 - hop * 0.5);
                throwTorsoRotX = THREE.MathUtils.lerp(-0.15, 0.22, easeSnap) * (1 - p3 * 0.65);
                throwTorsoRotY = THREE.MathUtils.lerp(-0.38, 0.28, easeSnap) * (1 - p3 * 0.65);
                throwHeadRotY = THREE.MathUtils.lerp(0.34, -0.22, easeSnap) * (1 - p3 * 0.65);
                throwHeadRotX = -0.1;
                throwLArmX = THREE.MathUtils.lerp(-0.96, -0.22, easeSnap);
                throwLArmZ = -0.38;
                throwRArmX = THREE.MathUtils.lerp(-2.32, -0.28, easeSnap);
                throwRArmZ = 0.36;
                throwRElbowX = THREE.MathUtils.lerp(-1.04, -0.26, easeSnap);
                hitHatWhipX = -0.22 * Math.sin(Math.min(1, p3 * 2) * Math.PI);
              }

              if (actor.elfHeldSnowball) {
                const holdVisible = u >= 0.14 && u < 0.54;
                actor.elfHeldSnowball.visible = holdVisible;
                if (holdVisible) {
                  actor.elfHeldSnowball.scale.setScalar(
                    THREE.MathUtils.clamp((u - 0.14) / 0.1, 0.25, 1)
                  );
                }
              }

              finalY = THREE.MathUtils.lerp(finalY, throwY, throwBlend);
              finalBodyRotY = dampAngle(actor.group.rotation.y, toPlayerYaw, 16, dt);
              finalTorsoY = THREE.MathUtils.lerp(finalTorsoY, throwTorsoY, throwBlend);
              finalTorsoRotX = THREE.MathUtils.lerp(finalTorsoRotX, throwTorsoRotX, throwBlend);
              finalTorsoRotY = THREE.MathUtils.lerp(finalTorsoRotY, throwTorsoRotY, throwBlend);
              finalTorsoRotZ = THREE.MathUtils.lerp(finalTorsoRotZ, throwTorsoRotZ, throwBlend);
              finalHeadRotX = THREE.MathUtils.lerp(finalHeadRotX, throwHeadRotX, throwBlend);
              finalHeadRotY = THREE.MathUtils.lerp(finalHeadRotY, throwHeadRotY, throwBlend);
              finalHeadRotZ = THREE.MathUtils.lerp(finalHeadRotZ, throwHeadRotZ, throwBlend);

              finalLeftArmX = THREE.MathUtils.lerp(finalLeftArmX, throwLArmX, throwBlend);
              finalLeftArmY = THREE.MathUtils.lerp(finalLeftArmY, throwLArmY, throwBlend);
              finalLeftArmZ = THREE.MathUtils.lerp(finalLeftArmZ, throwLArmZ, throwBlend);
              finalLeftElbowX = THREE.MathUtils.lerp(finalLeftElbowX, throwLElbowX, throwBlend);
              finalRightArmX = THREE.MathUtils.lerp(finalRightArmX, throwRArmX, throwBlend);
              finalRightArmY = THREE.MathUtils.lerp(finalRightArmY, throwRArmY, throwBlend);
              finalRightArmZ = THREE.MathUtils.lerp(finalRightArmZ, throwRArmZ, throwBlend);
              finalRightElbowX = THREE.MathUtils.lerp(finalRightElbowX, throwRElbowX, throwBlend);

              finalLeftHipX = THREE.MathUtils.lerp(finalLeftHipX, -throwKneeBend * 0.5, throwBlend);
              finalLeftKneeX = THREE.MathUtils.lerp(finalLeftKneeX, throwKneeBend, throwBlend);
              finalLeftFootX = THREE.MathUtils.lerp(finalLeftFootX, -throwKneeBend * 0.5, throwBlend);
              finalRightHipX = THREE.MathUtils.lerp(finalRightHipX, -throwKneeBend * 0.5, throwBlend);
              finalRightKneeX = THREE.MathUtils.lerp(finalRightKneeX, throwKneeBend, throwBlend);
              finalRightFootX = THREE.MathUtils.lerp(finalRightFootX, -throwKneeBend * 0.5, throwBlend);
            } else if (actor.elfHeldSnowball) {
              actor.elfHeldSnowball.visible = false;
            }

            actor.group.position.y = THREE.MathUtils.damp(actor.group.position.y, finalY, 18, dt);
            if (
              !isActuallyWalking ||
              isCheering ||
              (isSpinner && spinPhase === 'windup') ||
              isHitReacting ||
              isThrowing
            ) {
              actor.group.rotation.y = dampAngle(
                actor.group.rotation.y,
                finalBodyRotY,
                isHitReacting || isThrowing ? 18 : 10,
                dt
              );
            }

            if (actor.torsoGroup) {
              actor.torsoGroup.position.y = THREE.MathUtils.damp(actor.torsoGroup.position.y, finalTorsoY, 14, dt);
              actor.torsoGroup.rotation.x = THREE.MathUtils.damp(actor.torsoGroup.rotation.x, finalTorsoRotX, 14, dt);
              actor.torsoGroup.rotation.y = THREE.MathUtils.damp(actor.torsoGroup.rotation.y, finalTorsoRotY, 12, dt);
              actor.torsoGroup.rotation.z = THREE.MathUtils.damp(actor.torsoGroup.rotation.z, finalTorsoRotZ, 14, dt);
            }
            if (actor.headGroup) {
              actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, finalHeadRotY, 12, dt);
              actor.headGroup.rotation.z = THREE.MathUtils.damp(actor.headGroup.rotation.z, finalHeadRotZ, 12, dt);
              actor.headGroup.rotation.x = THREE.MathUtils.damp(actor.headGroup.rotation.x, finalHeadRotX, 12, dt);
            }
            if (actor.leftArm) {
              actor.leftArm.rotation.z = THREE.MathUtils.damp(actor.leftArm.rotation.z, finalLeftArmZ, 15, dt);
              actor.leftArm.rotation.x = THREE.MathUtils.damp(actor.leftArm.rotation.x, finalLeftArmX, 15, dt);
              actor.leftArm.rotation.y = THREE.MathUtils.damp(actor.leftArm.rotation.y, finalLeftArmY, 14, dt);
            }
            if (actor.leftForearm) {
              actor.leftForearm.rotation.x = THREE.MathUtils.damp(actor.leftForearm.rotation.x, finalLeftElbowX, 16, dt);
              actor.leftForearm.rotation.z = THREE.MathUtils.damp(actor.leftForearm.rotation.z, finalLeftElbowZ, 16, dt);
            }
            if (actor.leftHand) {
              actor.leftHand.rotation.x = THREE.MathUtils.damp(actor.leftHand.rotation.x, finalLeftHandX, 18, dt);
              actor.leftHand.rotation.y = THREE.MathUtils.damp(actor.leftHand.rotation.y, finalLeftHandY, 18, dt);
              actor.leftHand.rotation.z = THREE.MathUtils.damp(actor.leftHand.rotation.z, finalLeftHandZ, 18, dt);
            }
            if (actor.rightArm) {
              actor.rightArm.rotation.z = THREE.MathUtils.damp(actor.rightArm.rotation.z, finalRightArmZ, 15, dt);
              actor.rightArm.rotation.x = THREE.MathUtils.damp(actor.rightArm.rotation.x, finalRightArmX, 15, dt);
              actor.rightArm.rotation.y = THREE.MathUtils.damp(actor.rightArm.rotation.y, finalRightArmY, 14, dt);
            }
            if (actor.rightForearm) {
              actor.rightForearm.rotation.x = THREE.MathUtils.damp(actor.rightForearm.rotation.x, finalRightElbowX, 16, dt);
              actor.rightForearm.rotation.z = THREE.MathUtils.damp(actor.rightForearm.rotation.z, finalRightElbowZ, 16, dt);
            }
            if (actor.rightHand) {
              actor.rightHand.rotation.x = THREE.MathUtils.damp(actor.rightHand.rotation.x, finalRightHandX, 18, dt);
              actor.rightHand.rotation.y = THREE.MathUtils.damp(actor.rightHand.rotation.y, finalRightHandY, 18, dt);
              actor.rightHand.rotation.z = THREE.MathUtils.damp(actor.rightHand.rotation.z, finalRightHandZ, 18, dt);
            }
            if (actor.leftLeg && actor.rightLeg) {
              actor.leftLeg.rotation.x = THREE.MathUtils.damp(actor.leftLeg.rotation.x, finalLeftHipX, 16, dt);
              actor.rightLeg.rotation.x = THREE.MathUtils.damp(actor.rightLeg.rotation.x, finalRightHipX, 16, dt);
            }
            if (actor.leftKnee && actor.rightKnee) {
              actor.leftKnee.rotation.x = THREE.MathUtils.damp(actor.leftKnee.rotation.x, finalLeftKneeX, 16, dt);
              actor.rightKnee.rotation.x = THREE.MathUtils.damp(actor.rightKnee.rotation.x, finalRightKneeX, 16, dt);
            }
            if (actor.leftFoot && actor.rightFoot) {
              actor.leftFoot.rotation.x = THREE.MathUtils.damp(actor.leftFoot.rotation.x, finalLeftFootX, 18, dt);
              actor.rightFoot.rotation.x = THREE.MathUtils.damp(actor.rightFoot.rotation.x, finalRightFootX, 18, dt);
            }
            if (actor.leftEyelid && actor.rightEyelid) {
              const blinkCycle = (totalElapsed + p * 1.9) % 3.8;
              const blinkAmt = Math.max(
                blinkCycle < 0.16 ? Math.sin((blinkCycle / 0.16) * Math.PI) : 0,
                hitWinceAmt
              );
              const openLid = isCelebrating || (isInteracting && interactStyle === 'laugh') ? -0.36 : -0.48;
              const lidRot = THREE.MathUtils.lerp(openLid, 0.42, blinkAmt);
              actor.leftEyelid.rotation.x = lidRot;
              actor.rightEyelid.rotation.x = lidRot;
            }
            if (actor.hatTipPivot) {
              const bounceTrail = isCheering
                ? Math.sin(ct - 0.6) * 0.055
                : mb > 0.05
                  ? Math.sin(gp * 2 - 0.5) * 0.045 * mb
                  : Math.sin(totalElapsed * 1.8 + p) * 0.018;
              actor.hatTipPivot.rotation.x = THREE.MathUtils.damp(
                actor.hatTipPivot.rotation.x,
                bounceTrail + finalTorsoRotX * 0.18 + hitHatWhipX,
                isHitReacting ? 16 : 10,
                dt
              );
              actor.hatTipPivot.rotation.z = THREE.MathUtils.damp(
                actor.hatTipPivot.rotation.z,
                -finalHeadRotZ * 0.28 + hitHatWhipZ,
                isHitReacting ? 16 : 10,
                dt
              );
            }
          } else if (actor.kind === 'reindeer') {
            const isMountedByPlayer = Boolean(actor.isMounted);
            const hasSprintLoop = Boolean(actor.sprintWaypoints && actor.sprintWaypoints.length > 1);
            const activePath = hasSprintLoop ? actor.sprintWaypoints! : actor.wanderWaypoints;
            let curSpeed = actor.walkSpeed ?? 0;

            if ((actor.deerStartleTimer ?? 0) > 0) {
              actor.deerStartleTimer = Math.max(0, (actor.deerStartleTimer ?? 0) - dt);
            }
            if ((actor.deerSprintTimer ?? 0) > 0) {
              actor.deerSprintTimer = Math.max(0, (actor.deerSprintTimer ?? 0) - dt);
            }
            if ((actor.deerEatTimer ?? 0) > 0) {
              actor.deerEatTimer = Math.max(0, (actor.deerEatTimer ?? 0) - dt);
            }
            if ((actor.deerHappyTimer ?? 0) > 0) {
              const prevHappy = actor.deerHappyTimer ?? 0;
              actor.deerHappyTimer = Math.max(0, prevHappy - dt);
              if (Math.floor(prevHappy * 3.2) !== Math.floor((actor.deerHappyTimer ?? 0) * 3.2)) {
                const fwdX = Math.sin(actor.group.rotation.y);
                const fwdZ = Math.cos(actor.group.rotation.y);
                spawnReindeerHappySparkles(
                  actor.group.position.x + fwdX * 0.4,
                  actor.group.position.y + 0.55,
                  actor.group.position.z + fwdZ * 0.4,
                  isLow ? 2 : 3
                );
              }
            }
            const isSprinting = isMountedByPlayer
              ? Boolean(actor.mountGallopInput) || curSpeed > 5.2
              : (actor.deerSprintTimer ?? 0) > 0;
            const startleArc =
              (actor.deerStartleTimer ?? 0) > 0
                ? Math.sin(((actor.deerStartleTimer ?? 0) / 0.26) * Math.PI)
                : 0;

            if (isSprinting && (!isMountedByPlayer || curSpeed > 4.6)) {
              actor.deerJingleCooldown = (actor.deerJingleCooldown ?? 0) - dt;
              if ((actor.deerJingleCooldown ?? 0) <= 0) {
                actor.deerJingleCooldown = isMountedByPlayer
                  ? 0.56 + Math.random() * 0.24
                  : 0.66 + Math.random() * 0.34;
                if (roletaAudio.isReady()) {
                  const sp = isMountedByPlayer
                    ? { pan: 0, vol: 0.56 }
                    : computeSpatialActorAudio(actor, 2.2, 13.0);
                  if (sp) {
                    _audioWorldPos.set(actor.group.position.x, actor.group.position.y + 0.75, actor.group.position.z);
                    const deerPitchMul = 0.86 + ((Math.abs(actor.phase) * 1.19) % 1) * 0.28;
                    roletaAudio.playReindeerSound(
                      sp.pan,
                      Math.min(1, sp.vol * 0.92),
                      Math.random() < 0.76 ? 'jingle' : 'snort',
                      deerPitchMul,
                      0.92,
                      isMountedByPlayer,
                      _audioWorldPos
                    );
                  }
                }
              }
            }

            let turnRateSignal = 0;

            if (isMountedByPlayer) {
              turnRateSignal = actor.mountTurnSignal ?? 0;
            } else if (activePath && activePath.length === 1) {
              actor.wanderTimer = (actor.wanderTimer ?? 0) - dt;
              if ((actor.wanderTimer ?? 0) <= 0) {
                actor.wanderTimer = 4.2 + ((actor.phase * 1.3) % 2.4);
                const modes: Array<'look' | 'graze' | 'shake'> = ['graze', 'look', 'shake'];
                const mIdx = Math.floor((totalElapsed * 0.32 + actor.phase * 1.7) % modes.length);
                actor.idleMode = modes[mIdx];
              }
            } else if (activePath && activePath.length > 1) {
              if (isSprinting) {
                actor.wanderState = 'walk';
              }
              actor.wanderTimer = (actor.wanderTimer ?? 0) - dt;
              const targetIdx = actor.wanderIndex ?? 0;
              const [tx, tz] = activePath[targetIdx];
              const dx = tx - actor.group.position.x;
              const dz = tz - actor.group.position.z;
              const dist = Math.hypot(dx, dz);
              const isReturningHome = hasSprintLoop && !isSprinting && targetIdx === 0;

              if (actor.wanderState === 'walk') {
                // Soft peer avoidance & lateral steering when another reindeer is right ahead
                let blockedByPeer = false;
                let steerAvoidX = 0;
                let steerAvoidZ = 0;
                const fwdX = Math.sin(actor.group.rotation.y);
                const fwdZ = Math.cos(actor.group.rotation.y);
                for (let j = 0; j < reindeerActors.length; j++) {
                  const other = reindeerActors[j];
                  if (other === actor) continue;
                  const ox = other.group.position.x - actor.group.position.x;
                  const oz = other.group.position.z - actor.group.position.z;
                  const od = Math.hypot(ox, oz);
                  if (od < 2.1 && od > 0.001 && ox * fwdX + oz * fwdZ > 0.15) {
                    if (isSprinting) {
                      const awayScale = (2.1 - od) * 1.4;
                      steerAvoidX -= (ox / od) * awayScale;
                      steerAvoidZ -= (oz / od) * awayScale;
                    } else if (od < 1.75) {
                      blockedByPeer = true;
                      break;
                    }
                  }
                }

                const cornerRadius = isSprinting ? 1.05 : isReturningHome ? 0.22 : 0.28;
                if (dist < cornerRadius || (!isSprinting && !hasSprintLoop && (actor.wanderTimer ?? 0) <= 0)) {
                  if (isSprinting) {
                    let nextIdx = (targetIdx + 1) % activePath.length;
                    if (hasSprintLoop && nextIdx === 0 && (actor.deerSprintTimer ?? 0) > 0.55) {
                      nextIdx = 1;
                    }
                    actor.wanderIndex = nextIdx;
                    actor.wanderTimer = 8.0;
                  } else if (hasSprintLoop && targetIdx !== 0) {
                    // Continue smoothly around the perimeter arc back to home station (index 0)
                    actor.wanderIndex = (targetIdx + 1) % activePath.length;
                    actor.wanderTimer = 8.0;
                  } else {
                    // Arrived at scenic waypoint or home station -> transition cleanly to idle
                    actor.wanderState = 'idle';
                    actor.wanderTimer = 3.6 + ((actor.phase * 1.7) % 2.4);
                    const modes: Array<'look' | 'graze' | 'shake'> = ['look', 'graze', 'shake'];
                    actor.idleMode = modes[Math.floor((totalElapsed + actor.phase) * 1.3) % modes.length];
                  }
                } else {
                  const steerDx = dx + steerAvoidX;
                  const steerDz = dz + steerAvoidZ;
                  const desiredYaw = Math.atan2(steerDx, steerDz);
                  let yawDiff = desiredYaw - actor.group.rotation.y;
                  while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                  while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                  turnRateSignal = yawDiff;
                  const turnTightness = isSprinting ? 5.8 : isReturningHome ? 4.4 : 3.4;
                  actor.group.rotation.y += yawDiff * (1 - Math.exp(-turnTightness * dt));

                  const startleSlowFactor =
                    (actor.deerStartleTimer ?? 0) > 0.13 ? 0.35 : 1.0;
                  const targetSpeed = blockedByPeer
                    ? 0
                    : isSprinting
                      ? 4.75 * startleSlowFactor
                      : hasSprintLoop
                        ? THREE.MathUtils.clamp(dist * 1.35, 0.95, 1.85)
                        : (actor.extraBounce ?? 0) > 0.1
                          ? 1.28
                          : 0.92;
                  const accelDamp = isSprinting ? 7.2 : 4.6;
                  curSpeed = THREE.MathUtils.damp(curSpeed, targetSpeed, accelDamp, dt);

                  const step = Math.min(dist, curSpeed * dt);
                  let nx = actor.group.position.x + Math.sin(actor.group.rotation.y) * step;
                  let nz = actor.group.position.z + Math.cos(actor.group.rotation.y) * step;

                  // Smooth collider push-out around trees, central plaza, cabin & village props
                  for (let t = 0; t < treeColliders.length; t++) {
                    const tr = treeColliders[t];
                    const tdx = nx - tr.x;
                    const tdz = nz - tr.z;
                    const tdist = Math.hypot(tdx, tdz);
                    const minD = tr.r + 0.85;
                    if (tdist < minD && tdist > 0.0001) {
                      const push = minD / tdist;
                      nx = tr.x + tdx * push;
                      nz = tr.z + tdz * push;
                    }
                  }
                  if (!isReturningHome || dist > 1.2) {
                    for (let o = 0; o < extraObstacles.length; o++) {
                      const ob = extraObstacles[o];
                      const odx = nx - ob.x;
                      const odz = nz - ob.z;
                      const odist = Math.hypot(odx, odz);
                      const minD = ob.r + 0.66;
                      if (odist < minD && odist > 0.0001) {
                        const push = minD / odist;
                        nx = ob.x + odx * push;
                        nz = ob.z + odz * push;
                      }
                    }
                  }
                  const plazaDist = Math.hypot(nx, nz);
                  if (plazaDist < 5.8 && plazaDist > 0.0001) {
                    const push = 5.8 / plazaDist;
                    nx *= push;
                    nz *= push;
                  }

                  const gy = groundHeightAt(nx, nz);
                  actor.group.position.set(nx, gy, nz);
                  actor.baseY = gy;
                }
              } else {
                curSpeed = THREE.MathUtils.damp(curSpeed, 0, 5.8, dt);
                if (hasSprintLoop && actor.baseRotY !== undefined) {
                  let yawDiff = actor.baseRotY - actor.group.rotation.y;
                  while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                  while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                  actor.group.rotation.y += yawDiff * (1 - Math.exp(-3.8 * dt));
                }
                if ((actor.wanderTimer ?? 0) <= 0) {
                  if (hasSprintLoop) {
                    actor.wanderTimer = 4.2 + ((actor.phase * 1.3) % 2.4);
                    const modes: Array<'look' | 'graze' | 'shake'> = ['graze', 'look', 'shake'];
                    const mIdx = Math.floor((totalElapsed * 0.32 + actor.phase * 1.7) % modes.length);
                    actor.idleMode = modes[mIdx];
                  } else {
                    actor.wanderState = 'walk';
                    actor.wanderIndex = (targetIdx + 1) % activePath.length;
                    actor.wanderTimer = 5.5 + ((actor.phase * 1.3) % 2.5);
                  }
                }
              }
            }

            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 1.4);
            }

            actor.walkSpeed = curSpeed;
            const moveBlend = Math.min(1, curSpeed / 0.82);
            const targetSprintBlend = isMountedByPlayer
              ? isSprinting
                ? THREE.MathUtils.clamp((curSpeed - 2.6) / 4.2, 0, 1)
                : THREE.MathUtils.clamp((curSpeed - 3.6) / 3.2, 0, 1)
              : isSprinting
                ? 1
                : THREE.MathUtils.clamp((curSpeed - 1.35) / 2.25, 0, 1);
            const sprintBlend = THREE.MathUtils.damp(
              actor.deerSprintBlend ?? 0,
              targetSprintBlend,
              isSprinting ? 8.5 : 5.2,
              dt
            );
            actor.deerSprintBlend = sprintBlend;

            const leapH = isMountedByPlayer ? (actor.mountLeapY ?? 0) : 0;
            const leapBlend = THREE.MathUtils.clamp(leapH / 0.85, 0, 1);
            const leapPitch =
              THREE.MathUtils.clamp(-(actor.mountLeapVelY ?? 0) * 0.055, -0.3, 0.26) * leapBlend;

            const prevGp = actor.gaitPhase ?? actor.phase;
            const phaseRate = THREE.MathUtils.lerp(4.6, 3.15, sprintBlend);
            actor.gaitPhase = prevGp + curSpeed * phaseRate * dt;
            const gp = actor.gaitPhase;

            // Emit powdery hoof snow kick-up particles & snow hoofstep audio at each stride beat
            const prevHoofCd = deerHoofCooldowns.get(actor) ?? 0;
            if (prevHoofCd > 0) {
              deerHoofCooldowns.set(actor, Math.max(0, prevHoofCd - dt));
            }
            if (leapH < 0.08 && curSpeed > 0.38) {
              const isGallopStep = sprintBlend > 0.42 && curSpeed > 2.3;
              const beatStep = isGallopStep ? Math.PI * 0.5 : Math.PI * 0.78;
              const prevBeat = Math.floor(prevGp / beatStep);
              const curBeat = Math.floor(gp / beatStep);
              if (curBeat !== prevBeat) {
                if (isGallopStep) {
                  const fwdX = Math.sin(actor.group.rotation.y);
                  const fwdZ = Math.cos(actor.group.rotation.y);
                  spawnDeerHoofDust(
                    actor.group.position.x,
                    actor.group.position.y,
                    actor.group.position.z,
                    fwdX,
                    fwdZ,
                    isLow ? 2 : 3
                  );
                }
                if (
                  cameraModeRef.current === 'firstPerson' &&
                  (deerHoofCooldowns.get(actor) ?? 0) <= 0 &&
                  roletaAudio.isReady()
                ) {
                  const minGap = isMountedByPlayer
                    ? isGallopStep
                      ? 0.16
                      : 0.24
                    : isGallopStep
                      ? 0.22
                      : 0.34;
                  deerHoofCooldowns.set(actor, minGap);
                  const sp = isMountedByPlayer
                    ? { pan: 0, vol: isGallopStep ? 0.68 : 0.48 }
                    : computeSpatialActorAudio(actor, 1.5, 7.2);
                  if (sp) {
                    _audioWorldPos.set(actor.group.position.x, actor.group.position.y + 0.2, actor.group.position.z);
                    const deerPitchMul = 0.86 + ((Math.abs(actor.phase) * 1.19) % 1) * 0.28;
                    const hoofIntensity = isGallopStep
                      ? THREE.MathUtils.clamp(curSpeed / 7.5, 0.72, 1.05)
                      : THREE.MathUtils.clamp(curSpeed / 4.2, 0.36, 0.65);
                    roletaAudio.playReindeerSound(
                      sp.pan,
                      sp.vol,
                      'hoof',
                      deerPitchMul,
                      hoofIntensity,
                      isMountedByPlayer,
                      _audioWorldPos
                    );
                  }
                }
              }
            }

            // Terrain slope pitch alignment
            const fwdX = Math.sin(actor.group.rotation.y);
            const fwdZ = Math.cos(actor.group.rotation.y);
            const hAhead = groundHeightAt(
              actor.group.position.x + fwdX * 0.48,
              actor.group.position.z + fwdZ * 0.48
            );
            const hBack = groundHeightAt(
              actor.group.position.x - fwdX * 0.48,
              actor.group.position.z - fwdZ * 0.48
            );
            const slopePitch = THREE.MathUtils.clamp(-Math.atan2(hAhead - hBack, 0.96), -0.24, 0.24);

            // 1) Relaxed 4-Beat Walk Gait (with proper swing knee/hock clearance)
            const flP = gp;
            const brP = gp + 0.45;
            const frP = gp + Math.PI;
            const blP = gp + Math.PI + 0.45;

            const walkFlHip = -Math.cos(flP) * 0.36;
            const walkFrHip = -Math.cos(frP) * 0.36;
            const walkBlHip = -Math.cos(blP) * 0.34;
            const walkBrHip = -Math.cos(brP) * 0.34;

            const walkFlKnee = Math.max(0, -Math.sin(flP)) * 0.68 + Math.max(0, Math.sin(flP)) * 0.08;
            const walkFrKnee = Math.max(0, -Math.sin(frP)) * 0.68 + Math.max(0, Math.sin(frP)) * 0.08;
            const walkBlHock = Math.max(0, Math.sin(blP)) * 0.22 - Math.max(0, -Math.sin(blP)) * 0.34;
            const walkBrHock = Math.max(0, Math.sin(brP)) * 0.22 - Math.max(0, -Math.sin(brP)) * 0.34;

            // 2) Full-Power Bounding Rotary Gallop Gait (staggered fore/hind pairs + deep swing tuck)
            const gFlP = gp;
            const gFrP = gp + 0.62;
            const gBlP = gp + Math.PI + 0.24;
            const gBrP = gp + Math.PI + 0.86;

            const evalGallopFrontHip = (p: number) => -Math.cos(p) * 0.78 - 0.04;
            const evalGallopFrontKnee = (p: number) =>
              Math.max(0, -Math.sin(p)) * 1.25 + Math.pow(Math.max(0, Math.sin(p)), 2) * 0.16;
            const evalGallopHindHip = (p: number) => -Math.cos(p) * 0.72 + 0.06;
            const evalGallopHindHock = (p: number) =>
              Math.max(0, Math.sin(p)) * 0.36 - Math.max(0, -Math.sin(p)) * 0.65;

            const moveFlHip = THREE.MathUtils.lerp(walkFlHip, evalGallopFrontHip(gFlP), sprintBlend);
            const moveFrHip = THREE.MathUtils.lerp(walkFrHip, evalGallopFrontHip(gFrP), sprintBlend);
            const moveBlHip = THREE.MathUtils.lerp(walkBlHip, evalGallopHindHip(gBlP), sprintBlend);
            const moveBrHip = THREE.MathUtils.lerp(walkBrHip, evalGallopHindHip(gBrP), sprintBlend);

            const moveFlKnee = THREE.MathUtils.lerp(walkFlKnee, evalGallopFrontKnee(gFlP), sprintBlend);
            const moveFrKnee = THREE.MathUtils.lerp(walkFrKnee, evalGallopFrontKnee(gFrP), sprintBlend);
            const moveBlHock = THREE.MathUtils.lerp(walkBlHock, evalGallopHindHock(gBlP), sprintBlend);
            const moveBrHock = THREE.MathUtils.lerp(walkBrHock, evalGallopHindHock(gBrP), sprintBlend);

            // Expressive Idle Poses (look around, snow grazing, antler shake, ear flicks, tail wags)
            const idleClock = totalElapsed * 1.2 + actor.phase;
            const earFlick = Math.pow(Math.max(0, Math.sin(totalElapsed * 1.55 + actor.phase * 2.1)), 14);
            const grazeWave =
              actor.idleMode === 'graze' && !isCheering && !isSprinting && !isMountedByPlayer
                ? THREE.MathUtils.smoothstep(Math.sin(idleClock * 0.65), -0.1, 0.75)
                : 0;
            const shakeEnv =
              actor.idleMode === 'shake' && !isSprinting && !isMountedByPlayer
                ? Math.pow(Math.max(0, Math.sin(totalElapsed * 0.8 + actor.phase)), 6)
                : 0;

            const idleNeckX = isCheering
              ? -0.08 + Math.sin(totalElapsed * 4.5 + actor.phase) * 0.06
              : isMountedByPlayer
                ? 0.28 + Math.sin(idleClock * 0.9) * 0.03
                : grazeWave * 0.68 + Math.sin(idleClock * 0.9) * 0.04;
            const idleHeadX = isCheering
              ? -0.12 + Math.sin(totalElapsed * 5.0 + actor.phase) * 0.09
              : isMountedByPlayer
                ? -0.14 + Math.sin(idleClock * 1.1) * 0.035
                : grazeWave * 0.22 +
                  Math.sin(totalElapsed * 4.6 + actor.phase) * 0.055 * grazeWave +
                  Math.sin(idleClock * 1.1) * 0.05;
            const idleHeadY = isCheering
              ? Math.sin(totalElapsed * 2.2 + actor.phase) * 0.16
              : isMountedByPlayer
                ? Math.sin(idleClock * 0.45) * 0.12
                : Math.sin(idleClock * 0.52) * 0.32 + Math.sin(idleClock * 2.1) * 0.12 * grazeWave;
            const idleHeadZ =
              Math.sin(idleClock * 0.42 + 1.0) * 0.08 +
              Math.sin(totalElapsed * 13.0 + actor.phase) * 0.18 * shakeEnv;

            // Body suspension bounce, spine bounding pitch & aerodynamic turn bank
            const walkBodyY = Math.abs(Math.sin(gp * 2)) * 0.028;
            const gallopBodyY = 0.03 + Math.pow(Math.abs(Math.sin(gp + 0.35)), 1.35) * 0.145;
            const targetBodyY =
              THREE.MathUtils.lerp(walkBodyY, gallopBodyY, sprintBlend) * moveBlend * (1 - leapBlend * 0.75) +
              Math.sin(idleClock * 1.3) * 0.008 * (1 - moveBlend) +
              startleArc * 0.09;

            const targetBank = THREE.MathUtils.clamp(-turnRateSignal * 0.42, -0.24, 0.24) * sprintBlend;
            actor.deerBankAngle = THREE.MathUtils.damp(actor.deerBankAngle ?? 0, targetBank, 8, dt);

            const eatRem = actor.deerEatTimer ?? 0;
            const happyBlend = THREE.MathUtils.clamp((actor.deerHappyTimer ?? 0) / 1.2, 0, 1);
            let eatNeckDelta = 0;
            let eatHeadDelta = 0;
            let eatBodyHop = 0;
            if (eatRem > 0) {
              if (eatRem > 0.65) {
                const chewEnv = Math.sin(((eatRem - 0.65) / 1.0) * Math.PI);
                eatNeckDelta = 0.22 * chewEnv;
                eatHeadDelta = (0.14 + Math.sin(totalElapsed * 24.0) * 0.14) * chewEnv;
              } else {
                const nodEnv = Math.sin((eatRem / 0.65) * Math.PI);
                eatNeckDelta = -0.18 * nodEnv;
                eatHeadDelta = -0.22 * nodEnv + Math.sin(totalElapsed * 14.0) * 0.08 * nodEnv;
                eatBodyHop = Math.max(0, Math.sin((eatRem / 0.65) * Math.PI * 2)) * 0.095;
              }
            }

            if (actor.deerMixer && actor.deerActions && actor.deerClipWeights) {
              const isCelebration = isCheering || happyBlend > 0.05 || startleArc > 0.15;
              const isGrazing =
                !isCelebration &&
                !isMountedByPlayer &&
                moveBlend < 0.08 &&
                (eatRem > 0 || actor.idleMode === 'graze');
              const isGallop = !isCelebration && moveBlend >= 0.08 && sprintBlend > 0.45;
              const isPrance =
                !isCelebration &&
                !isGallop &&
                moveBlend >= 0.08 &&
                (sprintBlend > 0.12 || curSpeed > 1.35);
              const isWalk = !isCelebration && !isGallop && !isPrance && moveBlend >= 0.08;
              const isIdle = !isCelebration && !isGrazing && !isGallop && !isPrance && !isWalk;

              const targets: Record<string, number> = {
                idle: isIdle ? 1 : 0,
                walk: isWalk ? 1 : 0,
                prance: isPrance ? 1 : 0,
                gallop: isGallop ? 1 : 0,
                graze: isGrazing ? 1 : 0,
                celebrate: isCelebration ? 1 : 0,
              };

              const timeScales: Record<string, number> = {
                idle: 1.0,
                walk: THREE.MathUtils.clamp(curSpeed / 0.85, 0.72, 1.85),
                prance: THREE.MathUtils.clamp(curSpeed / 2.2, 0.82, 1.55),
                gallop: THREE.MathUtils.clamp(curSpeed / 4.8, 0.85, 1.65),
                graze: eatRem > 0 ? 1.35 : 1.0,
                celebrate: 1.15,
              };

              let weightSum = 0;
              for (const key of Object.keys(actor.deerActions)) {
                const prevW = actor.deerClipWeights[key] ?? 0;
                const nextW = THREE.MathUtils.damp(prevW, targets[key] ?? 0, 9.5, dt);
                actor.deerClipWeights[key] = nextW;
                weightSum += nextW;
              }

              const invSum = weightSum > 1e-4 ? 1 / weightSum : 1;
              for (const [key, action] of Object.entries(actor.deerActions)) {
                const w = (actor.deerClipWeights[key] ?? 0) * invSum;
                action.setEffectiveWeight(w);
                action.setEffectiveTimeScale(timeScales[key] ?? 1.0);
                action.paused = w < 0.002;
              }

              actor.deerMixer.update(dt);

              const shakeEnv =
                actor.idleMode === 'shake' && !isSprinting && !isMountedByPlayer
                  ? Math.pow(Math.max(0, Math.sin(totalElapsed * 0.8 + actor.phase)), 6)
                  : 0;

              if (actor.deerNeckBone) {
                const pitchDelta = isMountedByPlayer
                  ? THREE.MathUtils.lerp(0.24, 0.34, sprintBlend)
                  : eatRem > 0
                    ? eatNeckDelta * 0.65
                    : 0;
                if (Math.abs(pitchDelta) > 0.001) {
                  _deerDeltaQuat.setFromAxisAngle(_deerAxisX, pitchDelta);
                  actor.deerNeckBone.quaternion.multiply(_deerDeltaQuat);
                }
              }
              if (actor.deerHeadBone) {
                const pitchDelta = isMountedByPlayer
                  ? -THREE.MathUtils.lerp(0.16, 0.24, sprintBlend)
                  : eatRem > 0
                    ? eatHeadDelta * 0.65
                    : 0;
                const yawDelta = isMountedByPlayer
                  ? THREE.MathUtils.clamp(turnRateSignal * 0.28, -0.26, 0.26)
                  : shakeEnv > 0.02
                    ? Math.sin(totalElapsed * 13.0 + actor.phase) * 0.18 * shakeEnv
                    : 0;

                if (Math.abs(pitchDelta) > 0.001) {
                  _deerDeltaQuat.setFromAxisAngle(_deerAxisX, pitchDelta);
                  actor.deerHeadBone.quaternion.multiply(_deerDeltaQuat);
                }
                if (Math.abs(yawDelta) > 0.001) {
                  _deerDeltaQuat.setFromAxisAngle(_deerAxisZ, yawDelta);
                  actor.deerHeadBone.quaternion.multiply(_deerDeltaQuat);
                }
              }
            } else if (actor.legs) {
              const moveFlHip = Math.sin(gp) * 0.62;
              const moveFrHip = -Math.sin(gp) * 0.62;
              const moveBlHip = -Math.sin(gp) * 0.58;
              const moveBrHip = Math.sin(gp) * 0.58;

              const moveFlKnee = Math.max(0, -Math.sin(gp)) * 0.88;
              const moveFrKnee = Math.max(0, Math.sin(gp)) * 0.88;
              const moveBlHock = Math.max(0, Math.sin(gp)) * 0.74;
              const moveBrHock = Math.max(0, -Math.sin(gp)) * 0.74;

              const grazeFrontStance =
                (actor.idleMode === 'graze' && moveBlend < 0.08 ? 1 : 0) * (1 - moveBlend);
              let flHip = THREE.MathUtils.lerp(0.03 - grazeFrontStance * 0.1, moveFlHip, moveBlend);
              let frHip = THREE.MathUtils.lerp(-0.03 + grazeFrontStance * 0.1, moveFrHip, moveBlend);
              let blHip = THREE.MathUtils.lerp(-0.02, moveBlHip, moveBlend);
              let brHip = THREE.MathUtils.lerp(0.02, moveBrHip, moveBlend);

              let flKnee = moveFlKnee * moveBlend;
              let frKnee = moveFrKnee * moveBlend;
              let blHock = moveBlHock * moveBlend;
              let brHock = moveBrHock * moveBlend;

              if (leapBlend > 0.01) {
                flHip = THREE.MathUtils.lerp(flHip, -0.74, leapBlend);
                frHip = THREE.MathUtils.lerp(frHip, -0.62, leapBlend);
                blHip = THREE.MathUtils.lerp(blHip, 0.52, leapBlend);
                brHip = THREE.MathUtils.lerp(brHip, 0.46, leapBlend);
                flKnee = THREE.MathUtils.lerp(flKnee, 1.18, leapBlend);
                frKnee = THREE.MathUtils.lerp(frKnee, 1.04, leapBlend);
                blHock = THREE.MathUtils.lerp(blHock, -0.45, leapBlend);
                brHock = THREE.MathUtils.lerp(brHock, -0.4, leapBlend);
              }

              if (startleArc > 0.01) {
                flHip = THREE.MathUtils.lerp(flHip, -0.78, startleArc * 0.85);
                frHip = THREE.MathUtils.lerp(frHip, -0.62, startleArc * 0.85);
                blHip = THREE.MathUtils.lerp(blHip, -0.2, startleArc * 0.55);
                brHip = THREE.MathUtils.lerp(brHip, -0.15, startleArc * 0.55);
                flKnee = THREE.MathUtils.lerp(flKnee, 1.15, startleArc * 0.9);
                frKnee = THREE.MathUtils.lerp(frKnee, 0.92, startleArc * 0.9);
                blHock = THREE.MathUtils.lerp(blHock, -0.28, startleArc * 0.55);
                brHock = THREE.MathUtils.lerp(brHock, -0.24, startleArc * 0.55);
              }

              const hipDamp = sprintBlend > 0.2 || startleArc > 0.05 || leapBlend > 0.05 ? 20 : 12;
              const kneeDamp = sprintBlend > 0.2 || startleArc > 0.05 || leapBlend > 0.05 ? 22 : 14;
              actor.legs.fl.upper.rotation.x = THREE.MathUtils.damp(
                actor.legs.fl.upper.rotation.x,
                flHip,
                hipDamp,
                dt
              );
              actor.legs.fr.upper.rotation.x = THREE.MathUtils.damp(
                actor.legs.fr.upper.rotation.x,
                frHip,
                hipDamp,
                dt
              );
              actor.legs.bl.upper.rotation.x = THREE.MathUtils.damp(
                actor.legs.bl.upper.rotation.x,
                blHip,
                hipDamp,
                dt
              );
              actor.legs.br.upper.rotation.x = THREE.MathUtils.damp(
                actor.legs.br.upper.rotation.x,
                brHip,
                hipDamp,
                dt
              );

              actor.legs.fl.lower.rotation.x = THREE.MathUtils.damp(
                actor.legs.fl.lower.rotation.x,
                flKnee,
                kneeDamp,
                dt
              );
              actor.legs.fr.lower.rotation.x = THREE.MathUtils.damp(
                actor.legs.fr.lower.rotation.x,
                frKnee,
                kneeDamp,
                dt
              );
              actor.legs.bl.lower.rotation.x = THREE.MathUtils.damp(
                actor.legs.bl.lower.rotation.x,
                blHock,
                kneeDamp,
                dt
              );
              actor.legs.br.lower.rotation.x = THREE.MathUtils.damp(
                actor.legs.br.lower.rotation.x,
                brHock,
                kneeDamp,
                dt
              );

              if (actor.neckGroup) {
                const idleNeckX = 0;
                const moveNeckX = isMountedByPlayer
                  ? THREE.MathUtils.lerp(0.34, 0.48, sprintBlend)
                  : THREE.MathUtils.lerp(0.08, 0.36, sprintBlend);
                const targetNeckX =
                  THREE.MathUtils.lerp(idleNeckX, moveNeckX, moveBlend) -
                  startleArc * (isMountedByPlayer ? 0.06 : 0.24) +
                  eatNeckDelta;
                actor.neckGroup.rotation.x = THREE.MathUtils.damp(
                  actor.neckGroup.rotation.x,
                  targetNeckX,
                  12,
                  dt
                );
              }
              if (actor.headGroup) {
                const idleHeadX = 0;
                const moveHeadX = isMountedByPlayer
                  ? -THREE.MathUtils.lerp(0.18, 0.29, sprintBlend)
                  : -THREE.MathUtils.lerp(0.06, 0.28, sprintBlend);
                const targetHeadX =
                  THREE.MathUtils.lerp(idleHeadX, moveHeadX, moveBlend) +
                  startleArc * 0.12 +
                  eatHeadDelta;
                const targetHeadY = THREE.MathUtils.lerp(
                  0,
                  THREE.MathUtils.clamp(turnRateSignal * 0.36, -0.32, 0.32),
                  sprintBlend
                );
                actor.headGroup.rotation.x = THREE.MathUtils.damp(
                  actor.headGroup.rotation.x,
                  targetHeadX,
                  14,
                  dt
                );
                actor.headGroup.rotation.y = THREE.MathUtils.damp(
                  actor.headGroup.rotation.y,
                  targetHeadY,
                  8,
                  dt
                );
              }
              if (actor.tailGroup) {
                const tailWag =
                  Math.sin(totalElapsed * (7.5 + sprintBlend * 6.5) + actor.phase) *
                  (0.14 * moveBlend + 0.06);
                actor.tailGroup.rotation.z = tailWag;
              }
              if (actor.leftEar && actor.rightEar) {
                const earBase = sprintBlend * 0.14;
                actor.leftEar.rotation.z = 1.02 + earBase;
                actor.rightEar.rotation.z = -1.02 - earBase;
              }
            }

            if (actor.bodyGroup) {
              const gallopSpinePitch = -Math.cos(gp + 0.25) * 0.16 * sprintBlend * moveBlend;
              const targetBodyX = actor.legs
                ? slopePitch + gallopSpinePitch - startleArc * 0.28 + leapPitch
                : slopePitch + leapPitch - startleArc * 0.24;
              const targetBodyZ = actor.legs
                ? (actor.deerBankAngle ?? 0) + Math.sin(gp) * 0.022 * sprintBlend
                : actor.deerBankAngle ?? 0;

              actor.bodyGroup.position.y = THREE.MathUtils.damp(
                actor.bodyGroup.position.y,
                actor.legs ? targetBodyY + eatBodyHop : eatBodyHop + startleArc * 0.09,
                14,
                dt
              );
              actor.bodyGroup.rotation.x = THREE.MathUtils.damp(
                actor.bodyGroup.rotation.x,
                targetBodyX,
                12,
                dt
              );
              actor.bodyGroup.rotation.z = THREE.MathUtils.damp(
                actor.bodyGroup.rotation.z,
                targetBodyZ,
                11,
                dt
              );
            }
          } else if (actor.kind === 'snowman') {
            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 1.75);
            }
            const b = actor.extraBounce ?? 0;
            const bounceEnv = Math.sin(b * Math.PI);
            actor.group.position.y =
              actor.baseY + Math.abs(Math.sin(b * Math.PI * 2)) * 0.16;
            actor.group.rotation.z =
              Math.sin(t * 0.5) * 0.03 + Math.sin(b * Math.PI * 4) * 0.11 * bounceEnv;
          } else if (actor.kind === 'fox') {
            if ((actor.wildlifeStartleTimer ?? 0) > 0) {
              actor.wildlifeStartleTimer = Math.max(0, (actor.wildlifeStartleTimer ?? 0) - dt);
            }
            if ((actor.wildlifeFleeTimer ?? 0) > 0) {
              actor.wildlifeFleeTimer = Math.max(0, (actor.wildlifeFleeTimer ?? 0) - dt);
            }
            if ((actor.wildlifePetTimer ?? 0) > 0) {
              actor.wildlifePetTimer = Math.max(0, (actor.wildlifePetTimer ?? 0) - dt);
            }
            if ((actor.treatEatTimer ?? 0) > 0) {
              actor.treatEatTimer = Math.max(0, (actor.treatEatTimer ?? 0) - dt);
            }
            if ((actor.treatHappyTimer ?? 0) > 0) {
              actor.treatHappyTimer = Math.max(0, (actor.treatHappyTimer ?? 0) - dt);
            }
            const isFleeing = (actor.wildlifeFleeTimer ?? 0) > 0;
            const isEatingTreat = (actor.treatEatTimer ?? 0) > 0 && !isFleeing;
            const isPetted = ((actor.wildlifePetTimer ?? 0) > 0 || isEatingTreat) && !isFleeing;
            const petElapsed = isEatingTreat
              ? 1.85 - (actor.treatEatTimer ?? 0)
              : isPetted
                ? 2.55 - (actor.wildlifePetTimer ?? 0)
                : 0;
            const petProgress = isEatingTreat ? petElapsed / 1.85 : isPetted ? petElapsed / 2.55 : 0;
            const petEnvelope = isPetted
              ? Math.sin(Math.min(1, petProgress * 4.5) * Math.PI * 0.5) *
                Math.sin(Math.min(1, (1 - petProgress) * 3.5) * Math.PI * 0.5)
              : 0;
            const startleProgress =
              (actor.wildlifeStartleTimer ?? 0) > 0
                ? 1 - (actor.wildlifeStartleTimer ?? 0) / 0.28
                : 0;
            const startleArc =
              (actor.wildlifeStartleTimer ?? 0) > 0 ? Math.sin(startleProgress * Math.PI) : 0;

            let playerCloseToFox = false;
            if (trackPlayerPetProximity && !isFleeing) {
              const pdx = _petCamLocal.x - actor.group.position.x;
              const pdz = _petCamLocal.z - actor.group.position.z;
              playerCloseToFox = pdx * pdx + pdz * pdz <= 2.2 * 2.2;
            }

            const waypoints = actor.wanderWaypoints;
            let curSpeed = actor.walkSpeed ?? 0;

            if (isPetted) {
              curSpeed = THREE.MathUtils.damp(curSpeed, 0, 14, dt);
              actor.wanderState = 'idle';
              actor.wanderTimer = Math.max(actor.wanderTimer ?? 0, 1.4);
              if (actor.wildlifePetSourceYaw !== undefined) {
                let dYaw = actor.wildlifePetSourceYaw - actor.group.rotation.y;
                while (dYaw > Math.PI) dYaw -= Math.PI * 2;
                while (dYaw < -Math.PI) dYaw += Math.PI * 2;
                actor.group.rotation.y += dYaw * Math.min(1, dt * 6.5);
              }
            } else if (playerCloseToFox) {
              // Pause attentively so the player can easily pet or feed the friendly fox
              curSpeed = THREE.MathUtils.damp(curSpeed, 0, 12, dt);
              actor.wanderState = 'idle';
              actor.wanderTimer = Math.max(actor.wanderTimer ?? 0, 1.1);
            } else if (waypoints && waypoints.length > 1) {
              actor.wanderTimer = (actor.wanderTimer ?? 0) - dt;
              const targetIdx = actor.wanderIndex ?? 0;
              const [tx, tz] = waypoints[targetIdx];
              const dx = tx - actor.group.position.x;
              const dz = tz - actor.group.position.z;
              const dist = Math.hypot(dx, dz);

              if (actor.wanderState === 'walk' || isFleeing) {
                actor.wanderState = 'walk';
                const arriveDist = isFleeing ? 0.78 : 0.48;
                if (dist < arriveDist || (actor.wanderTimer ?? 0) <= 0) {
                  if (isFleeing) {
                    // Keep bolting across waypoints continuously while startled
                    actor.wanderIndex = (targetIdx + 1) % waypoints.length;
                    actor.wanderTimer = 7.5;
                  } else {
                    actor.wanderState = 'idle';
                    actor.wanderTimer = 2.6 + ((actor.phase * 1.4) % 2.2);
                  }
                } else {
                  const startleSlowFactor =
                    (actor.wildlifeStartleTimer ?? 0) > 0.16 ? 0.4 : 1.0;
                  const targetSpeed = isFleeing
                    ? 4.65 * startleSlowFactor
                    : (actor.extraBounce ?? 0) > 0.1
                      ? 2.65
                      : 1.85;
                  const accelDamp = isFleeing ? 9.5 : 6.2;
                  const turnRate = isFleeing ? 8.6 : 5.6;
                  curSpeed = THREE.MathUtils.damp(curSpeed, targetSpeed, accelDamp, dt);
                  stepWoodlandMover(actor, tx, tz, curSpeed, turnRate, dt);
                }
              } else {
                curSpeed = THREE.MathUtils.damp(curSpeed, 0, 8.0, dt);
                if ((actor.wanderTimer ?? 0) <= 0) {
                  actor.wanderState = 'walk';
                  actor.wanderIndex = (targetIdx + 1) % waypoints.length;
                  actor.wanderTimer = 7.5 + ((actor.phase * 1.7) % 3.2);
                }
              }
            }

            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 1.2);
            }

            actor.walkSpeed = curSpeed;
            const fleeBlend = THREE.MathUtils.damp(
              actor.wildlifeFleeBlend ?? 0,
              isFleeing ? 1 : 0,
              isFleeing ? 10 : 5,
              dt
            );
            actor.wildlifeFleeBlend = fleeBlend;

            const moveBlend = Math.min(1, curSpeed / 1.55);
            const prevGp = actor.gaitPhase ?? actor.phase;
            const cadenceRate = THREE.MathUtils.lerp(6.4, 5.2, fleeBlend);
            actor.gaitPhase = prevGp + curSpeed * cadenceRate * dt;
            const gp = actor.gaitPhase;

            // Emit powdery paw snow kick-ups on bounding strides when startled
            if (fleeBlend > 0.45 && curSpeed > 2.6) {
              const prevBeat = Math.floor(prevGp / (Math.PI * 0.75));
              const curBeat = Math.floor(gp / (Math.PI * 0.75));
              if (curBeat !== prevBeat) {
                const fX = Math.sin(actor.group.rotation.y);
                const fZ = Math.cos(actor.group.rotation.y);
                spawnDeerHoofDust(
                  actor.group.position.x,
                  actor.baseY,
                  actor.group.position.z,
                  fX,
                  fZ,
                  1
                );
              }
            }

            // Terrain slope pitch alignment
            const fwdX = Math.sin(actor.group.rotation.y);
            const fwdZ = Math.cos(actor.group.rotation.y);
            const hAhead = groundHeightAt(
              actor.group.position.x + fwdX * 0.35,
              actor.group.position.z + fwdZ * 0.35
            );
            const hBack = groundHeightAt(
              actor.group.position.x - fwdX * 0.35,
              actor.group.position.z - fwdZ * 0.35
            );
            const slopePitch = THREE.MathUtils.clamp(-Math.atan2(hAhead - hBack, 0.7), -0.24, 0.24);

            const foxPetHop = isPetted ? Math.abs(Math.sin(totalElapsed * 7.5)) * 0.035 * petEnvelope : 0;
            actor.group.position.y = THREE.MathUtils.damp(
              actor.group.position.y,
              actor.baseY + startleArc * 0.22 + foxPetHop,
              22,
              dt
            );

            const foxClock = totalElapsed * 1.35 + actor.phase * 2.3;
            const idleCycle = foxClock % 7.0;
            const isSniffing =
              !isPetted && !playerCloseToFox && !isCheering && !isFleeing && moveBlend < 0.2 && idleCycle < 3.4;
            const sniffDip = isSniffing
              ? THREE.MathUtils.smoothstep(Math.sin((idleCycle / 3.4) * Math.PI), 0.0, 0.45)
              : 0;

            // Horizontal quadruped spine with crisp trot/gallop suspension, shock flinch & cozy pet lean
            if (actor.bodyGroup) {
              const breathe = Math.sin(foxClock * 1.8);
              const trotBobY =
                Math.abs(Math.sin(gp * 2)) * THREE.MathUtils.lerp(0.028, 0.085, fleeBlend) * moveBlend;
              const cheerBounceY = isCheering && moveBlend < 0.2
                ? Math.abs(Math.sin(totalElapsed * 6.5 + actor.phase)) * 0.045
                : 0;
              const petBounceY = isPetted
                ? -0.028 * petEnvelope + Math.sin(totalElapsed * 8.0) * 0.012 * petEnvelope
                : 0;
              const targetBodyX =
                slopePitch +
                Math.sin(gp * 2) * THREE.MathUtils.lerp(0.045, 0.135, fleeBlend) * moveBlend +
                sniffDip * 0.14 * (1 - moveBlend) -
                petEnvelope * 0.09 -
                startleArc * 0.24;

              actor.bodyGroup.position.y = THREE.MathUtils.damp(
                actor.bodyGroup.position.y,
                trotBobY + cheerBounceY + petBounceY,
                16,
                dt
              );
              actor.bodyGroup.scale.y = 1.0 + breathe * 0.018 * (1 - moveBlend) - petEnvelope * 0.04;
              actor.bodyGroup.scale.x = 1.0 - breathe * 0.01 * (1 - moveBlend) + petEnvelope * 0.03;
              actor.bodyGroup.rotation.x = THREE.MathUtils.damp(actor.bodyGroup.rotation.x, targetBodyX, 14, dt);
              actor.bodyGroup.rotation.z = THREE.MathUtils.damp(
                actor.bodyGroup.rotation.z,
                Math.sin(gp) * THREE.MathUtils.lerp(0.038, 0.065, fleeBlend) * moveBlend +
                  Math.sin(totalElapsed * 4.5) * 0.06 * petEnvelope,
                12,
                dt
              );
            }

            // Articulated 2-joint quadruped trot -> frantic bounding gallop when fleeing
            if (actor.foxLegs) {
              const flP = gp;
              const brP = gp + THREE.MathUtils.lerp(0.35, 0.65, fleeBlend);
              const frP = gp + THREE.MathUtils.lerp(Math.PI, 0.48, fleeBlend);
              const blP = gp + Math.PI + THREE.MathUtils.lerp(0.35, 0.55, fleeBlend);

              const strideAmp = 1 + fleeBlend * 0.44;
              const evalFrontHip = (p: number) => -Math.cos(p) * 0.5 * strideAmp;
              const evalFrontKnee = (p: number) =>
                Math.max(0, -Math.sin(p)) * (0.74 + fleeBlend * 0.38);
              const evalHindHip = (p: number) => -Math.cos(p) * 0.46 * strideAmp;
              const evalHindHock = (p: number) =>
                -Math.max(0, -Math.sin(p)) * (0.64 + fleeBlend * 0.32);

              const idleFrontSpread = sniffDip * 0.12 * (1 - moveBlend);
              const legDamp = fleeBlend > 0.2 ? 22 : 16;
              actor.foxLegs.fl.upper.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.fl.upper.rotation.x,
                THREE.MathUtils.lerp(-idleFrontSpread, evalFrontHip(flP), moveBlend),
                legDamp,
                dt
              );
              actor.foxLegs.fr.upper.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.fr.upper.rotation.x,
                THREE.MathUtils.lerp(-idleFrontSpread * 0.5, evalFrontHip(frP), moveBlend),
                legDamp,
                dt
              );
              actor.foxLegs.bl.upper.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.bl.upper.rotation.x,
                evalHindHip(blP) * moveBlend,
                legDamp,
                dt
              );
              actor.foxLegs.br.upper.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.br.upper.rotation.x,
                evalHindHip(brP) * moveBlend,
                legDamp,
                dt
              );

              actor.foxLegs.fl.lower.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.fl.lower.rotation.x,
                evalFrontKnee(flP) * moveBlend,
                legDamp + 2,
                dt
              );
              actor.foxLegs.fr.lower.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.fr.lower.rotation.x,
                evalFrontKnee(frP) * moveBlend,
                legDamp + 2,
                dt
              );
              actor.foxLegs.bl.lower.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.bl.lower.rotation.x,
                evalHindHock(blP) * moveBlend,
                legDamp + 2,
                dt
              );
              actor.foxLegs.br.lower.rotation.x = THREE.MathUtils.damp(
                actor.foxLegs.br.lower.rotation.x,
                evalHindHock(brP) * moveBlend,
                legDamp + 2,
                dt
              );
            }

            // Articulated neck & head: lean into gentle hand pets or look curiously toward nearby player
            const idleHeadYaw = isPetted
              ? Math.sin(totalElapsed * 4.4) * 0.14
              : isCheering
                ? Math.sin(totalElapsed * 3.5 + actor.phase) * 0.2
                : Math.sin(foxClock * 0.65) * 0.36 + Math.sin(foxClock * 1.4) * 0.14;
            const idleHeadRoll = isPetted
              ? Math.sin(totalElapsed * 3.8 + 0.6) * 0.24
              : isSniffing
                ? Math.sin(foxClock * 2.1) * 0.14
                : Math.sin(foxClock * 0.9 + 1.2) * 0.24;

            if (actor.foxNeck) {
              const idleNeckX = isEatingTreat
                ? 0.34 * petEnvelope + Math.sin(totalElapsed * 22.0) * 0.08 * petEnvelope
                : isPetted
                  ? -0.18 * petEnvelope + Math.sin(totalElapsed * 6.0) * 0.05 * petEnvelope
                  : isCheering
                    ? -0.1 + Math.sin(totalElapsed * 6.5 + actor.phase) * 0.05
                    : sniffDip * 0.56 + Math.sin(foxClock * 1.2) * 0.04;
              const trotNeckX =
                0.08 + fleeBlend * 0.26 + Math.sin(gp * 2 - 0.4) * (0.06 + fleeBlend * 0.06);
              actor.foxNeck.rotation.x = THREE.MathUtils.damp(
                actor.foxNeck.rotation.x,
                THREE.MathUtils.lerp(idleNeckX, trotNeckX, moveBlend) - startleArc * 0.22,
                14,
                dt
              );
              actor.foxNeck.rotation.y = THREE.MathUtils.damp(
                actor.foxNeck.rotation.y,
                THREE.MathUtils.lerp(idleHeadYaw * 0.35, Math.sin(gp) * 0.05, moveBlend),
                10,
                dt
              );
            }

            if (actor.headGroup) {
              const idleHeadX = isEatingTreat
                ? 0.24 * petEnvelope + Math.sin(totalElapsed * 25.0) * 0.14 * petEnvelope
                : isPetted
                  ? -0.26 * petEnvelope + Math.sin(totalElapsed * 6.5) * 0.07 * petEnvelope
                  : isCheering
                    ? -0.14 + Math.sin(totalElapsed * 7.0 + actor.phase) * 0.06
                    : sniffDip * (0.24 + Math.sin(totalElapsed * 7.5 + actor.phase) * 0.08) - 0.04;
              const trotHeadX =
                -0.09 - fleeBlend * 0.18 - Math.sin(gp * 2 - 0.4) * 0.05;

              actor.headGroup.rotation.y = THREE.MathUtils.damp(
                actor.headGroup.rotation.y,
                THREE.MathUtils.lerp(idleHeadYaw * 0.65, Math.sin(gp) * 0.06, moveBlend),
                11,
                dt
              );
              actor.headGroup.rotation.x = THREE.MathUtils.damp(
                actor.headGroup.rotation.x,
                THREE.MathUtils.lerp(idleHeadX, trotHeadX, moveBlend) + startleArc * 0.16,
                14,
                dt
              );
              actor.headGroup.rotation.z = THREE.MathUtils.damp(
                actor.headGroup.rotation.z,
                THREE.MathUtils.lerp(idleHeadRoll, Math.cos(gp) * 0.04, moveBlend),
                11,
                dt
              );
            }

            // Streaming fluffy brush tail swish (super ecstatic wag when petted!)
            if (actor.tailGroup) {
              const tailWagSpeed = isPetted
                ? 15.0
                : isCheering
                  ? 12.0
                  : 2.6 + moveBlend * 4.4 + fleeBlend * 4.0;
              const tailWagAmp = isPetted
                ? 0.48
                : isCheering
                  ? 0.44
                  : (0.22 + moveBlend * 0.14) * (1 - fleeBlend * 0.4);
              const tailSwish = Math.sin(totalElapsed * tailWagSpeed + actor.phase) * tailWagAmp;
              const tailLift = isPetted
                ? 0.34 * petEnvelope + Math.sin(totalElapsed * 9.5) * 0.08 * petEnvelope
                : isCheering
                  ? 0.28 + Math.sin(totalElapsed * 9.0) * 0.08
                  : THREE.MathUtils.lerp(
                      0.06 + Math.cos(foxClock * 1.6) * 0.06,
                      THREE.MathUtils.lerp(0.16, -0.16, fleeBlend) + Math.sin(gp * 2) * 0.07,
                      moveBlend
                    );
              actor.tailGroup.rotation.x = THREE.MathUtils.damp(actor.tailGroup.rotation.x, tailLift, 12, dt);
              actor.tailGroup.rotation.y = THREE.MathUtils.damp(actor.tailGroup.rotation.y, tailSwish, 12, dt);
              actor.tailGroup.rotation.z = THREE.MathUtils.damp(
                actor.tailGroup.rotation.z,
                Math.sin(gp) * 0.08 * moveBlend,
                10,
                dt
              );
            }

            // Independent ear twitches & relaxed blissful ear tilt when petted
            if (actor.leftEar && actor.rightEar) {
              const flickL = Math.pow(Math.max(0, Math.sin(totalElapsed * 2.1 + actor.phase * 3.7)), 16);
              const flickR = Math.pow(Math.max(0, Math.sin(totalElapsed * 1.8 + actor.phase * 2.3)), 16);
              const earAlert = isCheering || moveBlend > 0.3 ? 0.12 : 0;

              actor.leftEar.rotation.z =
                0.26 -
                earAlert +
                petEnvelope * 0.24 +
                fleeBlend * 0.14 +
                flickL * 0.22 +
                Math.sin(foxClock * 1.2) * 0.05;
              actor.rightEar.rotation.z =
                -0.26 +
                earAlert -
                petEnvelope * 0.24 -
                fleeBlend * 0.14 -
                flickR * 0.22 -
                Math.sin(foxClock * 1.4) * 0.05;
              actor.leftEar.rotation.x =
                0.1 -
                earAlert * 0.5 -
                petEnvelope * 0.24 -
                fleeBlend * 0.42 +
                startleArc * 0.18 +
                flickL * 0.15;
              actor.rightEar.rotation.x =
                0.1 -
                earAlert * 0.5 -
                petEnvelope * 0.24 -
                fleeBlend * 0.42 +
                startleArc * 0.18 +
                flickR * 0.15;
            }
          } else if (actor.kind === 'bunny') {
            if ((actor.wildlifeStartleTimer ?? 0) > 0) {
              actor.wildlifeStartleTimer = Math.max(0, (actor.wildlifeStartleTimer ?? 0) - dt);
            }
            if ((actor.wildlifeFleeTimer ?? 0) > 0) {
              actor.wildlifeFleeTimer = Math.max(0, (actor.wildlifeFleeTimer ?? 0) - dt);
            }
            if ((actor.wildlifePetTimer ?? 0) > 0) {
              actor.wildlifePetTimer = Math.max(0, (actor.wildlifePetTimer ?? 0) - dt);
            }
            if ((actor.treatEatTimer ?? 0) > 0) {
              actor.treatEatTimer = Math.max(0, (actor.treatEatTimer ?? 0) - dt);
            }
            if ((actor.treatHappyTimer ?? 0) > 0) {
              actor.treatHappyTimer = Math.max(0, (actor.treatHappyTimer ?? 0) - dt);
            }
            const isFleeing = (actor.wildlifeFleeTimer ?? 0) > 0;
            const isEatingTreat = (actor.treatEatTimer ?? 0) > 0 && !isFleeing;
            const isPetted = ((actor.wildlifePetTimer ?? 0) > 0 || isEatingTreat) && !isFleeing;
            const petElapsed = isEatingTreat
              ? 1.85 - (actor.treatEatTimer ?? 0)
              : isPetted
                ? 2.55 - (actor.wildlifePetTimer ?? 0)
                : 0;
            const petProgress = isEatingTreat ? petElapsed / 1.85 : isPetted ? petElapsed / 2.55 : 0;
            const petEnvelope = isPetted
              ? Math.sin(Math.min(1, petProgress * 4.5) * Math.PI * 0.5) *
                Math.sin(Math.min(1, (1 - petProgress) * 3.5) * Math.PI * 0.5)
              : 0;
            const startleProgress =
              (actor.wildlifeStartleTimer ?? 0) > 0
                ? 1 - (actor.wildlifeStartleTimer ?? 0) / 0.28
                : 0;
            const startleArc =
              (actor.wildlifeStartleTimer ?? 0) > 0 ? Math.sin(startleProgress * Math.PI) : 0;

            const fleeBlend = THREE.MathUtils.damp(
              actor.wildlifeFleeBlend ?? 0,
              isFleeing ? 1 : 0,
              isFleeing ? 11 : 5.5,
              dt
            );
            actor.wildlifeFleeBlend = fleeBlend;

            let playerCloseToBunny = false;
            if (trackPlayerPetProximity && !isFleeing) {
              const pdx = _petCamLocal.x - actor.group.position.x;
              const pdz = _petCamLocal.z - actor.group.position.z;
              playerCloseToBunny = pdx * pdx + pdz * pdz <= 2.15 * 2.15;
            }

            const bPhase = actor.phase * 3.1;
            const waypoints = actor.wanderWaypoints;
            let curSpeed = actor.walkSpeed ?? 0;

            let targetHopY = 0;
            let targetBodyRotX = 0;
            let targetBodyScaleY = 1.0;
            let targetBodyScaleZ = 1.0;
            let targetFrontLeftX = 0.25;
            let targetFrontRightX = 0.25;
            let targetHindRotX = 0;
            let targetFootRotX = 0;
            let targetHeadRotX = 0;
            let targetHeadRotY = 0;
            let isPeriscopeIdle = false;

            if (isPetted) {
              curSpeed = THREE.MathUtils.damp(curSpeed, 0, 14, dt);
              actor.wanderState = 'idle';
              actor.wanderTimer = Math.max(actor.wanderTimer ?? 0, 1.4);
              if (actor.wildlifePetSourceYaw !== undefined) {
                let dYaw = actor.wildlifePetSourceYaw - actor.group.rotation.y;
                while (dYaw > Math.PI) dYaw -= Math.PI * 2;
                while (dYaw < -Math.PI) dYaw += Math.PI * 2;
                actor.group.rotation.y += dYaw * Math.min(1, dt * 7.5);
              }
            } else if (playerCloseToBunny) {
              // Bunny pauses attentively when approached gently so you can pet it easily
              curSpeed = THREE.MathUtils.damp(curSpeed, 0, 14, dt);
              actor.wanderState = 'idle';
              actor.wanderTimer = Math.max(actor.wanderTimer ?? 0, 1.1);
            } else if (waypoints && waypoints.length > 1) {
              actor.wanderTimer = (actor.wanderTimer ?? 0) - dt;
              const targetIdx = actor.wanderIndex ?? 0;
              const [tx, tz] = waypoints[targetIdx];
              const dx = tx - actor.group.position.x;
              const dz = tz - actor.group.position.z;
              const dist = Math.hypot(dx, dz);

              if (actor.wanderState === 'walk' || isFleeing) {
                actor.wanderState = 'walk';
                const arriveDist = isFleeing ? 0.72 : 0.45;
                if (dist < arriveDist || (actor.wanderTimer ?? 0) <= 0) {
                  if (isFleeing) {
                    // Keep hopping rapidly between glade waypoints until calm
                    actor.wanderIndex = (targetIdx + 1) % waypoints.length;
                    actor.wanderTimer = 7.0;
                  } else {
                    actor.wanderState = 'idle';
                    actor.wanderTimer = 2.6 + ((actor.phase * 1.5) % 2.4);
                  }
                } else {
                  const hopRate = THREE.MathUtils.lerp(1.85, 3.45, fleeBlend);
                  const prevGp = actor.gaitPhase ?? actor.phase;
                  actor.gaitPhase = prevGp + dt * hopRate;
                  const hopPhase = actor.gaitPhase % 1.0;
                  const startleSlowFactor =
                    (actor.wildlifeStartleTimer ?? 0) > 0.16 ? 0.38 : 1.0;
                  const baseHopSpeed =
                    THREE.MathUtils.lerp(1.72, 4.15, fleeBlend) * startleSlowFactor;
                  const maxHopH = THREE.MathUtils.lerp(0.26, 0.44, fleeBlend);
                  const turnRate = THREE.MathUtils.lerp(7.0, 10.5, fleeBlend);

                  // Kick up snow puffs on panicked hind-leg launch
                  if (fleeBlend > 0.4 && Math.floor(prevGp) !== Math.floor(actor.gaitPhase)) {
                    const fX = Math.sin(actor.group.rotation.y);
                    const fZ = Math.cos(actor.group.rotation.y);
                    spawnDeerHoofDust(
                      actor.group.position.x,
                      actor.baseY,
                      actor.group.position.z,
                      fX,
                      fZ,
                      1
                    );
                  }

                  if (hopPhase < 0.18) {
                    // Phase A: Explosive hind takeoff push
                    const u = hopPhase / 0.18;
                    const pushCurve = Math.sin(u * Math.PI * 0.5);
                    curSpeed = THREE.MathUtils.damp(curSpeed, baseHopSpeed * (0.45 + 0.95 * pushCurve), 18, dt);

                    targetHopY = pushCurve * 0.08;
                    targetBodyRotX = -0.34 * pushCurve;
                    targetBodyScaleY = 1.0 + 0.06 * pushCurve;
                    targetBodyScaleZ = 1.0 + 0.1 * pushCurve;
                    targetHindRotX = 0.88 * pushCurve;
                    targetFootRotX = 0.55 * pushCurve;
                    targetFrontLeftX = -0.45 * pushCurve;
                    targetFrontRightX = -0.38 * pushCurve;
                    targetHeadRotX = 0.08 * pushCurve;
                  } else if (hopPhase < 0.52) {
                    // Phase B: Airborne stretch & arc apex
                    const u = (hopPhase - 0.18) / 0.34;
                    const apexSin = Math.sin(u * Math.PI);
                    curSpeed = THREE.MathUtils.damp(curSpeed, baseHopSpeed * (1.25 + 0.35 * apexSin), 16, dt);

                    targetHopY = 0.08 + apexSin * (maxHopH - 0.08);
                    targetBodyRotX = THREE.MathUtils.lerp(-0.32, 0.16, u);
                    targetBodyScaleY = 0.94;
                    targetBodyScaleZ = 1.18 + fleeBlend * 0.1;
                    targetHindRotX = THREE.MathUtils.lerp(0.92, 0.65, u);
                    targetFootRotX = THREE.MathUtils.lerp(0.52, 0.32, u);
                    targetFrontLeftX = -0.68;
                    targetFrontRightX = -0.6;
                    targetHeadRotX = -0.1;
                  } else if (hopPhase < 0.76) {
                    // Phase C: Tuck hind legs forward under belly & reach front paws to snow
                    const u = (hopPhase - 0.52) / 0.24;
                    curSpeed = THREE.MathUtils.damp(curSpeed, baseHopSpeed * (1.1 - 0.55 * u), 16, dt);

                    targetHopY = Math.max(0, (1 - u) * (maxHopH * 0.78));
                    targetBodyRotX = THREE.MathUtils.lerp(0.2, 0.08, u);
                    targetBodyScaleY = 0.96;
                    targetBodyScaleZ = THREE.MathUtils.lerp(1.14, 1.04, u);
                    targetHindRotX = THREE.MathUtils.lerp(0.65, -0.54, u);
                    targetFootRotX = THREE.MathUtils.lerp(0.32, 0.36, u);
                    targetFrontLeftX = THREE.MathUtils.lerp(-0.52, 0.32, u);
                    targetFrontRightX = THREE.MathUtils.lerp(-0.46, 0.28, u);
                    targetHeadRotX = THREE.MathUtils.lerp(-0.08, 0.1, u);
                  } else {
                    // Phase D: Cushioned landing compression & coil for next spring
                    const u = (hopPhase - 0.76) / 0.24;
                    curSpeed = THREE.MathUtils.damp(curSpeed, baseHopSpeed * 0.22, 18, dt);

                    targetHopY = 0;
                    targetBodyRotX = 0.08 * (1 - u);
                    targetBodyScaleY = 0.86 + u * 0.12;
                    targetBodyScaleZ = 1.12 - u * 0.1;
                    targetHindRotX = -0.45 * (1 - u * 0.5);
                    targetFootRotX = 0.32 * (1 - u * 0.4);
                    targetFrontLeftX = 0.36 * (1 - u * 0.3);
                    targetFrontRightX = 0.36 * (1 - u * 0.3);
                    targetHeadRotX = 0.06 * (1 - u);
                  }

                  stepWoodlandMover(actor, tx, tz, curSpeed, turnRate, dt);
                }
              } else {
                curSpeed = THREE.MathUtils.damp(curSpeed, 0, 12, dt);
                if ((actor.wanderTimer ?? 0) <= 0) {
                  actor.wanderState = 'walk';
                  actor.wanderIndex = (targetIdx + 1) % waypoints.length;
                  actor.wanderTimer = 6.5 + ((actor.phase * 1.6) % 2.8);
                }
              }
            }

            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 1.2);
            }

            actor.walkSpeed = curSpeed;
            const isMoving = actor.wanderState === 'walk' && curSpeed > 0.08;

            // Rapid continuous nose twitch & cheek sniffing (extra excited when petted!)
            if (actor.noseGroup) {
              const twitchSpeed = isPetted ? 38.0 : 26.0;
              const twitchAmp = isPetted ? 0.008 : 0.005;
              const twitch = Math.sin(totalElapsed * twitchSpeed + bPhase);
              actor.noseGroup.position.y = -0.016 + twitch * twitchAmp;
              actor.noseGroup.scale.x = 1.0 + twitch * (isPetted ? 0.08 : 0.04);
              actor.noseGroup.scale.y = 1.0 - twitch * (isPetted ? 0.08 : 0.04);
            }

            // Tail quick wiggles (joyful constant puff wag while petted)
            if (actor.tailGroup) {
              const tailWiggle = isPetted
                ? Math.sin(totalElapsed * 24.0 + bPhase) * 0.34
                : Math.sin(totalElapsed * 18.0 + bPhase) *
                  Math.pow(Math.max(0, Math.sin(totalElapsed * 1.3 + bPhase)), 10) *
                  0.24;
              actor.tailGroup.rotation.z = tailWiggle;
            }

            if (isEatingTreat) {
              // Happy carrot/apple nibble with front paws raised, rapid cheek chew, and celebratory binky hop!
              const munchWave = Math.sin(totalElapsed * 24.0);
              const finishHop =
                petElapsed > 1.35 && petElapsed < 1.72
                  ? Math.sin(((petElapsed - 1.35) / 0.37) * Math.PI) * 0.19
                  : 0;
              targetHopY = finishHop + 0.02 * petEnvelope;
              targetBodyScaleY = finishHop > 0.02 ? 1.08 : 0.96 + Math.sin(totalElapsed * 12.0) * 0.03;
              targetBodyScaleZ = finishHop > 0.02 ? 0.96 : 1.04;
              targetBodyRotX = -0.32 * petEnvelope;
              targetFrontLeftX = -0.78 + munchWave * 0.16;
              targetFrontRightX = -0.78 - munchWave * 0.16;
              targetHindRotX = 0.24 + finishHop * 1.4;
              targetFootRotX = 0.06;
              targetHeadRotX = 0.16 + munchWave * 0.13;
              targetHeadRotY = Math.sin(totalElapsed * 5.2) * 0.12 * petEnvelope;
            } else if (isPetted) {
              // Initial tiny joyful binky hop followed by a snuggly loaf & affectionate head tilt
              const binky = petElapsed < 0.28 ? Math.sin((petElapsed / 0.28) * Math.PI) * 0.14 : 0;
              targetHopY = binky;
              targetBodyScaleY =
                binky > 0.02
                  ? 1.06
                  : 0.90 + Math.sin(totalElapsed * 7.5) * 0.028 * petEnvelope;
              targetBodyScaleZ = binky > 0.02 ? 0.96 : 1.08;
              targetBodyRotX = -0.14 * petEnvelope;
              targetFrontLeftX = 0.14 + Math.sin(totalElapsed * 10.0) * 0.08;
              targetFrontRightX = 0.14 - Math.sin(totalElapsed * 10.0) * 0.08;
              targetHindRotX = 0.08;
              targetFootRotX = 0.02;
              targetHeadRotX = -0.22 * petEnvelope + Math.sin(totalElapsed * 6.0) * 0.06 * petEnvelope;
              targetHeadRotY = Math.sin(totalElapsed * 4.2) * 0.18 * petEnvelope;
            } else if (playerCloseToBunny && !isMoving && !isFleeing) {
              // Attentive upright bunny posture looking alert & cute when you step close
              isPeriscopeIdle = true;
              targetBodyRotX = -0.34;
              targetHopY = 0.028;
              targetBodyScaleY = 1.04;
              targetBodyScaleZ = 0.98;
              targetFrontLeftX = -0.62;
              targetFrontRightX = -0.62;
              targetHindRotX = 0.28;
              targetFootRotX = 0.04;
              targetHeadRotX = -0.14;
              targetHeadRotY = Math.sin(totalElapsed * 2.2 + bPhase) * 0.2;
            } else if (!isMoving && !isFleeing) {
              const cycleTime = (totalElapsed * 0.85 + bPhase) % 7.2;
              if (isCheering) {
                const cheerHopT = (totalElapsed * 4.2 + bPhase) % 1.0;
                const hopSine = Math.sin(cheerHopT * Math.PI);
                targetHopY = hopSine * 0.16;
                targetBodyScaleY = hopSine > 0.1 ? 1.08 : 0.92;
                targetBodyScaleZ = hopSine > 0.1 ? 0.96 : 1.06;
                targetBodyRotX = -0.28;
                targetFrontLeftX = -0.55 + Math.sin(totalElapsed * 12.0) * 0.28;
                targetFrontRightX = -0.55 - Math.sin(totalElapsed * 12.0) * 0.28;
                targetHindRotX = hopSine * 0.45;
                targetFootRotX = hopSine * 0.25;
                targetHeadRotX = -0.15;
              } else if (cycleTime < 2.2) {
                // Whisker & face grooming with alternating front paws
                const groomT = totalElapsed * 11.5 + bPhase;
                targetBodyRotX = -0.2;
                targetHopY = 0.015;
                targetBodyScaleY = 1.03;
                targetFrontLeftX = -1.05 + Math.sin(groomT) * 0.24;
                targetFrontRightX = -1.05 - Math.sin(groomT) * 0.24;
                targetHindRotX = 0.2;
                targetFootRotX = 0.04;
                targetHeadRotX = 0.24 + Math.sin(groomT * 2.0) * 0.07;
                targetHeadRotY = Math.sin(cycleTime * 1.5) * 0.14;
              } else if (cycleTime < 5.0) {
                // Ground sniffing & foraging in the snow
                const sniffT = cycleTime - 2.2;
                targetHeadRotX = 0.14 + Math.sin(sniffT * 6.5) * 0.07;
                targetHeadRotY = Math.sin(sniffT * 1.4) * 0.26;
                targetBodyScaleY = 1.0 + Math.sin(sniffT * 3.0) * 0.02;
                targetFrontLeftX = 0.25 + Math.sin(sniffT * 6.0) * 0.05;
                targetFrontRightX = 0.25 - Math.sin(sniffT * 6.0) * 0.05;
              } else {
                // Tall Periscope Stand with long hind feet planted flat on snow
                isPeriscopeIdle = true;
                targetBodyRotX = -0.44;
                targetHopY = 0.042;
                targetBodyScaleY = 1.06;
                targetBodyScaleZ = 0.96;
                targetFrontLeftX = -0.78;
                targetFrontRightX = -0.78;
                targetHindRotX = 0.38;
                targetFootRotX = 0.06;
                targetHeadRotX = -0.14 + Math.sin(cycleTime * 2.4) * 0.05;
                targetHeadRotY = Math.sin(cycleTime * 1.6) * 0.36;
              }
            }

            // Immediate vertical shock-jump on snowball hit
            targetHopY = Math.max(targetHopY, startleArc * 0.34);
            if (startleArc > 0.02) {
              targetBodyRotX -= startleArc * 0.22;
            }

            actor.group.position.y = THREE.MathUtils.damp(actor.group.position.y, actor.baseY + targetHopY, 24, dt);
            if (actor.bodyGroup) {
              actor.bodyGroup.rotation.x = THREE.MathUtils.damp(actor.bodyGroup.rotation.x, targetBodyRotX, 16, dt);
              actor.bodyGroup.scale.y = THREE.MathUtils.damp(actor.bodyGroup.scale.y, targetBodyScaleY, 18, dt);
              actor.bodyGroup.scale.z = THREE.MathUtils.damp(actor.bodyGroup.scale.z, targetBodyScaleZ, 18, dt);
            }
            if (actor.bunnyFrontLegs) {
              actor.bunnyFrontLegs.left.rotation.x = THREE.MathUtils.damp(
                actor.bunnyFrontLegs.left.rotation.x,
                targetFrontLeftX,
                18,
                dt
              );
              actor.bunnyFrontLegs.right.rotation.x = THREE.MathUtils.damp(
                actor.bunnyFrontLegs.right.rotation.x,
                targetFrontRightX,
                18,
                dt
              );
            } else if (actor.frontPaws) {
              actor.frontPaws.rotation.x = THREE.MathUtils.damp(actor.frontPaws.rotation.x, targetFrontLeftX, 16, dt);
            }
            if (actor.bunnyHindLegs) {
              actor.bunnyHindLegs.left.rotation.x = THREE.MathUtils.damp(
                actor.bunnyHindLegs.left.rotation.x,
                targetHindRotX,
                18,
                dt
              );
              actor.bunnyHindLegs.right.rotation.x = THREE.MathUtils.damp(
                actor.bunnyHindLegs.right.rotation.x,
                targetHindRotX,
                18,
                dt
              );
              actor.bunnyHindLegs.leftFoot.rotation.x = THREE.MathUtils.damp(
                actor.bunnyHindLegs.leftFoot.rotation.x,
                targetFootRotX,
                18,
                dt
              );
              actor.bunnyHindLegs.rightFoot.rotation.x = THREE.MathUtils.damp(
                actor.bunnyHindLegs.rightFoot.rotation.x,
                targetFootRotX,
                18,
                dt
              );
            }
            if (actor.headGroup) {
              actor.headGroup.rotation.x = THREE.MathUtils.damp(actor.headGroup.rotation.x, targetHeadRotX, 14, dt);
              actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, targetHeadRotY, 12, dt);
            }

            // Tall ears independent twitch, swivel, happy flop when petted & swept-back wind tuck during panicked bounds
            if (actor.leftEar && actor.rightEar) {
              const earFlickL = Math.pow(Math.max(0, Math.sin(totalElapsed * 2.3 + bPhase)), 18);
              const earFlickR = Math.pow(Math.max(0, Math.sin(totalElapsed * 1.9 + bPhase * 1.7)), 18);
              const earAlert = (isCheering || isPeriscopeIdle) ? 0.22 : 0;
              const hopEarSweep =
                isMoving || fleeBlend > 0.05
                  ? THREE.MathUtils.lerp(-0.28, -0.78, fleeBlend) - Math.min(0.28, targetHopY * 1.2)
                  : 0;
              const petEarBounce = isPetted ? Math.sin(totalElapsed * 8.5) * 0.14 * petEnvelope : 0;

              actor.leftEar.rotation.z =
                0.18 - earAlert * 0.5 + petEnvelope * 0.18 + earFlickL * 0.25 + petEarBounce;
              actor.rightEar.rotation.z =
                -0.32 + earAlert * 0.5 - petEnvelope * 0.18 - earFlickR * 0.25 - petEarBounce;
              actor.leftEar.rotation.x = hopEarSweep - petEnvelope * 0.34 + startleArc * 0.25;
              actor.rightEar.rotation.x = hopEarSweep - petEnvelope * 0.34 + startleArc * 0.25;
              actor.leftEar.rotation.y = Math.sin(totalElapsed * 1.4 + bPhase) * 0.18;
              actor.rightEar.rotation.y = Math.cos(totalElapsed * 1.6 + bPhase) * 0.18;
            }
          } else if (actor.kind === 'owl') {
            const oPhase = actor.phase * 2.7;
            if ((actor.owlAlertTimer ?? 0) > 0) {
              actor.owlAlertTimer = Math.max(0, (actor.owlAlertTimer ?? 0) - dt);
            }
            if ((actor.extraBounce ?? 0) > 0) {
              actor.extraBounce = Math.max(0, (actor.extraBounce ?? 0) - dt * 1.9);
            }
            if ((actor.owlWingSettleTimer ?? 0) > 0) {
              actor.owlWingSettleTimer = Math.max(0, (actor.owlWingSettleTimer ?? 0) - dt);
            }

            if (actor.owlFlight) {
              const fl = actor.owlFlight;
              if (fl.delay > 0) {
                fl.delay = Math.max(0, fl.delay - dt);
                // Coiled pre-flight crouch: head snaps first toward destination while body gathers spring
                const delayTotal = 0.26;
                const readyT = THREE.MathUtils.clamp(1 - fl.delay / delayTotal, 0, 1);
                const crouchCurve = Math.sin(readyT * Math.PI * 0.65);
                actor.owlWingFold = THREE.MathUtils.damp(
                  actor.owlWingFold ?? 0,
                  0.62 * readyT,
                  18,
                  dt
                );

                const aimYaw = Math.atan2(fl.c1x - fl.fromX, fl.c1z - fl.fromZ);
                let aimDiff = aimYaw - actor.group.rotation.y;
                while (aimDiff > Math.PI) aimDiff -= Math.PI * 2;
                while (aimDiff < -Math.PI) aimDiff += Math.PI * 2;
                // Body pivots gradually into launch vector while head leads cleanly
                actor.group.rotation.y += aimDiff * Math.min(1, dt * 10 * readyT);

                if (actor.headGroup) {
                  const leadYaw = THREE.MathUtils.clamp(aimDiff, -1.35, 1.35);
                  actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, leadYaw, 22, dt);
                  actor.headGroup.rotation.x = THREE.MathUtils.damp(actor.headGroup.rotation.x, -0.22 * readyT, 18, dt);
                  actor.headGroup.rotation.z = THREE.MathUtils.damp(actor.headGroup.rotation.z, 0, 14, dt);
                  actor.headGroup.position.set(
                    THREE.MathUtils.damp(actor.headGroup.position.x, 0, 16, dt),
                    THREE.MathUtils.damp(actor.headGroup.position.y, 0.455 + 0.015 * readyT, 16, dt),
                    THREE.MathUtils.damp(actor.headGroup.position.z, 0.014 + 0.016 * readyT, 16, dt)
                  );
                }

                if (actor.leftEyelid && actor.rightEyelid) {
                  // Wide alert focus before liftoff
                  actor.leftEyelid.rotation.x = THREE.MathUtils.damp(actor.leftEyelid.rotation.x, -1.08, 18, dt);
                  actor.rightEyelid.rotation.x = THREE.MathUtils.damp(actor.rightEyelid.rotation.x, -1.08, 18, dt);
                }

                if (actor.bodyGroup) {
                  actor.bodyGroup.position.y = -0.048 * crouchCurve;
                  actor.bodyGroup.scale.set(
                    1 + crouchCurve * 0.06,
                    1 - crouchCurve * 0.13,
                    1 + crouchCurve * 0.06
                  );
                  actor.bodyGroup.rotation.x = THREE.MathUtils.damp(
                    actor.bodyGroup.rotation.x,
                    0.34 * readyT,
                    16,
                    dt
                  );
                  actor.bodyGroup.rotation.z = THREE.MathUtils.damp(actor.bodyGroup.rotation.z, 0, 14, dt);
                }
                if (actor.owlLegsGroup) {
                  actor.owlLegsGroup.rotation.x = THREE.MathUtils.damp(
                    actor.owlLegsGroup.rotation.x,
                    -0.28 * readyT,
                    16,
                    dt
                  );
                }
                if (actor.tailGroup) {
                  actor.tailGroup.rotation.x = THREE.MathUtils.damp(
                    actor.tailGroup.rotation.x,
                    0.44 + 0.18 * readyT,
                    14,
                    dt
                  );
                  actor.tailGroup.scale.x = THREE.MathUtils.damp(
                    actor.tailGroup.scale.x,
                    1 + 0.24 * readyT,
                    14,
                    dt
                  );
                }

                const spread = actor.owlWingFold;
                if (actor.leftWing && actor.rightWing) {
                  actor.leftWing.rotation.set(
                    THREE.MathUtils.lerp(-0.48, 0.06, spread),
                    THREE.MathUtils.lerp(-0.38, -0.05, spread),
                    THREE.MathUtils.lerp(1.32, -0.68, spread)
                  );
                  actor.rightWing.rotation.set(
                    THREE.MathUtils.lerp(-0.48, 0.06, spread),
                    THREE.MathUtils.lerp(0.38, 0.05, spread),
                    THREE.MathUtils.lerp(-1.32, 0.68, spread)
                  );
                }
                if (actor.owlWingOuterL && actor.owlWingOuterR) {
                  actor.owlWingOuterL.rotation.set(
                    0.05 * (1 - spread),
                    THREE.MathUtils.lerp(-0.18, -0.14, spread),
                    THREE.MathUtils.lerp(-0.22, 0.18, spread)
                  );
                  actor.owlWingOuterR.rotation.set(
                    0.05 * (1 - spread),
                    THREE.MathUtils.lerp(0.18, 0.14, spread),
                    THREE.MathUtils.lerp(0.22, -0.18, spread)
                  );
                }
              } else {
                fl.t += dt;
                const u = Math.min(1, fl.t / fl.duration);
                const inv = 1 - u;

                // Cubic Bezier trajectory P0 -> C1 -> C2 -> P3
                const b0 = inv * inv * inv;
                const b1 = 3 * inv * inv * u;
                const b2 = 3 * inv * u * u;
                const b3 = u * u * u;

                const curX = b0 * fl.fromX + b1 * fl.c1x + b2 * fl.c2x + b3 * fl.toX;
                const curY = b0 * fl.fromY + b1 * fl.c1y + b2 * fl.c2y + b3 * fl.toY;
                const curZ = b0 * fl.fromZ + b1 * fl.c1z + b2 * fl.c2z + b3 * fl.toZ;

                // Exact analytic Bezier tangent for forward flight orientation
                const d0 = -3 * inv * inv;
                const d1 = 3 * inv * inv - 6 * inv * u;
                const d2 = 6 * inv * u - 3 * u * u;
                const d3 = 3 * u * u;
                const tanX = d0 * fl.fromX + d1 * fl.c1x + d2 * fl.c2x + d3 * fl.toX;
                const tanY = d0 * fl.fromY + d1 * fl.c1y + d2 * fl.c2y + d3 * fl.toY;
                const tanZ = d0 * fl.fromZ + d1 * fl.c1z + d2 * fl.c2z + d3 * fl.toZ;

                const travelYaw = Math.atan2(tanX, tanZ);
                const landBlend = THREE.MathUtils.smoothstep(u, 0.76, 0.99);
                let yawDiff = fl.toRotY - travelYaw;
                while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                actor.group.rotation.y = travelYaw + yawDiff * landBlend;

                // Asymmetric Wingbeat Cycle:
                // Phase 1 (0..0.38): vigorous climb flaps
                // Phase 2 (0.38..0.70): silent owl glide on arched wings
                // Phase 3 (0.70..1.0): flaring air-brake flaps
                const glideEnv =
                  THREE.MathUtils.smoothstep(u, 0.34, 0.45) *
                  (1 - THREE.MathUtils.smoothstep(u, 0.64, 0.75));
                const flapAmp = 1 - glideEnv * 0.94;
                const brakeBoost =
                  THREE.MathUtils.smoothstep(u, 0.70, 0.88) *
                  (1 - THREE.MathUtils.smoothstep(u, 0.93, 1.0));

                const flapFreq = 16.2 + brakeBoost * 5.2;
                const rawPhase = fl.startFlap + fl.t * flapFreq;
                const cycle = (((rawPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);

                let stroke = 0; // +1 top of upstroke, -1 bottom of downstroke
                let downVel = 0;
                let upVel = 0;
                if (cycle < 0.44) {
                  const s = cycle / 0.44;
                  stroke = Math.cos(s * Math.PI);
                  downVel = Math.sin(s * Math.PI);
                } else {
                  const s = (cycle - 0.44) / 0.56;
                  stroke = -Math.cos(s * Math.PI);
                  upVel = Math.sin(s * Math.PI);
                }

                // Aero-coupled vertical lift bob synced to wing downstrokes
                const liftEnv =
                  THREE.MathUtils.smoothstep(u, 0.04, 0.14) *
                  (1 - THREE.MathUtils.smoothstep(u, 0.86, 0.98));
                const liftBob = -stroke * 0.055 * flapAmp * liftEnv;
                actor.group.position.set(curX, curY + liftBob, curZ);

                // Aerodynamic body pitch: forward cruise -> upright flare -> smoothly easing to perch pitch (no snap!)
                const flatTan = Math.max(0.25, Math.hypot(tanX, tanZ));
                const climbAngle = Math.atan2(tanY, flatTan);
                const cruisePitch = THREE.MathUtils.clamp(-0.36 - climbAngle * 0.28, -0.54, -0.14);
                const flarePeak =
                  THREE.MathUtils.smoothstep(u, 0.68, 0.88) *
                  (1 - THREE.MathUtils.smoothstep(u, 0.90, 1.0) * 0.78);
                const targetBodyPitch = THREE.MathUtils.lerp(cruisePitch, 0.36, flarePeak);
                const bankEnv = Math.sin(Math.PI * u);
                const bankRoll =
                  fl.bankSide * 0.24 * bankEnv * (1 - THREE.MathUtils.smoothstep(u, 0.64, 0.92));

                if (actor.bodyGroup) {
                  actor.bodyGroup.position.y = THREE.MathUtils.damp(actor.bodyGroup.position.y, 0, 14, dt);
                  actor.bodyGroup.scale.set(1, 1, 1);
                  actor.bodyGroup.rotation.x = THREE.MathUtils.damp(
                    actor.bodyGroup.rotation.x,
                    targetBodyPitch,
                    13,
                    dt
                  );
                  actor.bodyGroup.rotation.z = THREE.MathUtils.damp(
                    actor.bodyGroup.rotation.z,
                    bankRoll,
                    11,
                    dt
                  );
                }

                // Vestibulo-ocular reflex: head stays rock-steady level locked onto landing perch
                if (actor.headGroup) {
                  actor.headGroup.rotation.x = THREE.MathUtils.damp(
                    actor.headGroup.rotation.x,
                    -targetBodyPitch * 0.86 - 0.05,
                    16,
                    dt
                  );
                  actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, 0, 14, dt);
                  actor.headGroup.rotation.z = THREE.MathUtils.damp(
                    actor.headGroup.rotation.z,
                    -bankRoll * 0.72,
                    14,
                    dt
                  );
                  actor.headGroup.position.set(
                    THREE.MathUtils.damp(actor.headGroup.position.x, 0, 16, dt),
                    THREE.MathUtils.damp(actor.headGroup.position.y, 0.455, 16, dt),
                    THREE.MathUtils.damp(actor.headGroup.position.z, 0.014, 16, dt)
                  );
                }

                // Wings retain ~42% spread right through touchdown so post-landing settle folds gracefully
                const spreadTarget = 1 - THREE.MathUtils.smoothstep(u, 0.88, 1.0) * 0.58;
                actor.owlWingFold = THREE.MathUtils.damp(
                  actor.owlWingFold ?? 1,
                  spreadTarget,
                  16,
                  dt
                );
                const sp = actor.owlWingFold;

                // Flap angle around horizontal flight plane (positive = UP, negative = DOWN)
                const glideDihedral = 0.16 * glideEnv;
                const flapAngle =
                  (0.08 + stroke * 0.64 * flapAmp + glideDihedral) * (1 - brakeBoost * 0.14);
                const wingPitch =
                  (0.14 * downVel - 0.28 * upVel) * flapAmp * (1 - glideEnv * 0.75) -
                  brakeBoost * 0.28;
                const wingSweep = 0.06 + glideEnv * 0.16 + upVel * 0.14 * flapAmp;
                // Outer primaries flex UP (+wristBend) under downstroke air load & droop/tuck (-wristBend) on upstroke
                const wristBend =
                  (downVel * 0.26 - upVel * 0.52) * flapAmp + 0.1 * glideEnv;
                const wristSweep = 0.08 + upVel * 0.36 * flapAmp + glideEnv * 0.18;

                if (actor.leftWing && actor.rightWing) {
                  actor.leftWing.rotation.set(
                    THREE.MathUtils.lerp(-0.48, wingPitch, sp),
                    THREE.MathUtils.lerp(-0.38, -wingSweep, sp),
                    THREE.MathUtils.lerp(1.32, -flapAngle, sp)
                  );
                  actor.rightWing.rotation.set(
                    THREE.MathUtils.lerp(-0.48, wingPitch, sp),
                    THREE.MathUtils.lerp(0.38, wingSweep, sp),
                    THREE.MathUtils.lerp(-1.32, flapAngle, sp)
                  );
                }
                if (actor.owlWingOuterL && actor.owlWingOuterR) {
                  actor.owlWingOuterL.rotation.set(
                    0.05 * (1 - sp),
                    THREE.MathUtils.lerp(-0.18, -wristSweep, sp),
                    THREE.MathUtils.lerp(-0.22, -wristBend, sp)
                  );
                  actor.owlWingOuterR.rotation.set(
                    0.05 * (1 - sp),
                    THREE.MathUtils.lerp(0.18, wristSweep, sp),
                    THREE.MathUtils.lerp(0.22, wristBend, sp)
                  );
                }

                // Tail fans wide during silent glide & pitches down as feathered airbrake on flare
                if (actor.tailGroup) {
                  const tailSpread =
                    1 + 0.56 * sp * (0.62 + 0.38 * glideEnv + 0.28 * flarePeak);
                  actor.tailGroup.scale.set(tailSpread, 1, 1);
                  actor.tailGroup.rotation.x = 0.32 + 0.2 * sp + flarePeak * 0.38;
                }

                // Talons tuck cleanly backward during cruise (+0.78), then swing forward (-0.66) to grasp perch
                if (actor.owlLegsGroup) {
                  const legPose = THREE.MathUtils.lerp(
                    0.78,
                    -0.66,
                    THREE.MathUtils.smoothstep(u, 0.68, 0.92)
                  );
                  actor.owlLegsGroup.rotation.x =
                    legPose * (1 - THREE.MathUtils.smoothstep(u, 0.92, 1.0));
                }

                if (actor.leftEar && actor.rightEar) {
                  actor.leftEar.rotation.x = -0.24 - 0.38 * sp;
                  actor.rightEar.rotation.x = -0.24 - 0.38 * sp;
                }

                if (u >= 1) {
                  actor.group.position.set(fl.toX, fl.toY, fl.toZ);
                  actor.group.rotation.y = fl.toRotY;
                  actor.baseY = fl.toY;
                  actor.baseRotY = fl.toRotY;
                  actor.extraBounce = 0.9;
                  actor.owlWingSettleTimer = 0.58;
                  actor.owlIdleBehavior = 'scan';
                  actor.owlIdleTimer = 2.2;
                  actor.owlIdleDuration = 2.2;
                  actor.owlNextSaccadeTimer = 0.65;
                  actor.owlFlight = null;
                }
              }
            } else {
              // Perched Owl Choreography:
              // Cycles naturally between saccadic scan, iconic triangulation head-bob, curious head tilt,
              // single-wing stretch, and cozy feather preen/ruffle — plus live awareness of player & spinning wheel!
              const settleT = THREE.MathUtils.clamp((actor.owlWingSettleTimer ?? 0) / 0.58, 0, 1);

              // Advance idle state machine
              actor.owlIdleTimer = (actor.owlIdleTimer ?? 0) - dt;
              if ((actor.owlIdleTimer ?? 0) <= 0) {
                const roll = Math.random();
                let nextBehavior: 'scan' | 'bob' | 'tilt' | 'stretch' | 'preen' = 'scan';
                let nextDur = 3.2 + Math.random() * 2.4;
                if (roll < 0.38) {
                  nextBehavior = 'scan';
                  nextDur = 3.2 + Math.random() * 2.4;
                } else if (roll < 0.58) {
                  nextBehavior = 'bob';
                  nextDur = 1.9 + Math.random() * 0.9;
                } else if (roll < 0.76) {
                  nextBehavior = 'tilt';
                  nextDur = 2.1 + Math.random() * 1.1;
                } else if (roll < 0.9) {
                  nextBehavior = 'stretch';
                  nextDur = 2.0 + Math.random() * 0.5;
                  actor.owlStretchSide = Math.random() < 0.5 ? -1 : 1;
                } else {
                  nextBehavior = 'preen';
                  nextDur = 1.45 + Math.random() * 0.45;
                }
                actor.owlIdleBehavior = nextBehavior;
                actor.owlIdleDuration = nextDur;
                actor.owlIdleTimer = nextDur;
                if (nextBehavior === 'tilt') {
                  actor.owlTargetHeadRoll = (Math.random() < 0.5 ? 1 : -1) * (0.36 + Math.random() * 0.12);
                  actor.owlTargetHeadYaw = (Math.random() - 0.5) * 0.9;
                  actor.owlTargetHeadPitch = -0.08 + Math.random() * 0.08;
                } else if (nextBehavior === 'bob') {
                  actor.owlTargetHeadYaw = (Math.random() - 0.5) * 0.7;
                  actor.owlTargetHeadPitch = -0.06;
                }
              }

              // Staccato saccade target updates
              actor.owlNextSaccadeTimer = (actor.owlNextSaccadeTimer ?? 0) - dt;
              if ((actor.owlNextSaccadeTimer ?? 0) <= 0) {
                actor.owlNextSaccadeTimer = 0.95 + Math.random() * 1.45;
                if (actor.owlIdleBehavior === 'scan') {
                  actor.owlTargetHeadYaw = (Math.random() - 0.5) * 1.9;
                  actor.owlTargetHeadPitch = -0.14 + Math.random() * 0.22;
                  actor.owlTargetHeadRoll = (Math.random() - 0.5) * 0.24;
                }
              }

              // Context awareness: track nearby first-person player or the spinning wheel
              let awarenessYaw: number | null = null;
              let awarenessPitch: number | null = null;
              if (cameraModeRef.current === 'firstPerson') {
                const dxP = camera.position.x - actor.group.position.x;
                const dyP = camera.position.y - (actor.group.position.y + 0.45);
                const dzP = camera.position.z - actor.group.position.z;
                const distP = Math.hypot(dxP, dzP);
                if (distP < 11.5) {
                  const worldYaw = Math.atan2(dxP, dzP);
                  let relYaw = worldYaw - actor.group.rotation.y;
                  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
                  while (relYaw < -Math.PI) relYaw += Math.PI * 2;
                  if (Math.abs(relYaw) < 1.85) {
                    awarenessYaw = THREE.MathUtils.clamp(relYaw, -1.65, 1.65);
                    awarenessPitch = THREE.MathUtils.clamp(
                      -Math.atan2(dyP, Math.max(0.8, distP)),
                      -0.42,
                      0.45
                    );
                  }
                }
              } else if (spinPhase === 'spinning') {
                const dxW = -actor.group.position.x;
                const dzW = -actor.group.position.z;
                const worldYaw = Math.atan2(dxW, dzW);
                let relYaw = worldYaw - actor.group.rotation.y;
                while (relYaw > Math.PI) relYaw -= Math.PI * 2;
                while (relYaw < -Math.PI) relYaw += Math.PI * 2;
                awarenessYaw = THREE.MathUtils.clamp(relYaw, -1.55, 1.55);
                awarenessPitch = -0.16;
              }

              const behavior = actor.owlIdleBehavior ?? 'scan';
              const behDur = Math.max(0.5, actor.owlIdleDuration ?? 2.0);
              const behU = THREE.MathUtils.clamp(1 - (actor.owlIdleTimer ?? 0) / behDur, 0, 1);

              // Smooth triangulation head-bob orbital offsets
              let headPosX = 0;
              let headPosY = 0.455;
              let headPosZ = 0.014;
              let targetYaw = awarenessYaw ?? (actor.owlTargetHeadYaw ?? 0);
              let targetPitch = awarenessPitch ?? (actor.owlTargetHeadPitch ?? -0.04);
              let targetRoll = actor.owlTargetHeadRoll ?? 0;

              if (behavior === 'bob' && !isCheering) {
                const bobEnv = Math.sin(behU * Math.PI);
                const bobAng = totalElapsed * 5.4 + oPhase;
                headPosX = Math.sin(bobAng) * 0.028 * bobEnv;
                headPosY = 0.455 + Math.sin(bobAng * 2) * 0.016 * bobEnv;
                headPosZ = 0.014 + Math.cos(bobAng) * 0.015 * bobEnv;
                targetRoll = Math.sin(bobAng) * 0.26 * bobEnv;
              } else if (behavior === 'stretch' && !isCheering) {
                const sSide = actor.owlStretchSide ?? 1;
                const sEnv = Math.sin(behU * Math.PI);
                targetYaw = sSide * 0.48 * sEnv;
                targetPitch = 0.08 * sEnv;
                targetRoll = -sSide * 0.14 * sEnv;
              } else if (behavior === 'preen' && !isCheering) {
                const pEnv = Math.sin(behU * Math.PI);
                targetYaw = Math.sin(totalElapsed * 22.0 + oPhase) * 0.28 * pEnv;
                targetRoll = Math.cos(totalElapsed * 20.0 + oPhase) * 0.34 * pEnv;
                targetPitch = 0.16 * pEnv;
              }

              const landDip = Math.sin((actor.extraBounce ?? 0) * Math.PI) * 0.052;
              const cheerHop = isCheering
                ? Math.pow(Math.max(0, Math.sin(totalElapsed * 7.2 + oPhase)), 2) * 0.085
                : 0;
              actor.group.position.y = actor.baseY - landDip * 0.32 + cheerHop;

              if (actor.headGroup) {
                if (isCheering) {
                  targetYaw = Math.sin(totalElapsed * 4.8 + oPhase) * 0.32;
                  targetPitch = -0.18 + Math.sin(totalElapsed * 7.2 + oPhase) * 0.08;
                  targetRoll = Math.sin(totalElapsed * 3.6 + oPhase) * 0.22;
                }
                // High-speed owl saccade on yaw/roll for sharp crisp turns + rock-steady focus hold
                actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, targetYaw, 20, dt);
                actor.headGroup.rotation.x = THREE.MathUtils.damp(actor.headGroup.rotation.x, targetPitch, 16, dt);
                actor.headGroup.rotation.z = THREE.MathUtils.damp(actor.headGroup.rotation.z, targetRoll, 16, dt);
                actor.headGroup.position.x = THREE.MathUtils.damp(actor.headGroup.position.x, headPosX, 16, dt);
                actor.headGroup.position.y = THREE.MathUtils.damp(
                  actor.headGroup.position.y,
                  headPosY - landDip * 0.42,
                  16,
                  dt
                );
                actor.headGroup.position.z = THREE.MathUtils.damp(actor.headGroup.position.z, headPosZ, 16, dt);
              }

              // Randomized natural eyelid blink (with cozy occasional double-blink)
              if (actor.leftEyelid && actor.rightEyelid) {
                actor.owlBlinkTimer = (actor.owlBlinkTimer ?? 0) - dt;
                if ((actor.owlBlinkTimer ?? 0) <= 0) {
                  actor.owlBlinkTimer = 2.4 + Math.random() * 2.6;
                  actor.owlBlinkPhase = Math.random() < 0.28 ? 0.42 : 0.2;
                }
                let blinkClose = 0;
                if ((actor.owlBlinkPhase ?? 0) > 0) {
                  actor.owlBlinkPhase = Math.max(0, (actor.owlBlinkPhase ?? 0) - dt);
                  const bp = actor.owlBlinkPhase;
                  if (bp <= 0.2) {
                    blinkClose = Math.sin((bp / 0.2) * Math.PI);
                  } else if (bp >= 0.24) {
                    blinkClose = Math.sin(((bp - 0.24) / 0.18) * Math.PI);
                  }
                }
                const lidRot = THREE.MathUtils.lerp(-1.04, 0.64, blinkClose);
                actor.leftEyelid.rotation.x = lidRot;
                actor.rightEyelid.rotation.x = lidRot;
              }

              // Expressive ear tufts (perk upright when alert, tracking player, or cheering)
              if (actor.leftEar && actor.rightEar) {
                const alertAmt = Math.min(
                  1,
                  (actor.owlAlertTimer ?? 0) * 1.4 +
                    (isCheering ? 0.72 : 0) +
                    (awarenessYaw !== null ? 0.35 : 0)
                );
                const earTwitch = Math.pow(Math.max(0, Math.sin(totalElapsed * 2.1 + oPhase)), 18) * 0.16;
                actor.leftEar.rotation.z = THREE.MathUtils.damp(
                  actor.leftEar.rotation.z,
                  0.44 - alertAmt * 0.24 - earTwitch,
                  14,
                  dt
                );
                actor.rightEar.rotation.z = THREE.MathUtils.damp(
                  actor.rightEar.rotation.z,
                  -0.44 + alertAmt * 0.24 + earTwitch,
                  14,
                  dt
                );
                actor.leftEar.rotation.x = THREE.MathUtils.damp(
                  actor.leftEar.rotation.x,
                  -0.24 + alertAmt * 0.2,
                  14,
                  dt
                );
                actor.rightEar.rotation.x = THREE.MathUtils.damp(
                  actor.rightEar.rotation.x,
                  -0.24 + alertAmt * 0.2,
                  14,
                  dt
                );
              }

              // Feather mantle breathing, feather-puff during preen, and smooth post-landing squat
              if (actor.bodyGroup) {
                const breathe = Math.sin(totalElapsed * 1.55 + oPhase);
                const preenPuff = behavior === 'preen' ? Math.sin(behU * Math.PI) * 0.08 : 0;
                const stretchLean =
                  behavior === 'stretch' ? -(actor.owlStretchSide ?? 1) * Math.sin(behU * Math.PI) * 0.085 : 0;
                actor.bodyGroup.position.y = THREE.MathUtils.damp(actor.bodyGroup.position.y, 0, 14, dt);
                actor.bodyGroup.scale.y = THREE.MathUtils.damp(
                  actor.bodyGroup.scale.y,
                  1.0 + breathe * 0.022 - landDip * 1.35 - preenPuff * 0.5,
                  14,
                  dt
                );
                actor.bodyGroup.scale.x = THREE.MathUtils.damp(
                  actor.bodyGroup.scale.x,
                  1.0 - breathe * 0.012 + landDip * 0.9 + preenPuff,
                  14,
                  dt
                );
                actor.bodyGroup.scale.z = THREE.MathUtils.damp(
                  actor.bodyGroup.scale.z,
                  1.0 + preenPuff,
                  14,
                  dt
                );
                actor.bodyGroup.rotation.x = THREE.MathUtils.damp(
                  actor.bodyGroup.rotation.x,
                  0.05 + landDip * 1.6 - cheerHop * 1.2,
                  12,
                  dt
                );
                actor.bodyGroup.rotation.z = THREE.MathUtils.damp(
                  actor.bodyGroup.rotation.z,
                  stretchLean,
                  10,
                  dt
                );
              }

              // Smooth wing articulation: post-landing balance tuck, single-wing stretch, feather ruffle, or celebratory flare
              if (actor.leftWing && actor.rightWing) {
                const landSettleSpread = settleT * 0.42 + (actor.extraBounce ?? 0) * 0.14;
                const preenFlutter =
                  behavior === 'preen' && !isCheering
                    ? Math.sin(behU * Math.PI) * (0.22 + Math.max(0, Math.sin(totalElapsed * 24.0)) * 0.2)
                    : 0;
                const cheerFlutter = isCheering
                  ? 0.44 + Math.sin(totalElapsed * 12.5 + oPhase) * 0.24
                  : 0;
                const stretchAmt =
                  behavior === 'stretch' && !isCheering
                    ? Math.pow(Math.sin(behU * Math.PI), 0.75) * 0.72
                    : 0;
                const stretchSide = actor.owlStretchSide ?? 1;

                const baseSymSpread = Math.min(0.75, landSettleSpread + preenFlutter + cheerFlutter);
                actor.owlWingFold = THREE.MathUtils.damp(actor.owlWingFold ?? 0, baseSymSpread, 10, dt);
                const spBase = actor.owlWingFold;

                const spL = stretchSide === -1 ? Math.max(spBase, stretchAmt) : spBase;
                const spR = stretchSide === 1 ? Math.max(spBase, stretchAmt) : spBase;

                // Graceful open-wing target angles (including downward/backward stretch sweep)
                const stretchPitch = behavior === 'stretch' ? 0.24 : 0.02;
                const stretchSweep = behavior === 'stretch' ? 0.28 : 0.08;
                const stretchFlapL = behavior === 'stretch' && stretchSide === -1 ? -0.18 : 0.22;
                const stretchFlapR = behavior === 'stretch' && stretchSide === 1 ? -0.18 : 0.22;

                actor.leftWing.rotation.x = THREE.MathUtils.damp(
                  actor.leftWing.rotation.x,
                  THREE.MathUtils.lerp(-0.48, stretchPitch, spL),
                  12,
                  dt
                );
                actor.rightWing.rotation.x = THREE.MathUtils.damp(
                  actor.rightWing.rotation.x,
                  THREE.MathUtils.lerp(-0.48, stretchPitch, spR),
                  12,
                  dt
                );
                actor.leftWing.rotation.y = THREE.MathUtils.damp(
                  actor.leftWing.rotation.y,
                  THREE.MathUtils.lerp(-0.38, -stretchSweep, spL),
                  12,
                  dt
                );
                actor.rightWing.rotation.y = THREE.MathUtils.damp(
                  actor.rightWing.rotation.y,
                  THREE.MathUtils.lerp(0.38, stretchSweep, spR),
                  12,
                  dt
                );
                actor.leftWing.rotation.z = THREE.MathUtils.damp(
                  actor.leftWing.rotation.z,
                  THREE.MathUtils.lerp(1.32, stretchFlapL, spL),
                  12,
                  dt
                );
                actor.rightWing.rotation.z = THREE.MathUtils.damp(
                  actor.rightWing.rotation.z,
                  THREE.MathUtils.lerp(-1.32, -stretchFlapR, spR),
                  12,
                  dt
                );

                if (actor.owlWingOuterL && actor.owlWingOuterR) {
                  actor.owlWingOuterL.rotation.x = THREE.MathUtils.damp(
                    actor.owlWingOuterL.rotation.x,
                    0.05 * (1 - spL),
                    12,
                    dt
                  );
                  actor.owlWingOuterL.rotation.y = THREE.MathUtils.damp(
                    actor.owlWingOuterL.rotation.y,
                    THREE.MathUtils.lerp(-0.18, -0.08, spL),
                    12,
                    dt
                  );
                  actor.owlWingOuterL.rotation.z = THREE.MathUtils.damp(
                    actor.owlWingOuterL.rotation.z,
                    THREE.MathUtils.lerp(-0.22, 0.08, spL),
                    12,
                    dt
                  );

                  actor.owlWingOuterR.rotation.x = THREE.MathUtils.damp(
                    actor.owlWingOuterR.rotation.x,
                    0.05 * (1 - spR),
                    12,
                    dt
                  );
                  actor.owlWingOuterR.rotation.y = THREE.MathUtils.damp(
                    actor.owlWingOuterR.rotation.y,
                    THREE.MathUtils.lerp(0.18, 0.08, spR),
                    12,
                    dt
                  );
                  actor.owlWingOuterR.rotation.z = THREE.MathUtils.damp(
                    actor.owlWingOuterR.rotation.z,
                    THREE.MathUtils.lerp(0.22, -0.08, spR),
                    12,
                    dt
                  );
                }
              }

              if (actor.tailGroup) {
                const stretchTailFan =
                  behavior === 'stretch' ? Math.sin(behU * Math.PI) * 0.28 : 0;
                const tailTargetScaleX = 1 + settleT * 0.28 + stretchTailFan + (isCheering ? 0.24 : 0);
                const tailTargetRotY =
                  behavior === 'stretch' ? (actor.owlStretchSide ?? 1) * Math.sin(behU * Math.PI) * 0.16 : 0;
                const tailTargetRotX =
                  0.3 +
                  settleT * 0.24 +
                  Math.sin(totalElapsed * 1.55 + oPhase) * 0.045 +
                  (isCheering ? 0.14 : 0);
                actor.tailGroup.scale.x = THREE.MathUtils.damp(actor.tailGroup.scale.x, tailTargetScaleX, 10, dt);
                actor.tailGroup.rotation.x = THREE.MathUtils.damp(actor.tailGroup.rotation.x, tailTargetRotX, 10, dt);
                actor.tailGroup.rotation.y = THREE.MathUtils.damp(actor.tailGroup.rotation.y, tailTargetRotY, 10, dt);
              }
              if (actor.owlLegsGroup) {
                actor.owlLegsGroup.rotation.x = THREE.MathUtils.damp(
                  actor.owlLegsGroup.rotation.x,
                  cheerHop * 2.5,
                  14,
                  dt
                );
              }
            }
          }
        }

        // Regular graceful autonomous owl flights across the snow globe village
        owlAutoHopTimer -= dt;
        if (owlAutoHopTimer <= 0) {
          owlAutoHopTimer = 7.5 + Math.random() * 6.0;
          const restingOwls = owlActors.filter((o) => !o.owlFlight);
          if (restingOwls.length > 0) {
            const mover = restingOwls[Math.floor(Math.random() * restingOwls.length)];
            const freeIndices: number[] = [];
            for (let pIdx = 0; pIdx < owlPerches.length; pIdx++) {
              if (!owlActors.some((o) => o.owlPerchIndex === pIdx)) freeIndices.push(pIdx);
            }
            if (mover && freeIndices.length > 0) {
              const targetIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];
              const target = owlPerches[targetIdx];
              const bankSide = target.x - mover.group.position.x >= 0 ? 1 : -1;
              launchOwlFlight(mover, targetIdx, 0.26, bankSide, 0);
            }
          }
        }

        // Spatial proximity creature vocalizations (only active inside dome once audio is unlocked)
        if (cameraModeRef.current === 'firstPerson' && roletaAudio.isReady()) {
          globalActorAudioCooldown = Math.max(0, globalActorAudioCooldown - dt);
          const isFestiveNow = spinPhase === 'spinning' || celebrateTimer > 0;
          for (let i = 0; i < animatedActors.length; i++) {
            const actor = animatedActors[i];
            if (actor.kind === 'snowman' || !actor.group.visible) continue;

            actorSoundTimers[i] -= dt;
            if (actor.kind === 'owl' && actor.owlFlight && actorSoundTimers[i] > 0.65) {
              actorSoundTimers[i] = 0.35;
            }
            if (actorSoundTimers[i] <= 0) {
              if (globalActorAudioCooldown > 0) {
                // Stagger crowded dome voices instead of bursting simultaneously
                actorSoundTimers[i] = 0.28 + Math.random() * 0.52;
                continue;
              }
              if (actor.kind === 'elf') {
                actorSoundTimers[i] = isFestiveNow
                  ? 1.8 + Math.random() * 1.9
                  : 2.8 + Math.random() * 3.4;
              } else if (actor.kind === 'reindeer') {
                actorSoundTimers[i] =
                  actor.wanderState === 'walk'
                    ? 2.2 + Math.random() * 2.2
                    : 3.3 + Math.random() * 3.8;
              } else if (actor.kind === 'fox') {
                actorSoundTimers[i] = 3.2 + Math.random() * 4.2;
              } else if (actor.kind === 'bunny') {
                actorSoundTimers[i] =
                  actor.wanderState === 'walk'
                    ? 2.1 + Math.random() * 2.2
                    : 2.8 + Math.random() * 3.6;
              } else if (actor.kind === 'owl') {
                actorSoundTimers[i] = actor.owlFlight
                  ? 0.62 + Math.random() * 0.38
                  : 4.6 + Math.random() * 5.2;
              }
              if (triggerActorSoundNow(actor, false, isFestiveNow)) {
                globalActorAudioCooldown = isFestiveNow ? 0.45 : 0.65;
              }
            }
          }

          if (brazier.visible) {
            (brazier as any).update?.(totalElapsed);
            hearthCrackleTimer -= dt;
            if (hearthCrackleTimer <= 0) {
              hearthCrackleTimer = 1.15 + Math.random() * 1.15;
              const fireSp = computeSpatialPointAudio(fireX, fireY + 0.45, fireZ, 1.6, 7.4);
              if (fireSp) {
                _fireAudioPos.set(fireX, fireY + 0.45, fireZ);
                roletaAudio.playCampfireCrackle(fireSp.pan, fireSp.vol, _fireAudioPos);
              }
            }
          }

          if (wheelRig.root.visible) {
            wheelSparkleTimer -= dt;
            if (wheelSparkleTimer <= 0) {
              wheelSparkleTimer = isFestiveNow ? 2.8 + Math.random() * 2.2 : 5.6 + Math.random() * 4.5;
              const wheelSp = computeSpatialPointAudio(0, 3.2, 0, 3.0, 11.5);
              if (wheelSp) {
                roletaAudio.playMagicalSparkle(wheelSp.pan, wheelSp.vol * (isFestiveNow ? 1.0 : 0.72), _wheelAudioPos);
              }
            }
          }
        }

        // 4. Falling & swirling blizzard snow particles, physical globe shake, signpost spin, chimney smoke & perimeter mist
        if (!isMobileHardware || !isOutsideResting || frameCount % 2 === 0) {
          snowGlobe.update(totalElapsed);
          if (modelVisibilityRef.current.houses) {
            for (let h = 0; h < villageHouses.length; h++) {
              villageHouses[h].updateSmoke(totalElapsed, currentHalfBufferHeight);
            }
          }
        }
        if (sign.group.visible) {
          sign.update(dt);
        }
        if (mistCount > 0 && mistPoints.visible) {
          mistPoints.rotation.y = totalElapsed * (0.014 + snowSwirl * 0.42);
        }

        // Snow globe rocking/bouncing spring dynamics around waist pivot
        if (cameraModeRef.current !== 'outside' && shakeEnergy > 0.001) {
          shakeEnergy *= Math.exp(-3.5 * dt);
        }
        if (shakeEnergy > 0.001 || Math.abs(manualTiltX) > 0.001 || Math.abs(manualTiltZ) > 0.001 || Math.abs(manualBounceY) > 0.001) {
          shakeEnergy *= Math.exp(-2.6 * dt);
          if (shakeEnergy < 0.003) shakeEnergy = 0;
          shakePhase += dt * (15.5 + shakeEnergy * 5.2);

          if (!isDragShaking) {
            manualTiltX = THREE.MathUtils.damp(manualTiltX, 0, 10, dt);
            manualTiltZ = THREE.MathUtils.damp(manualTiltZ, 0, 10, dt);
            manualBounceY = THREE.MathUtils.damp(manualBounceY, 0, 10, dt);
          }

          const targetRotZ = Math.sin(shakePhase) * 0.115 * shakeEnergy + manualTiltZ;
          const targetRotX = Math.cos(shakePhase * 0.87) * 0.068 * shakeEnergy + manualTiltX;
          const targetPosX = Math.sin(shakePhase * 0.95) * 1.45 * shakeEnergy;
          const targetPosY =
            GLOBE_PIVOT_Y +
            Math.abs(Math.sin(shakePhase * 1.08)) * 1.85 * shakeEnergy +
            manualBounceY;

          globePivot.rotation.z = THREE.MathUtils.damp(globePivot.rotation.z, targetRotZ, 22, dt);
          globePivot.rotation.x = THREE.MathUtils.damp(globePivot.rotation.x, targetRotX, 22, dt);
          globePivot.position.x = THREE.MathUtils.damp(globePivot.position.x, targetPosX, 22, dt);
          globePivot.position.y = THREE.MathUtils.damp(globePivot.position.y, targetPosY, 22, dt);
        } else {
          globePivot.rotation.z = THREE.MathUtils.damp(globePivot.rotation.z, 0, 12, dt);
          globePivot.rotation.x = THREE.MathUtils.damp(globePivot.rotation.x, 0, 12, dt);
          globePivot.position.x = THREE.MathUtils.damp(globePivot.position.x, 0, 12, dt);
          globePivot.position.y = THREE.MathUtils.damp(globePivot.position.y, GLOBE_PIVOT_Y, 12, dt);
        }

        // Swirl & extra snowfall decay + point size boost while shaken snow fills the dome
        if (snowSwirl > 0) {
          snowSwirl = Math.max(0, snowSwirl - dt * 0.24);
        }
        if (extraSnowIntensity > 0) {
          extraSnowIntensity = Math.max(0, extraSnowIntensity - dt * 0.052);
        }

        // Update constant forest winter breeze & snow-globe shake spring-whip response
        treeWindPhase += dt * (1.0 + Math.min(0.45, snowSwirl * 0.25));
        treeGustPhase += dt * (0.72 + Math.min(0.35, snowSwirl * 0.2));
        const whipTargetX = THREE.MathUtils.clamp(-globePivot.rotation.z * 1.65, -0.34, 0.34);
        const whipTargetZ = THREE.MathUtils.clamp(globePivot.rotation.x * 1.65, -0.34, 0.34);
        treeWhipVelX += ((whipTargetX - treeWhipX) * 22 - treeWhipVelX * 6.4) * dt;
        treeWhipVelZ += ((whipTargetZ - treeWhipZ) * 22 - treeWhipVelZ * 6.4) * dt;
        treeWhipX = THREE.MathUtils.clamp(treeWhipX + treeWhipVelX * dt, -0.38, 0.38);
        treeWhipZ = THREE.MathUtils.clamp(treeWhipZ + treeWhipVelZ * dt, -0.38, 0.38);

        treeWindUniforms.uWindTime.value = treeWindPhase;
        treeWindUniforms.uGustTime.value = treeGustPhase;
        treeWindUniforms.uWindStrength.value = 1.0 + Math.min(0.65, snowSwirl * 0.42);
        treeWindUniforms.uShakeSwirl.value = Math.min(0.8, snowSwirl * 0.45);
        treeWindUniforms.uWhipX.value = treeWhipX;
        treeWindUniforms.uWhipZ.value = treeWhipZ;

        const outsideFlakeBoost = 0.28 * outsideVisualBlend;
        const fallBoost = 1 + extraSnowIntensity * 0.45;
        snowFallTime += dt * fallBoost;
        const turbulence = Math.min(2.2, snowSwirl);

        snowPointsMat.uniforms.uTime.value = totalElapsed;
        snowPointsMat.uniforms.uFallTime.value = snowFallTime;
        snowPointsMat.uniforms.uSwirl.value = turbulence;
        snowPointsMat.uniforms.uExtraIntensity.value = extraSnowIntensity;
        snowPointsMat.uniforms.uBaseSize.value =
          snowBaseSize +
          0.08 * outsideVisualBlend +
          Math.min(0.18, snowSwirl * 0.07) +
          outsideFlakeBoost * Math.min(1, extraSnowIntensity);
        snowPointsMat.uniforms.uOpacity.value = Math.min(0.98, 0.84 + extraSnowIntensity * 0.14);

        const extraSnowVisible = modelVisibilityRef.current.snowfall && extraSnowIntensity > 0.01;
        extraSnowPoints.visible = extraSnowVisible;
        if (extraSnowVisible) {
          extraSnowPointsMat.uniforms.uTime.value = totalElapsed;
          extraSnowPointsMat.uniforms.uFallTime.value = snowFallTime;
          extraSnowPointsMat.uniforms.uSwirl.value = turbulence;
          extraSnowPointsMat.uniforms.uExtraIntensity.value = extraSnowIntensity;
          extraSnowPointsMat.uniforms.uOpacity.value = Math.min(1.0, extraSnowIntensity * 1.5) * 0.96;
          extraSnowPointsMat.uniforms.uBaseSize.value =
            0.52 + Math.min(0.28, snowSwirl * 0.12) + outsideFlakeBoost;
        }

        if (deerDustPoints.visible) {
          let anyDeerDustMoved = false;
          for (let i = 0; i < deerDustCount; i++) {
            if (deerDustLives[i] <= 0) continue;
            anyDeerDustMoved = true;
            deerDustLives[i] = Math.max(0, deerDustLives[i] - dt);
            const p3 = i * 3;
            if (deerDustLives[i] <= 0) {
              deerDustPositions[p3 + 1] = -999;
            } else {
              deerDustVelocities[p3 + 1] -= 7.8 * dt;
              deerDustPositions[p3] += deerDustVelocities[p3] * dt;
              deerDustPositions[p3 + 1] += deerDustVelocities[p3 + 1] * dt;
              deerDustPositions[p3 + 2] += deerDustVelocities[p3 + 2] * dt;
            }
          }
          if (anyDeerDustMoved) {
            (deerDustGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          } else {
            deerDustPoints.visible = false;
          }
        }

        if (feedSparklePoints.visible) {
          let anyFeedSparkleMoved = false;
          const sparkleDrag = Math.exp(-0.9163 * dt);
          for (let i = 0; i < feedSparkleCount; i++) {
            if (feedSparkleLives[i] <= 0) continue;
            anyFeedSparkleMoved = true;
            feedSparkleLives[i] = Math.max(0, feedSparkleLives[i] - dt);
            const p3 = i * 3;
            if (feedSparkleLives[i] <= 0) {
              feedSparklePositions[p3 + 1] = -999;
            } else {
              feedSparkleVelocities[p3] *= sparkleDrag;
              feedSparkleVelocities[p3 + 2] *= sparkleDrag;
              feedSparklePositions[p3] += feedSparkleVelocities[p3] * dt;
              feedSparklePositions[p3 + 1] += feedSparkleVelocities[p3 + 1] * dt;
              feedSparklePositions[p3 + 2] += feedSparkleVelocities[p3 + 2] * dt;
            }
          }
          if (anyFeedSparkleMoved) {
            (feedSparkleGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          } else {
            feedSparklePoints.visible = false;
          }
        }

        if (petHeartPoints.visible) {
          let anyPetHeartMoved = false;
          const heartDrag = Math.exp(-0.7985 * dt);
          for (let i = 0; i < petHeartCount; i++) {
            if (petHeartLives[i] <= 0) continue;
            anyPetHeartMoved = true;
            petHeartLives[i] = Math.max(0, petHeartLives[i] - dt);
            const p3 = i * 3;
            if (petHeartLives[i] <= 0) {
              petHeartPositions[p3 + 1] = -999;
            } else {
              const wobble = Math.sin(totalElapsed * 5.2 + i * 1.3) * 0.28;
              petHeartVelocities[p3] *= heartDrag;
              petHeartVelocities[p3 + 2] *= heartDrag;
              petHeartPositions[p3] += (petHeartVelocities[p3] + wobble) * dt;
              petHeartPositions[p3 + 1] += petHeartVelocities[p3 + 1] * dt;
              petHeartPositions[p3 + 2] += petHeartVelocities[p3 + 2] * dt;
            }
          }
          if (anyPetHeartMoved) {
            (petHeartGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          } else {
            petHeartPoints.visible = false;
          }
        }

        frameCount++;
        const shadowFocusX = isOutsideResting ? 0 : camera.position.x;
        const shadowFocusZ = isOutsideResting ? 0 : camera.position.z;
        const shadowCameraMoved = updateShadowCameraFocus(
          cameraModeRef.current,
          domeTransition.active,
          isLowMode,
          shadowFocusX,
          shadowFocusZ
        );
        const selectiveShadowChanged = maybeSyncSelectiveShadows(
          isLowMode,
          cameraModeRef.current,
          domeTransition.active,
          shadowFocusX,
          shadowFocusZ,
          frameCount
        );
        if (shadowCameraMoved || selectiveShadowChanged) {
          shadowForceFrames = Math.max(shadowForceFrames, 1);
        }

        if (uiBlockedRef.current || isSoftwareGl) {
          keyLight.shadow.autoUpdate = false;
        } else if (isLowMode) {
          keyLight.shadow.autoUpdate = false;
          const isSpinningNow = spinPhase === 'spinning' || spinPhase === 'windup';
          const isGlobeRocking =
            shakeEnergy > 0.003 ||
            Math.abs(globePivot.rotation.z) > 0.002 ||
            Math.abs(globePivot.rotation.x) > 0.002 ||
            Math.abs(globePivot.position.y - GLOBE_PIVOT_Y) > 0.005;
          let shouldUpdateShadow = shadowForceFrames > 0;
          if (!shouldUpdateShadow) {
            if (domeTransition.active) {
              shouldUpdateShadow = frameCount % 3 === 0;
            } else if (cameraModeRef.current === 'outside') {
              shouldUpdateShadow =
                (isSpinningNow && frameCount % 3 === 0) ||
                (isGlobeRocking && frameCount % 2 === 0);
            } else {
              shouldUpdateShadow =
                (isSpinningNow && frameCount % 3 === 0) ||
                frameCount % (isMobileHardware ? 6 : 4) === 0;
            }
          }
          if (shouldUpdateShadow) {
            keyLight.shadow.needsUpdate = true;
            if (shadowForceFrames > 0) shadowForceFrames--;
          }
        } else {
          keyLight.shadow.autoUpdate = true;
          shadowForceFrames = 0;
        }

        // 5. First-person locomotion & snowball simulation OR Telescope optical zoom/pan
        if (teleActive && !uiBlockedRef.current && firstPerson.isActive() && !domeTransition.active) {
          let panYawInput = 0;
          let panPitchInput = 0;
          if (teleKeysDown.has('ArrowLeft') || teleKeysDown.has('KeyA')) panYawInput += 1;
          if (teleKeysDown.has('ArrowRight') || teleKeysDown.has('KeyD')) panYawInput -= 1;
          if (teleKeysDown.has('ArrowUp') || teleKeysDown.has('KeyW')) panPitchInput += 1;
          if (teleKeysDown.has('ArrowDown') || teleKeysDown.has('KeyS')) panPitchInput -= 1;
          panYawInput -= teleStickX;
          panPitchInput += teleStickY;

          if (Math.abs(panYawInput) > 0.01 || Math.abs(panPitchInput) > 0.01) {
            const zoomPanScale = 8.0 / Math.max(4.0, teleZoom);
            const rate = 0.24 * lookSensitivityRef.current * zoomPanScale;
            teleTargetRelYaw = THREE.MathUtils.clamp(
              teleTargetRelYaw + panYawInput * rate * dt,
              -TELESCOPE_MAX_YAW_OFFSET,
              TELESCOPE_MAX_YAW_OFFSET
            );
            teleTargetRelPitch = THREE.MathUtils.clamp(
              teleTargetRelPitch + panPitchInput * rate * dt,
              -TELESCOPE_MAX_PITCH_OFFSET,
              TELESCOPE_MAX_PITCH_OFFSET
            );
          }
        }

        teleZoom = THREE.MathUtils.damp(teleZoom, teleTargetZoom, 8.5, dt);
        const zoomSettling = Math.abs(teleTargetZoom - teleZoom) > 0.08;
        teleZoomPulse = THREE.MathUtils.damp(
          teleZoomPulse,
          teleActive && zoomSettling ? 1.0 : 0.0,
          zoomSettling ? 14 : 4.8,
          dt
        );

        teleRelYaw = THREE.MathUtils.damp(teleRelYaw, teleTargetRelYaw, 14, dt);
        teleRelPitch = THREE.MathUtils.damp(teleRelPitch, teleTargetRelPitch, 14, dt);
        const worldTeleYaw = teleBaseYaw + teleRelYaw;
        const worldTelePitch = teleBasePitch + teleRelPitch;
        telescope.setAimAngles(worldTeleYaw, worldTelePitch);

        teleBlend = THREE.MathUtils.damp(teleBlend, teleActive ? 1 : 0, teleActive ? 9 : 11, dt);
        if (!teleActive && teleBlend > 0 && teleBlend <= 0.002) {
          teleBlend = 0;
          if (firstPerson.isActive()) {
            camera.position.copy(teleSavedPos);
            camera.quaternion.copy(teleSavedQuat);
          }
          camera.fov = baseCameraFov;
          camera.updateProjectionMatrix();
          snowGlobe.setTelescopeHidden(false);
          telescope.opticalTubeGroup.visible = true;
          firstPerson.setTelescopeOverride(false);
        }

        firstPerson.update(
          dt,
          totalElapsed,
          !uiBlockedRef.current
        );

        if (firstPerson.isActive() && (teleActive || teleBlend > 0.002)) {
          dioramaGroup.updateMatrixWorld();
          telescope.eyepieceAnchor.getWorldPosition(_teleEyeWorld);
          const focusBreathRoll = teleActive ? Math.sin(totalElapsed * 15.0) * teleZoomPulse * 0.007 : 0;
          _teleEuler.set(worldTelePitch, worldTeleYaw, focusBreathRoll, 'YXZ');
          _teleCamQuat.setFromEuler(_teleEuler);

          const easeBlend = teleBlend * teleBlend * (3 - 2 * teleBlend);
          camera.position.lerpVectors(teleSavedPos, _teleEyeWorld, easeBlend);
          camera.quaternion.slerpQuaternions(teleSavedQuat, _teleCamQuat, easeBlend);

          const zoomedFov = baseCameraFov / Math.max(TELESCOPE_MIN_ZOOM, teleZoom);
          const nextTeleFov = THREE.MathUtils.lerp(baseCameraFov, zoomedFov, easeBlend);
          if (Math.abs(camera.fov - nextTeleFov) > 0.01) {
            camera.fov = nextTeleFov;
            camera.updateProjectionMatrix();
          }
          telescope.opticalTubeGroup.visible = easeBlend < 0.72;
          snowGlobe.setTelescopeHidden(teleActive && easeBlend > 0.45);
        } else {
          const flightFovTarget = firstPerson.isActive() && firstPerson.isFlying()
            ? firstPerson.getFlightSpeedRatio() * 0.34
            : 0;
          const targetMountFov = firstPerson.isActive() && firstPerson.isMounted() ? 1 : flightFovTarget;
          mountFovBlend = THREE.MathUtils.damp(mountFovBlend, targetMountFov, 7.5, dt);
          if (firstPerson.isActive() && (mountFovBlend > 0.002 || Math.abs(camera.fov - baseCameraFov) > 0.01)) {
            const boostDeg = camera.aspect < 1 ? 4.0 : 10.0;
            const nextRideFov = baseCameraFov + mountFovBlend * boostDeg;
            if (Math.abs(camera.fov - nextRideFov) > 0.01) {
              camera.fov = nextRideFov;
              camera.updateProjectionMatrix();
            }
          }
        }

        telescopeZoomFx.update(dt, teleActive ? teleZoomPulse : 0, teleZoomDir, teleBlend);
        const isTeleZoomed = teleActive && teleBlend > 0.05;
        const b612Active = modelVisibilityRef.current.b612Planet;
        littlePrincePlanet.group.visible = b612Active;
        if (b612Active) {
          littlePrincePlanet.setSimplifiedMode(!isTeleZoomed);
          littlePrincePlanet.update(dt, totalElapsed, isTeleZoomed);
        }

        if (activeTipActor && activeTipTimer > 0) {
          camera.getWorldPosition(_petCamLocal);
          dioramaGroup.worldToLocal(_petCamLocal);
          const distToActor = _petCamLocal.distanceTo(activeTipActor.group.position);
          if (distToActor > 13.5 || activeTipTimer <= 0) {
            dismissElfTip();
          } else {
            _petCamLocal.copy(activeTipActor.group.position);
            _petCamLocal.y +=
              activeTipActor.kind === 'owl'
                ? 0.65
                : activeTipActor.kind === 'snowman'
                  ? 2.1 * activeTipActor.group.scale.y
                  : 1.35;
            dioramaGroup.localToWorld(_petCamLocal);
            _petCamLocal.project(camera);
            const isBehind = _petCamLocal.z > 1.0;
            const w = container?.clientWidth || window.innerWidth;
            const h = container?.clientHeight || window.innerHeight;
            const sx = ((_petCamLocal.x + 1) * 0.5) * w;
            const sy = ((-_petCamLocal.y + 1) * 0.5) * h;
            const isVisible =
              !isBehind && sx >= 30 && sx <= w - 30 && sy >= 20 && sy <= h - 20;
            onElfTipMoveRef.current?.(sx, sy, isVisible);
          }
        }

        if (activeFeedToastTimer > 0) {
          activeFeedToastTimer = Math.max(0, activeFeedToastTimer - dt);
          if (activeFeedToastTimer <= 0) {
            activeFeedToast = null;
          }
        }

        const heldItemNow = firstPerson.getHeldItem();
        const hasCarrotNow = heldItemNow === 'carrot';
        const setAllStationsHighlight = (activeStation: VillagePickupStation | null) => {
          for (let i = 0; i < pickupStations.length; i++) {
            const st = pickupStations[i].station;
            st.setHighlight(st === activeStation, totalElapsed);
          }
        };

        if (firstPerson.isActive() && !uiBlockedRef.current && !domeTransition.active && !isScreenRevealOpen()) {
          if (teleActive || teleBlend > 0.02) {
            lastCrosshairProbeFrame = -99;
            cachedAimedStation = null;
            cachedAimedTelescope = false;
            telescope.setHighlight(false, totalElapsed);
            setAllStationsHighlight(null);
            const yawNorm = Math.round((teleRelYaw / TELESCOPE_MAX_YAW_OFFSET) * 50) / 50;
            const pitchNorm = Math.round((teleRelPitch / TELESCOPE_MAX_PITCH_OFFSET) * 50) / 50;
            const zoomNow = Math.round(teleZoom * 10) / 10;
            const zoomPulseNow = teleZoomPulse > 0.03 ? Math.round(teleZoomPulse * 20) / 20 : 0;
            emitReindeerPrompt(
              null,
              null,
              false,
              hasCarrotNow,
              false,
              0,
              0,
              null,
              null,
              false,
              false,
              false,
              null,
              activeFeedToast,
              false,
              teleActive,
              yawNorm,
              pitchNorm,
              zoomNow,
              zoomPulseNow,
              heldItemNow,
              null
            );
          } else {
          const isPointerLockedNow = document.pointerLockElement === renderer.domElement;
          const curHoverHint = isPointerLockedNow ? null : unlockedHoverTarget;
          const mounted = firstPerson.getMountedReindeer();
          if (mounted) {
            lastCrosshairProbeFrame = -99;
            cachedAimedStation = null;
            cachedAimedTelescope = false;
            telescope.setHighlight(false, totalElapsed);
            setAllStationsHighlight(null);
            if (mounted !== lastMountedActor) {
              lastMountedActor = mounted;
              mountedCueGraceTimer = 0;
              mountedCueDismissed = false;
            }
            mountedCueGraceTimer += dt;
            if (mountedCueGraceTimer > 0.14 && firstPerson.isMoving()) {
              mountedCueDismissed = true;
            }
            emitReindeerPrompt(
              null,
              mounted.deerName ?? 'Rena',
              !mountedCueDismissed,
              hasCarrotNow,
              false,
              0,
              Math.min(3, mounted.deerCarrotsFed ?? 0),
              null,
              null,
              false,
              false,
              false,
              curHoverHint,
              activeFeedToast,
              false,
              false,
              0,
              0,
              TELESCOPE_DEFAULT_ZOOM,
              0,
              heldItemNow,
              null
            );
          } else {
            lastMountedActor = null;
            mountedCueGraceTimer = 0;
            mountedCueDismissed = false;
            const isSittingNow = firstPerson.isSitting();
            const isFiresideNow = firstPerson.isSittingFireside();
            const seatLabelNow = firstPerson.getSeatLabel();
            const isWarmingNow = firstPerson.isWarmingAtFire();
            const isFlyingNow = firstPerson.isFlying();
            const probeStride = isMobileHardware ? 3 : 2;
            const shouldProbeCrosshair =
              frameCount - lastCrosshairProbeFrame >= probeStride ||
              isSittingNow !== lastProbedSitting ||
              isWarmingNow !== lastProbedWarming ||
              isFlyingNow !== lastProbedFlying;
            if (!shouldProbeCrosshair) {
              setAllStationsHighlight(cachedAimedStation);
              telescope.setHighlight(cachedAimedTelescope, totalElapsed);
            } else {
              lastCrosshairProbeFrame = frameCount;
              lastProbedSitting = isSittingNow;
              lastProbedWarming = isWarmingNow;
              lastProbedFlying = isFlyingNow;

              if (isWarmingNow) {
                cachedAimedStation = null;
                cachedAimedTelescope = false;
                setAllStationsHighlight(null);
                telescope.setHighlight(false, totalElapsed);
                emitReindeerPrompt(
                  null,
                  null,
                  false,
                  hasCarrotNow,
                  false,
                  0,
                  0,
                  null,
                  null,
                  false,
                  false,
                  false,
                  curHoverHint,
                  activeFeedToast,
                  false,
                  false,
                  0,
                  0,
                  TELESCOPE_DEFAULT_ZOOM,
                  0,
                  heldItemNow,
                  null,
                  false,
                  isSittingNow,
                  seatLabelNow,
                  false,
                  true
                );
              } else if (isSittingNow) {
                cachedAimedStation = null;
                cachedAimedTelescope = false;
                setAllStationsHighlight(null);
                telescope.setHighlight(false, totalElapsed);
                const aimedCampfireSitting = isFiresideNow
                  ? findAimedCampfire(0, 0, 4.6).hit
                  : false;
                emitReindeerPrompt(
                  null,
                  null,
                  false,
                  hasCarrotNow,
                  false,
                  0,
                  0,
                  null,
                  null,
                  false,
                  false,
                  false,
                  curHoverHint,
                  activeFeedToast,
                  false,
                  false,
                  0,
                  0,
                  TELESCOPE_DEFAULT_ZOOM,
                  0,
                  heldItemNow,
                  null,
                  false,
                  true,
                  seatLabelNow,
                  aimedCampfireSitting,
                  false
                );
              } else {
                const aimedStationMatch = findAimedPickupStation(0, 0);
                const { animal: aimedPet, distance: dPet } = findAimedPettableAnimal(0, 0, 3.7);
                const { deer: aimedDeer, distance: dDeer } = findAimedReindeer(0, 0, 4.5);
                const { elf: aimedElf, distance: dElf } = findAimedElf(0, 0, 4.2);
                const { owl: aimedOwl, distance: dOwl } = findAimedOwl(0, 0, 6.2);
                const { snowman: aimedSnowman, distance: dSnowman } = findAimedSnowman(0, 0, 4.6);
                const { hit: aimedTeleHit, distance: dTele } = findAimedTelescope(0, 0, 4.6);
                const { hit: aimedFireHit, distance: dFire } = findAimedCampfire(0, 0, 4.6);
                const { seat: aimedBench, distance: dBench } = findAimedBench(0, 0, 4.2);
                const dStation = aimedStationMatch ? aimedStationMatch.distance : Infinity;
                const minDist = Math.min(dPet, dDeer, dElf, dOwl, dSnowman, dTele, dStation, dFire, dBench);
                const petKind: 'fox' | 'bunny' | null =
                  aimedPet?.kind === 'fox' || aimedPet?.kind === 'bunny' ? aimedPet.kind : null;
                const petLabel =
                  petKind === 'fox' ? 'a raposa' : petKind === 'bunny' ? 'o coelho' : null;
                const isStationTopTarget = Boolean(
                  aimedStationMatch &&
                    dStation === minDist &&
                    !(aimedTeleHit && dTele === minDist) &&
                    !(aimedElf && dElf === minDist) &&
                    !(aimedOwl && dOwl === minDist) &&
                    !(aimedSnowman && dSnowman === minDist) &&
                    !(aimedPet && petKind && dPet === minDist)
                );
                cachedAimedStation =
                  isStationTopTarget && aimedStationMatch ? aimedStationMatch.station : null;
                cachedAimedTelescope = aimedTeleHit && dTele === minDist;
                setAllStationsHighlight(cachedAimedStation);
                telescope.setHighlight(cachedAimedTelescope, totalElapsed);

                if (!isFinite(minDist)) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedTeleHit && dTele === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    true,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedElf && dElf === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    true,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedOwl && dOwl === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    true,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedSnowman && dSnowman === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    true,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedPet && petKind && dPet === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    petKind,
                    petLabel,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedStationMatch && dStation === minDist) {
                  const pickupItem = aimedStationMatch.station.item;
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    pickupItem === 'carrot',
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    pickupItem
                  );
                } else if (aimedDeer && dDeer === minDist) {
                  emitReindeerPrompt(
                    aimedDeer.deerName ?? 'Rena',
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    Math.min(3, aimedDeer.deerCarrotsFed ?? 0),
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                } else if (aimedFireHit && dFire === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null,
                    false,
                    false,
                    null,
                    true,
                    false
                  );
                } else if (aimedBench && dBench === minDist) {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null,
                    true,
                    false,
                    aimedBench.label,
                    false,
                    false
                  );
                } else {
                  emitReindeerPrompt(
                    null,
                    null,
                    false,
                    hasCarrotNow,
                    false,
                    0,
                    0,
                    null,
                    null,
                    false,
                    false,
                    false,
                    curHoverHint,
                    activeFeedToast,
                    false,
                    false,
                    0,
                    0,
                    TELESCOPE_DEFAULT_ZOOM,
                    0,
                    heldItemNow,
                    null
                  );
                }
              }
            }
          }
          }
        } else {
          lastCrosshairProbeFrame = -99;
          cachedAimedStation = null;
          cachedAimedTelescope = false;
          telescope.setHighlight(false, totalElapsed);
          setAllStationsHighlight(null);
          lastMountedActor = null;
          mountedCueGraceTimer = 0;
          mountedCueDismissed = false;
          setUnlockedHoverTarget('', () => null);
          emitReindeerPrompt(
            null,
            null,
            false,
            hasCarrotNow,
            false,
            0,
            0,
            null,
            null,
            false,
            false,
            false,
            null,
            null,
            false,
            false,
            0,
            0,
            TELESCOPE_DEFAULT_ZOOM,
            0,
            heldItemNow,
            null
          );
        }

        if (
          !uiBlockedRef.current &&
          firstPerson.isActive() &&
          isScreenRevealOpen() &&
          giftRevealRig.getOpenElapsed() > 1.6 &&
          firstPerson.isMoving()
        ) {
          revealWalkTimer += dt;
          if (revealWalkTimer >= 0.35) {
            revealWalkTimer = 0;
            onDismissRevealRef.current?.();
          }
        } else {
          revealWalkTimer = 0;
        }

        if (!firstPerson.isActive()) {
          if (domeTransition.active && domeTransition.curve) {
            domeTransition.elapsed += dt;
            const u = Math.min(1, domeTransition.elapsed / domeTransition.duration);
            // C3 septic smootherstep: zero velocity, acceleration, and jerk at takeoff and landing
            const u2 = u * u;
            const s = u2 * u2 * (35 + u * (-84 + u * (70 - 20 * u)));

            domeTransition.curve.getPointAt(s, _transPos);
            camera.position.copy(_transPos);

            // Subtle aerial breeze FOV & organic flight banking envelope (strictly 0 at endpoints)
            const flightEnvelope = Math.sin(Math.PI * s);
            const nextFov = baseCameraFov + flightEnvelope * 4.2;
            if (Math.abs(camera.fov - nextFov) > 0.01) {
              camera.fov = nextFov;
              camera.updateProjectionMatrix();
            }

            // Continuously gliding look-target spline + gentle endpoint tangency blend
            if (domeTransition.lookCurve) {
              domeTransition.lookCurve.getPointAt(s, _transLookPos);
            } else {
              _transLookPos.copy(domeTransition.midLookTarget);
            }
            if (_transLookPos.distanceToSquared(_transPos) < 0.04) {
              _transLookPos.copy(_transPos).add(_transForwardFallback);
            }
            _transLookMat.lookAt(_transPos, _transLookPos, _transUp);
            _transMidQuat.setFromRotationMatrix(_transLookMat);
            const wStart = THREE.MathUtils.smoothstep(s, 0.0, 0.16);
            const wEnd = THREE.MathUtils.smoothstep(s, 0.84, 1.0);
            _transCurQuat.copy(domeTransition.startQuat).slerp(_transMidQuat, wStart);
            _transCurQuat.slerp(domeTransition.endQuat, wEnd);

            // Smooth proportional wing-bank roll into curved flight turns
            domeTransition.curve.getTangentAt(Math.max(0, s - 0.055), _transTanBehind);
            domeTransition.curve.getTangentAt(Math.min(1, s + 0.055), _transTanAhead);
            _transTurnDelta.subVectors(_transTanAhead, _transTanBehind);
            _transRight.set(1, 0, 0).applyQuaternion(_transCurQuat);
            const bankRaw = _transTurnDelta.dot(_transRight);
            const bankAngle =
              THREE.MathUtils.clamp(-bankRaw * 0.44, -0.095, 0.095) * flightEnvelope;
            _transRollQuat.setFromAxisAngle(_transForwardZ, bankAngle);
            camera.quaternion.copy(_transCurQuat).multiply(_transRollQuat);

            // Continuous perceptually uniform log-space wheel scale morph synced with flight progress
            const logStart = Math.log(Math.max(0.25, domeTransition.startWheelScale));
            const logTarget = Math.log(Math.max(0.25, domeTransition.targetWheelScale));
            currentWheelScale = Math.exp(THREE.MathUtils.lerp(logStart, logTarget, s));
            wheelRig.setScale(currentWheelScale);

            outsideVisualBlend = THREE.MathUtils.lerp(
              domeTransition.startOutsideVisual,
              domeTransition.targetOutsideVisual,
              s
            );

            // Swap glass dome FrontSide <-> BackSide right when crossing the crystal sphere wall
            snowGlobe.glassDome.getWorldPosition(_globeWorldCenter);
            const camInsideGlass =
              camera.position.distanceTo(_globeWorldCenter) < SNOW_GLOBE_SPHERE_R;
            if (camInsideGlass !== lastGlassInsideState) {
              lastGlassInsideState = camInsideGlass;
              snowGlobe.setInsideView(camInsideGlass);
            }

            if (u >= 1) {
              const landedMode = domeTransition.targetMode;
              setDomeTransitionActive(false);
              domeTransition.curve = null;
              domeTransition.lookCurve = null;
              shadowForceFrames = 2;
              if (Math.abs(camera.fov - baseCameraFov) > 0.01) {
                camera.fov = baseCameraFov;
                camera.updateProjectionMatrix();
              }
              currentWheelScale = domeTransition.targetWheelScale;
              wheelRig.setScale(currentWheelScale);
              outsideVisualBlend = domeTransition.targetOutsideVisual;
              dynWarmupUntil = Math.max(dynWarmupUntil, performance.now() + 500);
              dynSlowStreakMs = 0;
              dynFastStreakMs = 0;
              syncTargetPixelRatio(landedMode, false);

              if (landedMode === 'firstPerson') {
                lastGlassInsideState = true;
                snowGlobe.setInsideView(true);
                firstPerson.setActive(true);
                firstPerson.resetPose();
                controls.enabled = false;
                renderer.domElement.focus?.({ preventScroll: true });
              } else {
                lastGlassInsideState = false;
                snowGlobe.setInsideView(false);
                camera.position.set(...OUTSIDE_CAMERA_VIEW.pos);
                controls.target.set(...OUTSIDE_CAMERA_VIEW.target);
                controls.minDistance = 46.5;
                controls.maxDistance = 152.0;
                controls.maxPolarAngle = Math.PI * 0.68;
                const prevDamping = controls.enableDamping;
                controls.enableDamping = false;
                controls.enabled = !uiBlockedRef.current;
                controls.update();
                controls.enableDamping = prevDamping;
              }
            }
          } else {
            controls.minDistance = 46.5;
            controls.maxDistance = 152.0;
            controls.maxPolarAngle = Math.PI * 0.68;
            controls.update();
          }
        }

        if (giftRevealRig.isActive() && giftRevealRig.isWorldSpace()) {
          dioramaGroup.updateMatrixWorld();
          camera.updateMatrixWorld();
          camera.getWorldPosition(_revealViewerPos);
          dioramaGroup.worldToLocal(_revealViewerPos);
          giftRevealRig.update(
            dt,
            totalElapsed,
            camera.aspect,
            pointerNdcX,
            pointerNdcY,
            _revealViewerPos
          );
        } else {
          giftRevealRig.update(dt, totalElapsed, camera.aspect, pointerNdcX, pointerNdcY);
        }
        if (!renderer.getContext().isContextLost()) {
          renderer.render(scene, camera);
        }

        if (showFpsRef.current) {
          fpsFrames++;
          const elapsedMs = now - fpsWindowStart;
          if (elapsedMs >= 400) {
            const currentFps = Math.max(1, Math.round((fpsFrames * 1000) / elapsedMs));
            if (currentFps !== lastReportedFps) {
              lastReportedFps = currentFps;
              onFpsChangeRef.current?.(currentFps);
            }
            fpsFrames = 0;
            fpsWindowStart = now;
          }
        } else if (lastReportedFps !== -1) {
          lastReportedFps = -1;
          fpsFrames = 0;
          fpsWindowStart = now;
        }

        scheduleNextFrame();
      }

      const setObstacleCategoryDisabled = (modelId: SceneModelId, disabled: boolean) => {
        const list = modelTaggedObstacles.get(modelId);
        if (!list) return;
        for (let i = 0; i < list.length; i++) {
          list[i].disabled = disabled;
        }
      };

      const applyModelVisibility = (vis: SceneModelVisibility) => {
        wheelRig.root.visible = vis.wheel;
        snowGlobe.setDomeEnabled(vis.glassDome);
        snowGlobe.setBaseEnabled(vis.globeBase);
        groundMesh.visible = vis.ground;
        villagePathway.group.visible = vis.pathways;
        auroraSky.group.visible = vis.auroraSky;
        littlePrincePlanet.group.visible = vis.b612Planet;

        snowPoints.visible = vis.snowfall;
        extraSnowPoints.visible = vis.snowfall && extraSnowIntensity > 0.01;
        mistPoints.visible = vis.snowfall && mistCount > 0;

        for (let i = 0; i < villageHouses.length; i++) {
          villageHouses[i].group.visible = vis.houses;
        }
        cabinCollider.disabled = !vis.houses;
        for (let i = 0; i < houseColliders.length; i++) {
          houseColliders[i].disabled = !vis.houses;
        }

        for (let i = 0; i < pineBodyMeshes.length; i++) {
          pineBodyMeshes[i].visible = vis.pines;
        }
        const showPineDecor = vis.pines && vis.pineLights;
        for (let i = 0; i < pineDecorMeshes.length; i++) {
          pineDecorMeshes[i].visible = showPineDecor;
        }
        for (let i = 0; i < treeColliders.length; i++) {
          treeColliders[i].disabled = !vis.pines;
        }

        for (let i = 0; i < elfActors.length; i++) {
          elfActors[i].group.visible = vis.elves;
        }
        for (let i = 0; i < reindeerActors.length; i++) {
          reindeerActors[i].group.visible = vis.reindeer;
        }
        if (!vis.reindeer && firstPerson.isMounted()) {
          firstPerson.dismountReindeer();
        }
        for (let i = 0; i < snowmanActors.length; i++) {
          snowmanActors[i].group.visible = vis.snowmen;
        }
        setObstacleCategoryDisabled('snowmen', !vis.snowmen);
        foxGroupToActor.forEach((actor) => {
          actor.group.visible = vis.foxes;
        });
        bunnyGroupToActor.forEach((actor) => {
          actor.group.visible = vis.bunnies;
        });
        for (let i = 0; i < owlActors.length; i++) {
          owlActors[i].group.visible = vis.owls;
        }

        if (activeTipActor) {
          if (
            (activeTipActor.kind === 'elf' && !vis.elves) ||
            (activeTipActor.kind === 'owl' && !vis.owls) ||
            (activeTipActor.kind === 'snowman' && !vis.snowmen)
          ) {
            dismissElfTip();
          }
        }

        sleigh.visible = vis.sleigh;
        wagon.visible = vis.sleigh;
        setObstacleCategoryDisabled('sleigh', !vis.sleigh);

        for (let i = 0; i < pickupStations.length; i++) {
          pickupStations[i].station.group.visible = vis.pickupStations;
        }
        setObstacleCategoryDisabled('pickupStations', !vis.pickupStations);

        brazier.visible = vis.campfire;
        brazierCollider.disabled = !vis.campfire;
        if (!vis.campfire && firstPerson.isWarmingAtFire()) {
          firstPerson.stopWarmingAtFire(false);
        }
        if (!vis.campfire && firstPerson.isSitting() && firstPerson.isSittingFireside()) {
          firstPerson.standUp(false);
        }

        telescope.group.visible = vis.telescope;
        setObstacleCategoryDisabled('telescope', !vis.telescope);
        if (!vis.telescope && teleActive) {
          exitTelescope(false);
        }

        sign.group.visible = vis.signpost;
        setObstacleCategoryDisabled('signpost', !vis.signpost);

        drum.visible = vis.drum;
        setObstacleCategoryDisabled('drum', !vis.drum);

        instancedLampBatch.group.visible = vis.lamps;
        setObstacleCategoryDisabled('lamps', !vis.lamps);

        instancedBenchBatch.group.visible = vis.benches;
        instancedStumpBatch.group.visible = vis.benches;
        for (let i = 0; i < interactiveSeats.length; i++) {
          interactiveSeats[i].meshGroup.visible = interactiveSeats[i].isFireside
            ? vis.campfire
            : vis.benches;
        }
        if (!vis.benches && firstPerson.isSitting() && !firstPerson.isSittingFireside()) {
          firstPerson.standUp(false);
        }
        setObstacleCategoryDisabled('benches', !vis.benches);

        instancedGiftBatch.group.visible = vis.gifts;
        instancedCandyBatch.group.visible = vis.candyCanes;

        shadowForceFrames = 2;
        if (!isSoftwareGl && !uiBlockedRef.current) {
          keyLight.shadow.needsUpdate = true;
        }
        renderer.shadowMap.needsUpdate = !isSoftwareGl;
      };

      actionsRef.current = {
        spin: () => {
          if (spinPhase !== 'idle' || slicesRef.current.length === 0) return;
          elfCheerSpinSeq += 1;
          // Assign a fresh balanced mix of cheering styles across all elves on every spin
          const n = elfActors.length;
          const styleOffset = elfCheerSpinSeq;
          for (let e = 0; e < n; e++) {
            const idx = (e + styleOffset) % ELF_CHEER_STYLES.length;
            elfActors[e].elfCheerStyle = ELF_CHEER_STYLES[idx];
          }
          for (let e = n - 1; e > 0; e--) {
            const swapIdx = Math.floor(Math.random() * (e + 1));
            const tmp = elfActors[e].elfCheerStyle;
            elfActors[e].elfCheerStyle = elfActors[swapIdx].elfCheerStyle;
            elfActors[swapIdx].elfCheerStyle = tmp;
          }
          giftRevealRig.close();
          controls.enabled = !firstPerson.isActive() && !domeTransition.active && !uiBlockedRef.current;
          spinPhase = 'windup';
          spinWindupTime = 0;
          celebrateTimer = 0;
          roletaAudio.playUiClick();
          roletaAudio.playWheelWindup();
          onSpinStartRef.current();
        },
        setFirstPersonKey: (code, down) => {
          firstPerson.setKey(code, down);
        },
        setFirstPersonMoveStick: (x, y) => {
          teleStickX = THREE.MathUtils.clamp(x, -1, 1);
          teleStickY = THREE.MathUtils.clamp(y, -1, 1);
          firstPerson.setMoveStick(x, y);
        },
        triggerFirstPersonJump: () => {
          firstPerson.triggerJump();
        },
        triggerFirstPersonThrow: () => {
          firstPerson.triggerThrow(0, 0);
        },
        setFirstPersonHeldItem: (item) => {
          selectPlayerHeldItem(item, item !== 'snowball', item !== 'snowball');
          if (item === 'snowball') {
            setVisualToast({ kind: 'stowed' }, 1.6);
          }
        },
        toggleMountReindeer: () => {
          tryToggleMountReindeer(0, 0);
        },
        interactCarrotOrReindeer: () => {
          tryInteractCarrotOrReindeer(0, 0);
        },
        dismissElfTip: () => {
          dismissElfTip();
        },
        exitTelescope: () => {
          exitTelescope(false);
        },
        adjustTelescopeZoom: (delta) => {
          if (teleActive) {
            setTelescopeZoomLevel(teleTargetZoom + delta);
          }
        },
        setTelescopeZoom: (zoom) => {
          if (teleActive) {
            setTelescopeZoomLevel(zoom);
          }
        },
        shakeGlobe: (impulse = 1.05) => {
          triggerGlobeShake(impulse);
        },
        setLookSensitivity: (sens) => {
          lookSensitivityRef.current = sens;
          controls.rotateSpeed = sens * 0.8;
        },
        setCameraMode: (mode) => {
          cameraModeRef.current = mode;
          roletaAudio.setInsideDome(mode === 'firstPerson');
          if (mode === activeTargetCameraMode) {
            return;
          }
          const prevTargetMode = activeTargetCameraMode;
          activeTargetCameraMode = mode;

          exitTelescope(true);

          const nextFp = mode === 'firstPerson';
          if (nextFp !== (prevTargetMode === 'firstPerson') && giftRevealRig.isActive()) {
            giftRevealRig.close();
            onDismissRevealRef.current?.();
          }

          if (!nextFp && document.pointerLockElement === renderer.domElement) {
            document.exitPointerLock?.();
          }

          // Snapshot exact current camera pose before disabling firstPerson / OrbitControls
          const startPos = camera.position.clone();
          _transStartQuat.copy(camera.quaternion);
          firstPerson.setActive(false);
          controls.enabled = false;
          isDraggingLook = false;
          teleDragging = false;
          isDragShaking = false;

          snowGlobe.glassDome.getWorldPosition(_globeWorldCenter);
          const currentlyInsideGlass = startPos.distanceTo(_globeWorldCenter) < SNOW_GLOBE_SPHERE_R - 1.0;
          lastGlassInsideState = startPos.distanceTo(_globeWorldCenter) < SNOW_GLOBE_SPHERE_R;
          snowGlobe.setInsideView(lastGlassInsideState);

          const points: THREE.Vector3[] = [startPos];
          const startForward = new THREE.Vector3(0, 0, -1).applyQuaternion(_transStartQuat);
          const startLookTarget = startPos.clone().addScaledVector(startForward, 16);
          const lookPoints: THREE.Vector3[] = [startLookTarget];
          let midLookTarget = new THREE.Vector3(0, 4.4, 0);

          if (mode === 'firstPerson') {
            const spawn = firstPerson.getSpawnPose();
            _transEndQuat.setFromEuler(new THREE.Euler(spawn.pitch, spawn.yaw, 0, 'YXZ'));
            const spawnFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(_transEndQuat);
            const endLookTarget = spawn.pos.clone().addScaledVector(spawnFwd, 16);
            midLookTarget.set(0, 4.4, 0);

            if (currentlyInsideGlass) {
              // Mid-exit reversal while inside the dome: graceful aerial curve back to spawn
              const sideSign = Math.abs(startPos.x) > 0.8 ? Math.sign(startPos.x) : 1;
              if (startPos.z < 5.0) {
                points.push(
                  new THREE.Vector3(
                    startPos.x * 0.6 + sideSign * 6.0,
                    THREE.MathUtils.clamp(Math.max(startPos.y + 2.4, 8.2), 5.0, 14.0),
                    Math.max(startPos.z, -12.0)
                  )
                );
                points.push(new THREE.Vector3(sideSign * 11.5, 8.6, 12.0));
              } else {
                const midX = THREE.MathUtils.clamp(startPos.x * 0.45 + sideSign * 2.4, -14.0, 14.0);
                const midY = THREE.MathUtils.clamp(Math.max(startPos.y + 1.8, 6.4), 4.0, 13.5);
                const midZ = THREE.MathUtils.clamp(Math.max(startPos.z * 0.65, 16.5), 14.5, 24.5);
                points.push(new THREE.Vector3(midX, midY, midZ));
              }
              points.push(new THREE.Vector3(sideSign * 0.9, 3.3, 16.4));
              lookPoints.push(new THREE.Vector3(0, 5.2, 0));
              lookPoints.push(endLookTarget);
            } else {
              // Graceful bird's-eye glide swooping over the crystal dome and down the avenue
              const sideSign = Math.abs(startPos.x) > 2.5 ? Math.sign(startPos.x) : 1;
              const az = Math.atan2(startPos.x, startPos.z);
              const horizDist = Math.hypot(startPos.x, startPos.z);
              if (Math.abs(az) > 0.85 || startPos.z < 26) {
                const midAz = Math.abs(az) > 2.6 ? sideSign * 1.38 : az * 0.46;
                const rSwing = THREE.MathUtils.clamp(horizDist * 0.84, 54, 86);
                const ySwing = THREE.MathUtils.clamp(startPos.y * 0.86 + 3.2, 21.0, 35.0);
                points.push(
                  new THREE.Vector3(Math.sin(midAz) * rSwing, ySwing, Math.cos(midAz) * rSwing)
                );
              } else if (startPos.z > 54) {
                // Panoramic sweeping bank on approach from front view
                const outerX = THREE.MathUtils.clamp(startPos.x * 0.45 + sideSign * 10.5, -22, 22);
                const outerY = THREE.MathUtils.clamp(startPos.y * 0.8 + 2.8, 19.0, 26.5);
                points.push(new THREE.Vector3(outerX, outerY, 59.0));
              }

              const portalX = THREE.MathUtils.clamp(startPos.x * 0.14 + sideSign * 5.2, -9.0, 9.0);
              points.push(new THREE.Vector3(portalX, 16.2, 40.5));
              points.push(new THREE.Vector3(portalX * 0.48, 8.8, 25.4));
              points.push(new THREE.Vector3(portalX * 0.12, 3.45, 16.8));

              lookPoints.push(new THREE.Vector3(sideSign * 1.2, 11.2, 3.0));
              lookPoints.push(new THREE.Vector3(0, 5.4, 0));
              lookPoints.push(new THREE.Vector3(0, 3.9, 0));
              lookPoints.push(endLookTarget);
            }

            points.push(spawn.pos.clone());
            domeTransition.midLookTarget.copy(midLookTarget);
            domeTransition.targetWheelScale = INSIDE_WHEEL_SCALE;
            domeTransition.targetOutsideVisual = 0;
          } else {
            const endPos = new THREE.Vector3(...OUTSIDE_CAMERA_VIEW.pos);
            const endTarget = new THREE.Vector3(...OUTSIDE_CAMERA_VIEW.target);
            _transLookMat.lookAt(endPos, endTarget, _transUp);
            _transEndQuat.setFromRotationMatrix(_transLookMat);
            const endLookTarget = endTarget.clone();
            midLookTarget.set(0, OUTSIDE_WHEEL_CENTER_Y * 0.62, 0);

            if (currentlyInsideGlass) {
              const sideSign = Math.abs(startPos.x) > 1.2 ? Math.sign(startPos.x) : -1;
              if (startPos.z < 5.5) {
                // Behind or beside the wheel: soar outward around the plaza well clear of the growing wheel
                points.push(
                  new THREE.Vector3(
                    startPos.x * 0.65 + sideSign * 6.5,
                    Math.max(startPos.y + 4.6, 11.8),
                    Math.max(startPos.z, -14.0)
                  )
                );
                points.push(new THREE.Vector3(sideSign * 18.5, 16.2, 11.5));
                points.push(new THREE.Vector3(sideSign * 8.5, 18.0, 41.0));
              } else {
                let liftX = THREE.MathUtils.clamp(startPos.x * 0.55 + sideSign * 4.5, -15.0, 15.0);
                let liftZ = THREE.MathUtils.clamp(startPos.z + 7.5, 15.0, 26.5);
                const liftR = Math.hypot(liftX, liftZ);
                if (liftR > 28) {
                  liftX *= 28 / liftR;
                  liftZ *= 28 / liftR;
                }
                const liftY = Math.max(startPos.y + 4.8, 10.6);
                points.push(new THREE.Vector3(liftX, liftY, liftZ));

                const portalX = THREE.MathUtils.clamp(
                  startPos.x * 0.25 + sideSign * 8.5,
                  -14.0,
                  14.0
                );
                points.push(new THREE.Vector3(portalX, 16.8, 40.5));
              }

              points.push(new THREE.Vector3(sideSign * 11.2, OUTSIDE_WHEEL_CENTER_Y - 1.2, 65.5));
              lookPoints.push(new THREE.Vector3(0, 6.2, 0));
              lookPoints.push(new THREE.Vector3(0, OUTSIDE_WHEEL_CENTER_Y * 0.58, 0));
              lookPoints.push(new THREE.Vector3(0, OUTSIDE_WHEEL_CENTER_Y * 0.9, 0));
              lookPoints.push(endLookTarget);
            } else {
              const sideSign = Math.abs(startPos.x) > 1.5 ? Math.sign(startPos.x) : -1;
              const az = Math.atan2(startPos.x, startPos.z);
              const horizDist = Math.hypot(startPos.x, startPos.z);
              if (Math.abs(az) > 0.85 || startPos.z < 26) {
                const midAz = Math.abs(az) > 2.6 ? sideSign * 1.38 : az * 0.46;
                const rSwing = THREE.MathUtils.clamp(horizDist * 0.86, 54, 86);
                const ySwing = THREE.MathUtils.clamp(startPos.y * 0.86 + 3.0, 19.0, 33.0);
                points.push(
                  new THREE.Vector3(Math.sin(midAz) * rSwing, ySwing, Math.cos(midAz) * rSwing)
                );
              } else {
                points.push(
                  startPos
                    .clone()
                    .lerp(endPos, 0.5)
                    .add(new THREE.Vector3(sideSign * 6.5, 2.2, 0))
                );
              }
              lookPoints.push(midLookTarget.clone());
              lookPoints.push(endLookTarget);
            }

            points.push(endPos);
            domeTransition.midLookTarget.copy(midLookTarget);
            domeTransition.targetWheelScale = OUTSIDE_WHEEL_SCALE;
            domeTransition.targetOutsideVisual = 1;
          }

          // Filter near-duplicate consecutive waypoints so CatmullRomCurve3 tangents stay finite
          const cleanPoints: THREE.Vector3[] = [points[0]];
          for (let i = 1; i < points.length; i++) {
            const isLast = i === points.length - 1;
            const prev = cleanPoints[cleanPoints.length - 1];
            if (points[i].distanceToSquared(prev) > 0.25) {
              cleanPoints.push(points[i]);
            } else if (isLast && cleanPoints.length > 1) {
              cleanPoints[cleanPoints.length - 1] = points[i];
            }
          }
          if (cleanPoints.length === 2) {
            cleanPoints.splice(1, 0, cleanPoints[0].clone().lerp(cleanPoints[1], 0.5));
          }

          const cleanLookPoints: THREE.Vector3[] = [lookPoints[0]];
          for (let i = 1; i < lookPoints.length; i++) {
            const isLast = i === lookPoints.length - 1;
            const prev = cleanLookPoints[cleanLookPoints.length - 1];
            if (lookPoints[i].distanceToSquared(prev) > 0.04) {
              cleanLookPoints.push(lookPoints[i]);
            } else if (isLast && cleanLookPoints.length > 1) {
              cleanLookPoints[cleanLookPoints.length - 1] = lookPoints[i];
            }
          }
          if (cleanLookPoints.length === 1) {
            cleanLookPoints.push(
              cleanLookPoints[0].clone().add(new THREE.Vector3(0, 0.25, -0.25))
            );
          }
          if (cleanLookPoints.length === 2) {
            cleanLookPoints.splice(1, 0, cleanLookPoints[0].clone().lerp(cleanLookPoints[1], 0.5));
          }

          const curve = new THREE.CatmullRomCurve3(cleanPoints, false, 'centripetal', 0.5);
          const lookCurve = new THREE.CatmullRomCurve3(cleanLookPoints, false, 'centripetal', 0.5);
          const arcLen = curve.getLength();
          domeTransition.targetMode = mode;
          domeTransition.elapsed = 0;
          domeTransition.duration = THREE.MathUtils.clamp(1.55 + arcLen * 0.0095, 1.85, 2.75);
          domeTransition.curve = curve;
          domeTransition.lookCurve = lookCurve;
          domeTransition.startQuat.copy(_transStartQuat);
          domeTransition.endQuat.copy(_transEndQuat);
          domeTransition.startWheelScale = currentWheelScale;
          domeTransition.startOutsideVisual = outsideVisualBlend;
          setDomeTransitionActive(true);
          syncTargetPixelRatio(mode, true);
          shadowForceFrames = 2;
        },
        enterFirstPerson: (capturePointer = true) => {
          actionsRef.current?.setCameraMode('firstPerson');
          renderer.domElement.focus?.({ preventScroll: true });
          if (capturePointer) {
            try {
              if (document.pointerLockElement !== renderer.domElement) {
                const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                  | Promise<void>
                  | undefined;
                if (lockPromise && typeof lockPromise.catch === 'function') {
                  lockPromise.catch(() => {});
                }
              }
            } catch {
              // Ignore pointer lock rejection in sandboxed iframes
            }
          }
        },
        setQualityMode: (mode) => {
          qualityModeRef.current = mode;
          const modeNow = isSoftwareGl ? 'medium' : mode;
          const isLowMode = modeNow !== 'high';
          const resetNow = performance.now();
          dynTier = initialTierIndex(mode);
          dynEmaMs = 16.67;
          dynWarmupUntil = resetNow + 850;
          dynCooldownUntil = resetNow + 1400;
          dynSlowStreakMs = 0;
          dynFastStreakMs = 0;
          dynStepUpBackoff = 1.0;
          roletaAudio.setLowPowerMode(isMobileHardware || isLowMode);
          renderer.toneMappingExposure = isMobileHardware ? 1.25 : (modeNow === 'high' ? 1.15 : 1.22);
          syncTargetPixelRatio(cameraModeRef.current, domeTransition.active);
          renderer.shadowMap.type = THREE.PCFShadowMap;
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          renderer.setSize(w, h);
          syncBufferMetrics();
          snowGeo.setDrawRange(0, getSnowActiveCount(isLowMode));
          extraSnowGeo.setDrawRange(0, getExtraSnowActiveCount(isLowMode));
          wheelAniso = Math.min(rawAniso, 8);
          wheelRig.setQualityTier(isLowMode, wheelAniso);
          snowGlobe.setDomeEnabled(modelVisibilityRef.current.glassDome);
          syncSelectivePropShadows(isLowMode);
          for (let i = 0; i < innerTreeCasterMeshes.length; i++) {
            innerTreeCasterMeshes[i].castShadow = !isLowMode && !isSoftwareGl;
          }
          for (let i = 0; i < outerTreeReceiverMeshes.length; i++) {
            outerTreeReceiverMeshes[i].receiveShadow = !isLowMode;
          }
          activeShadowRes = getShadowRes(isLowMode);
          keyLight.shadow.mapSize.width = activeShadowRes;
          keyLight.shadow.mapSize.height = activeShadowRes;
          keyLight.shadow.bias = isLowMode ? -0.0008 : -0.0005;
          keyLight.shadow.normalBias = isLowMode ? 0.025 : 0.02;
          keyLight.shadow.radius = isLowMode ? 1.15 : 1.8;
          keyLight.shadow.map?.dispose();
          keyLight.shadow.map = null;
          const curFocusX =
            cameraModeRef.current === 'outside' || domeTransition.active ? 0 : camera.position.x;
          const curFocusZ =
            cameraModeRef.current === 'outside' || domeTransition.active ? 0 : camera.position.z;
          updateShadowCameraFocus(
            cameraModeRef.current,
            domeTransition.active,
            isLowMode,
            curFocusX,
            curFocusZ,
            true
          );
          maybeSyncSelectiveShadows(
            isLowMode,
            cameraModeRef.current,
            domeTransition.active,
            curFocusX,
            curFocusZ,
            frameCount,
            true
          );
          shadowForceFrames = 2;
          keyLight.shadow.autoUpdate = !isSoftwareGl && !uiBlockedRef.current && !isLowMode;
          if (!isSoftwareGl && !uiBlockedRef.current) {
            keyLight.shadow.needsUpdate = true;
          }
          renderer.shadowMap.needsUpdate = !isSoftwareGl;
        },
        requestPointerLock: () => {
          if (!firstPerson.isActive() || cameraModeRef.current !== 'firstPerson') return;
          try {
            if (document.pointerLockElement !== renderer.domElement) {
              const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
                | Promise<void>
                | undefined;
              if (lockPromise && typeof lockPromise.catch === 'function') {
                lockPromise.catch(() => {});
              }
            }
          } catch {
            // Ignore pointer lock errors
          }
          renderer.domElement.focus?.({ preventScroll: true });
        },
        setUiBlocked: (blocked) => {
          uiBlockedRef.current = blocked;
          if (blocked) {
            teleKeysDown.clear();
            firstPerson.clearKeys();
            isDraggingLook = false;
            teleDragging = false;
            controls.enabled = false;
            if (document.pointerLockElement === renderer.domElement) {
              document.exitPointerLock?.();
            }
          } else {
            dynWarmupUntil = Math.max(dynWarmupUntil, performance.now() + 450);
            dynSlowStreakMs = 0;
            dynFastStreakMs = 0;
            controls.enabled = !firstPerson.isActive() && !domeTransition.active;
          }
        },
        exportGlb: async () => {
          const exporter = new GLTFExporter();
          await new Promise<void>((resolve, reject) => {
            exporter.parse(
              dioramaGroup,
              (result) => {
                const blob =
                  result instanceof ArrayBuffer
                    ? new Blob([result], { type: 'model/gltf-binary' })
                    : new Blob([JSON.stringify(result, null, 2)], { type: 'model/gltf+json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download =
                  result instanceof ArrayBuffer ? 'roleta-natalina.glb' : 'roleta-natalina.gltf';
                link.click();
                URL.revokeObjectURL(url);
                resolve();
              },
              (err) => reject(err),
              { binary: true }
            );
          });
        },
        exportPng: () => {
          renderer.render(scene, camera);
          const dataUrl = renderer.domElement.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = 'roleta-natalina.png';
          link.click();
        },
        syncSlices: (next) => {
          wheelRig.updateSlices(next, wheelAniso);
          lastSectorIndex = getCurrentSliceIndex(wheelAngle, next.length);
        },
        setModelVisibility: (next) => {
          modelVisibilityRef.current = next;
          applyModelVisibility(next);
        },
        setRevealWinner: (next) => {
          revealWalkTimer = 0;
          if (next) {
            const worldMode = cameraModeRef.current === 'firstPerson';
            if (worldMode) {
              if (giftRevealRig.group.parent !== dioramaGroup) {
                dioramaGroup.add(giftRevealRig.group);
              }
              dioramaGroup.updateMatrixWorld();
              wheelRig.hubMesh.getWorldPosition(_wheelHubRevealTmp);
              _wheelHubRevealTmp.z += 0.25;
              dioramaGroup.worldToLocal(_wheelHubRevealTmp);
              giftRevealRig.open(next, _wheelHubRevealTmp, true);
            } else {
              controls.enabled = false;
              isDraggingLook = false;
              if (giftRevealRig.group.parent !== camera) {
                camera.add(giftRevealRig.group);
              }
              camera.updateMatrixWorld();
              wheelRig.hubMesh.getWorldPosition(_wheelHubRevealTmp);
              _wheelHubRevealTmp.z += 0.25;
              camera.worldToLocal(_wheelHubRevealTmp);
              giftRevealRig.open(next, _wheelHubRevealTmp, false);
            }
          } else {
            controls.enabled =
              !firstPerson.isActive() && !domeTransition.active && !uiBlockedRef.current;
            giftRevealRig.close();
          }
        },
      };

      applyModelVisibility(modelVisibilityRef.current);

      if (winnerRef.current) {
        actionsRef.current.setRevealWinner(winnerRef.current);
      }
      if (roletaAudio.isReady()) {
        roletaAudio.startAmbient();
      }

      scheduleNextFrame();

      const onVisibilityChange = () => {
        if (!document.hidden && !disposed && !contextLost) {
          lastTime = performance.now();
          nextFrameDue = lastTime;
          cancelNextFrame();
          scheduleNextFrame();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      return () => {
        disposed = true;
        setDomeTransitionActive(false);
        cancelNextFrame();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        resizeObserver.disconnect();
        controls.removeEventListener('start', handleControlsStart);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('wheel', onWheel);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('contextmenu', onContextMenu);
        document.removeEventListener('pointerlockchange', onPointerLockChange);
        document.removeEventListener('pointerlockerror', onPointerLockError);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onWindowBlur);
        dismissElfTip();
        emitReindeerPrompt(null, null, false, false, false, 0, 0, null, null, false, false, false, null, null);
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
        renderer.domElement.style.cursor = '';
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        firstPerson.dispose();
        roletaAudio.setInsideDome(false);
        roletaAudio.stopAmbient();
        roletaAudio.detachScene(camera);
        auroraSky.dispose();
        snowGlobe.dispose();
        telescope.dispose();
        telescopeZoomFx.dispose();
        littlePrincePlanet.dispose();
        villageHouses.forEach((h) => h.dispose());
        instancedGiftBatch.dispose();
        instancedBenchBatch.dispose();
        instancedStumpBatch.dispose();
        instancedLampBatch.dispose();
        instancedCandyBatch.dispose();
        benchColliderGeo.dispose();
        benchColliderMat.dispose();
        stoolColliderGeo.dispose();
        brazierFireGeo.dispose();
        sign.dispose();
        pickupStations.forEach((s) => s.station.dispose());
        villagePathway.dispose();
        wheelRig.dispose();
        giftRevealRig.dispose();
        pineArchetypes.forEach((a) => a.dispose());
        groundGeo.dispose();
        mistGeo.dispose();
        mistPointsMat.dispose();
        snowGeo.dispose();
        snowPointsMat.dispose();
        extraSnowGeo.dispose();
        extraSnowPointsMat.dispose();
        deerDustGeo.dispose();
        deerDustMat.dispose();
        feedSparkleGeo.dispose();
        feedSparkleMat.dispose();
        petHeartGeo.dispose();
        petHeartMat.dispose();
        heartTex.dispose();
        walnutTex.dispose();
        barkTex.dispose();
        stumpTopTex.dispose();
        candyTex.dispose();
        sharedCabinStoneTex.dispose();
        snowFlakeTex.dispose();
        mistTex.dispose();
        extraTextures.forEach((t) => t.dispose());
        elfDisposables.forEach((d) => d.dispose());
        reindeerCleanups.forEach((fn) => fn());
        treeExtraMats.forEach((m) => m.dispose());
        Object.values(sharedMats).forEach((m) => {
          if (Array.isArray(m)) m.forEach((sub) => sub.dispose());
          else m.dispose();
        });
        envTarget?.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        actionsRef.current = null;
      };
    }, []);

    return (
      <div className="relative h-full w-full">
        <div
          ref={mountRef}
          className={`h-full w-full touch-none ${
            cameraMode === 'firstPerson'
              ? 'cursor-default'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
        {webglError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#06151c] p-6">
            <div className="max-w-md rounded-xl border border-white/15 bg-[#121e24] p-6 text-center">
              <h2 className="font-display text-lg font-semibold text-white">
                Cena 3D indisponível
              </h2>
              <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
