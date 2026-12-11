import * as THREE from 'three';
import { DEFAULT_WHEEL_SLICES } from '../types/roleta';
import {
  createAlpineStoneTexture,
  createCandyStripeTexture,
  createMistSpriteTexture,
  createStumpTopTexture,
  createWoodTexture,
} from './roletaTextures';
import {
  createArcticFox,
  createCandyCane,
  createDrum,
  createElf,
  createGiftBox,
  createLadder,
  createPineArchetype,
  createPineTreeFromArchetype,
  createReindeer,
  createSnowBunny,
  createSnowman,
  createSnowOwl,
  createStump,
  ElfBuildResult,
  SharedSceneMaterials,
} from './roletaCharacters';
import {
  createAppleOrchardStation,
  createBakeryCookieStation,
  createCampfireBrazier,
  createFestiveBench,
  createFrozenPondStation,
  createGiftPickupStation,
  createGiftWagon,
  createNorthPoleSignpost,
  createReindeerHitchStation,
  createSantaSleigh,
  createSnowBoulder,
  createSnowFence,
  createStreetLamp,
  createSweetshopCandyStation,
  createWorkshopCabin,
  VillageHouseVariant,
} from './roletaProps360';
import {
  createLittlePrincePlanet,
  createObservatoryTelescope,
} from './roletaTelescope';
import { buildWheelRig } from './roletaWheel';
import renaBlenderRudolphUrl from '../assets/models/rena_blender_rudolph.glb?url';
import renaBlenderClassicaUrl from '../assets/models/rena_blender_classica.glb?url';
import renaLowpolyNaturalUrl from '../assets/models/rena_lowpoly_natural.glb?url';
import renaLowpolyRudolphUrl from '../assets/models/rena_lowpoly_rudolph.glb?url';
import duendeLowpolyClassicUrl from '../assets/models/duende_lowpoly_classic.glb?url';
import duendeLowpolyCrimsonUrl from '../assets/models/duende_lowpoly_crimson.glb?url';
import duendeLowpolyElderUrl from '../assets/models/duende_lowpoly_elder.glb?url';

export type ModelCatalogCategory =
  | 'all'
  | 'characters'
  | 'animals'
  | 'buildings'
  | 'props'
  | 'nature';

export type StudioAnimMode = 'idle' | 'move' | 'action' | 'celebrate';

export interface ModelVariantOption {
  id: string;
  label: string;
}

export interface StudioBuiltModel {
  group: THREE.Group;
  rigKind?: 'elf' | 'reindeer' | 'fox' | 'bunny' | 'owl' | 'snowman' | 'prop';
  supportsAnimationModes?: boolean;
  update?: (dt: number, elapsed: number, animMode: StudioAnimMode) => void;
  dispose?: () => void;
}

export interface ModelCatalogEntry {
  id: string;
  name: string;
  category: Exclude<ModelCatalogCategory, 'all'>;
  subtitle: string;
  variants?: ModelVariantOption[];
  defaultVariant?: string;
  supportsAnimationModes?: boolean;
  getGlbUrl?: (variantId?: string) => string;
  build: (
    ctx: ModelStudioBuildContext,
    variantId?: string
  ) => StudioBuiltModel;
}

export interface ModelStudioBuildContext {
  mats: SharedSceneMaterials;
  maxAnisotropy: number;
  stoneTex: THREE.CanvasTexture;
  smokeTex: THREE.CanvasTexture;
  disposeBag: Array<{ dispose: () => void }>;
}

export function createModelStudioContext(
  maxAnisotropy: number
): ModelStudioBuildContext {
  const disposeBag: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposeBag.push(item);
    return item;
  };

  const aniso = Math.min(maxAnisotropy, 8);
  const walnutTex = track(createWoodTexture('#24120a', '#120703', aniso));
  const barkTex = track(createWoodTexture('#2e1c12', '#170d07', aniso));
  const stumpTopTex = track(createStumpTopTexture(aniso));
  const candyTex = track(createCandyStripeTexture(aniso));
  const stoneTex = track(createAlpineStoneTexture(4));
  const smokeTex = track(createMistSpriteTexture());

  const mats: SharedSceneMaterials = {
    walnut: track(
      new THREE.MeshStandardMaterial({
        map: walnutTex,
        roughness: 0.54,
        metalness: 0.06,
      })
    ),
    bark: track(
      new THREE.MeshStandardMaterial({
        map: barkTex,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    stumpTop: track(
      new THREE.MeshStandardMaterial({
        map: stumpTopTex,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    brass: track(
      new THREE.MeshStandardMaterial({
        color: 0xedbb48,
        roughness: 0.22,
        metalness: 0.94,
        envMapIntensity: 1.35,
      })
    ),
    snow: track(
      new THREE.MeshStandardMaterial({
        color: 0xe2effa,
        roughness: 0.88,
        metalness: 0.01,
        envMapIntensity: 0.35,
      })
    ),
    candyStripe: track(
      new THREE.MeshStandardMaterial({
        map: candyTex,
        roughness: 0.24,
        metalness: 0.04,
      })
    ),
    pineGreen: track(
      new THREE.MeshStandardMaterial({
        color: 0x225538,
        roughness: 0.84,
        metalness: 0.02,
      })
    ),
    elfGreen: track(
      new THREE.MeshStandardMaterial({
        color: 0x116332,
        roughness: 0.68,
        metalness: 0.03,
      })
    ),
    festiveRed: track(
      new THREE.MeshStandardMaterial({
        color: 0xa8161e,
        roughness: 0.38,
        metalness: 0.04,
      })
    ),
    skin: track(
      new THREE.MeshStandardMaterial({
        color: 0xe3af8d,
        roughness: 0.64,
        metalness: 0.01,
      })
    ),
    darkCoal: track(
      new THREE.MeshStandardMaterial({
        color: 0x14161b,
        roughness: 0.52,
        metalness: 0.1,
      })
    ),
    furWhite: track(
      new THREE.MeshStandardMaterial({
        color: 0xd8dee6,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.22,
      })
    ),
    reindeerBrown: track(
      new THREE.MeshStandardMaterial({
        color: 0x6b3a1d,
        roughness: 0.72,
        metalness: 0.03,
      })
    ),
    reindeerCream: track(
      new THREE.MeshStandardMaterial({
        color: 0xd9c4a6,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.25,
      })
    ),
    antlerBone: track(
      new THREE.MeshStandardMaterial({
        color: 0xe3d6c1,
        roughness: 0.48,
        metalness: 0.04,
      })
    ),
    ribbonGreen: track(
      new THREE.MeshStandardMaterial({
        color: 0x14823d,
        roughness: 0.46,
        metalness: 0.12,
      })
    ),
    carrotOrange: track(
      new THREE.MeshStandardMaterial({
        color: 0xd95d16,
        roughness: 0.58,
        metalness: 0.02,
      })
    ),
    goldStar: track(
      new THREE.MeshStandardMaterial({
        color: 0xf5be28,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.92,
      })
    ),
    ornamentGlows: [
      track(
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 1.95,
          roughness: 0.22,
        })
      ),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 2.05,
          roughness: 0.22,
        })
      ),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.9,
          roughness: 0.22,
        })
      ),
    ],
    lampGlass: track(
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xffad3b,
        emissiveIntensity: 2.25,
        roughness: 0.2,
      })
    ),
    castIron: track(
      new THREE.MeshStandardMaterial({
        color: 0x1e242c,
        roughness: 0.56,
        metalness: 0.72,
      })
    ),
  };

  return {
    mats,
    maxAnisotropy: aniso,
    stoneTex,
    smokeTex,
    disposeBag,
  };
}

function animateElfStudio(
  rig: ElfBuildResult,
  dt: number,
  elapsed: number,
  mode: StudioAnimMode
) {
  const breath = Math.sin(elapsed * 2.1);
  const blinkPhase = (elapsed * 0.42) % 1;
  const blink =
    blinkPhase > 0.94
      ? Math.sin(((blinkPhase - 0.94) / 0.06) * Math.PI)
      : 0;
  const lidOpen = -1.04;
  const lidClosed = 0.02;
  const targetLid = THREE.MathUtils.lerp(lidOpen, lidClosed, blink);
  rig.leftEyelid.rotation.x = THREE.MathUtils.damp(
    rig.leftEyelid.rotation.x,
    targetLid,
    24,
    dt
  );
  rig.rightEyelid.rotation.x = THREE.MathUtils.damp(
    rig.rightEyelid.rotation.x,
    targetLid,
    24,
    dt
  );

  let bodyY = 0;
  let torsoRotX = 0.02 + breath * 0.015;
  let torsoRotY = 0;
  let torsoRotZ = 0;
  let headRotX = breath * 0.025;
  let headRotY = 0;
  let headRotZ = 0;

  let lArmX = -0.1;
  let lArmZ = -0.28;
  let lElbowX = -0.5;
  let rArmX = -0.1;
  let rArmZ = 0.28;
  let rElbowX = -0.5;

  let lLegX = 0;
  let lKneeX = 0;
  let lFootX = 0;
  let rLegX = 0;
  let rKneeX = 0;
  let rFootX = 0;

  if (mode === 'idle') {
    const sway = Math.sin(elapsed * 0.7);
    headRotY = Math.sin(elapsed * 0.9) * 0.22;
    headRotZ = sway * 0.05;
    torsoRotY = sway * 0.08;
    lArmX = -0.1 + Math.cos(elapsed * 1.1) * 0.06;
    rArmX = -0.1 - Math.cos(elapsed * 1.1) * 0.06;
    rig.hatTipPivot.rotation.z = sway * 0.14;
    rig.hatTipPivot.rotation.x = Math.sin(elapsed * 1.6) * 0.08;
  } else if (mode === 'move') {
    const gp = elapsed * 6.4;
    const stride = Math.sin(gp);
    const lLift = Math.max(0, Math.cos(gp));
    const rLift = Math.max(0, -Math.cos(gp));
    bodyY = Math.abs(Math.cos(gp)) * 0.045;
    torsoRotX = 0.1;
    torsoRotY = -stride * 0.12;
    torsoRotZ = Math.cos(gp) * 0.04;
    headRotY = stride * 0.08;

    lLegX = stride * 0.56;
    lKneeX = lLift * 0.68;
    lFootX = -stride * 0.25 - lLift * 0.24;

    rLegX = -stride * 0.56;
    rKneeX = rLift * 0.68;
    rFootX = stride * 0.25 - rLift * 0.24;

    lArmX = -stride * 0.52;
    lElbowX = -0.68 - Math.max(0, -stride) * 0.35;
    rArmX = stride * 0.52;
    rElbowX = -0.68 - Math.max(0, stride) * 0.35;
    rig.hatTipPivot.rotation.x = -0.18 + Math.sin(gp * 2) * 0.14;
    rig.hatTipPivot.rotation.z = stride * 0.16;
  } else if (mode === 'action') {
    // Cheerful waving pose
    const waveT = elapsed * 6.2;
    torsoRotZ = Math.sin(waveT * 0.5) * 0.06;
    headRotY = Math.sin(waveT * 0.4) * 0.14;
    headRotZ = 0.08;
    rArmZ = 2.02 + Math.sin(waveT) * 0.2;
    rArmX = -0.3;
    rElbowX = -0.58 - Math.sin(waveT - 0.3) * 0.3;
    rig.rightHand.rotation.z = -0.22 + Math.sin(waveT - 0.5) * 0.34;
    lArmZ = -0.34;
    lElbowX = -0.68;
    rig.hatTipPivot.rotation.z = Math.sin(waveT * 0.5) * 0.24;
  } else {
    // Celebrate jump dance
    const jumpT = elapsed * 5.2;
    const hop = Math.max(0, Math.sin(jumpT));
    bodyY = hop * 0.24;
    torsoRotY = Math.sin(jumpT * 0.5) * 0.26;
    torsoRotX = -0.06 + hop * 0.1;
    lArmZ = -1.65 - hop * 0.5;
    rArmZ = 1.65 + hop * 0.5;
    lElbowX = -0.3;
    rElbowX = -0.3;
    lLegX = -hop * 0.24;
    lKneeX = hop * 0.48;
    rLegX = -hop * 0.24;
    rKneeX = hop * 0.48;
    rig.hatTipPivot.rotation.x = -hop * 0.36;
  }

  const damp = 12;
  rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, bodyY, damp, dt);
  rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, torsoRotX, damp, dt);
  rig.torsoGroup.rotation.y = THREE.MathUtils.damp(rig.torsoGroup.rotation.y, torsoRotY, damp, dt);
  rig.torsoGroup.rotation.z = THREE.MathUtils.damp(rig.torsoGroup.rotation.z, torsoRotZ, damp, dt);
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headRotX, damp, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, damp, dt);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headRotZ, damp, dt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, damp, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, damp, dt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, lElbowX, damp, dt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, damp, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, damp, dt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, rElbowX, damp, dt);

  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lLegX, damp, dt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, lKneeX, damp, dt);
  rig.leftFoot.rotation.x = THREE.MathUtils.damp(rig.leftFoot.rotation.x, lFootX, damp, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rLegX, damp, dt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, rKneeX, damp, dt);
  rig.rightFoot.rotation.x = THREE.MathUtils.damp(rig.rightFoot.rotation.x, rFootX, damp, dt);
}

function animateReindeerStudio(
  rig: ReturnType<typeof createReindeer>,
  dt: number,
  elapsed: number,
  mode: StudioAnimMode
) {
  let bodyY = 0;
  let bodyRotX = 0;
  let neckRotX = 0;
  let headRotX = 0;
  let headRotY = 0;
  let flU = 0;
  let flL = 0;
  let frU = 0;
  let frL = 0;
  let blU = 0;
  let blL = 0;
  let brU = 0;
  let brL = 0;

  if (mode === 'idle') {
    const breath = Math.sin(elapsed * 1.8);
    bodyY = breath * 0.012;
    headRotY = Math.sin(elapsed * 0.85) * 0.24;
    headRotX = Math.sin(elapsed * 1.3) * 0.06;
    rig.tailGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.14;
    rig.leftEar.rotation.z = 0.2 + Math.sin(elapsed * 2.4) * 0.12;
    rig.rightEar.rotation.z = -0.2 - Math.sin(elapsed * 2.4 + 0.5) * 0.12;
  } else if (mode === 'move') {
    // Smooth trot
    const gp = elapsed * 5.8;
    const d1 = Math.sin(gp);
    const d2 = Math.sin(gp + Math.PI);
    bodyY = Math.abs(Math.sin(gp)) * 0.04;
    bodyRotX = Math.cos(gp) * 0.03;
    neckRotX = 0.08 + Math.sin(gp * 2) * 0.04;
    flU = d1 * 0.45;
    flL = Math.max(0, -d1) * 0.65;
    brU = d1 * 0.45;
    brL = Math.max(0, -d1) * 0.6;
    frU = d2 * 0.45;
    frL = Math.max(0, -d2) * 0.65;
    blU = d2 * 0.45;
    blL = Math.max(0, -d2) * 0.6;
    rig.tailGroup.rotation.x = 0.25 + Math.sin(gp * 2) * 0.12;
  } else if (mode === 'action') {
    // Grazing / bowing down
    const chew = Math.sin(elapsed * 7.2);
    neckRotX = 0.72;
    headRotX = 0.35 + chew * 0.07;
    headRotY = Math.sin(elapsed * 1.4) * 0.16;
    flU = 0.14;
    frU = -0.12;
    rig.tailGroup.rotation.z = Math.sin(elapsed * 5.5) * 0.22;
  } else {
    // Gallop / festive prance
    const gp = elapsed * 9.5;
    const front = Math.sin(gp);
    const back = Math.sin(gp + 1.15);
    bodyY = Math.abs(Math.sin(gp)) * 0.14;
    bodyRotX = Math.cos(gp) * 0.14;
    neckRotX = -0.14 + Math.sin(gp) * 0.12;
    flU = front * 0.75;
    flL = Math.max(0, -front) * 0.95;
    frU = Math.sin(gp + 0.38) * 0.75;
    frL = Math.max(0, -Math.sin(gp + 0.38)) * 0.95;
    blU = back * 0.75;
    blL = Math.max(0, -back) * 0.85;
    brU = Math.sin(gp + 1.52) * 0.75;
    brL = Math.max(0, -Math.sin(gp + 1.52)) * 0.85;
  }

  const damp = 11;
  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyY, damp, dt);
  rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRotX, damp, dt);
  rig.neckGroup.rotation.x = THREE.MathUtils.damp(rig.neckGroup.rotation.x, neckRotX, damp, dt);
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headRotX, damp, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, damp, dt);
  rig.legs.fl.upper.rotation.x = THREE.MathUtils.damp(rig.legs.fl.upper.rotation.x, flU, damp, dt);
  rig.legs.fl.lower.rotation.x = THREE.MathUtils.damp(rig.legs.fl.lower.rotation.x, flL, damp, dt);
  rig.legs.fr.upper.rotation.x = THREE.MathUtils.damp(rig.legs.fr.upper.rotation.x, frU, damp, dt);
  rig.legs.fr.lower.rotation.x = THREE.MathUtils.damp(rig.legs.fr.lower.rotation.x, frL, damp, dt);
  rig.legs.bl.upper.rotation.x = THREE.MathUtils.damp(rig.legs.bl.upper.rotation.x, blU, damp, dt);
  rig.legs.bl.lower.rotation.x = THREE.MathUtils.damp(rig.legs.bl.lower.rotation.x, blL, damp, dt);
  rig.legs.br.upper.rotation.x = THREE.MathUtils.damp(rig.legs.br.upper.rotation.x, brU, damp, dt);
  rig.legs.br.lower.rotation.x = THREE.MathUtils.damp(rig.legs.br.lower.rotation.x, brL, damp, dt);
}

function animateFoxStudio(
  rig: ReturnType<typeof createArcticFox>,
  dt: number,
  elapsed: number,
  mode: StudioAnimMode
) {
  let bodyY = 0;
  let bodyRotX = 0;
  let neckRotX = 0;
  let headRotY = 0;
  let headRotZ = 0;
  let tailRotY = Math.sin(elapsed * 3.1) * 0.25;
  let tailRotX = 0;
  let flU = 0;
  let frU = 0;
  let blU = 0;
  let brU = 0;

  if (mode === 'idle') {
    bodyY = Math.sin(elapsed * 2.1) * 0.006;
    headRotY = Math.sin(elapsed * 1.0) * 0.28;
    headRotZ = Math.sin(elapsed * 0.7) * 0.1;
  } else if (mode === 'move') {
    const gp = elapsed * 7.5;
    bodyY = Math.abs(Math.sin(gp)) * 0.03;
    flU = Math.sin(gp) * 0.55;
    brU = Math.sin(gp) * 0.55;
    frU = -Math.sin(gp) * 0.55;
    blU = -Math.sin(gp) * 0.55;
    tailRotX = 0.2;
    tailRotY = Math.sin(gp * 0.5) * 0.35;
  } else if (mode === 'action') {
    // Curious pounce / head tilt & wag
    const pounce = Math.abs(Math.sin(elapsed * 3.4));
    bodyRotX = 0.22 - pounce * 0.18;
    neckRotX = -0.18;
    headRotZ = Math.sin(elapsed * 1.9) * 0.32;
    tailRotY = Math.sin(elapsed * 9.5) * 0.5;
    flU = -0.35;
    frU = -0.35;
  } else {
    // Joyful spin bounce
    const hop = Math.abs(Math.sin(elapsed * 6.5));
    bodyY = hop * 0.12;
    tailRotY = Math.sin(elapsed * 12) * 0.65;
    headRotY = Math.sin(elapsed * 3.5) * 0.35;
  }

  const damp = 12;
  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyY, damp, dt);
  rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRotX, damp, dt);
  rig.neckGroup.rotation.x = THREE.MathUtils.damp(rig.neckGroup.rotation.x, neckRotX, damp, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, damp, dt);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headRotZ, damp, dt);
  rig.tailGroup.rotation.y = THREE.MathUtils.damp(rig.tailGroup.rotation.y, tailRotY, damp, dt);
  rig.tailGroup.rotation.x = THREE.MathUtils.damp(rig.tailGroup.rotation.x, tailRotX, damp, dt);
  rig.legs.fl.upper.rotation.x = THREE.MathUtils.damp(rig.legs.fl.upper.rotation.x, flU, damp, dt);
  rig.legs.fr.upper.rotation.x = THREE.MathUtils.damp(rig.legs.fr.upper.rotation.x, frU, damp, dt);
  rig.legs.bl.upper.rotation.x = THREE.MathUtils.damp(rig.legs.bl.upper.rotation.x, blU, damp, dt);
  rig.legs.br.upper.rotation.x = THREE.MathUtils.damp(rig.legs.br.upper.rotation.x, brU, damp, dt);
}

function animateBunnyStudio(
  rig: ReturnType<typeof createSnowBunny>,
  dt: number,
  elapsed: number,
  mode: StudioAnimMode
) {
  let hopY = 0;
  let bodyRotX = 0;
  let headRotX = 0;
  let headRotY = 0;
  let earSway = Math.sin(elapsed * 2.8) * 0.08;
  let frontX = 0.2;
  let hindX = 0;

  rig.noseGroup.position.y = Math.sin(elapsed * 9.5) * 0.005;

  if (mode === 'idle') {
    headRotY = Math.sin(elapsed * 1.1) * 0.24;
    headRotX = Math.sin(elapsed * 2.3) * 0.05;
  } else if (mode === 'move') {
    const hopCycle = (elapsed * 2.2) % 1;
    const arc = Math.sin(hopCycle * Math.PI);
    hopY = arc * 0.24;
    bodyRotX = Math.cos(hopCycle * Math.PI) * 0.28;
    frontX = -0.35 * arc;
    hindX = 0.55 * arc;
    earSway = -0.24 * arc;
  } else if (mode === 'action') {
    // Periscope upright alert pose
    bodyRotX = -0.42;
    headRotX = 0.34;
    headRotY = Math.sin(elapsed * 2.4) * 0.36;
    earSway = Math.sin(elapsed * 5.2) * 0.14;
    frontX = 0.55;
  } else {
    // Binky happy mid-air twist
    const binky = Math.abs(Math.sin(elapsed * 4.2));
    hopY = binky * 0.3;
    bodyRotX = Math.sin(elapsed * 8.4) * 0.22;
    rig.bodyGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.2;
  }

  const damp = 13;
  rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, hopY, damp, dt);
  rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRotX, damp, dt);
  if (mode !== 'celebrate') {
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, 0, damp, dt);
  }
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headRotX, damp, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, damp, dt);
  rig.leftEar.rotation.x = THREE.MathUtils.damp(rig.leftEar.rotation.x, earSway, damp, dt);
  rig.rightEar.rotation.x = THREE.MathUtils.damp(rig.rightEar.rotation.x, -earSway * 0.7, damp, dt);
  rig.frontLegs.left.rotation.x = THREE.MathUtils.damp(rig.frontLegs.left.rotation.x, frontX, damp, dt);
  rig.frontLegs.right.rotation.x = THREE.MathUtils.damp(rig.frontLegs.right.rotation.x, frontX, damp, dt);
  rig.hindLegs.left.rotation.x = THREE.MathUtils.damp(rig.hindLegs.left.rotation.x, hindX, damp, dt);
  rig.hindLegs.right.rotation.x = THREE.MathUtils.damp(rig.hindLegs.right.rotation.x, hindX, damp, dt);
}

function animateOwlStudio(
  rig: ReturnType<typeof createSnowOwl>,
  dt: number,
  elapsed: number,
  mode: StudioAnimMode
) {
  const blinkPhase = (elapsed * 0.36) % 1;
  const blink =
    blinkPhase > 0.94
      ? Math.sin(((blinkPhase - 0.94) / 0.06) * Math.PI)
      : 0;
  const lidAngle = THREE.MathUtils.lerp(-1.05, 0.05, blink);
  rig.leftEyelid.rotation.x = THREE.MathUtils.damp(rig.leftEyelid.rotation.x, lidAngle, 20, dt);
  rig.rightEyelid.rotation.x = THREE.MathUtils.damp(rig.rightEyelid.rotation.x, lidAngle, 20, dt);

  let bodyY = 0;
  let headRotY = 0;
  let headRotZ = 0;
  let wingZ = 0;
  let wingOuterZ = 0;
  let bodyRotX = 0;

  if (mode === 'idle') {
    headRotY = Math.sin(elapsed * 0.95) * 0.65;
    headRotZ = Math.sin(elapsed * 1.4) * 0.14;
    rig.bodyGroup.position.y = Math.sin(elapsed * 2.0) * 0.006;
  } else if (mode === 'move') {
    // Wing flap hover
    const flap = Math.sin(elapsed * 11.5);
    bodyY = 0.25 + Math.sin(elapsed * 11.5 - 0.4) * 0.08;
    bodyRotX = 0.24;
    wingZ = 0.45 + flap * 0.68;
    wingOuterZ = flap * 0.42;
    headRotY = Math.sin(elapsed * 1.8) * 0.18;
  } else if (mode === 'action') {
    // Curious 270-degree owl head swivel & tilt
    headRotY = Math.sin(elapsed * 1.5) * 1.45;
    headRotZ = Math.cos(elapsed * 1.5) * 0.32;
    wingZ = 0.15;
  } else {
    // Proud wing spread puff
    const flap = Math.sin(elapsed * 6.5);
    bodyY = Math.max(0, flap) * 0.08;
    wingZ = 0.72 + flap * 0.24;
    wingOuterZ = 0.28 + flap * 0.18;
    rig.tailGroup.scale.x = 1.3;
  }

  const damp = 14;
  rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, bodyY, damp, dt);
  rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyRotX, damp, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, damp, dt);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headRotZ, damp, dt);
  rig.leftWing.rotation.z = THREE.MathUtils.damp(rig.leftWing.rotation.z, -wingZ, damp, dt);
  rig.rightWing.rotation.z = THREE.MathUtils.damp(rig.rightWing.rotation.z, wingZ, damp, dt);
  rig.leftWingOuter.rotation.z = THREE.MathUtils.damp(rig.leftWingOuter.rotation.z, -wingOuterZ, damp, dt);
  rig.rightWingOuter.rotation.z = THREE.MathUtils.damp(rig.rightWingOuter.rotation.z, wingOuterZ, damp, dt);
}

export const MODEL_CATALOG: ModelCatalogEntry[] = [
  {
    id: 'elf_lowpoly_blender',
    name: 'Duende Low-Poly (Imagem)',
    category: 'characters',
    subtitle: 'Duende facetado inspirado na referência, com gorro caído, meias listradas, sinos e 6 animações',
    defaultVariant: 'classic',
    variants: [
      { id: 'classic', label: 'Clássico (Ref. Imagem)' },
      { id: 'crimson', label: 'Túnica Carmim' },
      { id: 'elder', label: 'Ancião com Barba' },
    ],
    getGlbUrl: (variantId = 'classic') =>
      variantId === 'crimson'
        ? duendeLowpolyCrimsonUrl
        : variantId === 'elder'
          ? duendeLowpolyElderUrl
          : duendeLowpolyClassicUrl,
    build: () => ({
      group: new THREE.Group(),
      rigKind: 'elf',
    }),
  },
  {
    id: 'reindeer_lowpoly_blender',
    name: 'Rena Low-Poly (Imagem)',
    category: 'animals',
    subtitle: 'Low-poly facetada refinada com sela, cabresto, arreio, 5 sinos e 6 animações no Blender',
    defaultVariant: 'natural',
    variants: [
      { id: 'natural', label: 'Clássica (Arreio Esmeralda)' },
      { id: 'rudolph', label: 'Rudolph (Arreio Vermelho)' },
    ],
    getGlbUrl: (variantId = 'natural') =>
      variantId === 'rudolph' ? renaLowpolyRudolphUrl : renaLowpolyNaturalUrl,
    build: () => ({
      group: new THREE.Group(),
      rigKind: 'reindeer',
    }),
  },
  {
    id: 'reindeer_blender',
    name: 'Rena Blender (GLB)',
    category: 'animals',
    subtitle: 'Modelo esculpido e otimizado no Blender com 6 animações e estilo PBR da vila',
    defaultVariant: 'rudolph',
    variants: [
      { id: 'rudolph', label: 'Rudolph (Nariz Luminoso)' },
      { id: 'classica', label: 'Clássica (Arreio Esmeralda)' },
    ],
    getGlbUrl: (variantId = 'rudolph') =>
      variantId === 'classica' ? renaBlenderClassicaUrl : renaBlenderRudolphUrl,
    build: () => ({
      group: new THREE.Group(),
      rigKind: 'reindeer',
    }),
  },
  {
    id: 'elf',
    name: 'Duende Natalino',
    category: 'characters',
    subtitle: 'Personagem articulado com expressões, piscadas e chapéu dinâmico',
    supportsAnimationModes: true,
    defaultVariant: 'classic',
    variants: [
      { id: 'classic', label: 'Clássico Verde' },
      { id: 'berry', label: 'Casaco Baga' },
      { id: 'elder', label: 'Ancião com Barba' },
      { id: 'ginger', label: 'Ruivo Safira' },
    ],
    build: ({ mats }, variantId = 'classic') => {
      const elf = createElf(
        mats,
        variantId === 'elder'
          ? { withBeard: true, hatGreen: true, coatStyle: 'berry', eyeTone: 'hazel' }
          : variantId === 'berry'
            ? { coatStyle: 'berry', hatGreen: true, hairTone: 'blonde', eyeTone: 'emerald' }
            : variantId === 'ginger'
              ? { hairTone: 'ginger', eyeTone: 'sapphire', coatStyle: 'classic' }
              : { coatStyle: 'classic', hairTone: 'chestnut', eyeTone: 'emerald' }
      );
      return {
        group: elf.group,
        rigKind: 'elf',
        supportsAnimationModes: true,
        update: (dt, elapsed, mode) => animateElfStudio(elf, dt, elapsed, mode),
        dispose: () => {
          elf.disposables.forEach((d) => d.dispose());
        },
      };
    },
  },
  {
    id: 'reindeer',
    name: 'Rena do Polo Norte',
    category: 'animals',
    subtitle: 'Quadrúpede articulado com chifres detalhados e arreio festivo',
    supportsAnimationModes: true,
    defaultVariant: 'rudolph',
    variants: [
      { id: 'rudolph', label: 'Rudolph (Nariz Luminoso)' },
      { id: 'dasher', label: 'Majestosa Castanha' },
      { id: 'caribou', label: 'Caribu Prateada' },
      { id: 'young', label: 'Jovem Ágil' },
    ],
    build: ({ mats }, variantId = 'rudolph') => {
      const rig = createReindeer(
        mats,
        variantId === 'dasher'
          ? { antlerVariant: 'majestic', harnessColor: 'emerald', coatTone: 'chestnut' }
          : variantId === 'caribou'
            ? { antlerVariant: 'graceful', harnessColor: 'gold', coatTone: 'caribou' }
            : variantId === 'young'
              ? { antlerVariant: 'spry', harnessColor: 'crimson', coatTone: 'tawny', hasSaddleBlanket: false }
              : { isRudolph: true, antlerVariant: 'majestic', harnessColor: 'crimson', coatTone: 'chestnut' }
      );
      return {
        group: rig.group,
        rigKind: 'reindeer',
        supportsAnimationModes: true,
        update: (dt, elapsed, mode) => animateReindeerStudio(rig, dt, elapsed, mode),
      };
    },
  },
  {
    id: 'arctic_fox',
    name: 'Raposa do Ártico',
    category: 'animals',
    subtitle: 'Raposa peluda com cauda espessa e orelhas móveis',
    supportsAnimationModes: true,
    defaultVariant: 'white',
    variants: [
      { id: 'white', label: 'Branca Ártica' },
      { id: 'red', label: 'Vermelha' },
      { id: 'silver', label: 'Prateada' },
      { id: 'golden', label: 'Dourada' },
    ],
    build: ({ mats }, variantId = 'white') => {
      const coatTone = (variantId as 'white' | 'silver' | 'red' | 'golden') || 'white';
      const rig = createArcticFox(mats, { coatTone });
      return {
        group: rig.group,
        rigKind: 'fox',
        supportsAnimationModes: true,
        update: (dt, elapsed, mode) => animateFoxStudio(rig, dt, elapsed, mode),
        dispose: () => {
          rig.disposables.forEach((d) => d.dispose());
        },
      };
    },
  },
  {
    id: 'snow_bunny',
    name: 'Coelho da Neve',
    category: 'animals',
    subtitle: 'Coelho saltitante com focinho animado e patas traseiras articuladas',
    supportsAnimationModes: true,
    defaultVariant: 'white',
    variants: [
      { id: 'white', label: 'Branco' },
      { id: 'cream', label: 'Creme' },
      { id: 'silver', label: 'Cinza' },
      { id: 'brown', label: 'Marrom' },
      { id: 'spotted', label: 'Malhado' },
    ],
    build: ({ mats }, variantId = 'white') => {
      const coatTone =
        (variantId as 'white' | 'cream' | 'silver' | 'brown' | 'spotted') || 'white';
      const rig = createSnowBunny(mats, { coatTone });
      return {
        group: rig.group,
        rigKind: 'bunny',
        supportsAnimationModes: true,
        update: (dt, elapsed, mode) => animateBunnyStudio(rig, dt, elapsed, mode),
        dispose: () => {
          rig.disposables.forEach((d) => d.dispose());
        },
      };
    },
  },
  {
    id: 'snow_owl',
    name: 'Coruja das Neves',
    category: 'animals',
    subtitle: 'Ave esculpida com disco facial texturizado, asas dobráveis e pálpebras',
    supportsAnimationModes: true,
    defaultVariant: 'white',
    variants: [
      { id: 'white', label: 'Branca Pura' },
      { id: 'snowy', label: 'Nevada Pintada' },
      { id: 'barred', label: 'Barrada' },
      { id: 'tawny', label: 'Fulva' },
    ],
    build: ({ mats }, variantId = 'white') => {
      const plumageTone =
        (variantId as 'white' | 'snowy' | 'barred' | 'tawny' | 'ash') || 'white';
      const rig = createSnowOwl(mats, { plumageTone });
      return {
        group: rig.group,
        rigKind: 'owl',
        supportsAnimationModes: true,
        update: (dt, elapsed, mode) => animateOwlStudio(rig, dt, elapsed, mode),
        dispose: () => {
          rig.disposables.forEach((d) => d.dispose());
        },
      };
    },
  },
  {
    id: 'snowman',
    name: 'Boneco de Neve',
    category: 'characters',
    subtitle: 'Boneco natalino com cartola, cachecol listrado e nariz de cenoura',
    supportsAnimationModes: true,
    build: ({ mats }) => {
      const group = createSnowman(mats);
      return {
        group,
        rigKind: 'snowman',
        supportsAnimationModes: true,
        update: (_dt, elapsed, mode) => {
          if (mode === 'idle') {
            group.position.y = 0;
            group.rotation.z = Math.sin(elapsed * 1.4) * 0.03;
          } else if (mode === 'move') {
            group.position.y = Math.abs(Math.sin(elapsed * 4.5)) * 0.14;
            group.rotation.z = Math.sin(elapsed * 4.5) * 0.08;
          } else if (mode === 'action') {
            group.position.y = 0;
            group.rotation.z = Math.sin(elapsed * 6.5) * 0.14;
          } else {
            group.position.y = Math.abs(Math.sin(elapsed * 6.8)) * 0.25;
            group.rotation.z = Math.sin(elapsed * 6.8) * 0.16;
          }
        },
      };
    },
  },
  {
    id: 'wheel',
    name: 'Roleta Gigante Natalina',
    category: 'buildings',
    subtitle: 'Estrutura monumental com lâmpadas animadas, disco de prêmios e sino central',
    build: ({ mats, maxAnisotropy }) => {
      const rig = buildWheelRig(DEFAULT_WHEEL_SLICES, mats, maxAnisotropy, false);
      return {
        group: rig.root,
        rigKind: 'prop',
        update: (dt, elapsed, mode) => {
          const isSpinning = mode === 'move' || mode === 'celebrate';
          rig.updateMarquee(elapsed, isSpinning);
          if (isSpinning) {
            rig.wheelDiscGroup.rotation.z -= dt * (mode === 'celebrate' ? 4.2 : 1.6);
          }
        },
        dispose: () => rig.dispose(),
      };
    },
  },
  {
    id: 'cabin',
    name: 'Cabanas da Vila',
    category: 'buildings',
    subtitle: 'Arquiteturas detalhadas com chaminé fumegante e janelas iluminadas',
    defaultVariant: 'workshop',
    variants: [
      { id: 'workshop', label: 'Oficina' },
      { id: 'bakery', label: 'Padaria' },
      { id: 'sweetshop', label: 'Confeitaria' },
      { id: 'chalet', label: 'Chalé Alpino' },
      { id: 'postoffice', label: 'Correio' },
      { id: 'inn', label: 'Pousada' },
      { id: 'woodhouse', label: 'Madeireira' },
    ],
    build: ({ mats, stoneTex, smokeTex }, variantId = 'workshop') => {
      const variant = (variantId as VillageHouseVariant) || 'workshop';
      const cabin = createWorkshopCabin(mats, false, smokeTex, variant, {
        puffCount: 16,
        isLow: false,
        sharedStoneTex: stoneTex,
        castShadows: true,
      });
      return {
        group: cabin.group,
        rigKind: 'prop',
        update: (_dt, elapsed) => {
          cabin.updateSmoke(elapsed, 60);
        },
        dispose: () => cabin.dispose(),
      };
    },
  },
  {
    id: 'campfire',
    name: 'Fogueira com Caldeirão',
    category: 'props',
    subtitle: 'Pedras de rio, lenha cruzada, tripé de ferro forjado, bancos e chamas vivas',
    build: ({ mats }) => {
      const group = createCampfireBrazier(mats, true);
      return {
        group,
        rigKind: 'prop',
        update: (_dt, elapsed) => {
          const fn = (group as unknown as { update?: (t: number) => void }).update;
          if (typeof fn === 'function') fn(elapsed);
        },
      };
    },
  },
  {
    id: 'bench',
    name: 'Banco Festivo Vitoriano',
    category: 'props',
    subtitle: 'Ferro forjado curvo, ripas de nogueira, pináculos de latão e neve',
    build: ({ mats }) => {
      const group = createFestiveBench(mats);
      return { group, rigKind: 'prop' };
    },
  },
  {
    id: 'sleigh',
    name: 'Trenó do Papai Noel',
    category: 'props',
    subtitle: 'Trenó clássico entalhado com patins dourados e estofado natalino',
    build: ({ mats }) => {
      const group = createSantaSleigh(mats);
      return { group, rigKind: 'prop' };
    },
  },
  {
    id: 'gift_wagon',
    name: 'Carroça de Presentes',
    category: 'props',
    subtitle: 'Carroça de madeira carregada de pacotes festivos',
    build: ({ mats }) => {
      const group = createGiftWagon(mats);
      return { group, rigKind: 'prop' };
    },
  },
  {
    id: 'signpost',
    name: 'Placa Polo Norte',
    category: 'props',
    subtitle: 'Poste entalhado com placas direcionais articuladas por mola',
    build: ({ mats, maxAnisotropy }) => {
      const rig = createNorthPoleSignpost(mats, maxAnisotropy, false);
      return {
        group: rig.group,
        rigKind: 'prop',
        update: (dt) => rig.update(dt),
        dispose: () => rig.dispose(),
      };
    },
  },
  {
    id: 'street_lamp',
    name: 'Poste de Iluminação',
    category: 'props',
    subtitle: 'Lanterna vitoriana de ferro fundido com vidro aquecido',
    build: ({ mats }) => {
      const group = createStreetLamp(mats, false);
      return { group, rigKind: 'prop' };
    },
  },
  {
    id: 'telescope',
    name: 'Telescópio do Observatório',
    category: 'props',
    subtitle: 'Luneta astronômica em latão polido com engrenagens e tripé',
    build: ({ mats }) => {
      const rig = createObservatoryTelescope(mats, false);
      return {
        group: rig.group,
        rigKind: 'prop',
        update: (_dt, elapsed) => {
          rig.setAimAngles(Math.sin(elapsed * 0.4) * 0.5, 0.35 + Math.sin(elapsed * 0.7) * 0.12);
        },
        dispose: () => rig.dispose(),
      };
    },
  },
  {
    id: 'planet_b612',
    name: 'Asteroide B-612',
    category: 'nature',
    subtitle: 'Planeta do Pequeno Príncipe com rosa sob redoma, vulcões e baobás',
    build: () => {
      const rig = createLittlePrincePlanet(false);
      return {
        group: rig.group,
        rigKind: 'prop',
        update: (dt, elapsed) => rig.update(dt, elapsed, true),
        dispose: () => rig.dispose(),
      };
    },
  },
  {
    id: 'frozen_pond',
    name: 'Lago Congelado e Pescaria',
    category: 'buildings',
    subtitle: 'Espelho de gelo cristalino, barraca de pesca e balde de peixes',
    build: ({ mats }) => {
      const st = createFrozenPondStation(mats, () => 0, 0, 0);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'reindeer_hitch',
    name: 'Estação de Cenouras (Renas)',
    category: 'buildings',
    subtitle: 'Posto de feno e cesto de cenouras frescas para alimentar animais',
    build: ({ mats }) => {
      const st = createReindeerHitchStation(mats);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'bakery_station',
    name: 'Mesa de Biscoitos',
    category: 'props',
    subtitle: 'Bancada natalina com biscoitos recém-saídos do forno',
    build: ({ mats }) => {
      const st = createBakeryCookieStation(mats);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'sweetshop_station',
    name: 'Expositor de Bengalas',
    category: 'props',
    subtitle: 'Barraca festiva de bengalas doces listradas',
    build: ({ mats }) => {
      const st = createSweetshopCandyStation(mats);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'orchard_station',
    name: 'Pomar de Maçãs',
    category: 'nature',
    subtitle: 'Árvore frutífera invernal com cestos de maçãs vermelhas',
    build: ({ mats }) => {
      const st = createAppleOrchardStation(mats);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'gift_station',
    name: 'Estação de Presentes',
    category: 'props',
    subtitle: 'Pilha interativa de caixas natalinas prontas para entrega',
    build: ({ mats }) => {
      const st = createGiftPickupStation(mats);
      return {
        group: st.group,
        rigKind: 'prop',
        dispose: () => st.dispose(),
      };
    },
  },
  {
    id: 'pine_tree',
    name: 'Pinheiro Natalino',
    category: 'nature',
    subtitle: 'Pinheiro nevado com estrela dourada, bolas e pisca-piscas',
    defaultVariant: 'full',
    variants: [
      { id: 'full', label: 'Decorado Completo' },
      { id: 'fairy', label: 'Apenas Luzes' },
      { id: 'none', label: 'Natural Nevado' },
    ],
    build: ({ mats }, variantId = 'full') => {
      const arch = createPineArchetype(7, false);
      const dec = (variantId as 'full' | 'fairy' | 'none') || 'full';
      const group = createPineTreeFromArchetype(arch, mats, 1, dec, true);
      return {
        group,
        rigKind: 'prop',
        dispose: () => arch.dispose(),
      };
    },
  },
  {
    id: 'drum',
    name: 'Tambor Cerimonial',
    category: 'props',
    subtitle: 'Tambor festivo com cordame e pintura natalina',
    build: ({ mats }) => ({ group: createDrum(mats), rigKind: 'prop' }),
  },
  {
    id: 'gift_box',
    name: 'Caixa de Presente',
    category: 'props',
    subtitle: 'Pacote embrulhado com fita e laço volumoso',
    defaultVariant: 'red',
    variants: [
      { id: 'red', label: 'Vermelho & Ouro' },
      { id: 'green', label: 'Verde & Vermelho' },
      { id: 'cream', label: 'Creme & Dourado' },
    ],
    build: ({ mats }, variantId = 'red') => {
      const group =
        variantId === 'green'
          ? createGiftBox(mats, 0x0c6e37, 0xb91c22, 0.58)
          : variantId === 'cream'
            ? createGiftBox(mats, 0xe8dec8, 0xd97706, 0.58)
            : createGiftBox(mats, 0xb91c22, 0xfbbf24, 0.58);
      return { group, rigKind: 'prop' };
    },
  },
  {
    id: 'candy_cane',
    name: 'Bengala Doce',
    category: 'props',
    subtitle: 'Bastão de caramelo listrado em vermelho e creme',
    build: ({ mats }) => ({ group: createCandyCane(mats), rigKind: 'prop' }),
  },
  {
    id: 'stump',
    name: 'Toco de Madeira',
    category: 'nature',
    subtitle: 'Assento natural de tronco cortado com anéis visíveis e neve',
    build: ({ mats }) => ({ group: createStump(mats), rigKind: 'prop' }),
  },
  {
    id: 'ladder',
    name: 'Escada da Oficina',
    category: 'props',
    subtitle: 'Escada de madeira artesanal com degraus cilíndricos',
    build: ({ mats }) => ({ group: createLadder(mats), rigKind: 'prop' }),
  },
  {
    id: 'snow_fence',
    name: 'Cerca Nevada',
    category: 'nature',
    subtitle: 'Cerca rústica de madeira com acúmulo de neve no topo',
    build: ({ mats }) => ({ group: createSnowFence(mats), rigKind: 'prop' }),
  },
  {
    id: 'snow_boulder',
    name: 'Rocha Nevada',
    category: 'nature',
    subtitle: 'Pedra alpina facetada coberta por camada de neve',
    build: ({ mats }) => ({ group: createSnowBoulder(mats, 0.8), rigKind: 'prop' }),
  },
];
