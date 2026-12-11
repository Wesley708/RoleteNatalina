import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createOwlFacialDiscTexture,
  createOwlWingFeatherTexture,
  createSnowOwlPlumageTexture,
  type OwlPlumagePalette,
} from './roletaTextures';

export interface SharedSceneMaterials {
  walnut: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  stumpTop: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  snow: THREE.MeshStandardMaterial;
  candyStripe: THREE.MeshStandardMaterial;
  pineGreen: THREE.MeshStandardMaterial;
  elfGreen: THREE.MeshStandardMaterial;
  festiveRed: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  darkCoal: THREE.MeshStandardMaterial;
  furWhite: THREE.MeshStandardMaterial;
  reindeerBrown: THREE.MeshStandardMaterial;
  reindeerCream: THREE.MeshStandardMaterial;
  antlerBone: THREE.MeshStandardMaterial;
  ribbonGreen: THREE.MeshStandardMaterial;
  carrotOrange: THREE.MeshStandardMaterial;
  goldStar: THREE.MeshStandardMaterial;
  ornamentGlows: THREE.MeshStandardMaterial[];
  lampGlass: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
}

export type ElfRole = 'spinner' | 'stump' | 'ground' | 'drum' | 'cabin' | 'fire';
export type ElfCheerStyle =
  | 'clap'
  | 'fistPump'
  | 'danceTwist'
  | 'nervousBounce'
  | 'spinJump'
  | 'doubleCheer';

export interface ReindeerLegRig {
  upper: THREE.Group;
  lower: THREE.Group;
}

export interface AnimatedActor {
  group: THREE.Group;
  baseY: number;
  baseRotY?: number;
  phase: number;
  kind: 'elf' | 'reindeer' | 'snowman' | 'fox' | 'bunny' | 'owl';
  elfRole?: ElfRole;
  elfSceneRole?: 'converseA' | 'converseB' | 'tendReindeer' | 'fireStory' | 'fireListen';
  scenePairSeed?: number;
  torsoGroup?: THREE.Group;
  headGroup?: THREE.Group;
  leftArm?: THREE.Group;
  leftForearm?: THREE.Group;
  leftHand?: THREE.Group;
  rightArm?: THREE.Group;
  rightForearm?: THREE.Group;
  rightHand?: THREE.Group;
  leftLeg?: THREE.Group;
  leftKnee?: THREE.Group;
  leftFoot?: THREE.Group;
  rightLeg?: THREE.Group;
  rightKnee?: THREE.Group;
  rightFoot?: THREE.Group;
  leftEyelid?: THREE.Group;
  rightEyelid?: THREE.Group;
  hatTipPivot?: THREE.Group;
  cheerWeight?: number;
  extraBounce?: number;
  elfMoveBlend?: number;
  elfInteractTimer?: number;
  elfInteractCooldown?: number;
  elfInteractPartner?: AnimatedActor | null;
  elfInteractStyle?: 'chat' | 'wave' | 'laugh' | 'highfive';
  elfCheerStyle?: ElfCheerStyle;
  elfHitTimer?: number;
  elfHitDuration?: number;
  elfHitFromYaw?: number;
  elfHitVariant?: number;
  elfHitPuffed?: boolean;
  elfCanRetaliate?: boolean;
  elfThrowQueued?: boolean;
  elfThrowTimer?: number;
  elfThrowDuration?: number;
  elfThrowReleased?: boolean;
  elfThrowCooldown?: number;
  elfPlayfulCharges?: number;
  elfHeldSnowball?: THREE.Mesh;
  // Articulated reindeer rig & autonomous wandering state
  bodyGroup?: THREE.Group;
  neckGroup?: THREE.Group;
  tailGroup?: THREE.Group;
  leftEar?: THREE.Group;
  rightEar?: THREE.Group;
  legs?: {
    fl: ReindeerLegRig;
    fr: ReindeerLegRig;
    bl: ReindeerLegRig;
    br: ReindeerLegRig;
  };
  wanderWaypoints?: Array<[number, number]>;
  sprintWaypoints?: Array<[number, number]>;
  wanderIndex?: number;
  wanderState?: 'idle' | 'walk';
  wanderTimer?: number;
  walkSpeed?: number;
  gaitPhase?: number;
  idleMode?: 'look' | 'graze' | 'shake';
  deerSprintTimer?: number;
  deerStartleTimer?: number;
  deerSprintBlend?: number;
  deerBankAngle?: number;
  deerJingleCooldown?: number;
  deerName?: string;
  deerCarrotsFed?: number;
  deerEatTimer?: number;
  deerHappyTimer?: number;
  isMounted?: boolean;
  mountLeapY?: number;
  mountLeapVelY?: number;
  mountTurnSignal?: number;
  mountGallopInput?: boolean;
  deerMixer?: THREE.AnimationMixer;
  deerActions?: Record<string, THREE.AnimationAction>;
  deerClipWeights?: Record<string, number>;
  deerNeckBone?: THREE.Object3D | null;
  deerHeadBone?: THREE.Object3D | null;
  deerDisposeFns?: Array<() => void>;
  // Articulated wildlife rigs (fox, bunny, owl)
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  noseGroup?: THREE.Group;
  frontPaws?: THREE.Group;
  foxNeck?: THREE.Group;
  foxLegs?: {
    fl: ReindeerLegRig;
    fr: ReindeerLegRig;
    bl: ReindeerLegRig;
    br: ReindeerLegRig;
  };
  bunnyFrontLegs?: {
    left: THREE.Group;
    right: THREE.Group;
  };
  bunnyHindLegs?: {
    left: THREE.Group;
    right: THREE.Group;
    leftFoot: THREE.Group;
    rightFoot: THREE.Group;
  };
  owlWingOuterL?: THREE.Group;
  owlWingOuterR?: THREE.Group;
  owlLegsGroup?: THREE.Group;
  owlPerchIndex?: number;
  owlAlertTimer?: number;
  owlWingFold?: number;
  owlWingSettleTimer?: number;
  owlIdleBehavior?: 'scan' | 'bob' | 'tilt' | 'stretch' | 'preen';
  owlIdleTimer?: number;
  owlIdleDuration?: number;
  owlTargetHeadYaw?: number;
  owlTargetHeadPitch?: number;
  owlTargetHeadRoll?: number;
  owlNextSaccadeTimer?: number;
  owlBlinkTimer?: number;
  owlBlinkPhase?: number;
  owlStretchSide?: number;
  wildlifeStartleTimer?: number;
  wildlifeFleeTimer?: number;
  wildlifeFleeBlend?: number;
  wildlifePetTimer?: number;
  wildlifePetCount?: number;
  wildlifePetSourceYaw?: number;
  treatEatTimer?: number;
  treatHappyTimer?: number;
  elfGiftsReceived?: number;
  owlFlight?: {
    fromX: number;
    fromY: number;
    fromZ: number;
    fromRotY: number;
    c1x: number;
    c1y: number;
    c1z: number;
    c2x: number;
    c2y: number;
    c2z: number;
    toX: number;
    toY: number;
    toZ: number;
    toRotY: number;
    t: number;
    duration: number;
    delay: number;
    bankSide: number;
    startFlap: number;
  } | null;
}

function createFacetedTreeStarGeometry(
  outerR = 0.25,
  innerR = 0.088,
  depth = 0.088
): THREE.BufferGeometry {
  // Upright 3D faceted Bethlehem-style star (point 0 straight UP at +PI/2)
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i / 10) * Math.PI * 2 + Math.PI / 2;
    pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }

  const pos: number[] = [];
  const uv: number[] = [];
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uv.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5);
  };

  for (let i = 0; i < 10; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % 10];
    // Front (+Z) diamond facets
    pushTri(0, 0, depth, x0, y0, 0, x1, y1, 0);
    // Back (-Z) diamond facets
    pushTri(0, 0, -depth, x1, y1, 0, x0, y0, 0);
  }

  const starMeshGeo = new THREE.BufferGeometry();
  starMeshGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  starMeshGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  starMeshGeo.computeVertexNormals();
  starMeshGeo.translate(0, 5.47, 0);

  // Turned brass finial collar seating the star cleanly onto the tree peak
  const finialProfile = [
    new THREE.Vector2(0.0, 5.14),
    new THREE.Vector2(0.068, 5.16),
    new THREE.Vector2(0.036, 5.23),
    new THREE.Vector2(0.056, 5.29),
    new THREE.Vector2(0.024, 5.36),
    new THREE.Vector2(0.0, 5.4),
  ];
  const finialGeo = new THREE.LatheGeometry(finialProfile, 12);

  return toMergedNonIndexed([starMeshGeo, finialGeo]);
}

function createTaperedCurveGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (t: number) => number,
  capEnds = true
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const r = Math.max(0.002, radiusFn(t));
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      const vx = p.x + r * (cos * N.x + sin * B.x);
      const vy = p.y + r * (cos * N.y + sin * B.y);
      const vz = p.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds) {
    const startP = curve.getPointAt(0);
    const startCenterIdx = positions.length / 3;
    positions.push(startP.x, startP.y, startP.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(startCenterIdx, j, j + 1);
    }

    const endP = curve.getPointAt(1);
    const endCenterIdx = positions.length / 3;
    positions.push(endP.x, endP.y, endP.z);
    uvs.push(0.5, 1);
    const lastRing = tubularSegments * stride;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(endCenterIdx, lastRing + j + 1, lastRing + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBeltBuckleGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  const w = 0.072;
  const h = 0.056;
  const r = 0.014;
  outer.moveTo(-w + r, -h);
  outer.lineTo(w - r, -h);
  outer.quadraticCurveTo(w, -h, w, -h + r);
  outer.lineTo(w, h - r);
  outer.quadraticCurveTo(w, h, w - r, h);
  outer.lineTo(-w + r, h);
  outer.quadraticCurveTo(-w, h, -w, h - r);
  outer.lineTo(-w, -h + r);
  outer.quadraticCurveTo(-w, -h, -w + r, -h);

  const hole = new THREE.Path();
  const iw = 0.044;
  const ih = 0.032;
  hole.moveTo(-iw, -ih);
  hole.lineTo(-iw, ih);
  hole.lineTo(iw, ih);
  hole.lineTo(iw, -ih);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export interface ElfBuildResult {
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  leftHand: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  rightFoot: THREE.Group;
  leftEyelid: THREE.Group;
  rightEyelid: THREE.Group;
  hatTipPivot: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

const ELF_IDENTITY_MATRIX = new THREE.Matrix4();
const _elfTmpPos = new THREE.Vector3();
const _elfTmpQuat = new THREE.Quaternion();
const _elfTmpEuler = new THREE.Euler();
const _elfTmpScale = new THREE.Vector3();
const _elfTmpColor = new THREE.Color();

function composeElfMatrix(
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
): THREE.Matrix4 {
  _elfTmpPos.set(px, py, pz);
  _elfTmpEuler.set(rx, ry, rz, 'XYZ');
  _elfTmpQuat.setFromEuler(_elfTmpEuler);
  _elfTmpScale.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_elfTmpPos, _elfTmpQuat, _elfTmpScale);
}

interface ElfVertexColorPart {
  geo: THREE.BufferGeometry;
  color: THREE.Color | number;
  matrix?: THREE.Matrix4;
  disposeSrc?: boolean;
  tintFn?: (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    c: THREE.Color
  ) => void;
}

const _elfShadeTmp = new THREE.Color();

function mergeElfPartsWithVertexColors(parts: ElfVertexColorPart[]): THREE.BufferGeometry {
  const prepared: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = normalizeGeoForMerge(part.geo, part.matrix ?? ELF_IDENTITY_MATRIX);
    if (part.disposeSrc) {
      part.geo.dispose();
    }
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    if (pos) {
      if (part.color instanceof THREE.Color) {
        _elfTmpColor.copy(part.color);
      } else {
        _elfTmpColor.setHex(part.color);
      }
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        _elfShadeTmp.copy(_elfTmpColor);
        if (part.tintFn) {
          part.tintFn(
            pos.getX(i),
            pos.getY(i),
            pos.getZ(i),
            norm ? norm.getX(i) : 0,
            norm ? norm.getY(i) : 1,
            norm ? norm.getZ(i) : 0,
            _elfShadeTmp
          );
        }
        const i3 = i * 3;
        colors[i3] = _elfShadeTmp.r;
        colors[i3 + 1] = _elfShadeTmp.g;
        colors[i3 + 2] = _elfShadeTmp.b;
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }
    prepared.push(g);
  }
  const merged = prepared.length === 1 ? prepared[0] : mergeGeometries(prepared, false);
  if (prepared.length > 1) {
    for (const g of prepared) g.dispose();
  }
  return merged;
}

function createStaticElfMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow = false,
  receiveShadow = false,
  heroShadow = false
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (heroShadow) mesh.userData.heroShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

interface ElfSharedAssetCache {
  clothVertexMat: THREE.MeshStandardMaterial;
  eyeAtlasMat: THREE.MeshStandardMaterial;
  geos: Map<string, THREE.BufferGeometry>;
}

const elfAssetCacheByMats = new WeakMap<SharedSceneMaterials, ElfSharedAssetCache>();

function createElfEyeAtlasTexture(): THREE.CanvasTexture {
  const tile = 128;
  const w = tile * 3;
  const h = tile;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const palettes = [
      { outer: '#0b4a26', mid: '#16964b', inner: '#5eead4', rim: '#052e16' }, // 0: emerald
      { outer: '#172554', mid: '#2563eb', inner: '#7dd3fc', rim: '#0c1938' }, // 1: sapphire
      { outer: '#451a03', mid: '#b45309', inner: '#fcd34d', rim: '#2a1204' }, // 2: hazel
    ];

    for (let col = 0; col < 3; col++) {
      const ox = col * tile;
      const cx = ox + tile * 0.5;
      const cy = tile * 0.52;
      const pal = palettes[col];

      // Warm ivory sclera background
      ctx.fillStyle = '#fbf8f1';
      ctx.fillRect(ox, 0, tile, h);

      // Soft lower bounce warmth & upper eyelid shadow over sclera
      const scleraShade = ctx.createLinearGradient(0, 0, 0, h);
      scleraShade.addColorStop(0.0, 'rgba(115, 102, 132, 0.36)');
      scleraShade.addColorStop(0.3, 'rgba(170, 158, 184, 0.10)');
      scleraShade.addColorStop(0.58, 'rgba(255, 255, 255, 0.0)');
      scleraShade.addColorStop(1.0, 'rgba(235, 200, 184, 0.18)');
      ctx.fillStyle = scleraShade;
      ctx.fillRect(ox, 0, tile, h);

      // Larger expressive storybook iris disc
      const irisR = tile * 0.33;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
      ctx.clip();

      const irisGrad = ctx.createRadialGradient(
        cx,
        cy + irisR * 0.25,
        irisR * 0.18,
        cx,
        cy,
        irisR
      );
      irisGrad.addColorStop(0.0, pal.inner);
      irisGrad.addColorStop(0.46, pal.mid);
      irisGrad.addColorStop(0.84, pal.outer);
      irisGrad.addColorStop(1.0, pal.rim);
      ctx.fillStyle = irisGrad;
      ctx.fillRect(cx - irisR, cy - irisR, irisR * 2, irisR * 2);

      // Subtle radial iris fibers for jewel depth
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.4;
      for (let k = 0; k < 18; k++) {
        const ang = (k / 18) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * irisR * 0.4, cy + Math.sin(ang) * irisR * 0.4);
        ctx.lineTo(cx + Math.cos(ang) * irisR * 0.88, cy + Math.sin(ang) * irisR * 0.88);
        ctx.stroke();
      }

      // Upper lid ambient shadow across top of iris
      const topLidShadow = ctx.createLinearGradient(0, cy - irisR, 0, cy + irisR * 0.12);
      topLidShadow.addColorStop(0.0, 'rgba(12, 10, 20, 0.48)');
      topLidShadow.addColorStop(1.0, 'rgba(12, 10, 20, 0.0)');
      ctx.fillStyle = topLidShadow;
      ctx.fillRect(cx - irisR, cy - irisR, irisR * 2, irisR * 1.12);
      ctx.restore();

      // Soft dark limbal outline around iris
      ctx.beginPath();
      ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Velvety dark pupil
      const pupilR = tile * 0.16;
      ctx.beginPath();
      ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
      ctx.fillStyle = '#0e1018';
      ctx.fill();

      // Crisp glossy catchlights (upper-left hero sparkle + warm lower-right bounce)
      ctx.beginPath();
      ctx.ellipse(
        cx - irisR * 0.34,
        cy - irisR * 0.34,
        irisR * 0.25,
        irisR * 0.20,
        -0.38,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx + irisR * 0.32, cy + irisR * 0.36, irisR * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.80)';
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function getElfAssetCache(
  mats: SharedSceneMaterials,
  disposables: Array<{ dispose: () => void }>
): ElfSharedAssetCache {
  let cache = elfAssetCacheByMats.get(mats);
  if (cache) return cache;

  const eyeAtlasTex = createElfEyeAtlasTexture();

  // Single ultra-light PBR material shared by head, hair, coat, limbs, boots, eyelids, and hat
  const clothVertexMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.03,
    vertexColors: true,
  });

  // Single glossy eye material sharing the 3-palette eye atlas
  const eyeAtlasMat = new THREE.MeshStandardMaterial({
    map: eyeAtlasTex,
    roughness: 0.15,
    metalness: 0.04,
  });

  disposables.push(eyeAtlasTex, clothVertexMat, eyeAtlasMat);

  cache = {
    clothVertexMat,
    eyeAtlasMat,
    geos: new Map(),
  };
  elfAssetCacheByMats.set(mats, cache);
  return cache;
}

function createSculptedElfHeadGeo(radius = 0.228): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 24, 18);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;

    let x = v.x * 1.0;
    const y = v.y * 0.99;
    let z = v.z * 0.95;

    // Gentle chibi jaw taper & soft rounded chin
    if (ny < 0.06) {
      const jawT = THREE.MathUtils.clamp((0.06 - ny) / 1.06, 0, 1);
      x *= 1 - jawT * 0.16;
      if (nz > -0.12) {
        z += Math.sin(jawT * Math.PI) * 0.014 * Math.max(0, nz + 0.15);
      }
    }

    // Soft sculpted cheeks, recessed eye sockets & gentle brow ridge
    if (nz > 0.12) {
      const cheekL = Math.exp(-Math.pow((nx + 0.46) / 0.29, 2) - Math.pow((ny + 0.22) / 0.28, 2));
      const cheekR = Math.exp(-Math.pow((nx - 0.46) / 0.29, 2) - Math.pow((ny + 0.22) / 0.28, 2));
      const cheekBoost = (cheekL + cheekR) * 0.013;
      z += cheekBoost;
      x += Math.sign(nx) * cheekBoost * 0.35;

      const eyeL = Math.exp(-Math.pow((nx + 0.34) / 0.18, 2) - Math.pow((ny - 0.11) / 0.17, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.34) / 0.18, 2) - Math.pow((ny - 0.11) / 0.17, 2));
      z -= (eyeL + eyeR) * 0.015;

      const browArch = Math.exp(-Math.pow((ny - 0.33) / 0.14, 2)) * (1 - Math.min(1, Math.abs(nx) * 1.1));
      z += browArch * 0.008;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createElfSweptHairLockGeo(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegs = 9,
  radialSegs = 6,
  ribbonFlatten = 0.54
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegs + 1;
  const tmpCenter = new THREE.Vector3();
  const tmpVert = new THREE.Vector3();
  const tmpRadialOut = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, tmpCenter);
    tmpRadialOut.copy(tmpCenter);
    if (tmpRadialOut.lengthSq() > 0.0001) {
      tmpRadialOut.normalize();
    } else {
      tmpRadialOut.set(0, 0, 1);
    }
    const scale =
      THREE.MathUtils.lerp(1.0, tipRadius / Math.max(0.001, baseRadius), Math.pow(t, 1.12)) *
      (0.84 + 0.28 * Math.sin(t * Math.PI));
    for (let r = 0; r < ringStride; r++) {
      const idx = i * ringStride + r;
      if (idx >= pos.count) continue;
      tmpVert.fromBufferAttribute(pos, idx);
      tmpVert.sub(tmpCenter).multiplyScalar(scale);
      const radialProj = tmpVert.dot(tmpRadialOut);
      tmpVert.addScaledVector(tmpRadialOut, -radialProj * (1 - ribbonFlatten));
      tmpVert.add(tmpCenter);
      pos.setXYZ(idx, tmpVert.x, tmpVert.y, tmpVert.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createElfBackHairCapGeo(
  hatInvMat4: THREE.Matrix4,
  radius = 0.231
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
  geo.applyMatrix4(composeElfMatrix(0, 0.006, -0.016, -0.58, 0, 0, 1.005, 1.0, 0.96));

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hatMat4 = hatInvMat4.clone().invert();
  const v = new THREE.Vector3();
  const vHat = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // Clamp inside hat cavity for any vertex at or above the fur brim bottom plane
    vHat.copy(v).applyMatrix4(hatInvMat4);
    if (vHat.y > -0.022) {
      const t = THREE.MathUtils.clamp((vHat.y + 0.022) / 0.06, 0, 1);
      const maxR = THREE.MathUtils.lerp(0.205, 0.145, t);
      const curR = Math.hypot(vHat.x, vHat.z);
      if (curR > maxR && curR > 0.0001) {
        const s = maxR / curR;
        vHat.x *= s;
        vHat.z *= s;
      }
      if (vHat.y > 0.032) {
        vHat.y = 0.032;
      }
      v.copy(vHat).applyMatrix4(hatMat4);
    }

    // Keep front forehead clear for swept bangs
    if (v.z > 0.075 && v.y > -0.05) {
      const frontR = Math.hypot(v.x, v.z);
      if (frontR > 0.185) {
        const s = 0.185 / frontR;
        v.x *= s;
        v.z *= s;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createElf(
  mats: SharedSceneMaterials,
  opts: {
    withBeard?: boolean;
    hatGreen?: boolean;
    wavePose?: boolean;
    hairTone?: 'ginger' | 'chestnut' | 'blonde';
    eyeTone?: 'emerald' | 'sapphire' | 'hazel';
    coatStyle?: 'classic' | 'berry';
  } = {}
): ElfBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const cache = getElfAssetCache(mats, disposables);
  const getOrBuildGeo = (key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry => {
    let geo = cache.geos.get(key);
    if (!geo) {
      geo = build();
      cache.geos.set(key, geo);
      disposables.push(geo);
    }
    return geo;
  };

  const coatStyle = opts.coatStyle ?? 'classic';
  const hatGreen = Boolean(opts.hatGreen);
  const withBeard = Boolean(opts.withBeard);
  const hairTone = opts.hairTone ?? 'chestnut';
  const eyeTone = opts.eyeTone ?? 'emerald';

  const hatHex = hatGreen ? 0x166d3b : 0xb91c28;
  const tunicHex = coatStyle === 'berry' ? 0xb91c28 : 0x166d3b;
  const collarHex = coatStyle === 'berry' ? 0x166d3b : 0xb91c28;
  const furCreamHex = 0xfaf8f2;
  const warmSkinHex = 0xf6cfaf;
  const goldTrimHex = 0xf3c247;
  const leatherBeltHex = 0x3f2414;

  const hairHex = withBeard
    ? 0xeef2f7
    : hairTone === 'ginger'
      ? 0xc45122
      : hairTone === 'blonde'
        ? 0xdba94b
        : 0x62371e;

  // Helpers for warm storybook vertex shading (zero runtime cost)
  const shadeFur = (_x: number, _y: number, _z: number, _nx: number, ny: number, _nz: number, c: THREE.Color) => {
    if (ny < 0) c.lerp(_elfTmpColor.setHex(0xd8e3ee), Math.min(0.68, -ny * 0.58));
  };

  // 1. Articulated Hip-Pivoted Legs & Curled-Toe Elf Boots (6 meshes total, 1 material)
  const hipOffsetY = 0.48;
  const ankleOffsetY = 0.12;

  const buildLeg = (
    side: -1 | 1
  ): { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group } => {
    const legAnchor = new THREE.Group();
    legAnchor.position.set(side * 0.128, hipOffsetY, 0);
    legAnchor.rotation.y = side * 0.14;
    group.add(legAnchor);

    const thighGeo = getOrBuildGeo(`v3_leg_thigh_${side}`, () => {
      const thighCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(side * 0.004, -0.095, 0.012),
        new THREE.Vector3(0, -0.205, 0.004),
      ]);
      return mergeElfPartsWithVertexColors([
        {
          geo: createTaperedCurveGeometry(thighCurve, 6, 10, (t) =>
            THREE.MathUtils.lerp(0.082, 0.063, t)
          ),
          color: furCreamHex,
          disposeSrc: true,
          tintFn: (_x, y, _z, _nx, ny, _nz, c) => {
            if (y > -0.04) c.multiplyScalar(0.84);
            else if (ny < 0) c.lerp(_elfTmpColor.setHex(0xd8e3ee), 0.32);
          },
        },
      ]);
    });
    legAnchor.add(createStaticElfMesh(thighGeo, cache.clothVertexMat, false));

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.20, 0.004);
    legAnchor.add(kneePivot);

    const kneeGeo = getOrBuildGeo(`v3_leg_knee_${side}`, () => {
      const calfCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.08, 0.006),
        new THREE.Vector3(0, -0.165, -0.004),
      ]);
      return mergeElfPartsWithVertexColors([
        {
          geo: new THREE.SphereGeometry(0.062, 10, 7),
          color: furCreamHex,
          disposeSrc: true,
        },
        {
          geo: createTaperedCurveGeometry(calfCurve, 7, 10, (t) =>
            THREE.MathUtils.lerp(0.063, 0.052, t)
          ),
          color: furCreamHex,
          disposeSrc: true,
          tintFn: (_x, y, _z, _nx, _ny, _nz, c) => {
            if (y < -0.032 && y > -0.064) {
              c.setHex(0xc92a35);
            } else if (y <= -0.064 && y > -0.094) {
              c.setHex(0x1b7a43);
            }
          },
        },
      ]);
    });
    kneePivot.add(createStaticElfMesh(kneeGeo, cache.clothVertexMat, false));

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.16, -0.004);
    kneePivot.add(anklePivot);

    const bootGeo = getOrBuildGeo(`v3_leg_boot_${coatStyle}`, () => {
      const bootGreenHex = 0x166d3b;
      const bootCuffProfile = [
        new THREE.Vector2(0.048, 0.002),
        new THREE.Vector2(0.072, 0.008),
        new THREE.Vector2(0.086, 0.03),
        new THREE.Vector2(0.076, 0.068),
        new THREE.Vector2(0.062, 0.08),
        new THREE.Vector2(0.048, 0.07),
      ];
      const bootCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.084 - ankleOffsetY, -0.022),
        new THREE.Vector3(0, 0.078 - ankleOffsetY, 0.045),
        new THREE.Vector3(0, 0.086 - ankleOffsetY, 0.135),
        new THREE.Vector3(0, 0.15 - ankleOffsetY, 0.222),
        new THREE.Vector3(0, 0.236 - ankleOffsetY, 0.188),
      ]);
      const soleBrown = 0x452816;
      return mergeElfPartsWithVertexColors([
        {
          geo: new THREE.CapsuleGeometry(0.07, 0.135, 5, 11),
          matrix: composeElfMatrix(0, 0.035 - ankleOffsetY, 0.038, Math.PI / 2, 0, 0, 1.0, 1.0, 0.46),
          color: soleBrown,
          disposeSrc: true,
        },
        {
          geo: new THREE.CylinderGeometry(0.062, 0.065, 0.04, 12),
          matrix: composeElfMatrix(0, 0.021 - ankleOffsetY, -0.028),
          color: soleBrown,
          disposeSrc: true,
        },
        {
          geo: new THREE.SphereGeometry(0.072, 12, 8),
          matrix: composeElfMatrix(0, 0.078 - ankleOffsetY, 0.004, 0, 0, 0, 0.95, 0.88, 1.12),
          color: bootGreenHex,
          disposeSrc: true,
        },
        {
          geo: createTaperedCurveGeometry(bootCurve, 12, 11, (t) => {
            if (t < 0.35) return THREE.MathUtils.lerp(0.07, 0.074, t / 0.35);
            return THREE.MathUtils.lerp(0.074, 0.015, (t - 0.35) / 0.65);
          }),
          color: bootGreenHex,
          disposeSrc: true,
          tintFn: (_x, _y, _z, _nx, ny, _nz, c) => {
            if (ny < -0.15) c.multiplyScalar(0.82);
          },
        },
        {
          geo: new THREE.LatheGeometry(bootCuffProfile, 14),
          matrix: composeElfMatrix(0, 0.114 - ankleOffsetY, 0),
          color: furCreamHex,
          disposeSrc: true,
          tintFn: shadeFur,
        },
        // Gleaming gold toe jingle bell
        {
          geo: new THREE.SphereGeometry(0.036, 10, 8),
          matrix: composeElfMatrix(0, 0.24 - ankleOffsetY, 0.182),
          color: goldTrimHex,
          disposeSrc: true,
          tintFn: (_x, _y, _z, _nx, ny, nz, c) => {
            if (ny > 0.25 && nz > 0.1) c.lerp(_elfTmpColor.setHex(0xfff1a8), 0.52);
            else if (ny < -0.2) c.multiplyScalar(0.76);
          },
        },
      ]);
    });
    anklePivot.add(createStaticElfMesh(bootGeo, cache.clothVertexMat, true));

    return { hip: legAnchor, knee: kneePivot, foot: anklePivot };
  };

  const leftLegRig = buildLeg(-1);
  const rightLegRig = buildLeg(1);
  const leftLeg = leftLegRig.hip;
  const leftKnee = leftLegRig.knee;
  const leftFoot = leftLegRig.foot;
  const rightLeg = rightLegRig.hip;
  const rightKnee = rightLegRig.knee;
  const rightFoot = rightLegRig.foot;

  // 2. Tailored Waist-Pivoted Torso, Scalloped Elf Collar, Fur Hem & Beveled Gold Buckle
  const torsoOffsetY = 0.45;
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = torsoOffsetY;
  group.add(torsoGroup);

  const torsoGeo = getOrBuildGeo(`v3_torso_all_${coatStyle}`, () => {
    const coatPoints = [
      new THREE.Vector2(0.0, 0.382),
      new THREE.Vector2(0.314, 0.39),
      new THREE.Vector2(0.296, 0.475),
      new THREE.Vector2(0.248, 0.585),
      new THREE.Vector2(0.214, 0.675),
      new THREE.Vector2(0.25, 0.805),
      new THREE.Vector2(0.232, 0.925),
      new THREE.Vector2(0.125, 0.992),
      new THREE.Vector2(0.0, 1.008),
    ];
    const placketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.415 - torsoOffsetY, 0.262),
      new THREE.Vector3(0, 0.67 - torsoOffsetY, 0.198),
      new THREE.Vector3(0, 0.952 - torsoOffsetY, 0.205),
    ]);
    const beltY = 0.675 - torsoOffsetY;
    const parts: ElfVertexColorPart[] = [
      {
        geo: new THREE.LatheGeometry(coatPoints, 24),
        matrix: composeElfMatrix(0, -torsoOffsetY, 0, 0, 0, 0, 1.04, 1.0, 0.86),
        color: tunicHex,
        disposeSrc: true,
        tintFn: (_x, y, _z, _nx, ny, _nz, c) => {
          const beltDist = Math.abs(y - beltY);
          if (beltDist < 0.08) {
            c.multiplyScalar(THREE.MathUtils.lerp(0.76, 1.0, beltDist / 0.08));
          } else if (y > 0.45) {
            c.multiplyScalar(0.84);
          } else if (ny > 0.25) {
            c.multiplyScalar(1.08);
          }
        },
      },
      {
        geo: new THREE.TorusGeometry(0.308, 0.039, 10, 24),
        matrix: composeElfMatrix(0, 0.402 - torsoOffsetY, 0, Math.PI / 2, 0, 0, 1.04, 0.86, 1.0),
        color: furCreamHex,
        disposeSrc: true,
        tintFn: shadeFur,
      },
      {
        geo: createTaperedCurveGeometry(placketCurve, 8, 8, () => 0.024),
        color: furCreamHex,
        disposeSrc: true,
        tintFn: shadeFur,
      },
      {
        geo: new THREE.TorusGeometry(0.132, 0.024, 8, 18),
        matrix: composeElfMatrix(0, 0.985 - torsoOffsetY, 0, Math.PI / 2, 0, 0, 1.02, 0.88, 0.88),
        color: furCreamHex,
        disposeSrc: true,
        tintFn: shadeFur,
      },
      {
        geo: new THREE.CylinderGeometry(0.066, 0.08, 0.125, 14),
        matrix: composeElfMatrix(0, 1.052 - torsoOffsetY, 0),
        color: warmSkinHex,
        disposeSrc: true,
        tintFn: (_x, y, _z, _nx, _ny, _nz, c) => {
          if (y > 0.62) c.lerp(_elfTmpColor.setHex(0xd89f7c), 0.42);
        },
      },
      // Tailored leather belt
      {
        geo: new THREE.CylinderGeometry(0.228, 0.238, 0.076, 24),
        matrix: composeElfMatrix(0, beltY, 0, 0, 0, 0, 1.04, 1.0, 0.86),
        color: leatherBeltHex,
        disposeSrc: true,
        tintFn: (_x, _y, _z, _nx, ny, _nz, c) => {
          if (ny > 0.2) c.multiplyScalar(1.18);
          else if (ny < -0.2) c.multiplyScalar(0.76);
        },
      },
      // Smooth beveled gold belt buckle
      {
        geo: createBeltBuckleGeometry(),
        matrix: composeElfMatrix(0, beltY, 0.205, 0, 0, 0, 0.94, 0.94, 0.85),
        color: goldTrimHex,
        disposeSrc: true,
        tintFn: (_x, _y, _z, _nx, ny, nz, c) => {
          if (nz > 0.4 && ny >= 0) c.lerp(_elfTmpColor.setHex(0xfff1a8), 0.5);
          else if (ny < -0.2) c.multiplyScalar(0.78);
        },
      },
    ];

    const btnGeo = new THREE.SphereGeometry(0.022, 8, 6);
    const goldShade = (_x: number, _y: number, _z: number, _nx: number, ny: number, nz: number, c: THREE.Color) => {
      if (nz > 0.4 && ny >= 0) c.lerp(_elfTmpColor.setHex(0xfff1a8), 0.48);
      else if (ny < -0.2) c.multiplyScalar(0.76);
    };
    for (const [by, bz] of [
      [0.765, 0.225],
      [0.848, 0.228],
      [0.928, 0.214],
    ]) {
      parts.push({
        geo: btnGeo,
        matrix: composeElfMatrix(0, by - torsoOffsetY, bz, 0, 0, 0, 1.0, 1.0, 0.65),
        color: goldTrimHex,
        tintFn: goldShade,
      });
    }
    btnGeo.dispose();

    // Festive 6-petal scalloped elf collar around the shoulders with tiny gold tips
    const petalCount = 6;
    const collarPetalGeo = new THREE.ConeGeometry(0.072, 0.165, 8);
    const collarBellGeo = new THREE.SphereGeometry(0.017, 7, 5);
    for (let pIdx = 0; pIdx < petalCount; pIdx++) {
      const ang = ((pIdx + 0.5) / petalCount) * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      const petalTilt = 2.02;
      const radialDist = 0.162;
      const tipDist = 0.236;
      parts.push({
        geo: collarPetalGeo,
        matrix: composeElfMatrix(
          sinA * radialDist,
          0.956 - torsoOffsetY,
          cosA * radialDist * 0.9,
          0,
          ang,
          0
        ).multiply(composeElfMatrix(0, 0, 0, petalTilt, 0, 0, 1.15, 1.0, 0.34)),
        color: collarHex,
        tintFn: (_x, _y, _z, _nx, ny, _nz, c) => {
          if (ny < 0) c.multiplyScalar(0.84);
        },
      });
      parts.push({
        geo: collarBellGeo,
        matrix: composeElfMatrix(
          sinA * tipDist,
          0.916 - torsoOffsetY,
          cosA * tipDist * 0.9
        ),
        color: goldTrimHex,
        tintFn: goldShade,
      });
    }
    collarPetalGeo.dispose();
    collarBellGeo.dispose();

    return mergeElfPartsWithVertexColors(parts);
  });
  torsoGroup.add(createStaticElfMesh(torsoGeo, cache.clothVertexMat, true, true, true));

  // 3. Smooth Two-Segment Articulated Arms + Cozy Mittens (sharing clothVertexMat)
  const buildArm = (
    side: -1 | 1
  ): { armPivot: THREE.Group; forearmPivot: THREE.Group; handPivot: THREE.Group } => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.232, 0.925 - torsoOffsetY, 0.012);

    const upperGeo = getOrBuildGeo(`v3_arm_upper_${side}_${coatStyle}`, () => {
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.014, -0.08, 0.01),
        new THREE.Vector3(side * 0.018, -0.155, 0.018),
      ]);
      return mergeElfPartsWithVertexColors([
        { geo: new THREE.SphereGeometry(0.08, 10, 7), color: tunicHex, disposeSrc: true },
        {
          geo: createTaperedCurveGeometry(upperCurve, 7, 10, (t) =>
            THREE.MathUtils.lerp(0.078, 0.062, t)
          ),
          color: tunicHex,
          disposeSrc: true,
        },
      ]);
    });
    armPivot.add(createStaticElfMesh(upperGeo, cache.clothVertexMat, false));

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.018, -0.155, 0.018);
    armPivot.add(forearmPivot);

    const forearmGeo = getOrBuildGeo(`v3_arm_fore_${side}_${coatStyle}`, () => {
      const forearmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.075, 0.012),
        new THREE.Vector3(0, -0.145, 0.025),
      ]);
      return mergeElfPartsWithVertexColors([
        {
          geo: new THREE.SphereGeometry(0.062, 9, 7),
          color: tunicHex,
          disposeSrc: true,
        },
        {
          geo: createTaperedCurveGeometry(forearmCurve, 7, 10, (t) =>
            THREE.MathUtils.lerp(0.062, 0.05, t)
          ),
          color: tunicHex,
          disposeSrc: true,
        },
        {
          geo: new THREE.TorusGeometry(0.052, 0.015, 7, 14),
          matrix: composeElfMatrix(0, -0.146, 0.025, Math.PI / 2 - 0.16, 0, 0),
          color: furCreamHex,
          disposeSrc: true,
          tintFn: shadeFur,
        },
        {
          geo: new THREE.CapsuleGeometry(0.034, 0.018, 4, 9),
          matrix: composeElfMatrix(0, -0.158, 0.028, -0.16, 0, 0),
          color: collarHex,
          disposeSrc: true,
        },
      ]);
    });
    forearmPivot.add(createStaticElfMesh(forearmGeo, cache.clothVertexMat, false));

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.194, 0.035);
    handGroup.rotation.x = -0.12;
    forearmPivot.add(handGroup);

    const handGeo = getOrBuildGeo(`v3_arm_hand_${side}_${coatStyle}`, () =>
      mergeElfPartsWithVertexColors([
        {
          geo: new THREE.CapsuleGeometry(0.046, 0.048, 5, 10),
          matrix: composeElfMatrix(0, -0.012, 0, 0, 0, 0, 0.76, 1.04, 1.04),
          color: collarHex,
          disposeSrc: true,
        },
        {
          geo: new THREE.TorusGeometry(0.039, 0.011, 6, 12),
          matrix: composeElfMatrix(0, 0.034, 0, Math.PI / 2, 0, 0, 0.84, 1.04, 1.0),
          color: furCreamHex,
          disposeSrc: true,
          tintFn: shadeFur,
        },
        {
          geo: new THREE.CapsuleGeometry(0.02, 0.03, 4, 8),
          matrix: composeElfMatrix(-side * 0.014, -0.01, 0.045, 0.62, 0, -side * 0.24),
          color: collarHex,
          disposeSrc: true,
        },
      ])
    );
    handGroup.add(createStaticElfMesh(handGeo, cache.clothVertexMat, false));

    return { armPivot, forearmPivot, handPivot: handGroup };
  };

  const leftRig = buildArm(-1);
  const leftArm = leftRig.armPivot;
  const leftForearm = leftRig.forearmPivot;
  const leftHand = leftRig.handPivot;
  leftArm.rotation.set(-0.08, 0, -0.34);
  leftForearm.rotation.x = -0.58;
  torsoGroup.add(leftArm);

  const rightRig = buildArm(1);
  const rightArm = rightRig.armPivot;
  const rightForearm = rightRig.forearmPivot;
  const rightHand = rightRig.handPivot;
  if (opts.wavePose) {
    rightArm.rotation.set(-0.18, 0, 2.05);
    rightForearm.rotation.x = -0.45;
  } else {
    rightArm.rotation.set(-0.08, 0, 0.34);
    rightForearm.rotation.x = -0.58;
  }
  torsoGroup.add(rightArm);

  // 4. Sculpted Storybook Head, Recessed Eye Sockets, Flush Eyelids, Ribbon-Flattened Hair & Lush Beard
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.192 - torsoOffsetY;
  torsoGroup.add(headGroup);

  const hatAnchorMat4 = composeElfMatrix(0, 0.116, -0.018, -0.16, 0, 0);
  const hatAnchorInvMat4 = hatAnchorMat4.clone().invert();

  const headMainGeo = getOrBuildGeo(`v4_head_main_${withBeard ? 'beard' : hairTone}`, () => {
    const shadeFaceSkin = (x: number, y: number, z: number, _nx: number, _ny: number, _nz: number, c: THREE.Color) => {
      if (z > 0.12) {
        const ex = Math.abs(x) - 0.076;
        const ey = y - 0.026;
        const eyeDistSq = ex * ex + ey * ey * 1.25;
        const socketAo = Math.exp(-eyeDistSq / 0.0022) * 0.12;
        if (socketAo > 0.01) {
          c.multiplyScalar(1 - socketAo);
        }
      }
      if (y > 0.105) {
        c.lerp(_elfTmpColor.setHex(0xd6a17e), Math.min(0.42, (y - 0.105) * 4.0));
      } else if (y < -0.125) {
        c.lerp(_elfTmpColor.setHex(0xd8a382), Math.min(0.35, (-0.125 - y) * 4.5));
      }
    };

    const parts: ElfVertexColorPart[] = [
      {
        geo: createSculptedElfHeadGeo(0.228),
        color: warmSkinHex,
        disposeSrc: true,
        tintFn: shadeFaceSkin,
      },
      // Delicate sculpted nose bridge + cute button tip (warm skin tone, zero pink blotch)
      {
        geo: new THREE.ConeGeometry(0.019, 0.054, 10),
        matrix: composeElfMatrix(0, 0.002, 0.206, 0.28, 0, 0, 0.88, 1.0, 1.16),
        color: warmSkinHex,
        disposeSrc: true,
      },
      {
        geo: new THREE.SphereGeometry(0.024, 10, 8),
        matrix: composeElfMatrix(0, -0.015, 0.22, 0, 0, 0, 1.06, 0.84, 0.92),
        color: warmSkinHex,
        disposeSrc: true,
        tintFn: (_x, y, _z, _nx, _ny, _nz, c) => {
          if (y < -0.022) c.multiplyScalar(0.9);
        },
      },
    ];

    for (const side of [-1, 1] as const) {
      // Swept-back sculpted pointed elf ears with soft warm inner hollow
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.205, 0.002, -0.008),
        new THREE.Vector3(side * 0.278, 0.042, -0.056),
        new THREE.Vector3(side * 0.342, 0.108, -0.106),
      ]);
      parts.push({
        geo: createTaperedCurveGeometry(earCurve, 8, 8, (t) =>
          THREE.MathUtils.lerp(0.052, 0.007, t)
        ),
        matrix: composeElfMatrix(0, 0, 0, 0, 0, 0, 1.0, 1.06, 0.5),
        color: warmSkinHex,
        disposeSrc: true,
        tintFn: (x, _y, z, _nx, _ny, _nz, c) => {
          const outAmt = THREE.MathUtils.clamp((Math.abs(x) - 0.21) * 5.0, 0, 1);
          if (z > -0.045) {
            c.lerp(_elfTmpColor.setHex(0xe2b191), outAmt * 0.42);
          }
        },
      });

      // Soft sculpted ribbon eyebrows hugging the brow ridge
      parts.push({
        geo: createElfSweptHairLockGeo(
          [
            new THREE.Vector3(side * 0.042, 0.075, 0.207),
            new THREE.Vector3(side * 0.08, 0.09, 0.194),
            new THREE.Vector3(side * 0.122, 0.074, 0.175),
          ],
          0.0095,
          0.0045,
          6,
          5,
          0.55
        ),
        color: hairHex,
        disposeSrc: true,
      });
    }

    if (!withBeard) {
      // Expressive sculpted storybook smile hugging the face contour (proud of skin surface)
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.042, -0.055, 0.225),
        new THREE.Vector3(-0.022, -0.07, 0.224),
        new THREE.Vector3(0, -0.075, 0.2235),
        new THREE.Vector3(0.022, -0.07, 0.224),
        new THREE.Vector3(0.042, -0.055, 0.225),
      ]);
      parts.push(
        {
          geo: createTaperedCurveGeometry(
            smileCurve,
            12,
            8,
            (t) => 0.0038 + 0.0042 * Math.sin(t * Math.PI)
          ),
          color: 0x912c34,
          disposeSrc: true,
        },
        // Subtle smile corner dimples
        {
          geo: new THREE.SphereGeometry(0.0044, 6, 5),
          matrix: composeElfMatrix(-0.043, -0.054, 0.2245),
          color: 0x912c34,
          disposeSrc: true,
        },
        {
          geo: new THREE.SphereGeometry(0.0044, 6, 5),
          matrix: composeElfMatrix(0.043, -0.054, 0.2245),
          color: 0x912c34,
          disposeSrc: true,
        },
        // Soft sculpted lower lip pillow
        {
          geo: new THREE.CapsuleGeometry(0.0072, 0.024, 4, 8),
          matrix: composeElfMatrix(0, -0.085, 0.2175, 0.14, 0, Math.PI / 2, 0.88, 1.0, 0.72),
          color: 0xde8278,
          disposeSrc: true,
          tintFn: (_x, _y, _z, _nx, ny, _nz, c) => {
            if (ny < -0.2) c.multiplyScalar(0.86);
          },
        }
      );
    }

    // Fitted nape & back hair cap strictly tucked inside the hat brim & cone (zero clipping)
    const shadeHair = (_x: number, y: number, _z: number, _nx: number, ny: number, _nz: number, c: THREE.Color) => {
      if (y > 0.08) c.multiplyScalar(0.82);
      else if (ny > 0.15) c.multiplyScalar(1.1);
    };
    parts.push({
      geo: createElfBackHairCapGeo(hatAnchorInvMat4, 0.231),
      color: hairHex,
      disposeSrc: true,
      tintFn: shadeHair,
    });

    // Ribbon-flattened swept bangs, temple locks & nape curls emerging cleanly beneath the fur brim
    const ribbonLocks: Array<{ pts: THREE.Vector3[]; r0: number; r1: number; flat?: number }> = [
      {
        pts: [
          new THREE.Vector3(-0.068, 0.115, 0.164),
          new THREE.Vector3(-0.006, 0.112, 0.198),
          new THREE.Vector3(0.062, 0.102, 0.19),
        ],
        r0: 0.024,
        r1: 0.007,
        flat: 0.44,
      },
      {
        pts: [
          new THREE.Vector3(0.035, 0.116, 0.17),
          new THREE.Vector3(0.098, 0.106, 0.176),
          new THREE.Vector3(0.145, 0.082, 0.148),
        ],
        r0: 0.022,
        r1: 0.007,
        flat: 0.44,
      },
      {
        pts: [
          new THREE.Vector3(-0.086, 0.112, 0.152),
          new THREE.Vector3(-0.132, 0.098, 0.156),
          new THREE.Vector3(-0.158, 0.072, 0.136),
        ],
        r0: 0.022,
        r1: 0.007,
        flat: 0.44,
      },
      {
        pts: [
          new THREE.Vector3(-0.152, 0.095, 0.082),
          new THREE.Vector3(-0.202, 0.048, 0.07),
          new THREE.Vector3(-0.188, -0.015, 0.048),
        ],
        r0: 0.026,
        r1: 0.008,
        flat: 0.5,
      },
      {
        pts: [
          new THREE.Vector3(0.152, 0.095, 0.082),
          new THREE.Vector3(0.202, 0.048, 0.07),
          new THREE.Vector3(0.188, -0.015, 0.048),
        ],
        r0: 0.026,
        r1: 0.008,
        flat: 0.5,
      },
      {
        pts: [
          new THREE.Vector3(-0.075, 0.052, -0.192),
          new THREE.Vector3(-0.092, -0.012, -0.206),
          new THREE.Vector3(-0.068, -0.062, -0.19),
        ],
        r0: 0.024,
        r1: 0.008,
        flat: 0.52,
      },
      {
        pts: [
          new THREE.Vector3(0.075, 0.052, -0.192),
          new THREE.Vector3(0.092, -0.012, -0.206),
          new THREE.Vector3(0.068, -0.062, -0.19),
        ],
        r0: 0.024,
        r1: 0.008,
        flat: 0.52,
      },
    ];
    for (const rl of ribbonLocks) {
      parts.push({
        geo: createElfSweptHairLockGeo(rl.pts, rl.r0, rl.r1, 8, 6, rl.flat ?? 0.5),
        color: hairHex,
        disposeSrc: true,
        tintFn: shadeHair,
      });
    }

    if (withBeard) {
      // Lush multi-layered Santa-Elf beard + arched mustache framing a visible happy smile
      const beardMatrix = composeElfMatrix(0, -0.036, 0.024);
      const beardProfile = [
        new THREE.Vector2(0.0, -0.3),
        new THREE.Vector2(0.058, -0.272),
        new THREE.Vector2(0.128, -0.194),
        new THREE.Vector2(0.178, -0.095),
        new THREE.Vector2(0.192, -0.01),
        new THREE.Vector2(0.0, 0.004),
      ];
      const shadeBeard = (_x: number, y: number, _z: number, _nx: number, ny: number, _nz: number, c: THREE.Color) => {
        if (ny < -0.15 || y < -0.22) c.lerp(_elfTmpColor.setHex(0xcbd5e1), 0.42);
      };
      parts.push({
        geo: new THREE.LatheGeometry(beardProfile, 18),
        matrix: beardMatrix.clone().multiply(composeElfMatrix(0, -0.024, 0.096, -0.22, 0, 0, 1.02, 1.0, 0.64)),
        color: hairHex,
        disposeSrc: true,
        tintFn: shadeBeard,
      });

      const curlGeo = new THREE.SphereGeometry(0.064, 10, 8);
      for (const [cx, cy, cz, sx, sy] of [
        [-0.122, -0.075, 0.12, 0.92, 1.05],
        [0.122, -0.075, 0.12, 0.92, 1.05],
        [-0.082, -0.152, 0.146, 1.02, 1.12],
        [0.082, -0.152, 0.146, 1.02, 1.12],
        [0, -0.225, 0.138, 1.15, 1.14],
      ]) {
        parts.push({
          geo: curlGeo,
          matrix: beardMatrix.clone().multiply(composeElfMatrix(cx, cy, cz, 0, 0, 0, sx, sy, 0.78)),
          color: hairHex,
          tintFn: shadeBeard,
        });
      }
      curlGeo.dispose();

      // Happy smile & soft lower lip clearly framed right below the mustache arch
      const beardedSmileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.032, -0.066, 0.246),
        new THREE.Vector3(-0.016, -0.077, 0.251),
        new THREE.Vector3(0, -0.081, 0.253),
        new THREE.Vector3(0.016, -0.077, 0.251),
        new THREE.Vector3(0.032, -0.066, 0.246),
      ]);
      parts.push(
        {
          geo: createTaperedCurveGeometry(
            beardedSmileCurve,
            10,
            7,
            (t) => 0.0036 + 0.004 * Math.sin(t * Math.PI)
          ),
          color: 0x912c34,
          disposeSrc: true,
        },
        {
          geo: new THREE.CapsuleGeometry(0.0066, 0.02, 4, 7),
          matrix: composeElfMatrix(0, -0.09, 0.246, 0.12, 0, Math.PI / 2, 0.9, 1.0, 0.72),
          color: 0xde8278,
          disposeSrc: true,
        }
      );

      for (const side of [-1, 1]) {
        parts.push({
          geo: createElfSweptHairLockGeo(
            [
              new THREE.Vector3(0, -0.002, 0.208),
              new THREE.Vector3(side * 0.056, -0.014, 0.205),
              new THREE.Vector3(side * 0.112, -0.004, 0.18),
              new THREE.Vector3(side * 0.142, 0.022, 0.156),
            ],
            0.028,
            0.0085,
            8,
            6,
            0.58
          ),
          matrix: beardMatrix,
          color: hairHex,
          disposeSrc: true,
          tintFn: shadeBeard,
        });
      }
    }

    // Snug sculpted hat fur rim & detailed 3-leaf holly with berries
    parts.push({
      geo: new THREE.TorusGeometry(0.218, 0.036, 10, 24),
      matrix: hatAnchorMat4.clone().multiply(composeElfMatrix(0, 0, 0, Math.PI / 2, 0, 0, 1.02, 0.96, 0.92)),
      color: furCreamHex,
      disposeSrc: true,
      tintFn: shadeFur,
    });
    const hollyMatrix = hatAnchorMat4.clone().multiply(composeElfMatrix(0.185, 0.015, 0.135, 0, 0.72, 0));
    const leafGeo = new THREE.OctahedronGeometry(0.032, 0);
    const berryGeo = new THREE.SphereGeometry(0.015, 7, 5);
    for (const angle of [-0.55, 0.0, 0.55]) {
      parts.push({
        geo: leafGeo,
        matrix: hollyMatrix
          .clone()
          .multiply(composeElfMatrix(Math.sin(angle) * 0.024, 0.022, 0, 0, 0, angle, 0.5, 1.32, 0.22)),
        color: 0x15803d,
      });
    }
    leafGeo.dispose();
    for (const [bx, by, bz] of [
      [-0.014, 0, 0.018],
      [0.014, 0, 0.018],
      [0, 0.018, 0.022],
    ]) {
      parts.push({
        geo: berryGeo,
        matrix: hollyMatrix.clone().multiply(composeElfMatrix(bx, by, bz)),
        color: 0xdc2626,
      });
    }
    berryGeo.dispose();

    return mergeElfPartsWithVertexColors(parts);
  });
  headGroup.add(createStaticElfMesh(headMainGeo, cache.clothVertexMat, true, false, true));

  // Painted Expressive Glossy Eye Domes nestled inside the sculpted eye sockets
  const atlasCol = eyeTone === 'sapphire' ? 1 : eyeTone === 'hazel' ? 2 : 0;
  const eyesGeo = getOrBuildGeo(`v3_head_eyes_${eyeTone}`, () => {
    const parts: Array<{ geo: THREE.BufferGeometry; matrix: THREE.Matrix4; disposeSrc: boolean }> = [];
    const r = 0.045;
    for (const side of [-1, 1] as const) {
      const dome = new THREE.SphereGeometry(r, 12, 9, 0, Math.PI, 0, Math.PI);
      const pos = dome.getAttribute('position') as THREE.BufferAttribute;
      const uv = dome.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const localU = THREE.MathUtils.clamp(0.5 + (px / r) * 0.48, 0.02, 0.98);
        const localV = THREE.MathUtils.clamp(0.5 + (py / r) * 0.48, 0.02, 0.98);
        uv.setXY(i, (atlasCol + localU) / 3, localV);
      }
      uv.needsUpdate = true;
      const eyeSocketMatrix = composeElfMatrix(side * 0.076, 0.026, 0.178, 0, side * 0.17, 0, 1.06, 0.98, 0.74);
      parts.push({ geo: dome, matrix: eyeSocketMatrix, disposeSrc: true });
    }
    const prepared = parts.map((p) => {
      const g = normalizeGeoForMerge(p.geo, p.matrix);
      if (p.disposeSrc) p.geo.dispose();
      return g;
    });
    const merged = mergeGeometries(prepared, false);
    for (const g of prepared) g.dispose();
    return merged;
  });
  headGroup.add(createStaticElfMesh(eyesGeo, cache.eyeAtlasMat, false));

  // Solid Double-Walled Upper Eyelids (concentric with eye dome so they never clip behind sclera or go transparent from below)
  const eyelidGeo = getOrBuildGeo('v4_head_eyelid', () => {
    const innerLid = new THREE.SphereGeometry(0.0456, 12, 8, 0, Math.PI, 0, Math.PI * 0.50);
    const innerIndex = innerLid.getIndex();
    if (innerIndex) {
      const arr = innerIndex.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      innerIndex.needsUpdate = true;
    }
    innerLid.computeVertexNormals();

    return mergeElfPartsWithVertexColors([
      {
        geo: new THREE.SphereGeometry(0.0486, 12, 8, 0, Math.PI, 0, Math.PI * 0.50),
        matrix: composeElfMatrix(0, 0, 0, 0, 0, 0, 1.11, 1.10, 1.04),
        color: 0xeeb896,
        disposeSrc: true,
        tintFn: (_x, _y, _z, _nx, ny, _nz, c) => {
          if (ny < 0.15) c.multiplyScalar(0.92);
        },
      },
      {
        geo: innerLid,
        matrix: composeElfMatrix(0, 0, 0, 0, 0, 0, 1.09, 1.05, 0.99),
        color: 0xd19474,
        disposeSrc: true,
      },
      {
        geo: new THREE.TorusGeometry(0.0472, 0.0036, 6, 14, Math.PI),
        matrix: composeElfMatrix(0, 0, 0, Math.PI / 2, 0, 0, 1.10, 1.0, 1.02),
        color: 0x3a241b,
        disposeSrc: true,
      },
    ]);
  });

  let leftEyelid!: THREE.Group;
  let rightEyelid!: THREE.Group;
  for (const side of [-1, 1] as const) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.076, 0.026, 0.178);
    eyeSocket.rotation.y = side * 0.17;
    eyeSocket.matrixAutoUpdate = false;
    eyeSocket.updateMatrix();
    headGroup.add(eyeSocket);

    const eyelidPivot = new THREE.Group();
    eyelidPivot.position.set(0, 0.001, 0);
    eyelidPivot.rotation.x = -0.48;
    eyeSocket.add(eyelidPivot);
    eyelidPivot.add(createStaticElfMesh(eyelidGeo, cache.clothVertexMat, false));

    if (side === -1) leftEyelid = eyelidPivot;
    else rightEyelid = eyelidPivot;
  }

  // 5. Gracefully Draped Stocking Hat Tip Pivot (18x14 smooth folds + fluffy pom-pom)
  const hatAnchor = new THREE.Group();
  hatAnchor.position.set(0, 0.116, -0.018);
  hatAnchor.rotation.x = -0.16;
  hatAnchor.matrixAutoUpdate = false;
  hatAnchor.updateMatrix();
  headGroup.add(hatAnchor);

  const hatTipPivot = new THREE.Group();
  hatTipPivot.position.set(0, 0, 0);
  hatAnchor.add(hatTipPivot);

  const hatGeo = getOrBuildGeo(`v3_head_hat_${hatGreen ? 1 : 0}`, () => {
    const hatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.015, 0),
      new THREE.Vector3(0.028, 0.125, -0.025),
      new THREE.Vector3(0.098, 0.255, -0.085),
      new THREE.Vector3(0.178, 0.34, -0.165),
      new THREE.Vector3(0.228, 0.325, -0.25),
    ]);
    const pomPos = hatCurve.getPoint(1);
    return mergeElfPartsWithVertexColors([
      {
        geo: createTaperedCurveGeometry(hatCurve, 18, 14, (t) =>
          THREE.MathUtils.lerp(0.212, 0.018, Math.pow(t, 0.78))
        ),
        color: hatHex,
        disposeSrc: true,
        tintFn: (_x, y, _z, _nx, ny, _nz, c) => {
          if (y < 0.06) c.multiplyScalar(0.84);
          else if (ny > 0.25) c.multiplyScalar(1.08);
        },
      },
      {
        geo: new THREE.SphereGeometry(0.068, 12, 10),
        matrix: composeElfMatrix(pomPos.x, pomPos.y, pomPos.z),
        color: furCreamHex,
        disposeSrc: true,
        tintFn: shadeFur,
      },
    ]);
  });
  hatTipPivot.add(createStaticElfMesh(hatGeo, cache.clothVertexMat, true, false, true));

  return {
    group,
    torsoGroup,
    headGroup,
    leftArm,
    leftForearm,
    leftHand,
    rightArm,
    rightForearm,
    rightHand,
    leftLeg,
    leftKnee,
    leftFoot,
    rightLeg,
    rightKnee,
    rightFoot,
    leftEyelid,
    rightEyelid,
    hatTipPivot,
    disposables,
  };
}

const REINDEER_Z_MIN = -0.65;
const REINDEER_Z_MAX = 0.58;

const REINDEER_Y_TOP_STATIONS = [
  1.3, 1.4, 1.45, 1.43, 1.405, 1.39, 1.425, 1.478, 1.505, 1.41, 1.24,
];
const REINDEER_Y_BOT_STATIONS = [
  1.06, 0.95, 0.87, 0.885, 0.855, 0.795, 0.755, 0.742, 0.775, 0.845, 0.94,
];
const REINDEER_HALF_W_STATIONS = [
  0.21, 0.26, 0.295, 0.265, 0.25, 0.295, 0.308, 0.295, 0.285, 0.24, 0.18,
];

function sampleCatmullRom1D(stations: number[], tNorm: number): number {
  const n = stations.length;
  const clamped = THREE.MathUtils.clamp(tNorm, 0, 1);
  const scaled = clamped * (n - 1);
  const i1 = Math.min(n - 2, Math.floor(scaled));
  const f = scaled - i1;
  const p0 = stations[Math.max(0, i1 - 1)];
  const p1 = stations[i1];
  const p2 = stations[Math.min(n - 1, i1 + 1)];
  const p3 = stations[Math.min(n - 1, i1 + 2)];
  const f2 = f * f;
  const f3 = f2 * f;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f3)
  );
}

function evalReindeerTorsoPoint(sNorm: number, theta: number, target = new THREE.Vector3()): THREE.Vector3 {
  const s = THREE.MathUtils.clamp(sNorm, 0, 1);
  const z = THREE.MathUtils.lerp(REINDEER_Z_MIN, REINDEER_Z_MAX, s);

  const yTopRaw = sampleCatmullRom1D(REINDEER_Y_TOP_STATIONS, s);
  const yBotRaw = sampleCatmullRom1D(REINDEER_Y_BOT_STATIONS, s);
  const halfWRaw = sampleCatmullRom1D(REINDEER_HALF_W_STATIONS, s);

  const yMid = 0.5 * (yTopRaw + yBotRaw);
  const endDist = Math.min(1, Math.abs(2 * s - 1));
  const capFactor = Math.sqrt(Math.max(0, 1 - Math.pow(endDist, 4.6)));

  const halfH = 0.5 * (yTopRaw - yBotRaw) * capFactor;
  const halfW = halfWRaw * capFactor;

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Anatomical heart-shaped ribcage: sculpted dorsal crest at withers, fuller upper rib spring, sleek ventral keel
  const dorsalSharpness = THREE.MathUtils.smoothstep(z, -0.1, 0.36);
  const dorsalPinch = cosT > 0 ? 1 - 0.13 * dorsalSharpness * Math.pow(cosT, 1.8) : 1;
  const ventralKeel = cosT < 0 ? 1 - 0.28 * Math.pow(-cosT, 1.35) : 1;
  const ribSpring = 1 + 0.045 * Math.exp(-Math.pow((cosT - 0.16) / 0.34, 2));

  // Smoothly blended scapula (shoulder) & hind thigh (haunch) muscular reliefs
  const absSin = Math.abs(sinT);
  const sideAngleWeight = Math.exp(-Math.pow((cosT + 0.12) / 0.52, 2)) * Math.pow(absSin, 1.4);
  const shoulderBump = 0.038 * Math.exp(-Math.pow((z - 0.34) / 0.13, 2)) * sideAngleWeight;
  const haunchBump = 0.054 * Math.exp(-Math.pow((z + 0.39) / 0.145, 2)) * sideAngleWeight;

  // Gentle loin/croup dorsal contour for organic muscle definition
  const croupMask = THREE.MathUtils.smoothstep(z, -0.52, -0.3) * (1 - THREE.MathUtils.smoothstep(z, -0.22, 0.04));
  const spineGroove = -0.008 * croupMask * Math.exp(-Math.pow(sinT / 0.22, 2));
  const loinFullness = 0.007 * croupMask * Math.exp(-Math.pow((absSin - 0.38) / 0.22, 2)) * Math.max(0, cosT);

  const rx = halfW * dorsalPinch * ventralKeel * ribSpring + (shoulderBump + haunchBump) * capFactor;
  const x = sinT * rx;
  const y = yMid + cosT * halfH + (spineGroove + loinFullness) * capFactor;

  return target.set(x, y, z);
}

function evalReindeerTorsoSurface(
  z: number,
  theta: number,
  normalOffset = 0
): { pos: THREE.Vector3; normal: THREE.Vector3 } {
  const s = THREE.MathUtils.clamp((z - REINDEER_Z_MIN) / (REINDEER_Z_MAX - REINDEER_Z_MIN), 0.002, 0.998);
  const p = evalReindeerTorsoPoint(s, theta, new THREE.Vector3());
  const ds = 0.003;
  const dT = 0.012;
  const pZPlus = evalReindeerTorsoPoint(Math.min(0.999, s + ds), theta, new THREE.Vector3());
  const pZMinus = evalReindeerTorsoPoint(Math.max(0.001, s - ds), theta, new THREE.Vector3());
  const pTPlus = evalReindeerTorsoPoint(s, theta + dT, new THREE.Vector3());
  const pTMinus = evalReindeerTorsoPoint(s, theta - dT, new THREE.Vector3());

  const dPds = pZPlus.sub(pZMinus);
  const dPdT = pTPlus.sub(pTMinus);
  const normal = new THREE.Vector3().crossVectors(dPds, dPdT).normalize();

  if (normalOffset !== 0) {
    p.addScaledVector(normal, normalOffset);
  }
  return { pos: p, normal };
}

function createSculptedReindeerTorsoGeometry(): THREE.BufferGeometry {
  const longSegs = 44;
  const radialSegs = 32;
  const stride = radialSegs + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();

  for (let i = 0; i <= longSegs; i++) {
    const u = i / longSegs;
    // Slightly denser longitudinal distribution near front/rear dome caps
    const s = 0.5 - 0.5 * Math.cos(Math.PI * u);
    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = j === radialSegs ? 0 : v * Math.PI * 2;
      evalReindeerTorsoPoint(s, theta, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(v, u);
    }
  }

  for (let i = 0; i < longSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld shading normals along the theta = 0 / 2*PI seam
  const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let i = 0; i <= longSegs; i++) {
    const idx0 = i * stride;
    const idx1 = i * stride + radialSegs;
    n0.fromBufferAttribute(normAttr, idx0);
    n1.fromBufferAttribute(normAttr, idx1);
    n0.add(n1).normalize();
    normAttr.setXYZ(idx0, n0.x, n0.y, n0.z);
    normAttr.setXYZ(idx1, n0.x, n0.y, n0.z);
  }
  normAttr.needsUpdate = true;
  return geo;
}

function createReindeerUnderbellyGeometry(): THREE.BufferGeometry {
  const uSegs = 24;
  const vSegs = 16;
  const stride = vSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const z = THREE.MathUtils.lerp(-0.36, 0.49, u);
    const endFade = Math.sin(Math.PI * u);
    const thetaSpan = (0.14 + 0.25 * Math.pow(endFade, 0.7)) * Math.PI;
    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * 2 - 1;
      const theta = Math.PI + v * thetaSpan;
      const edgeFade = Math.max(0, 1 - v * v) * Math.pow(endFade, 0.55);
      const offset = THREE.MathUtils.lerp(-0.004, 0.011, edgeFade);
      const { pos } = evalReindeerTorsoSurface(z, theta, offset);
      positions.push(pos.x, pos.y, pos.z);
      uvs.push(j / vSegs, u);
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildThickenedSurfaceShell(
  uSegs: number,
  vSegs: number,
  evalUV: (u: number, v: number) => {
    z: number;
    theta: number;
    innerOffset: number;
    outerOffset: number;
  }
): THREE.BufferGeometry {
  const stride = vSegs + 1;
  const gridCount = (uSegs + 1) * stride;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const outerPos: THREE.Vector3[] = new Array(gridCount);
  const innerPos: THREE.Vector3[] = new Array(gridCount);

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * 2 - 1;
      const { z, theta, innerOffset, outerOffset } = evalUV(u, v);
      const { pos, normal } = evalReindeerTorsoSurface(z, theta, 0);
      const idx = i * stride + j;
      outerPos[idx] = pos.clone().addScaledVector(normal, outerOffset);
      innerPos[idx] = pos.clone().addScaledVector(normal, innerOffset);
    }
  }

  // 1. Outer smooth surface (indices 0 .. gridCount-1)
  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    for (let j = 0; j <= vSegs; j++) {
      const p = outerPos[i * stride + j];
      positions.push(p.x, p.y, p.z);
      uvs.push(j / vSegs, u);
    }
  }
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // 2. Inner smooth surface (reversed winding)
  const innerBase = positions.length / 3;
  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    for (let j = 0; j <= vSegs; j++) {
      const p = innerPos[i * stride + j];
      positions.push(p.x, p.y, p.z);
      uvs.push(j / vSegs, u);
    }
  }
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = innerBase + i * stride + j;
      const b = innerBase + (i + 1) * stride + j;
      const c = innerBase + (i + 1) * stride + (j + 1);
      const d = innerBase + i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // 3. Dedicated stitched perimeter walls (clean shading without smearing outer surface normals)
  const addStripWall = (
    pairList: Array<[THREE.Vector3, THREE.Vector3]>,
    flipWinding: boolean
  ) => {
    const base = positions.length / 3;
    const count = pairList.length;
    for (let k = 0; k < count; k++) {
      const [po, pi] = pairList[k];
      const t = k / Math.max(1, count - 1);
      positions.push(po.x, po.y, po.z, pi.x, pi.y, pi.z);
      uvs.push(t, 0, t, 1);
    }
    for (let k = 0; k < count - 1; k++) {
      const o0 = base + k * 2;
      const i0 = o0 + 1;
      const o1 = o0 + 2;
      const i1 = o0 + 3;
      if (!flipWinding) {
        indices.push(o0, o1, i0);
        indices.push(i0, o1, i1);
      } else {
        indices.push(o0, i0, o1);
        indices.push(i0, i1, o1);
      }
    }
  };

  const rearEdge: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const frontEdge: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (let j = 0; j <= vSegs; j++) {
    rearEdge.push([outerPos[j], innerPos[j]]);
    frontEdge.push([outerPos[uSegs * stride + j], innerPos[uSegs * stride + j]]);
  }
  addStripWall(rearEdge, false);
  addStripWall(frontEdge, true);

  const leftEdge: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const rightEdge: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (let i = 0; i <= uSegs; i++) {
    leftEdge.push([outerPos[i * stride], innerPos[i * stride]]);
    rightEdge.push([outerPos[i * stride + vSegs], innerPos[i * stride + vSegs]]);
  }
  addStripWall(leftEdge, true);
  addStripWall(rightEdge, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function evalSaddleBlanketHalfTheta(u: number): number {
  const cornerRound = Math.pow(Math.sin(Math.PI * THREE.MathUtils.clamp(u, 0, 1)), 0.16);
  // Gently longer saddlecloth drop toward rear skirt
  return (0.405 + 0.035 * (1 - u)) * Math.PI * cornerRound;
}

function createReindeerSaddlePadGeometry(): THREE.BufferGeometry {
  return buildThickenedSurfaceShell(24, 24, (u, v) => {
    const z = THREE.MathUtils.lerp(-0.355, 0.275, u);
    const thetaMax = evalSaddleBlanketHalfTheta(u);
    const theta = v * thetaMax;
    // Subtle diamond quilted velvet loft across the pad
    const quilt = 0.0028 * Math.cos(u * Math.PI * 10) * Math.cos(v * Math.PI * 8);
    return {
      z,
      theta,
      innerOffset: 0.004,
      outerOffset: 0.02 + quilt * (1 - 0.5 * v * v),
    };
  });
}

function createReindeerSaddleShellGeometry(): THREE.BufferGeometry {
  return buildThickenedSurfaceShell(26, 26, (u, v) => {
    const z = THREE.MathUtils.lerp(-0.245, 0.21, u);
    const absV = Math.abs(v);
    // Tapered rounded ends over cantle/pommel; broader contoured equestrian flaps along the sides
    const flapSilhouette =
      0.24 +
      0.165 * Math.pow(Math.sin(Math.PI * THREE.MathUtils.clamp((u - 0.04) / 0.92, 0.02, 0.98)), 0.35);
    const theta = v * flapSilhouette * Math.PI;

    // Dorsal tree profile: upright swept cantle (u ~ 0.06) -> deep waist seat (u ~ 0.48) -> raised pommel arch (u ~ 0.94)
    const seatCenterMask = Math.exp(-Math.pow(absV / 0.46, 2.2));
    const cantleRise = 0.098 * Math.exp(-Math.pow((u - 0.05) / 0.17, 2));
    const pommelRise = 0.058 * Math.exp(-Math.pow((u - 0.94) / 0.16, 2));
    const seatHollow = 0.036;
    const flapPad = 0.015 * Math.exp(-Math.pow((absV - 0.62) / 0.24, 2)) * Math.sin(Math.PI * u);

    const outerOffset = 0.023 + seatCenterMask * (seatHollow + cantleRise + pommelRise) + flapPad;
    const innerOffset = 0.014;
    return { z, theta, innerOffset, outerOffset };
  });
}

function createReindeerSaddleSeatGeometry(): THREE.BufferGeometry {
  return buildThickenedSurfaceShell(18, 16, (u, v) => {
    const z = THREE.MathUtils.lerp(-0.185, 0.155, u);
    // Narrower ergonomic twist in front, cradling wider cushion toward the cantle
    const widthCurve = THREE.MathUtils.lerp(0.185, 0.125, u) * Math.pow(Math.sin(Math.PI * u), 0.22);
    const theta = v * widthCurve * Math.PI;

    const cushionCrown = Math.cos(v * Math.PI * 0.5) * Math.sin(Math.PI * u);
    const cantleCrest = 0.052 * Math.exp(-Math.pow((u - 0.06) / 0.2, 2));
    const pommelSlope = 0.03 * Math.exp(-Math.pow((u - 0.92) / 0.18, 2));
    const quiltRibs = 0.003 * Math.cos(u * Math.PI * 6);

    const outerOffset = 0.056 + cushionCrown * 0.024 + cantleCrest + pommelSlope + quiltRibs;
    const innerOffset = 0.032;
    return { z, theta, innerOffset, outerOffset };
  });
}

export interface ReindeerOptions {
  isRudolph?: boolean;
  antlerVariant?: 'majestic' | 'graceful' | 'spry';
  harnessColor?: 'crimson' | 'emerald' | 'gold';
  coatTone?: 'chestnut' | 'caribou' | 'tawny';
  hasSaddleBlanket?: boolean;
}

export function createReindeer(
  mats: SharedSceneMaterials,
  options: ReindeerOptions = {}
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  neckGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  legs: {
    fl: ReindeerLegRig;
    fr: ReindeerLegRig;
    bl: ReindeerLegRig;
    br: ReindeerLegRig;
  };
} {
  const {
    isRudolph = false,
    antlerVariant = 'majestic',
    harnessColor = 'crimson',
    coatTone = 'chestnut',
    hasSaddleBlanket = true,
  } = options;

  const group = new THREE.Group();
  group.name = isRudolph ? 'Rena_Rodolfo' : 'Rena_Natalina';

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Distinct coat & velvet materials based on reindeer role & personality
  const coatColorHex =
    coatTone === 'caribou' ? 0x543728 : coatTone === 'tawny' ? 0x764b32 : 0x643f29;
  const coatMat = mats.reindeerBrown.clone();
  coatMat.color.setHex(coatColorHex);

  const darkMuzzleMat = mats.reindeerBrown.clone();
  darkMuzzleMat.color.setHex(0x322016);
  darkMuzzleMat.roughness = 0.58;

  const harnessMat =
    harnessColor === 'emerald'
      ? mats.elfGreen
      : harnessColor === 'gold'
        ? mats.goldStar
        : mats.festiveRed;

  const blanketColorHex =
    harnessColor === 'emerald' ? 0x145a32 : harnessColor === 'gold' ? 0x854d0e : 0x9f1239;
  const blanketMat = new THREE.MeshStandardMaterial({
    color: blanketColorHex,
    roughness: 0.44,
    metalness: 0.06,
  });

  const saddleLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x2e1912,
    roughness: 0.32,
    metalness: 0.08,
  });

  const saddleSeatMat = new THREE.MeshStandardMaterial({
    color: 0x7a3b1c,
    roughness: 0.56,
    metalness: 0.04,
  });

  // 1. Sculpted Anatomical Caribou Torso (proud withers, gentle saddle sway, muscular croup, deep brisket & tucked flank)
  const body = new THREE.Mesh(createSculptedReindeerTorsoGeometry(), coatMat);
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.heroShadow = true;
  bodyGroup.add(body);

  // Flush cream underbelly coat hugging the keeled sternum and tucked flank
  const belly = new THREE.Mesh(createReindeerUnderbellyGeometry(), mats.reindeerCream);
  belly.receiveShadow = true;
  bodyGroup.add(belly);

  // Multi-lobed lush winter chest ruff / bib cascading down the brisket
  const ruffProfile = [
    new THREE.Vector2(0.0, -0.31),
    new THREE.Vector2(0.115, -0.25),
    new THREE.Vector2(0.22, -0.08),
    new THREE.Vector2(0.245, 0.12),
    new THREE.Vector2(0.18, 0.27),
    new THREE.Vector2(0.0, 0.31),
  ];
  const chestRuff = new THREE.Mesh(new THREE.LatheGeometry(ruffProfile, 36), mats.reindeerCream);
  chestRuff.scale.set(0.88, 0.98, 0.72);
  chestRuff.position.set(0, 1.03, 0.48);
  chestRuff.rotation.x = 0.24;
  chestRuff.castShadow = true;
  bodyGroup.add(chestRuff);

  // Extra soft fleece side tufts blending the chest ruff into the shoulder flanks
  for (const side of [-1, 1]) {
    const ruffFlank = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), mats.reindeerCream);
    ruffFlank.scale.set(0.55, 1.08, 0.78);
    ruffFlank.position.set(side * 0.145, 0.97, 0.43);
    bodyGroup.add(ruffFlank);
  }

  // 2. Sculpted Hoof & Leg Geometry (anatomical joints grounded at local y = 0)
  const hoofProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.064, 0.048),
    new THREE.Vector2(0.049, 0.1),
    new THREE.Vector2(0.0, 0.1),
  ];
  const hoofGeo = new THREE.LatheGeometry(hoofProfile, 24);
  const kneeCapGeo = new THREE.SphereGeometry(0.054, 16, 12);
  const hockCapGeo = new THREE.SphereGeometry(0.064, 16, 12);
  const dewclawGeo = new THREE.ConeGeometry(0.018, 0.045, 10);
  dewclawGeo.rotateX(Math.PI / 2);

  // Articulated Front Legs (shoulder pivot -> upper leg -> knee pivot -> cannon -> fetlock sock -> cleft hoof)
  const buildFrontLeg = (side: -1 | 1): ReindeerLegRig => {
    const x = side * 0.185;
    const upper = new THREE.Group();
    upper.position.set(x, 1.02, 0.39);
    bodyGroup.add(upper);

    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.02),
      new THREE.Vector3(-side * 0.007, -0.3, -0.06),
      new THREE.Vector3(-side * 0.011, -0.58, 0.0),
    ]);
    const upperMesh = new THREE.Mesh(
      createTaperedCurveGeometry(upperCurve, 18, 20, (t) =>
        THREE.MathUtils.lerp(0.135, 0.052, Math.pow(t, 0.85))
      ),
      coatMat
    );
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    upper.add(upperMesh);

    const lower = new THREE.Group();
    lower.position.set(-side * 0.011, -0.58, 0.0);
    upper.add(lower);

    const kneeCap = new THREE.Mesh(kneeCapGeo, coatMat);
    lower.add(kneeCap);

    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, 0),
      new THREE.Vector3(0, -0.29, 0.01),
      new THREE.Vector3(0, -0.36, 0.03),
    ]);
    const lowerMesh = new THREE.Mesh(
      createTaperedCurveGeometry(lowerCurve, 16, 18, (t) =>
        THREE.MathUtils.lerp(0.05, 0.045, t) + Math.sin(t * Math.PI) * 0.008
      ),
      coatMat
    );
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    lower.add(lowerMesh);

    // Soft white fur coronet sock above hoof
    const sock = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.016, 12, 20), mats.reindeerCream);
    sock.rotation.x = Math.PI / 2;
    sock.position.set(0, -0.37, 0.035);
    lower.add(sock);

    // Cleft dark caribou hoof
    const hoof = new THREE.Mesh(hoofGeo, mats.darkCoal);
    hoof.scale.set(0.94, 1.0, 1.25);
    hoof.position.set(0, -0.44, 0.045);
    hoof.castShadow = true;
    lower.add(hoof);

    // Cleft divider groove in front of hoof
    const cleftGroove = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.035), coatMat);
    cleftGroove.position.set(0, -0.41, 0.115);
    lower.add(cleftGroove);

    // Small rear dewclaw
    const dewclaw = new THREE.Mesh(dewclawGeo, mats.darkCoal);
    dewclaw.position.set(0, -0.36, -0.02);
    dewclaw.rotation.x = -0.55;
    lower.add(dewclaw);

    return { upper, lower };
  };

  // Articulated Hind Legs (hip pivot -> thigh -> hock pivot -> cannon -> fetlock sock -> cleft hoof)
  const buildHindLeg = (side: -1 | 1): ReindeerLegRig => {
    const x = side * 0.19;
    const upper = new THREE.Group();
    upper.position.set(x, 1.04, -0.38);
    bodyGroup.add(upper);

    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.02),
      new THREE.Vector3(-side * 0.004, -0.3, 0.08),
      new THREE.Vector3(-side * 0.01, -0.56, -0.12),
    ]);
    const upperMesh = new THREE.Mesh(
      createTaperedCurveGeometry(upperCurve, 20, 20, (t) =>
        THREE.MathUtils.lerp(0.162, 0.064, Math.pow(t, 0.85))
      ),
      coatMat
    );
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    upper.add(upperMesh);

    const lower = new THREE.Group();
    lower.position.set(-side * 0.01, -0.56, -0.12);
    upper.add(lower);

    const hockCap = new THREE.Mesh(hockCapGeo, coatMat);
    lower.add(hockCap);

    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, 0),
      new THREE.Vector3(0, -0.33, 0.11),
      new THREE.Vector3(0, -0.4, 0.13),
    ]);
    const lowerMesh = new THREE.Mesh(
      createTaperedCurveGeometry(lowerCurve, 16, 18, (t) =>
        THREE.MathUtils.lerp(0.062, 0.045, t) + Math.sin(t * Math.PI) * 0.008
      ),
      coatMat
    );
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    lower.add(lowerMesh);

    // Soft white fur coronet sock above hoof
    const sock = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.016, 12, 20), mats.reindeerCream);
    sock.rotation.x = Math.PI / 2;
    sock.position.set(0, -0.41, 0.135);
    lower.add(sock);

    // Cleft dark caribou hoof
    const hoof = new THREE.Mesh(hoofGeo, mats.darkCoal);
    hoof.scale.set(0.94, 1.0, 1.25);
    hoof.position.set(0, -0.48, 0.145);
    hoof.castShadow = true;
    lower.add(hoof);

    const cleftGroove = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.035), coatMat);
    cleftGroove.position.set(0, -0.45, 0.215);
    lower.add(cleftGroove);

    const dewclaw = new THREE.Mesh(dewclawGeo, mats.darkCoal);
    dewclaw.position.set(0, -0.4, 0.075);
    dewclaw.rotation.x = -0.55;
    lower.add(dewclaw);

    return { upper, lower };
  };

  const legs = {
    fl: buildFrontLeg(-1),
    fr: buildFrontLeg(1),
    bl: buildHindLeg(-1),
    br: buildHindLeg(1),
  };

  // 3. Conformal Quilted Velvet Saddle Pad (Barda) & Sculpted 3D Leather Riding Saddle (Sela)
  if (hasSaddleBlanket) {
    const blanketParts: THREE.BufferGeometry[] = [createReindeerSaddlePadGeometry()];
    const leatherParts: THREE.BufferGeometry[] = [createReindeerSaddleShellGeometry()];
    const brassParts: THREE.BufferGeometry[] = [];
    const fleeceParts: THREE.BufferGeometry[] = [];

    // Gold brocade piping loop tracing the exact outer perimeter of the saddle blanket
    const padBorderPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const z = THREE.MathUtils.lerp(-0.355, 0.275, u);
      const tMax = evalSaddleBlanketHalfTheta(u);
      padBorderPts.push(evalReindeerTorsoSurface(z, tMax, 0.022).pos);
    }
    for (let k = 1; k <= 10; k++) {
      const v = 1 - (2 * k) / 10;
      const tMax = evalSaddleBlanketHalfTheta(1);
      padBorderPts.push(evalReindeerTorsoSurface(0.275, v * tMax, 0.022).pos);
    }
    for (let k = 1; k <= 10; k++) {
      const u = 1 - k / 10;
      const z = THREE.MathUtils.lerp(-0.355, 0.275, u);
      const tMax = evalSaddleBlanketHalfTheta(u);
      padBorderPts.push(evalReindeerTorsoSurface(z, -tMax, 0.022).pos);
    }
    for (let k = 1; k < 10; k++) {
      const v = -1 + (2 * k) / 10;
      const tMax = evalSaddleBlanketHalfTheta(0);
      padBorderPts.push(evalReindeerTorsoSurface(-0.355, v * tMax, 0.022).pos);
    }
    brassParts.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(padBorderPts, true), 68, 0.011, 8, true)
    );

    // Cream shearling fleece trim rolls hugging the front withers & rear cantle pad edges
    const frontFleecePts: THREE.Vector3[] = [];
    const rearFleecePts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const v = -1 + (2 * k) / 10;
      frontFleecePts.push(evalReindeerTorsoSurface(0.245, v * 0.24 * Math.PI, 0.032).pos);
      rearFleecePts.push(evalReindeerTorsoSurface(-0.315, v * 0.23 * Math.PI, 0.03).pos);
    }
    fleeceParts.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frontFleecePts), 16, 0.023, 10, false),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rearFleecePts), 16, 0.021, 10, false)
    );

    // Sculpted quilted cognac suede seat inlay
    const seatMesh = new THREE.Mesh(createReindeerSaddleSeatGeometry(), saddleSeatMat);
    seatMesh.castShadow = true;
    seatMesh.receiveShadow = true;
    bodyGroup.add(seatMesh);

    // Brass pommel arch & swept cantle crest trim plates
    const pommelArchPts: THREE.Vector3[] = [];
    const cantleArchPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const v = -1 + (2 * k) / 10;
      const archFactor = Math.cos(v * Math.PI * 0.5);
      pommelArchPts.push(
        evalReindeerTorsoSurface(0.185, v * 0.22 * Math.PI, 0.035 + 0.082 * archFactor).pos
      );
      cantleArchPts.push(
        evalReindeerTorsoSurface(-0.228, v * 0.24 * Math.PI, 0.038 + 0.118 * archFactor).pos
      );
    }
    brassParts.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pommelArchPts), 18, 0.011, 8, false),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cantleArchPts), 18, 0.012, 8, false)
    );

    // Side saddle details: knee rolls, brass flap medallions, stirrup leathers, brass stirrups & tie straps
    for (const side of [-1, 1]) {
      // Blanket corner star rivets seated flush on pad surface
      for (const bz of [0.205, -0.295]) {
        const uPad = (bz - -0.355) / (0.275 - -0.355);
        const cornerSurf = evalReindeerTorsoSurface(
          bz,
          side * evalSaddleBlanketHalfTheta(uPad) * 0.84,
          0.025
        );
        const rivet = new THREE.OctahedronGeometry(0.021, 0);
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          cornerSurf.normal
        );
        rivet.applyQuaternion(q);
        rivet.translate(cornerSurf.pos.x, cornerSurf.pos.y, cornerSurf.pos.z);
        brassParts.push(rivet);
      }

      // Padded leather knee roll (joelheira) curving along the front of each saddle flap
      const kneeRollPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const kz = THREE.MathUtils.lerp(0.165, 0.085, t);
        const kTheta = side * THREE.MathUtils.lerp(0.175, 0.345, t) * Math.PI;
        kneeRollPts.push(evalReindeerTorsoSurface(kz, kTheta, 0.044).pos);
      }
      leatherParts.push(
        createTaperedCurveGeometry(
          new THREE.CatmullRomCurve3(kneeRollPts),
          14,
          12,
          (t) => 0.016 + Math.sin(t * Math.PI) * 0.014
        )
      );

      // Embossed brass crest medallion on lower saddle flap
      const flapSurf = evalReindeerTorsoSurface(0.02, side * 0.315 * Math.PI, 0.042);
      const badgeGeo = new THREE.CylinderGeometry(0.026, 0.029, 0.01, 16);
      badgeGeo.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), flapSurf.normal)
      );
      badgeGeo.translate(flapSurf.pos.x, flapSurf.pos.y, flapSurf.pos.z);
      brassParts.push(badgeGeo);

      // Brass pommel D-ring + leather tie strap linking forward to breastcollar
      const pommelD = evalReindeerTorsoSurface(0.195, side * 0.145 * Math.PI, 0.056);
      const dRing = new THREE.TorusGeometry(0.017, 0.005, 8, 14);
      dRing.rotateY(Math.PI / 2);
      dRing.translate(pommelD.pos.x, pommelD.pos.y, pommelD.pos.z);
      brassParts.push(dRing);

      const tieCurve = new THREE.CatmullRomCurve3([
        pommelD.pos.clone(),
        new THREE.Vector3(side * 0.195, 1.4, 0.31),
        new THREE.Vector3(side * 0.228, 1.29, 0.42),
      ]);
      leatherParts.push(new THREE.TubeGeometry(tieCurve, 12, 0.01, 8, false));

      // Hanging stirrup leather (loro) & cast-brass equestrian stirrup (estribo)
      const stirrupTop = evalReindeerTorsoSurface(0.045, side * 0.25 * Math.PI, 0.043).pos;
      const stirrupMid = evalReindeerTorsoSurface(0.03, side * 0.38 * Math.PI, 0.046).pos;
      const stirrupHang = new THREE.Vector3(
        stirrupMid.x + side * 0.028,
        stirrupMid.y - 0.18,
        0.01
      );
      const stirrupLeatherCurve = new THREE.CatmullRomCurve3([stirrupTop, stirrupMid, stirrupHang]);
      const stirrupStrap = new THREE.TubeGeometry(stirrupLeatherCurve, 14, 0.011, 8, false);
      leatherParts.push(stirrupStrap);

      // Stirrup buckle near top of strap
      const buckleSurf = evalReindeerTorsoSurface(0.04, side * 0.275 * Math.PI, 0.049);
      const sBuckle = new THREE.BoxGeometry(0.012, 0.028, 0.024);
      sBuckle.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), buckleSurf.normal)
      );
      sBuckle.translate(buckleSurf.pos.x, buckleSurf.pos.y, buckleSurf.pos.z);
      brassParts.push(sBuckle);

      // Arched brass stirrup iron & tread bar suspended cleanly below stirrupHang
      const ironCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(stirrupHang.x, stirrupHang.y, stirrupHang.z - 0.045),
        new THREE.Vector3(stirrupHang.x, stirrupHang.y + 0.022, stirrupHang.z),
        new THREE.Vector3(stirrupHang.x, stirrupHang.y, stirrupHang.z + 0.045),
        new THREE.Vector3(stirrupHang.x, stirrupHang.y - 0.068, stirrupHang.z + 0.042),
        new THREE.Vector3(stirrupHang.x, stirrupHang.y - 0.068, stirrupHang.z - 0.042),
      ], true);
      brassParts.push(new THREE.TubeGeometry(ironCurve, 22, 0.0085, 8, true));

      const tread = new THREE.BoxGeometry(0.026, 0.012, 0.088);
      tread.translate(stirrupHang.x, stirrupHang.y - 0.068, stirrupHang.z);
      leatherParts.push(tread);

      // Twin leather girth buckles on lower ribs
      const girthBuckleSurf = evalReindeerTorsoSurface(0.055, side * 0.48 * Math.PI, 0.024);
      const gBuckle = new THREE.BoxGeometry(0.014, 0.036, 0.036);
      gBuckle.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), girthBuckleSurf.normal)
      );
      gBuckle.translate(girthBuckleSurf.pos.x, girthBuckleSurf.pos.y, girthBuckleSurf.pos.z);
      brassParts.push(gBuckle);
    }

    // Contoured leather belly girth strap hugging the sternum smoothly at z = +0.055
    const girthPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 20; k++) {
      const th = THREE.MathUtils.lerp(0.32 * Math.PI, 1.68 * Math.PI, k / 20);
      girthPts.push(evalReindeerTorsoSurface(0.055, th, 0.014).pos);
    }
    leatherParts.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(girthPts, false), 26, 0.016, 8, false)
    );

    // Rolled cozy winter bedroll strapped cleanly behind the cantle
    const rollCenter = evalReindeerTorsoSurface(-0.295, 0, 0.068).pos;
    const rollFleece = new THREE.CylinderGeometry(0.044, 0.044, 0.28, 16);
    rollFleece.rotateZ(Math.PI / 2);
    rollFleece.translate(rollCenter.x, rollCenter.y, rollCenter.z);
    fleeceParts.push(rollFleece);

    const rollWrap = new THREE.CylinderGeometry(0.048, 0.048, 0.21, 16);
    rollWrap.rotateZ(Math.PI / 2);
    rollWrap.translate(rollCenter.x, rollCenter.y, rollCenter.z);
    blanketParts.push(rollWrap);

    for (const side of [-1, 1]) {
      const strapRing = new THREE.TorusGeometry(0.051, 0.0085, 8, 18);
      strapRing.rotateY(Math.PI / 2);
      strapRing.translate(side * 0.072, rollCenter.y, rollCenter.z);
      leatherParts.push(strapRing);

      const strapBuckle = new THREE.BoxGeometry(0.016, 0.02, 0.02);
      strapBuckle.translate(side * 0.072, rollCenter.y + 0.048, rollCenter.z - 0.022);
      brassParts.push(strapBuckle);
    }

    // Leather crupper (rabicho) running cleanly from rear saddle D-ring back to tail base
    const crupperPts: THREE.Vector3[] = [
      evalReindeerTorsoSurface(-0.24, 0, 0.042).pos,
      evalReindeerTorsoSurface(-0.38, 0, 0.02).pos,
      evalReindeerTorsoSurface(-0.5, 0, 0.015).pos,
      new THREE.Vector3(0, 1.24, -0.605),
    ];
    leatherParts.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crupperPts), 14, 0.011, 8, false)
    );

    // Emit merged, low-draw-call saddle assemblies
    const blanketMesh = new THREE.Mesh(toMergedNonIndexed(blanketParts), blanketMat);
    blanketMesh.castShadow = true;
    blanketMesh.receiveShadow = true;
    bodyGroup.add(blanketMesh);

    const saddleLeatherMesh = new THREE.Mesh(toMergedNonIndexed(leatherParts), saddleLeatherMat);
    saddleLeatherMesh.castShadow = true;
    saddleLeatherMesh.receiveShadow = true;
    bodyGroup.add(saddleLeatherMesh);

    const saddleBrassMesh = new THREE.Mesh(toMergedNonIndexed(brassParts), mats.brass);
    saddleBrassMesh.castShadow = true;
    bodyGroup.add(saddleBrassMesh);

    const saddleFleeceMesh = new THREE.Mesh(toMergedNonIndexed(fleeceParts), mats.reindeerCream);
    saddleFleeceMesh.castShadow = true;
    bodyGroup.add(saddleFleeceMesh);
  }

  // 4. Snug Contoured Leather Breastcollar (Peitoral de Arreio) & Hanging Brass Sleigh Bells
  // Contoured curve passing neatly over the withers ahead of the saddle and across the chest ruff
  const collarCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 1.495, 0.325),
      new THREE.Vector3(0.24, 1.24, 0.45),
      new THREE.Vector3(0.195, 0.99, 0.59),
      new THREE.Vector3(0, 0.915, 0.655),
      new THREE.Vector3(-0.195, 0.99, 0.59),
      new THREE.Vector3(-0.24, 1.24, 0.45),
    ],
    true
  );
  const collar = new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 48, 0.04, 16, true), harnessMat);
  collar.castShadow = true;
  bodyGroup.add(collar);

  // Center chest ornate brass rosette & holly spray where breast straps join
  const rosetteCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.03, 24), mats.brass);
  rosetteCenter.rotation.x = Math.PI / 2;
  rosetteCenter.position.set(0, 0.915, 0.68);
  bodyGroup.add(rosetteCenter);

  const rosetteStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.goldStar);
  rosetteStar.position.set(0, 0.915, 0.7);
  bodyGroup.add(rosetteStar);

  // Center festive holly leaves & red berries
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mats.pineGreen);
    leaf.scale.set(0.65, 1.25, 0.35);
    leaf.position.set(side * 0.045, 0.955, 0.685);
    leaf.rotation.z = side * 0.65;
    bodyGroup.add(leaf);
  }
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), mats.festiveRed);
  berry.position.set(0, 0.95, 0.705);
  bodyGroup.add(berry);

  // Five Artisan Brass Sleigh Bells (Guizos de Trenó) suspended cleanly with eyelets & sound slits
  const bellSpecs: Array<[number, number, number, number]> = [
    [-0.18, 0.965, 0.625, -0.35],
    [-0.08, 0.885, 0.665, -0.15],
    [0.0, 0.835, 0.68, 0.0],
    [0.08, 0.885, 0.665, 0.15],
    [0.18, 0.965, 0.625, 0.35],
  ];

  const bellSphereGeo = new THREE.SphereGeometry(0.052, 20, 16);
  const bellEyeletGeo = new THREE.TorusGeometry(0.016, 0.006, 8, 16);
  const bellBandGeo = new THREE.TorusGeometry(0.052, 0.007, 8, 20);

  for (const [bx, by, bz, rotZ] of bellSpecs) {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(bx, by, bz);
    bellGroup.rotation.z = rotZ;
    bodyGroup.add(bellGroup);

    // Leather mounting tab + brass rivet
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.045, 0.016), harnessMat);
    tab.position.set(0, 0.042, 0);
    bellGroup.add(tab);

    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), mats.brass);
    rivet.position.set(0, 0.046, 0.01);
    bellGroup.add(rivet);

    // Top suspension eyelet
    const eyelet = new THREE.Mesh(bellEyeletGeo, mats.brass);
    eyelet.position.set(0, 0.026, 0);
    bellGroup.add(eyelet);

    // Spherical brass bell body
    const bellBody = new THREE.Mesh(bellSphereGeo, mats.brass);
    bellBody.castShadow = true;
    bellGroup.add(bellBody);

    // Equatorial embossed seam ring
    const bellBand = new THREE.Mesh(bellBandGeo, mats.brass);
    bellGroup.add(bellBand);

    // Sound slit opening on lower half of bell
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.042), mats.darkCoal);
    slit.position.set(0, -0.028, 0);
    bellGroup.add(slit);
  }


  // 5. Graceful S-Curved Tapered Neck with soft ventral throat ruff
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 1.14, 0.42);
  bodyGroup.add(neckGroup);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.34, 0.11),
    new THREE.Vector3(0, 0.64, 0.22),
    new THREE.Vector3(0, 0.78, 0.25),
  ]);
  const neckGeo = createTaperedCurveGeometry(neckCurve, 32, 32, (t) =>
    THREE.MathUtils.lerp(0.25, 0.142, Math.pow(t, 0.85))
  );
  const neck = new THREE.Mesh(neckGeo, coatMat);
  neck.scale.set(0.86, 1.0, 1.04);
  neck.castShadow = true;
  neck.userData.heroShadow = true;
  neckGroup.add(neck);

  // Ventral throat ruff contouring the underside of the neck
  const throatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 0.14),
    new THREE.Vector3(0, 0.34, 0.26),
    new THREE.Vector3(0, 0.62, 0.35),
  ]);
  const throatRuff = new THREE.Mesh(
    createTaperedCurveGeometry(throatCurve, 16, 16, (t) => THREE.MathUtils.lerp(0.12, 0.045, t)),
    mats.reindeerCream
  );
  throatRuff.scale.set(0.72, 1.0, 0.9);
  neckGroup.add(throatRuff);

  // Soft Perky Tail with Fluffy White Underside
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.25, -0.62);
  tailGroup.rotation.x = -0.88;
  bodyGroup.add(tailGroup);

  const tailProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.078, 0.18),
    new THREE.Vector2(0.0, 0.25),
  ];
  const tailWhite = new THREE.Mesh(new THREE.LatheGeometry(tailProfile, 24), mats.reindeerCream);
  tailWhite.scale.set(0.86, 1.0, 1.1);
  tailGroup.add(tailWhite);

  const tailTop = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), coatMat);
  tailTop.scale.set(0.75, 1.1, 0.42);
  tailTop.position.set(0, 0.12, 0.04);
  tailGroup.add(tailTop);

  // 6. Expressive Sculpted Noble Head Group (pivoted at top of neck)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.26);
  neckGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 36, 28), coatMat);
  cranium.scale.set(0.88, 0.94, 1.12);
  cranium.position.set(0, 0.02, 0.03);
  cranium.castShadow = true;
  cranium.userData.heroShadow = true;
  headGroup.add(cranium);

  // Forehead & nasal bridge transition
  const bridge = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 22), coatMat);
  bridge.scale.set(0.76, 0.72, 1.35);
  bridge.position.set(0, 0.01, 0.15);
  bridge.rotation.x = 0.24;
  headGroup.add(bridge);

  // Tapered velvety muzzle (broad at cheeks, delicate at nose tip)
  const muzzleProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.04),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.082, 0.24),
    new THREE.Vector2(0.056, 0.3),
    new THREE.Vector2(0.0, 0.32),
  ];
  const muzzleGeo = new THREE.LatheGeometry(muzzleProfile, 36);
  muzzleGeo.rotateX(Math.PI / 2 + 0.15);
  const muzzle = new THREE.Mesh(muzzleGeo, darkMuzzleMat);
  muzzle.scale.set(0.92, 0.84, 1.0);
  muzzle.position.set(0, -0.02, 0.12);
  muzzle.castShadow = true;
  headGroup.add(muzzle);

  // Distinctive white/cream caribou muzzle halo ring
  const muzzleHalo = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 14, 32), mats.reindeerCream);
  muzzleHalo.scale.set(0.88, 0.78, 1.0);
  muzzleHalo.position.set(0, -0.038, 0.34);
  muzzleHalo.rotation.x = 0.18;
  headGroup.add(muzzleHalo);

  // Soft cream chin / lower jaw
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 22, 18), mats.reindeerCream);
  chin.scale.set(0.82, 0.64, 1.42);
  chin.position.set(0, -0.095, 0.28);
  headGroup.add(chin);

  // Nose: Luminous Glowing Ruby Nose (if Rudolph) or Natural Dark Velvet Nose
  if (isRudolph) {
    const rudolphMat = new THREE.MeshStandardMaterial({
      color: 0xff1e32,
      emissive: 0xff1828,
      emissiveIntensity: 2.0,
      roughness: 0.18,
      metalness: 0.06,
    });
    const redNose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), rudolphMat);
    redNose.scale.set(1.06, 0.92, 0.96);
    redNose.position.set(0, -0.055, 0.44);
    headGroup.add(redNose);

    // Forehead golden holiday star crest
    const browStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), mats.goldStar);
    browStar.position.set(0, 0.11, 0.17);
    headGroup.add(browStar);
  } else {
    // Handsome natural dark velvet nose tip with delicate nostrils
    const darkNose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), mats.darkCoal);
    darkNose.scale.set(1.02, 0.88, 0.94);
    darkNose.position.set(0, -0.055, 0.435);
    headGroup.add(darkNose);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), coatMat);
      nostril.position.set(side * 0.032, -0.058, 0.462);
      headGroup.add(nostril);
    }
  }

  // 7. Fitted Artisan Leather Headstall Bridle (Browband, Noseband, Cheekstraps & Brass Bit Rings)
  const noseBand = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.015, 14, 36), harnessMat);
  noseBand.scale.set(0.92, 0.88, 1.0);
  noseBand.position.set(0, -0.042, 0.27);
  noseBand.rotation.x = 0.16;
  headGroup.add(noseBand);

  // Crown strap passing right behind the antler burrs
  const crownStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.165, 0.09, 0.02),
    new THREE.Vector3(-0.11, 0.19, -0.06),
    new THREE.Vector3(0, 0.215, -0.07),
    new THREE.Vector3(0.11, 0.19, -0.06),
    new THREE.Vector3(0.165, 0.09, 0.02),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(crownStrapCurve, 24, 0.014, 10, false), harnessMat));

  // Browband across the forehead
  const browbandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.08, 0.08),
    new THREE.Vector3(0, 0.095, 0.165),
    new THREE.Vector3(0.15, 0.08, 0.08),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browbandCurve, 18, 0.014, 10, false), harnessMat));

  const browbandStud = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), mats.brass);
  browbandStud.position.set(0, 0.098, 0.17);
  let leftEar!: THREE.Group;
  let rightEar!: THREE.Group;

  // Cheek straps & brass bit rings
  for (const side of [-1, 1]) {
    const cheekStrapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.095, -0.04, 0.265),
      new THREE.Vector3(side * 0.145, 0.02, 0.15),
      new THREE.Vector3(side * 0.165, 0.09, 0.02),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cheekStrapCurve, 16, 0.013, 10, false), harnessMat));

    const bitRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 10, 20), mats.brass);
    bitRing.rotation.y = Math.PI / 2;
    bitRing.position.set(side * 0.102, -0.045, 0.265);
    headGroup.add(bitRing);

    // Large, expressive dark doe-eyes with dual catchlights & soft brow crest
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 20, 16), mats.darkCoal);
    eye.position.set(side * 0.134, 0.058, 0.175);
    headGroup.add(eye);

    const catchlight1 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), mats.furWhite);
    catchlight1.position.set(side * 0.146, 0.072, 0.203);
    headGroup.add(catchlight1);

    const catchlight2 = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), mats.furWhite);
    catchlight2.position.set(side * 0.14, 0.048, 0.205);
    headGroup.add(catchlight2);

    const browArch = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.046, 8, 12), coatMat);
    browArch.rotation.z = Math.PI / 2 - side * 0.22;
    browArch.position.set(side * 0.13, 0.102, 0.17);
    headGroup.add(browArch);

    // Sculpted cupped leaf-shaped ears with rich fur exterior & fleece interior
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.175, 0.125, -0.02);
    earGroup.rotation.z = -side * 1.02;
    earGroup.rotation.y = -side * 0.24;
    headGroup.add(earGroup);
    if (side === -1) leftEar = earGroup;
    else rightEar = earGroup;

    const earProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.07, 0.06),
      new THREE.Vector2(0.08, 0.14),
      new THREE.Vector2(0.046, 0.22),
      new THREE.Vector2(0.0, 0.27),
    ];
    const outerEar = new THREE.Mesh(new THREE.LatheGeometry(earProfile, 24), coatMat);
    outerEar.scale.set(0.95, 1.0, 0.45);
    earGroup.add(outerEar);

    const innerEar = new THREE.Mesh(new THREE.LatheGeometry(earProfile, 20), mats.reindeerCream);
    innerEar.scale.set(0.62, 0.78, 0.35);
    innerEar.position.set(0, 0.02, 0.018);
    earGroup.add(innerEar);
  }

  // Delicate festive holly sprig tucked beside the left ear
  const earHollyGroup = new THREE.Group();
  earHollyGroup.position.set(-0.16, 0.16, 0.02);
  earHollyGroup.rotation.set(-0.2, 0.3, -0.4);
  headGroup.add(earHollyGroup);

  for (let k = 0; k < 2; k++) {
    const hLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mats.pineGreen);
    hLeaf.scale.set(0.55, 1.25, 0.25);
    hLeaf.rotation.z = k * 1.3 - 0.65;
    earHollyGroup.add(hLeaf);
  }
  const hBerry = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), mats.festiveRed);
  hBerry.position.set(0, 0, 0.02);
  earHollyGroup.add(hBerry);

  // 8. Majestic Branching Antlers with Organic Curvature & Tines
  for (const side of [-1, 1]) {
    const antlerGroup = new THREE.Group();
    antlerGroup.position.set(side * 0.085, 0.19, -0.01);
    headGroup.add(antlerGroup);

    // Anatomical antler burr ring at skull junction
    const burr = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.014, 12, 24), mats.antlerBone);
    burr.rotation.x = Math.PI / 2;
    antlerGroup.add(burr);

    if (antlerVariant === 'majestic') {
      // Grand sweeping caribou rack (wider lateral spread & lower brow tine for clear mounted visibility)
      const mainBeam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.14, 0.18, -0.1),
        new THREE.Vector3(side * 0.28, 0.39, -0.07),
        new THREE.Vector3(side * 0.30, 0.61, 0.05),
        new THREE.Vector3(side * 0.24, 0.78, 0.18),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(mainBeam, 34, 16, (t) => THREE.MathUtils.lerp(0.038, 0.008, t)),
          mats.antlerBone
        )
      );

      // Signature forward brow tine (swept low over the muzzle without blocking horizon)
      const browTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, 0.08, -0.045),
        new THREE.Vector3(side * 0.095, 0.14, 0.12),
        new THREE.Vector3(side * 0.085, 0.22, 0.25),
        new THREE.Vector3(side * 0.06, 0.29, 0.30),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(browTine, 24, 14, (t) => THREE.MathUtils.lerp(0.026, 0.007, t)),
          mats.antlerBone
        )
      );

      // Bez tine (second forward-angled tine)
      const bezTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.12, 0.20, -0.08),
        new THREE.Vector3(side * 0.20, 0.30, 0.06),
        new THREE.Vector3(side * 0.19, 0.40, 0.15),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(bezTine, 18, 12, (t) => THREE.MathUtils.lerp(0.022, 0.006, t)),
          mats.antlerBone
        )
      );

      // Mid-beam upward fork
      const midTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.21, 0.30, -0.09),
        new THREE.Vector3(side * 0.35, 0.42, 0.04),
        new THREE.Vector3(side * 0.34, 0.57, 0.16),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(midTine, 22, 14, (t) => THREE.MathUtils.lerp(0.024, 0.007, t)),
          mats.antlerBone
        )
      );

      // Upper crown palm tine
      const crownTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.28, 0.49, -0.01),
        new THREE.Vector3(side * 0.40, 0.61, -0.09),
        new THREE.Vector3(side * 0.42, 0.73, -0.05),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(crownTine, 18, 12, (t) => THREE.MathUtils.lerp(0.02, 0.006, t)),
          mats.antlerBone
        )
      );
    } else {
      // Graceful slender curved rack (refined arcs, wider flare & lower profile)
      const mainBeam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.12, 0.17, -0.08),
        new THREE.Vector3(side * 0.23, 0.35, -0.05),
        new THREE.Vector3(side * 0.23, 0.54, 0.06),
        new THREE.Vector3(side * 0.17, 0.67, 0.15),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(mainBeam, 30, 14, (t) => THREE.MathUtils.lerp(0.032, 0.007, t)),
          mats.antlerBone
        )
      );

      // Delicate forward brow tine
      const browTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.055, 0.08, -0.04),
        new THREE.Vector3(side * 0.085, 0.16, 0.12),
        new THREE.Vector3(side * 0.065, 0.25, 0.20),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(browTine, 18, 12, (t) => THREE.MathUtils.lerp(0.022, 0.006, t)),
          mats.antlerBone
        )
      );

      // Elegant upward fork
      const upTine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.19, 0.32, -0.06),
        new THREE.Vector3(side * 0.30, 0.44, 0.02),
        new THREE.Vector3(side * 0.29, 0.56, 0.10),
      ]);
      antlerGroup.add(
        new THREE.Mesh(
          createTaperedCurveGeometry(upTine, 18, 12, (t) => THREE.MathUtils.lerp(0.02, 0.006, t)),
          mats.antlerBone
        )
      );
    }
  }

  return { group, bodyGroup, neckGroup, headGroup, tailGroup, leftEar, rightEar, legs };
}

export function createSnowman(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  // 1. Hand-packed Snow Base with cushioned ground contact (flush at y = 0)
  const baseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.58, 0.14),
    new THREE.Vector2(0.63, 0.38),
    new THREE.Vector2(0.58, 0.64),
    new THREE.Vector2(0.42, 0.86),
    new THREE.Vector2(0.22, 0.96),
    new THREE.Vector2(0.0, 0.98),
  ];
  const b1 = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 48), mats.snow);
  b1.scale.set(1.04, 1.0, 1.02);
  b1.castShadow = true;
  b1.receiveShadow = true;
  b1.userData.heroShadow = true;
  group.add(b1);

  // Middle Plump Belly Snowball
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.43, 44, 34), mats.snow);
  b2.scale.set(1.06, 0.92, 1.02);
  b2.position.y = 1.24;
  b2.castShadow = true;
  b2.receiveShadow = true;
  b2.userData.heroShadow = true;
  group.add(b2);

  // Irregular faceted coal buttons hugging the belly curve
  for (let i = 0; i < 3; i++) {
    const by = 1.1 + i * 0.14;
    const dy = (by - 1.24) / (0.43 * 0.92);
    const bz = Math.sqrt(Math.max(0.05, 1 - dy * dy)) * (0.43 * 1.02) - 0.008;
    const btn = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038, 1), mats.darkCoal);
    btn.scale.set(1.0, 0.92, 0.72);
    btn.rotation.set(i * 0.9, i * 1.3, i * 0.6);
    btn.position.set(0, by, bz);
    group.add(btn);
  }

  // 2. Tapered Branching Twig Arms & Splayed Twig Fingers
  for (const side of [-1, 1]) {
    const mainTwig = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.38, 1.34, 0.02),
      new THREE.Vector3(side * 0.56, 1.41, 0.07),
      new THREE.Vector3(side * 0.74, 1.56, 0.12),
      new THREE.Vector3(side * 0.9, 1.72, 0.15),
    ]);
    const arm = new THREE.Mesh(
      createTaperedCurveGeometry(mainTwig, 26, 14, (t) => THREE.MathUtils.lerp(0.04, 0.012, t)),
      mats.bark
    );
    arm.castShadow = true;
    group.add(arm);

    const fingerSpecs: Array<[number, number, number]> = [
      [side * 0.82, 1.78, 0.1],
      [side * 0.96, 1.8, 0.18],
      [side * 0.97, 1.66, 0.21],
    ];
    for (const [fx, fy, fz] of fingerSpecs) {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.81, 1.63, 0.13),
        new THREE.Vector3(fx, fy, fz),
      ]);
      const finger = new THREE.Mesh(
        createTaperedCurveGeometry(fCurve, 10, 10, (t) => THREE.MathUtils.lerp(0.015, 0.005, t)),
        mats.bark
      );
      finger.castShadow = true;
      group.add(finger);
    }
  }

  // 3. Cozy Double-Wrapped Scarf with Knot & Two Tapered Fringe Tails
  const scarfWrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.058, 22, 48), mats.festiveRed);
  scarfWrap1.rotation.x = Math.PI / 2 + 0.06;
  scarfWrap1.position.y = 1.6;
  scarfWrap1.castShadow = true;
  group.add(scarfWrap1);

  const scarfWrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.048, 20, 48), mats.festiveRed);
  scarfWrap2.rotation.x = Math.PI / 2 - 0.07;
  scarfWrap2.position.y = 1.54;
  group.add(scarfWrap2);

  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 22, 18), mats.festiveRed);
  scarfKnot.scale.set(1.15, 0.95, 0.9);
  scarfKnot.position.set(0.19, 1.56, 0.27);
  group.add(scarfKnot);

  const tailLongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.2, 0.14),
    new THREE.Vector3(0.12, -0.42, 0.16),
    new THREE.Vector3(0.16, -0.6, 0.1),
  ]);
  const tailLong = new THREE.Mesh(
    createTaperedCurveGeometry(tailLongCurve, 28, 16, (t) => THREE.MathUtils.lerp(0.048, 0.068, t)),
    mats.festiveRed
  );
  tailLong.position.set(0.2, 1.54, 0.27);
  tailLong.scale.set(1.0, 1.0, 0.58);
  tailLong.castShadow = true;
  group.add(tailLong);

  const tailShortCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, -0.17, 0.2),
    new THREE.Vector3(0.06, -0.34, 0.24),
  ]);
  const tailShort = new THREE.Mesh(
    createTaperedCurveGeometry(tailShortCurve, 20, 16, (t) => THREE.MathUtils.lerp(0.044, 0.06, t)),
    mats.festiveRed
  );
  tailShort.position.set(0.16, 1.53, 0.28);
  tailShort.scale.set(1.0, 1.0, 0.58);
  tailShort.castShadow = true;
  group.add(tailShort);

  // Cream fringe tassels at scarf tail ends
  for (const [tx, ty, tz] of [
    [0.36, 0.92, 0.27 + 0.1 * 0.58],
    [0.22, 1.17, 0.28 + 0.24 * 0.58],
  ]) {
    for (let f = -1; f <= 1; f++) {
      const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.04, 6, 8), mats.reindeerCream);
      fringe.position.set(tx + f * 0.025, ty, tz);
      group.add(fringe);
    }
  }

  // 4. Expressive Snow Head, Ringed Carrot Nose, Sparkle Eyes & Coal Smile
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.84, 0);
  group.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.295, 44, 34), mats.snow);
  head.scale.set(1.04, 0.96, 1.0);
  head.castShadow = true;
  head.userData.heroShadow = true;
  headGroup.add(head);

  // Sculpted ringed organic carrot nose (perky slight upward tilt)
  const carrotProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.054, 0.03),
    new THREE.Vector2(0.046, 0.08),
    new THREE.Vector2(0.05, 0.11),
    new THREE.Vector2(0.038, 0.17),
    new THREE.Vector2(0.026, 0.23),
    new THREE.Vector2(0.014, 0.275),
    new THREE.Vector2(0.0, 0.29),
  ];
  const carrot = new THREE.Mesh(new THREE.LatheGeometry(carrotProfile, 28), mats.carrotOrange);
  carrot.rotation.x = Math.PI / 2 - 0.1;
  carrot.position.set(0, 0.01, 0.265);
  carrot.castShadow = true;
  headGroup.add(carrot);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.DodecahedronGeometry(0.034, 1), mats.darkCoal);
    eye.position.set(side * 0.098, 0.085, 0.258);
    headGroup.add(eye);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.01, 12, 10), mats.furWhite);
    sparkle.position.set(side * 0.106, 0.097, 0.284);
    headGroup.add(sparkle);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), mats.festiveRed);
    cheek.scale.set(1.15, 0.65, 0.35);
    cheek.position.set(side * 0.165, -0.015, 0.228);
    headGroup.add(cheek);
  }

  for (let i = -2; i <= 2; i++) {
    const ang = i * 0.22;
    const px = Math.sin(ang) * 0.145;
    const py = -0.068 - Math.cos(ang) * 0.035;
    const pz = Math.sqrt(Math.max(0.01, 0.292 * 0.292 - px * px - py * py));
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.02, 1), mats.darkCoal);
    pebble.position.set(px, py, pz);
    headGroup.add(pebble);
  }

  // 5. Jauntily Tilted Pinched Top Hat + Red Band + Brass Buckle + Holly Sprig
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.23, -0.01);
  hatGroup.rotation.z = -0.09;
  hatGroup.rotation.x = -0.06;
  headGroup.add(hatGroup);

  const hatProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.39, 0.02),
    new THREE.Vector2(0.4, 0.045),
    new THREE.Vector2(0.245, 0.055),
    new THREE.Vector2(0.225, 0.22),
    new THREE.Vector2(0.245, 0.38),
    new THREE.Vector2(0.27, 0.43),
    new THREE.Vector2(0.0, 0.43),
  ];
  const topHat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 48), mats.darkCoal);
  topHat.castShadow = true;
  hatGroup.add(topHat);

  const hatRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.236, 0.248, 0.072, 48),
    mats.festiveRed
  );
  hatRibbon.position.y = 0.09;
  hatGroup.add(hatRibbon);

  const hatBuckle = new THREE.Mesh(createBeltBuckleGeometry(), mats.brass);
  hatBuckle.scale.setScalar(0.8);
  hatBuckle.position.set(0, 0.09, 0.245);
  hatGroup.add(hatBuckle);

  // Holly leaves + berries tucked on hat brim
  const hatHolly = new THREE.Group();
  hatHolly.position.set(0.23, 0.07, 0.16);
  hatHolly.rotation.y = 0.65;
  hatGroup.add(hatHolly);

  for (const ang of [-0.45, 0.45]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), mats.ribbonGreen);
    leaf.scale.set(0.55, 1.35, 0.22);
    leaf.rotation.z = ang;
    leaf.position.set(Math.sin(ang) * 0.028, 0.024, 0);
    hatHolly.add(leaf);
  }
  for (const [hx, hy, hz] of [
    [-0.015, 0.005, 0.024],
    [0.015, 0.005, 0.024],
    [0, 0.024, 0.028],
  ]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), mats.festiveRed);
    berry.position.set(hx, hy, hz);
    hatHolly.add(berry);
  }

  return group;
}

export interface PineArchetype {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
  fairyLightGeo: THREE.BufferGeometry;
  fairyLightGeos?: THREE.BufferGeometry[];
  baubleGeo: THREE.BufferGeometry;
  baubleGeos: THREE.BufferGeometry[];
  starGeo: THREE.BufferGeometry;
  dispose: () => void;
}

function toMergedNonIndexed(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) return new THREE.BufferGeometry();
  const nonIndexed = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const merged = mergeGeometries(nonIndexed, false);
  parts.forEach((g) => g.dispose());
  nonIndexed.forEach((g) => g.dispose());
  if (!merged) {
    return new THREE.BufferGeometry();
  }
  return merged;
}

function tagColoredLightGeo(
  rawGeo: THREE.BufferGeometry,
  hex: number,
  channel: number
): THREE.BufferGeometry {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (rawGeo.index) rawGeo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const count = g.attributes.position.count;
  const col = new THREE.Color(hex);
  const colors = new Float32Array(count * 3);
  const channels = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
    channels[i] = channel;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('aPiscaChannel', new THREE.BufferAttribute(channels, 1));
  return g;
}

function buildFlutedPineTier(opts: {
  yTop: number;
  yBot: number;
  radius: number;
  lobeCount: number;
  phase: number;
  twist: number;
  radialSegs?: number;
}): {
  foliage: THREE.BufferGeometry;
  snow: THREE.BufferGeometry;
  ridgeTips: THREE.Vector3[];
  lightPts: THREE.Vector3[];
} {
  const { yTop, yBot, radius, lobeCount, phase, twist, radialSegs = 56 } = opts;
  const height = yTop - yBot;

  const evalSurface = (theta: number, v: number, extraR = 0, extraY = 0) => {
    const tAng = theta + v * twist;
    const lobe = Math.sin(tAng * lobeCount + phase);
    const subLobe = Math.cos(tAng * lobeCount * 2 + phase * 1.6);
    const flare = Math.pow(v, 0.82);
    // Deeper feathery conifer branch flutes + graceful drooping-then-upturned bough tips
    const undulate = v * (0.21 * lobe + 0.072 * subLobe);
    const r = Math.max(0.02, radius * flare * (1 + undulate) + extraR);
    const dip = v * v * (0.13 * lobe + 0.055) - Math.pow(v, 3.0) * 0.085;
    const y = yTop - v * height - dip + extraY;
    return {
      x: r * Math.sin(theta),
      y,
      z: r * Math.cos(theta),
      lobe,
      r,
    };
  };

  // 1. Closed-volume Fluted Foliage Tier (outer sculpted boughs + rounded tip + tucked underside)
  const vSteps = [0.0, 0.14, 0.28, 0.44, 0.6, 0.75, 0.88, 0.96, 1.0];
  const fPos: number[] = [];
  const fUv: number[] = [];
  const fIdx: number[] = [];
  const rows = vSteps.length + 2;

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      let pt: { x: number; y: number; z: number };
      if (i < vSteps.length) {
        pt = evalSurface(theta, vSteps[i]);
      } else if (i === vSteps.length) {
        pt = evalSurface(theta, 1.0, -radius * 0.055, -0.042);
      } else {
        const underY = yBot + 0.1;
        const innerR = 0.13;
        pt = { x: innerR * Math.sin(theta), y: underY, z: innerR * Math.cos(theta) };
      }
      fPos.push(pt.x, pt.y, pt.z);
      fUv.push(j / radialSegs, i / (rows - 1));
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      fIdx.push(a, b, d);
      fIdx.push(b, c, d);
    }
  }

  const foliage = new THREE.BufferGeometry();
  foliage.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  foliage.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
  foliage.setIndex(fIdx);
  foliage.computeVertexNormals();

  // 2. Natural Broken Snow Ridges hugging only the upper bough crests (letting rich pine green show!)
  const snowVFracs = [0.0, 0.22, 0.46, 0.72, 0.9, 1.0];
  const sRows = snowVFracs.length + 1;
  const sPos: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];

  for (let i = 0; i < sRows; i++) {
    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const tAng = theta + 0.45 * twist;
      const lobe = Math.sin(tAng * lobeCount + phase);
      const subLobe = Math.cos(tAng * lobeCount * 2 + phase * 1.6);
      const vMax = THREE.MathUtils.clamp(0.42 + 0.22 * lobe + 0.07 * subLobe, 0.14, 0.78);

      let pt: { x: number; y: number; z: number };
      if (i < snowVFracs.length) {
        const frac = snowVFracs[i];
        const v = frac * vMax;
        const pillow = Math.sin(frac * Math.PI) * 0.025 + 0.015;
        pt = evalSurface(theta, v, pillow * 0.6, pillow);
      } else {
        pt = evalSurface(theta, vMax, -0.012, -0.012);
      }
      sPos.push(pt.x, pt.y, pt.z);
      sUv.push(j / radialSegs, i / (sRows - 1));
    }
  }

  for (let i = 0; i < sRows - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      sIdx.push(a, b, d);
      sIdx.push(b, c, d);
    }
  }

  const snow = new THREE.BufferGeometry();
  snow.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  snow.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  snow.setIndex(sIdx);
  snow.computeVertexNormals();

  // 3. Proud outer bough tips (for ornaments) + spiraled mid-outer surface points (for bright fairy lights)
  const ridgeTips: THREE.Vector3[] = [];
  const lightPts: THREE.Vector3[] = [];
  for (let k = 0; k < lobeCount; k++) {
    const theta = (Math.PI / 2 - phase + k * Math.PI * 2) / lobeCount - twist;
    const tip = evalSurface(theta, 0.94, 0.04, 0.015);
    ridgeTips.push(new THREE.Vector3(tip.x, tip.y, tip.z));

    // Stagger fairy lights along a gentle spiral band across the visible outer boughs
    const vLight = 0.54 + ((k % 3) * 0.14 + 0.08);
    const lTheta = theta + (k % 2 === 0 ? 0.11 : -0.11);
    const lPt = evalSurface(lTheta, vLight, 0.042, 0.028);
    lightPts.push(new THREE.Vector3(lPt.x, lPt.y, lPt.z));
  }

  return { foliage, snow, ridgeTips, lightPts };
}

export function createPineArchetype(seed = 0, isLow = false): PineArchetype {
  const rand = (n: number) => {
    const x = Math.sin((seed + 1) * 91.7 + n * 17.31) * 43758.5453;
    return x - Math.floor(x);
  };

  const trunkParts: THREE.BufferGeometry[] = [];
  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const fairyLightParts: THREE.BufferGeometry[] = [];
  const baubleMergedParts: THREE.BufferGeometry[] = [];
  // 5 Color channels for true multi-colored Christmas Pisca-Pisca!
  // Channel 0: Ruby Red, Channel 1: Emerald Green, Channel 2: Gold Amber, Channel 3: Ice Blue, Channel 4: Sparkling Magenta
  const piscaHexes = [0xff2b4c, 0x22ee77, 0xffc822, 0x30d5ff, 0xff38d8];
  const baubleHexes = [0xff1e3a, 0xffc21a, 0x1ad1ff];
  const fairyLightGroups: THREE.BufferGeometry[][] = [[], [], [], [], []];
  const baubleGroups: THREE.BufferGeometry[][] = [[], [], []];

  // 1. Sturdy tapered trunk with natural root flare grounded at y = 0
  const trunkProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.28, 0.25),
    new THREE.Vector2(0.22, 1.3),
    new THREE.Vector2(0.14, 3.3),
    new THREE.Vector2(0.05, 4.95),
    new THREE.Vector2(0.0, 5.05),
  ];
  trunkParts.push(new THREE.LatheGeometry(trunkProfile, isLow ? 9 : 12));

  // 2. Six Lush Overlapping Feathered Spruce Tiers
  const widthMul = 0.94 + rand(1) * 0.14;
  const tiers = [
    { yTop: 2.18, yBot: 0.72, radius: 1.76 * widthMul, lobeCount: 12, twist: 0.11 },
    { yTop: 2.88, yBot: 1.54, radius: 1.48 * widthMul, lobeCount: 11, twist: -0.09 },
    { yTop: 3.55, yBot: 2.28, radius: 1.21 * widthMul, lobeCount: 10, twist: 0.1 },
    { yTop: 4.18, yBot: 3.0, radius: 0.94 * widthMul, lobeCount: 9, twist: -0.08 },
    { yTop: 4.74, yBot: 3.68, radius: 0.66 * widthMul, lobeCount: 8, twist: 0.07 },
    { yTop: 5.26, yBot: 4.3, radius: 0.39 * widthMul, lobeCount: 7, twist: -0.06 },
  ];

  tiers.forEach((tier, tIdx) => {
    const phase = rand(10 + tIdx) * Math.PI * 2;
    const { foliage, snow, ridgeTips, lightPts } = buildFlutedPineTier({
      ...tier,
      phase,
      radialSegs: isLow ? (tIdx < 3 ? 14 : 11) : tIdx < 3 ? 18 : 14,
    });
    foliageParts.push(foliage);
    snowParts.push(snow);

    // Warm, vivid glowing fairy-light bulbs alternating through 5 Christmas pisca-pisca colors
    // Modo Médio: octaedros facetados (8 triângulos vs 48) reduzem ~83% dos vértices das lâmpadas
    for (let i = 0; i < lightPts.length; i++) {
      const lp = lightPts[i];
      const fGeo = isLow
        ? new THREE.OctahedronGeometry(0.068, 0)
        : new THREE.SphereGeometry(0.064, 5, 3);
      fGeo.translate(lp.x, lp.y, lp.z);
      const ch = (i + tIdx * 2) % 5;
      fairyLightGroups[ch].push(fGeo.clone());
      fairyLightParts.push(tagColoredLightGeo(fGeo, piscaHexes[ch], ch));
    }

    // Bright colorful Christmas ornaments hanging proud of alternating branch tips
    if (tIdx < 5) {
      for (let i = 0; i < ridgeTips.length; i++) {
        const a0 = ridgeTips[i];
        if ((i + tIdx) % 2 === 0) {
          const bGeo = isLow
            ? new THREE.SphereGeometry(0.076, 5, 3)
            : new THREE.SphereGeometry(0.076, 6, 4);
          bGeo.translate(a0.x, a0.y - 0.032, a0.z);
          const bCh = (i + tIdx) % 3;
          baubleGroups[bCh].push(bGeo.clone());
          baubleMergedParts.push(tagColoredLightGeo(bGeo, baubleHexes[bCh], bCh));
        } else if (!isLow && tIdx < 4) {
          // Extra tip fairy light on non-bauble bough crests in Alto mode only
          const tipLight = new THREE.SphereGeometry(0.058, 5, 3);
          tipLight.translate(a0.x, a0.y + 0.008, a0.z);
          const ch = (i + tIdx * 3 + 1) % 5;
          fairyLightGroups[ch].push(tipLight.clone());
          fairyLightParts.push(tagColoredLightGeo(tipLight, piscaHexes[ch], ch));
        }
      }
    }
  });

  const starGeo = createFacetedTreeStarGeometry(0.25, 0.088, 0.088);

  const trunkGeo = toMergedNonIndexed(trunkParts);
  const foliageGeo = toMergedNonIndexed(foliageParts);
  const snowGeo = toMergedNonIndexed(snowParts);
  const fairyLightGeo = toMergedNonIndexed(fairyLightParts);
  const fairyLightGeos = fairyLightGroups.map((arr) => toMergedNonIndexed(arr));
  const baubleGeo = toMergedNonIndexed(baubleMergedParts);
  const baubleGeos = baubleGroups.map((arr) => toMergedNonIndexed(arr));

  return {
    trunkGeo,
    foliageGeo,
    snowGeo,
    fairyLightGeo,
    fairyLightGeos,
    baubleGeo,
    baubleGeos,
    starGeo,
    dispose: () => {
      trunkGeo.dispose();
      foliageGeo.dispose();
      snowGeo.dispose();
      fairyLightGeo.dispose();
      fairyLightGeos.forEach((g) => g.dispose());
      baubleGeo.dispose();
      baubleGeos.forEach((g) => g.dispose());
      starGeo.dispose();
    },
  };
}

export function createPineTreeFromArchetype(
  archetype: PineArchetype,
  mats: SharedSceneMaterials,
  scale = 1,
  decoration: boolean | 'full' | 'fairy' | 'none' = 'full',
  castShadow = true
): THREE.Group {
  const group = new THREE.Group();

  const trunk = new THREE.Mesh(archetype.trunkGeo, mats.bark);
  trunk.castShadow = castShadow;
  trunk.receiveShadow = true;
  group.add(trunk);

  const foliage = new THREE.Mesh(archetype.foliageGeo, mats.pineGreen);
  foliage.castShadow = castShadow;
  foliage.receiveShadow = true;
  group.add(foliage);

  const snow = new THREE.Mesh(archetype.snowGeo, mats.snow);
  snow.receiveShadow = true;
  group.add(snow);

  const mode = decoration === true ? 'full' : decoration === false ? 'none' : decoration;
  let fairyLightsMesh: THREE.Mesh | null = null;
  let starMesh: THREE.Mesh | null = null;
  const baubleMeshes: THREE.Mesh[] = [];

  if (mode !== 'none') {
    if (archetype.fairyLightGeos && archetype.fairyLightGeos.length > 0) {
      const piscaColors = [
        { color: 0xff2b4c, emissive: 0xff0033 }, // Red
        { color: 0x22ee77, emissive: 0x00cc44 }, // Green
        { color: 0xffc822, emissive: 0xff9900 }, // Gold
        { color: 0x30d5ff, emissive: 0x0099ff }, // Blue
        { color: 0xff38d8, emissive: 0xdd00bb }, // Magenta
      ];
      archetype.fairyLightGeos.forEach((geo, cIdx) => {
        const conf = piscaColors[cIdx % piscaColors.length];
        const fMat = new THREE.MeshStandardMaterial({
          color: conf.color,
          emissive: conf.emissive,
          emissiveIntensity: 4.8,
          roughness: 0.15,
        });
        const mesh = new THREE.Mesh(geo, fMat);
        group.add(mesh);
      });
    } else {
      const fairyMat = mats.lampGlass.clone();
      fairyLightsMesh = new THREE.Mesh(archetype.fairyLightGeo, fairyMat);
      group.add(fairyLightsMesh);
    }
  }

  if (mode === 'full') {
    archetype.baubleGeos.forEach((geo, idx) => {
      const bMat = mats.ornamentGlows[idx % mats.ornamentGlows.length].clone();
      const baubles = new THREE.Mesh(geo, bMat);
      baubleMeshes.push(baubles);
      group.add(baubles);
    });

    const starMat = mats.goldStar.clone();
    starMesh = new THREE.Mesh(archetype.starGeo, starMat);
    group.add(starMesh);
  }

  group.userData = { fairyLightsMesh, starMesh, baubleMeshes, treePhase: Math.random() * 10.0 };

  group.scale.setScalar(scale);
  return group;
}

export interface ArcticFoxOptions {
  coatTone?: 'white' | 'silver' | 'red' | 'golden';
}

export interface SnowBunnyOptions {
  coatTone?: 'white' | 'cream' | 'silver' | 'brown' | 'spotted';
}

export interface SnowOwlOptions {
  plumageTone?: 'white' | 'snowy' | 'barred' | 'tawny' | 'ash';
}

export function createArcticFox(
  mats: SharedSceneMaterials,
  options: ArcticFoxOptions = {}
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  neckGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  legs: {
    fl: ReindeerLegRig;
    fr: ReindeerLegRig;
    bl: ReindeerLegRig;
    br: ReindeerLegRig;
  };
  disposables: Array<{ dispose: () => void }>;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackMat = (mat: THREE.MeshStandardMaterial) => {
    disposables.push(mat);
    return mat;
  };

  const tone = options.coatTone || 'white';
  let foxMat = mats.furWhite;
  let sockMat = mats.furWhite;
  let cheekMat = mats.furWhite;
  let tipMat = mats.snow;
  const bibMat = tone === 'red' || tone === 'silver' ? mats.furWhite : mats.reindeerCream;

  if (tone === 'silver') {
    foxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b889b, roughness: 0.82 }));
    sockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x353f4d, roughness: 0.85 }));
    cheekMat = foxMat;
    tipMat = mats.furWhite;
  } else if (tone === 'red') {
    foxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2541c, roughness: 0.78 }));
    sockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x291e18, roughness: 0.84 }));
    cheekMat = mats.furWhite;
    tipMat = mats.furWhite;
  } else if (tone === 'golden') {
    foxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.8 }));
    sockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3d2414, roughness: 0.84 }));
    cheekMat = mats.reindeerCream;
    tipMat = mats.reindeerCream;
  }

  const group = new THREE.Group();
  group.name = 'Raposa_Artica';

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Sleek horizontal quadruped torso & shoulder/rump silhouette
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.152, 24, 18), foxMat);
  torso.scale.set(0.88, 0.90, 1.88);
  torso.position.set(0, 0.295, -0.015);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.142, 22, 16), foxMat);
  chest.scale.set(0.92, 1.02, 0.98);
  chest.position.set(0, 0.305, 0.165);
  chest.castShadow = true;
  bodyGroup.add(chest);

  // Fluffy winter chest bib in soft cream or crisp white contrast
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 14), bibMat);
  bib.scale.set(0.88, 1.08, 0.72);
  bib.position.set(0, 0.295, 0.235);
  bodyGroup.add(bib);

  // Articulated 2-joint quadruped legs (upper + knee/hock lower) grounded cleanly at y=0
  const makeFrontLeg = (side: -1 | 1): ReindeerLegRig => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.088, 0.262, 0.165);
    bodyGroup.add(upper);

    const upperMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.029, 0.145, 12),
      foxMat
    );
    upperMesh.position.set(0, -0.062, 0);
    upperMesh.castShadow = true;
    upper.add(upperMesh);

    const lower = new THREE.Group();
    lower.position.set(0, -0.125, 0);
    upper.add(lower);

    const lowerMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.021, 0.125, 12),
      sockMat
    );
    lowerMesh.position.set(0, -0.055, 0.004);
    lowerMesh.castShadow = true;
    lower.add(lowerMesh);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), sockMat);
    paw.scale.set(0.94, 0.58, 1.32);
    paw.position.set(0, -0.112, 0.024);
    paw.castShadow = true;
    lower.add(paw);

    return { upper, lower };
  };

  const makeHindLeg = (side: -1 | 1): ReindeerLegRig => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.102, 0.272, -0.185);
    bodyGroup.add(upper);

    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.084, 18, 14), foxMat);
    haunch.scale.set(0.68, 1.15, 0.92);
    haunch.position.set(0, -0.052, 0.012);
    haunch.rotation.x = -0.18;
    haunch.castShadow = true;
    upper.add(haunch);

    const lower = new THREE.Group();
    lower.position.set(0, -0.12, -0.028);
    upper.add(lower);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.021, 0.14, 12),
      sockMat
    );
    shin.position.set(0, -0.064, 0.012);
    shin.rotation.x = -0.14;
    shin.castShadow = true;
    lower.add(shin);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), sockMat);
    paw.scale.set(0.94, 0.58, 1.36);
    paw.position.set(0, -0.132, 0.034);
    paw.castShadow = true;
    lower.add(paw);

    return { upper, lower };
  };

  const fl = makeFrontLeg(-1);
  const fr = makeFrontLeg(1);
  const bl = makeHindLeg(-1);
  const br = makeHindLeg(1);

  // Articulated bushy brush tail streaming cleanly from rear rump
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.295, -0.255);
  bodyGroup.add(tailGroup);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.025, 0.035, -0.13),
    new THREE.Vector3(0.04, 0.06, -0.27),
    new THREE.Vector3(0.015, 0.03, -0.39),
    new THREE.Vector3(0, 0.015, -0.47),
  ]);
  const tailGeo = createTaperedCurveGeometry(tailCurve, 32, 18, (t) => {
    return 0.038 + Math.sin(t * Math.PI) * 0.088;
  });
  const tailMesh = new THREE.Mesh(tailGeo, foxMat);
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);

  // Snowy/cream tip puff on tail
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), tipMat);
  tailTip.scale.set(0.92, 0.92, 1.24);
  tailTip.position.set(0, 0.015, -0.47);
  tailGroup.add(tailTip);

  // Articulated Neck + Festive Winter Scarf + Head Mount
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.34, 0.215);
  bodyGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.095, 0.16, 16),
    foxMat
  );
  neckMesh.position.set(0, 0.075, 0.028);
  neckMesh.rotation.x = 0.26;
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  // Festive winter scarf wrapped around the fox's neck with fluttering tails
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 12, 28), mats.festiveRed);
  scarfRing.rotation.x = Math.PI / 2 - 0.24;
  scarfRing.position.set(0, 0.042, 0.015);
  neckGroup.add(scarfRing);

  const scarfTrim = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.007, 10, 28), mats.goldStar);
  scarfTrim.rotation.x = Math.PI / 2 - 0.24;
  scarfTrim.position.set(0, 0.042, 0.015);
  neckGroup.add(scarfTrim);

  for (const [tx, tz, rz, len] of [
    [-0.052, 0.11, -0.22, 0.135],
    [-0.015, 0.125, -0.06, 0.10],
  ]) {
    const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, len, 0.016), mats.festiveRed);
    tailStrip.position.set(tx, 0.005 - len * 0.42, tz);
    tailStrip.rotation.z = rz;
    tailStrip.rotation.x = -0.18;
    neckGroup.add(tailStrip);
  }

  // Articulated Head & Expressive Face
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.155, 0.055);
  neckGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.138, 26, 20), foxMat);
  cranium.scale.set(1.06, 0.92, 1.02);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Iconic Fox Fluffy Cheek Ruffs
  for (const side of [-1, 1]) {
    const cheekFluff = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), cheekMat);
    cheekFluff.scale.set(1.32, 0.78, 0.85);
    cheekFluff.position.set(side * 0.11, -0.02, 0.028);
    cheekFluff.rotation.z = side * 0.22;
    headGroup.add(cheekFluff);
  }

  // Delicate tapered fox snout
  const snoutProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.038),
    new THREE.Vector2(0.048, 0.105),
    new THREE.Vector2(0.021, 0.165),
    new THREE.Vector2(0.0, 0.178),
  ];
  const snoutGeo = new THREE.LatheGeometry(snoutProfile, 24);
  snoutGeo.rotateX(Math.PI / 2 + 0.08);
  const snout = new THREE.Mesh(snoutGeo, foxMat);
  snout.scale.set(0.92, 0.82, 1.0);
  snout.position.set(0, -0.02, 0.08);
  headGroup.add(snout);

  // Shiny coal nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 12), mats.darkCoal);
  nose.position.set(0, -0.035, 0.255);
  headGroup.add(nose);

  // Big expressive almond-shaped eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12), mats.darkCoal);
    eye.scale.set(0.85, 1.15, 0.9);
    eye.position.set(side * 0.068, 0.03, 0.118);
    eye.rotation.z = -side * 0.18;
    headGroup.add(eye);

    const sparkleA = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), mats.furWhite);
    sparkleA.position.set(side * 0.074, 0.038, 0.138);
    headGroup.add(sparkleA);

    const sparkleB = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 6, 6), mats.furWhite);
    sparkleB.position.set(side * 0.064, 0.022, 0.137);
    headGroup.add(sparkleB);
  }

  // Articulated Ears
  const leftEar = new THREE.Group();
  leftEar.position.set(-0.088, 0.105, -0.01);
  leftEar.rotation.z = 0.26;
  leftEar.rotation.x = 0.1;
  headGroup.add(leftEar);

  const rightEar = new THREE.Group();
  rightEar.position.set(0.088, 0.105, -0.01);
  rightEar.rotation.z = -0.26;
  rightEar.rotation.x = 0.1;
  headGroup.add(rightEar);

  for (const [earGroup] of [[leftEar], [rightEar]] as const) {
    const outerEar = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.145, 16),
      tone === 'red' || tone === 'golden' ? sockMat : foxMat
    );
    outerEar.scale.set(1.0, 1.0, 0.52);
    outerEar.position.y = 0.062;
    earGroup.add(outerEar);

    const darkTip = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.048, 12), mats.darkCoal);
    darkTip.scale.set(1.0, 1.0, 0.5);
    darkTip.position.y = 0.112;
    earGroup.add(darkTip);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 14), mats.reindeerCream);
    innerEar.scale.set(0.9, 1.0, 0.38);
    innerEar.position.set(0, 0.05, 0.013);
    earGroup.add(innerEar);
  }

  return {
    group,
    bodyGroup,
    neckGroup,
    headGroup,
    tailGroup,
    leftEar,
    rightEar,
    legs: { fl, fr, bl, br },
    disposables,
  };
}

export function createSnowBunny(
  mats: SharedSceneMaterials,
  options: SnowBunnyOptions = {}
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  noseGroup: THREE.Group;
  frontPaws: THREE.Group;
  frontLegs: {
    left: THREE.Group;
    right: THREE.Group;
  };
  hindLegs: {
    left: THREE.Group;
    right: THREE.Group;
    leftFoot: THREE.Group;
    rightFoot: THREE.Group;
  };
  disposables: Array<{ dispose: () => void }>;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackMat = (mat: THREE.MeshStandardMaterial) => {
    disposables.push(mat);
    return mat;
  };

  const tone = options.coatTone || 'white';
  let bunnyMat = mats.furWhite;
  let cheekMat = mats.furWhite;
  let pawMat = mats.furWhite;
  let bellyMat = mats.reindeerCream;

  if (tone === 'cream') {
    bunnyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8c3a2, roughness: 0.84 }));
    cheekMat = bunnyMat;
    pawMat = mats.reindeerCream;
    bellyMat = mats.reindeerCream;
  } else if (tone === 'silver') {
    bunnyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa3b0, roughness: 0.85 }));
    cheekMat = bunnyMat;
    pawMat = mats.furWhite;
    bellyMat = mats.furWhite;
  } else if (tone === 'brown') {
    bunnyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x87593b, roughness: 0.82 }));
    cheekMat = bunnyMat;
    pawMat = mats.reindeerCream;
    bellyMat = mats.reindeerCream;
  } else if (tone === 'spotted') {
    bunnyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb57b4a, roughness: 0.82 }));
    cheekMat = mats.furWhite;
    pawMat = mats.furWhite;
    bellyMat = mats.furWhite;
  }

  const group = new THREE.Group();
  group.name = 'Coelho_Da_Neve';

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Plump pear-shaped body with round potbelly and sleek arched back
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 26, 20), bunnyMat);
  body.scale.set(0.92, 0.94, 1.24);
  body.position.set(0, 0.165, -0.02);
  body.castShadow = true;
  bodyGroup.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.132, 20, 16), bellyMat);
  belly.scale.set(0.86, 1.02, 0.52);
  belly.position.set(0, 0.162, 0.1);
  bodyGroup.add(belly);

  // Two-joint thumper hind haunches + ankle foot pivots (allows realistic kick-back & periscope flat feet)
  const leftHindLeg = new THREE.Group();
  const rightHindLeg = new THREE.Group();
  const leftHindFoot = new THREE.Group();
  const rightHindFoot = new THREE.Group();
  for (const [side, hindPivot, footPivot] of [
    [-1, leftHindLeg, leftHindFoot],
    [1, rightHindLeg, rightHindFoot],
  ] as const) {
    hindPivot.position.set(side * 0.12, 0.125, -0.06);
    bodyGroup.add(hindPivot);

    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.104, 20, 16), bunnyMat);
    haunch.scale.set(0.72, 1.05, 1.25);
    haunch.castShadow = true;
    hindPivot.add(haunch);

    footPivot.position.set(0, -0.091, 0.01);
    hindPivot.add(footPivot);

    const hindFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.11, 8, 14), pawMat);
    hindFoot.rotation.x = Math.PI / 2;
    hindFoot.position.set(0, 0, 0.08);
    hindFoot.castShadow = true;
    footPivot.add(hindFoot);

    for (let t = -1; t <= 1; t++) {
      const toePad = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mats.reindeerCream);
      toePad.position.set(t * 0.014, -0.012, 0.145);
      footPivot.add(toePad);
    }
  }

  // Independent left/right front paws (for reaching during hops & grooming ears/face)
  const frontPaws = new THREE.Group();
  frontPaws.position.set(0, 0.14, 0.11);
  bodyGroup.add(frontPaws);

  const leftFrontPaw = new THREE.Group();
  leftFrontPaw.position.set(-0.058, 0, 0);
  frontPaws.add(leftFrontPaw);

  const rightFrontPaw = new THREE.Group();
  rightFrontPaw.position.set(0.058, 0, 0);
  frontPaws.add(rightFrontPaw);

  for (const pawPivot of [leftFrontPaw, rightFrontPaw]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.075, 8, 12), pawMat);
    paw.position.set(0, -0.045, 0.038);
    paw.rotation.x = 0.25;
    paw.castShadow = true;
    pawPivot.add(paw);
  }

  // Fluffy round pom-pom cotton tail cluster
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.16, -0.21);
  bodyGroup.add(tailGroup);

  const mainTail = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), mats.snow);
  mainTail.castShadow = true;
  tailGroup.add(mainTail);

  for (let p = 0; p < 4; p++) {
    const ang = (p / 4) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.snow);
    puff.position.set(Math.cos(ang) * 0.035, Math.sin(ang) * 0.035, -0.02);
    tailGroup.add(puff);
  }

  // Head & Chubby Face
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.33, 0.11);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 20), bunnyMat);
  head.scale.set(1.06, 0.94, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  // Chubby cheek puffs
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), cheekMat);
    cheek.scale.set(1.12, 0.9, 0.85);
    cheek.position.set(side * 0.072, -0.03, 0.06);
    headGroup.add(cheek);
  }

  // Twitching nose & mouth group
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, -0.016, 0.122);
  headGroup.add(noseGroup);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), mats.reindeerCream);
  nose.scale.set(1.1, 0.8, 0.9);
  noseGroup.add(nose);

  const philtrum = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.01), mats.darkCoal);
  philtrum.position.set(0, -0.016, 0.01);
  noseGroup.add(philtrum);

  // Big shiny rabbit eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), mats.darkCoal);
    eye.position.set(side * 0.058, 0.024, 0.096);
    headGroup.add(eye);

    const eyeGlintA = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), mats.furWhite);
    eyeGlintA.position.set(side * 0.064, 0.03, 0.114);
    headGroup.add(eyeGlintA);

    const eyeGlintB = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 6, 6), mats.furWhite);
    eyeGlintB.position.set(side * 0.055, 0.018, 0.113);
    headGroup.add(eyeGlintB);
  }

  // Articulated Tall Spoon Ears
  const leftEar = new THREE.Group();
  leftEar.position.set(-0.048, 0.095, -0.015);
  leftEar.rotation.z = 0.18;
  leftEar.rotation.x = -0.08;
  headGroup.add(leftEar);

  const rightEar = new THREE.Group();
  rightEar.position.set(0.048, 0.095, -0.015);
  rightEar.rotation.z = -0.32;
  rightEar.rotation.x = 0.14;
  headGroup.add(rightEar);

  for (const [earGroup] of [[leftEar], [rightEar]] as const) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 10, 16), bunnyMat);
    ear.scale.set(0.95, 1.0, 0.46);
    ear.position.y = 0.09;
    earGroup.add(ear);

    const innerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 8, 12), mats.reindeerCream);
    innerEar.scale.set(0.85, 1.0, 0.38);
    innerEar.position.set(0, 0.082, 0.012);
    earGroup.add(innerEar);
  }

  // Cute little holiday holly leaf & red berry behind one ear
  const hollyLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8), mats.pineGreen);
  hollyLeaf.rotation.z = -0.65;
  hollyLeaf.position.set(-0.08, 0.1, -0.02);
  headGroup.add(hollyLeaf);

  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), mats.festiveRed);
  berry.position.set(-0.075, 0.09, -0.01);
  headGroup.add(berry);

  return {
    group,
    bodyGroup,
    headGroup,
    tailGroup,
    leftEar,
    rightEar,
    noseGroup,
    frontPaws,
    frontLegs: { left: leftFrontPaw, right: rightFrontPaw },
    hindLegs: {
      left: leftHindLeg,
      right: rightHindLeg,
      leftFoot: leftHindFoot,
      rightFoot: rightHindFoot,
    },
    disposables,
  };
}

export function createSnowOwl(
  mats: SharedSceneMaterials,
  options: SnowOwlOptions = {}
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftWingOuter: THREE.Group;
  rightWingOuter: THREE.Group;
  tailGroup: THREE.Group;
  legsGroup: THREE.Group;
  leftEyelid: THREE.Group;
  rightEyelid: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Helper: sculpted tapered feather blade with normalized UVs (v=1 quill base -> v=0 feather tip)
  const createFeatherGeo = (len: number, width: number, thick = 0.008) => {
    const hw = width * 0.5;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(-hw * 0.85, -len * 0.12, -hw, -len * 0.45, -hw * 0.72, -len * 0.84);
    s.quadraticCurveTo(0, -len * 1.05, hw * 0.72, -len * 0.84);
    s.bezierCurveTo(hw, -len * 0.45, hw * 0.85, -len * 0.12, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: thick * 0.45,
      bevelSize: thick * 0.45,
      bevelSegments: 2,
      curveSegments: 10,
    });
    const uvAttr = geo.attributes.uv;
    if (uvAttr) {
      const invW = 1 / Math.max(width, 0.001);
      const invL = 1 / Math.max(len, 0.001);
      for (let i = 0; i < uvAttr.count; i++) {
        const u = THREE.MathUtils.clamp(uvAttr.getX(i) * invW + 0.5, 0, 1);
        const v = THREE.MathUtils.clamp(1 + uvAttr.getY(i) * invL, 0, 1);
        uvAttr.setXY(i, u, v);
      }
      uvAttr.needsUpdate = true;
    }
    return track(geo);
  };

  const tone = options.plumageTone === 'white' || !options.plumageTone ? 'snowy' : options.plumageTone;
  const group = new THREE.Group();
  group.name = 'Coruja_Da_Neve';

  let palette: OwlPlumagePalette = {
    top: '#eef4fa',
    mid: '#e2eaf3',
    bottom: '#d2dde9',
    grainLight: 'rgba(255,255,255,0.34)',
    grainDark: 'rgba(130,148,168,0.20)',
    barRgb: '56, 66, 82',
    tipRgb: '255, 255, 255',
    discCenter: '#ffffff',
    discMid: '#eef4fa',
    discRim: '#8d9cb0',
    quillRgb: '248, 250, 252',
    barDensity: 0.78,
    keepFrontClean: true,
  };
  let covertTint = 0xdbe3ee;
  let trouserHex = 0xf0f4f8;
  let eyeColor = 0xf59e0b;
  let eyeEmissive = 0xb45309;

  if (tone === 'barred') {
    palette = {
      top: '#dce3ec',
      mid: '#cdd6e3',
      bottom: '#bcc7d6',
      grainLight: 'rgba(255,255,255,0.24)',
      grainDark: 'rgba(92,106,124,0.22)',
      barRgb: '52, 60, 74',
      tipRgb: '246, 250, 255',
      discCenter: '#f4f7fb',
      discMid: '#dbe3ee',
      discRim: '#4a5568',
      quillRgb: '236, 240, 246',
      barDensity: 0.92,
      keepFrontClean: true,
    };
    covertTint = 0xbec9d8;
    trouserHex = 0xe8edf4;
  } else if (tone === 'tawny') {
    palette = {
      top: '#b4835a',
      mid: '#986a46',
      bottom: '#7d5336',
      grainLight: 'rgba(244,225,204,0.26)',
      grainDark: 'rgba(72,42,22,0.26)',
      barRgb: '58, 34, 18',
      tipRgb: '238, 214, 188',
      discCenter: '#f3e3d0',
      discMid: '#d8b490',
      discRim: '#4d2c17',
      quillRgb: '230, 206, 178',
      barDensity: 0.88,
      keepFrontClean: false,
    };
    covertTint = 0xba8d68;
    trouserHex = 0xc9a37d;
    eyeColor = 0xd97706;
    eyeEmissive = 0x78350f;
  } else if (tone === 'ash') {
    palette = {
      top: '#8e99a8',
      mid: '#768190',
      bottom: '#626d7d',
      grainLight: 'rgba(232,238,246,0.24)',
      grainDark: 'rgba(42,48,58,0.28)',
      barRgb: '38, 44, 54',
      tipRgb: '220, 228, 238',
      discCenter: '#e5ebf2',
      discMid: '#bac4d0',
      discRim: '#374151',
      quillRgb: '216, 224, 234',
      barDensity: 0.88,
      keepFrontClean: false,
    };
    covertTint = 0x9aa6b6;
    trouserHex = 0xa8b3c2;
    eyeColor = 0xfbbf24;
    eyeEmissive = 0xb45309;
  }

  const plumageTex = track(createSnowOwlPlumageTexture(4, palette));
  const facialDiscTex = track(createOwlFacialDiscTexture(4, palette));
  const wingFeatherTex = track(createOwlWingFeatherTexture(4, palette));

  const plumageMat = track(
    new THREE.MeshStandardMaterial({
      map: plumageTex,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );
  const wingFeatherMat = track(
    new THREE.MeshStandardMaterial({
      map: wingFeatherTex,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );
  const wingCovertMat = track(
    new THREE.MeshStandardMaterial({
      map: wingFeatherTex,
      color: covertTint,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.25,
    })
  );
  const discPadMat = track(
    new THREE.MeshStandardMaterial({
      map: facialDiscTex,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })
  );
  const trouserMat = track(
    new THREE.MeshStandardMaterial({
      map: plumageTex,
      color: trouserHex,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.22,
    })
  );
  const beakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x20242c,
      roughness: 0.34,
      metalness: 0.08,
      envMapIntensity: 0.55,
    })
  );
  const cereMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b424d,
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.3,
    })
  );
  const amberEyeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: eyeColor,
      emissive: eyeEmissive,
      emissiveIntensity: 0.36,
      roughness: 0.1,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.85,
    })
  );

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // 1. Broad-Shouldered Raptor Torso (plump breast tapering naturally into thick feathered neck)
  const owlBodyProfile = [
    new THREE.Vector2(0.0, 0.088),
    new THREE.Vector2(0.058, 0.104),
    new THREE.Vector2(0.118, 0.148),
    new THREE.Vector2(0.166, 0.232),
    new THREE.Vector2(0.162, 0.312),
    new THREE.Vector2(0.138, 0.376),
    new THREE.Vector2(0.114, 0.422),
    new THREE.Vector2(0.098, 0.454),
    new THREE.Vector2(0.0, 0.468),
  ];
  const bodyGeo = track(new THREE.LatheGeometry(owlBodyProfile, 36));
  const body = new THREE.Mesh(bodyGeo, plumageMat);
  body.scale.set(1.02, 1.0, 0.96);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyGroup.add(body);

  // Soft contoured chest plumage volume blended seamlessly into body texture
  const breastGeo = track(new THREE.SphereGeometry(0.126, 26, 20, Math.PI / 2));
  const breast = new THREE.Mesh(breastGeo, trouserMat);
  breast.scale.set(0.92, 1.12, 0.48);
  breast.position.set(0, 0.258, 0.088);
  bodyGroup.add(breast);

  // Feathered Scapular Mantle / Shoulder Cape (replaces bare neck ring with layered dorsal plumage)
  const mantleProfile = [
    new THREE.Vector2(0.142, 0.0),
    new THREE.Vector2(0.148, 0.032),
    new THREE.Vector2(0.134, 0.068),
    new THREE.Vector2(0.114, 0.098),
    new THREE.Vector2(0.092, 0.116),
  ];
  const mantleGeo = track(new THREE.LatheGeometry(mantleProfile, 32));
  const mantle = new THREE.Mesh(mantleGeo, plumageMat);
  mantle.position.set(0, 0.338, -0.008);
  mantle.scale.set(1.04, 1.0, 1.02);
  mantle.castShadow = true;
  bodyGroup.add(mantle);

  const collarPlumeGeo = createFeatherGeo(0.085, 0.044, 0.006);
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.38;
    const plume = new THREE.Mesh(collarPlumeGeo, i % 2 === 0 ? plumageMat : wingCovertMat);
    plume.position.set(Math.sin(ang) * 0.108, 0.422, Math.cos(ang) * 0.092 - 0.006);
    plume.rotation.order = 'YXZ';
    plume.rotation.set(-0.28, ang, 0);
    bodyGroup.add(plume);
  }

  // 2. Fluffy Feathered Leg Trousers & Gripping Talons grounded cleanly at y = 0
  const legsGroup = new THREE.Group();
  legsGroup.position.set(0, 0.14, 0.015);
  bodyGroup.add(legsGroup);

  const trouserProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.028, 0.012),
    new THREE.Vector2(0.046, 0.065),
    new THREE.Vector2(0.052, 0.115),
    new THREE.Vector2(0.0, 0.128),
  ];
  const trouserGeo = track(new THREE.LatheGeometry(trouserProfile, 18));
  const toeGeo = track(new THREE.CapsuleGeometry(0.011, 0.028, 6, 10));
  const clawGeo = track(new THREE.ConeGeometry(0.0072, 0.024, 10));

  for (const side of [-1, 1]) {
    const legUnit = new THREE.Group();
    legUnit.position.set(side * 0.062, 0, 0);
    legsGroup.add(legUnit);

    const trouser = new THREE.Mesh(trouserGeo, trouserMat);
    trouser.position.set(0, -0.118, 0.005);
    trouser.rotation.z = -side * 0.06;
    trouser.castShadow = true;
    legUnit.add(trouser);

    // 3 forward grasping toes + hooked dark claws resting at y = 0
    for (let t = -1; t <= 1; t++) {
      const toePivot = new THREE.Group();
      toePivot.position.set(t * 0.016, -0.126, 0.022);
      toePivot.rotation.y = t * 0.28;
      legUnit.add(toePivot);

      const toe = new THREE.Mesh(toeGeo, mats.reindeerCream);
      toe.rotation.x = Math.PI / 2 + 0.18;
      toe.position.set(0, 0.002, 0.016);
      toePivot.add(toe);

      const claw = new THREE.Mesh(clawGeo, beakMat);
      claw.rotation.x = Math.PI / 2 + 0.65;
      claw.position.set(0, -0.006, 0.036);
      toePivot.add(claw);
    }
    // Rear hallux toe & claw
    const rearToe = new THREE.Mesh(toeGeo, mats.reindeerCream);
    rearToe.rotation.x = -Math.PI / 2 - 0.15;
    rearToe.position.set(0, -0.124, -0.014);
    legUnit.add(rearToe);

    const rearClaw = new THREE.Mesh(clawGeo, beakMat);
    rearClaw.rotation.x = -Math.PI / 2 - 0.58;
    rearClaw.position.set(0, -0.13, -0.032);
    legUnit.add(rearClaw);
  }

  // 3. Layered Fan Tail (7 barred rectrices + upper tail coverts)
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.135, -0.105);
  bodyGroup.add(tailGroup);

  const tailFeatherGeo = createFeatherGeo(0.22, 0.044, 0.007);
  const tailCovertGeo = createFeatherGeo(0.115, 0.048, 0.0065);
  for (let f = -3; f <= 3; f++) {
    const feather = new THREE.Mesh(
      tailFeatherGeo,
      Math.abs(f) % 2 === 1 ? wingCovertMat : wingFeatherMat
    );
    feather.position.set(f * 0.015, 0.0, -Math.abs(f) * 0.004);
    feather.rotation.set(0.3, 0, f * 0.068);
    feather.scale.set(1, 1 - Math.abs(f) * 0.055, 1);
    feather.castShadow = true;
    tailGroup.add(feather);
  }
  for (let c = -2; c <= 2; c++) {
    const cov = new THREE.Mesh(tailCovertGeo, plumageMat);
    cov.position.set(c * 0.016, 0.016, 0.008 - Math.abs(c) * 0.003);
    cov.rotation.set(0.36, 0, c * 0.08);
    tailGroup.add(cov);
  }

  // 4. Two-Segment Raptor Wings (flight frame: span along ±X, feathers along -Z)
  // Sleek folded perch pose: arm tucks downward/forward along breast, flight cloak sweeps down & inward across back
  const leftWing = new THREE.Group();
  leftWing.rotation.order = 'YXZ';
  leftWing.position.set(-0.128, 0.368, 0.008);
  leftWing.rotation.set(-0.48, -0.38, 1.32);
  bodyGroup.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.rotation.order = 'YXZ';
  rightWing.position.set(0.128, 0.368, 0.008);
  rightWing.rotation.set(-0.48, 0.38, -1.32);
  bodyGroup.add(rightWing);

  const leftWingOuter = new THREE.Group();
  leftWingOuter.rotation.order = 'YXZ';
  leftWingOuter.position.set(-0.168, 0.0, 0.014);
  leftWingOuter.rotation.set(0.05, -0.18, -0.22);
  leftWing.add(leftWingOuter);

  const rightWingOuter = new THREE.Group();
  rightWingOuter.rotation.order = 'YXZ';
  rightWingOuter.position.set(0.168, 0.0, 0.014);
  rightWingOuter.rotation.set(0.05, 0.18, 0.22);
  rightWing.add(rightWingOuter);

  const innerArmGeo = track(new THREE.CapsuleGeometry(0.028, 0.145, 8, 14));
  const outerHandGeo = track(new THREE.CapsuleGeometry(0.019, 0.095, 6, 12));
  const shoulderCapGeo = track(new THREE.SphereGeometry(0.078, 16, 12, Math.PI / 2));
  const medianCovertGeo = createFeatherGeo(0.142, 0.048, 0.007);
  const covertFeatherGeo = createFeatherGeo(0.105, 0.048, 0.007);
  const secondaryGeo = createFeatherGeo(0.195, 0.048, 0.007);
  const primaryGeo = createFeatherGeo(0.235, 0.04, 0.0065);

  for (const [wingGroup, outerGroup, side] of [
    [leftWing, leftWingOuter, -1],
    [rightWing, rightWingOuter, 1],
  ] as const) {
    // Feathered shoulder cap & leading-edge wing arm
    const shoulderCap = new THREE.Mesh(shoulderCapGeo, plumageMat);
    shoulderCap.scale.set(1.14, 0.44, 0.94);
    shoulderCap.position.set(side * 0.055, 0.01, -0.012);
    shoulderCap.castShadow = true;
    wingGroup.add(shoulderCap);

    const innerArm = new THREE.Mesh(innerArmGeo, plumageMat);
    innerArm.rotation.z = Math.PI / 2;
    innerArm.scale.set(0.76, 1.0, 1.15);
    innerArm.position.set(side * 0.088, 0.004, 0.012);
    innerArm.castShadow = true;
    wingGroup.add(innerArm);

    // 5 overlapping barred secondary flight feathers extending backward (-Z)
    for (let s = 0; s < 5; s++) {
      const frac = s / 4;
      const sec = new THREE.Mesh(
        secondaryGeo,
        s % 2 === 0 ? wingFeatherMat : wingCovertMat
      );
      sec.position.set(side * (0.025 + frac * 0.135), 0.002 - frac * 0.003, 0.014);
      sec.rotation.set(Math.PI / 2 + 0.06, -side * (0.04 + frac * 0.08), 0);
      sec.scale.set(1, 0.94 + Math.sin(frac * Math.PI) * 0.08, 1);
      sec.castShadow = true;
      wingGroup.add(sec);
    }

    // Tier 1 & Tier 2 wing covert feathers layering cleanly over the secondaries
    for (let m = 0; m < 4; m++) {
      const frac = m / 3;
      const med = new THREE.Mesh(medianCovertGeo, wingCovertMat);
      med.position.set(side * (0.028 + frac * 0.122), 0.01, 0.013);
      med.rotation.set(Math.PI / 2 + 0.07, -side * (0.04 + frac * 0.07), 0);
      wingGroup.add(med);
    }
    for (let c = 0; c < 4; c++) {
      const frac = c / 3;
      const cov = new THREE.Mesh(covertFeatherGeo, plumageMat);
      cov.position.set(side * (0.032 + frac * 0.115), 0.017, 0.012);
      cov.rotation.set(Math.PI / 2 + 0.08, -side * (0.05 + frac * 0.07), 0);
      wingGroup.add(cov);
    }

    // Outer wrist leading-edge hand + 6 fanned slotted primary flight feathers
    const outerHand = new THREE.Mesh(outerHandGeo, wingCovertMat);
    outerHand.rotation.z = Math.PI / 2;
    outerHand.scale.set(0.7, 1.0, 1.08);
    outerHand.position.set(side * 0.048, 0.0, 0.0);
    outerHand.castShadow = true;
    outerGroup.add(outerHand);

    for (let p = 0; p < 6; p++) {
      const frac = p / 5;
      const pf = new THREE.Mesh(
        primaryGeo,
        p % 2 === 1 ? wingCovertMat : wingFeatherMat
      );
      const fanAngle = 0.12 + frac * 0.72;
      pf.position.set(side * (0.012 + frac * 0.072), 0.002 + frac * 0.005, 0.004 - frac * 0.012);
      pf.rotation.order = 'YXZ';
      pf.rotation.set(
        Math.PI / 2 + 0.04 - frac * 0.06,
        -side * fanAngle,
        side * (0.03 + frac * 0.07)
      );
      const lenScale = 0.98 - Math.pow(frac, 1.35) * 0.34;
      pf.scale.set(1 - frac * 0.18, lenScale, 1);
      pf.castShadow = true;
      outerGroup.add(pf);
    }
  }

  // 5. Sculpted Owl Head, Concentric Textured Facial Discs, Feathered Brows, Glossy Eyes & Hooked Beak
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.455, 0.014);
  bodyGroup.add(headGroup);

  const craniumGeo = track(new THREE.SphereGeometry(0.126, 30, 24, Math.PI / 2));
  const cranium = new THREE.Mesh(craniumGeo, plumageMat);
  cranium.scale.set(1.12, 0.92, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Plump feathered cheek ruffs framing the lower jaw
  const cheekGeo = track(new THREE.SphereGeometry(0.062, 16, 12, Math.PI / 2));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, plumageMat);
    cheek.scale.set(1.06, 0.84, 0.84);
    cheek.position.set(side * 0.076, -0.028, 0.046);
    headGroup.add(cheek);
  }

  // Gently dished circular facial disc pad preserving concentric planar radial UVs
  const discPadGeo = track(new THREE.CircleGeometry(0.066, 28));
  const discPos = discPadGeo.attributes.position;
  for (let i = 0; i < discPos.count; i++) {
    const px = discPos.getX(i);
    const py = discPos.getY(i);
    const rNorm = Math.min(1, Math.hypot(px, py) / 0.066);
    discPos.setZ(i, Math.sin(rNorm * Math.PI * 0.72) * 0.014 - rNorm * rNorm * 0.004);
  }
  discPadGeo.computeVertexNormals();

  const discRuffGeo = track(new THREE.TorusGeometry(0.061, 0.013, 10, 26));
  const eyeRingGeo = track(new THREE.TorusGeometry(0.0285, 0.0042, 8, 22));
  const browFeatherGeo = createFeatherGeo(0.064, 0.024, 0.005);
  const lorePlumeGeo = createFeatherGeo(0.036, 0.014, 0.004);
  const irisGeo = track(new THREE.SphereGeometry(0.0275, 18, 14));
  const pupilGeo = track(new THREE.SphereGeometry(0.0165, 14, 12));
  const glintBigGeo = track(new THREE.SphereGeometry(0.0062, 8, 8));
  const glintSmallGeo = track(new THREE.SphereGeometry(0.0032, 6, 6));
  const eyelidGeo = track(
    new THREE.SphereGeometry(0.0305, 14, 10, Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.56)
  );
  const tuftGeo = createFeatherGeo(0.092, 0.03, 0.006);

  const leftEyelid = new THREE.Group();
  const rightEyelid = new THREE.Group();
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();

  for (const [side, eyelidPivot, earPivot] of [
    [-1, leftEyelid, leftEar],
    [1, rightEyelid, rightEar],
  ] as const) {
    // Textured radial facial disc feather dish
    const discPad = new THREE.Mesh(discPadGeo, discPadMat);
    discPad.scale.set(0.95, 1.05, 1.0);
    discPad.position.set(side * 0.047, 0.009, 0.106);
    discPad.rotation.y = side * 0.18;
    headGroup.add(discPad);

    // 3D feathered ruff rim framing the outer disc edge
    const discRuff = new THREE.Mesh(discRuffGeo, wingCovertMat);
    discRuff.scale.set(0.95, 1.05, 0.72);
    discRuff.position.set(side * 0.048, 0.009, 0.099);
    discRuff.rotation.y = side * 0.18;
    headGroup.add(discRuff);

    // Sculpted 2-feather expressive V-brow ridge & nasal lore bristles
    for (let b = 0; b < 2; b++) {
      const brow = new THREE.Mesh(
        browFeatherGeo,
        b === 0 ? wingFeatherMat : wingCovertMat
      );
      brow.position.set(side * (0.016 + b * 0.02), 0.033 + b * 0.009, 0.12 - b * 0.004);
      brow.rotation.order = 'YXZ';
      brow.rotation.set(0.14, side * (0.22 + b * 0.12), side * (Math.PI * 0.5 + 0.36 - b * 0.06));
      brow.scale.set(1, 0.94 - b * 0.14, 1);
      headGroup.add(brow);
    }

    const lore = new THREE.Mesh(lorePlumeGeo, trouserMat);
    lore.position.set(side * 0.013, 0.005, 0.118);
    lore.rotation.order = 'YXZ';
    lore.rotation.set(0.2, side * 0.22, side * (Math.PI * 0.5 - 0.72));
    headGroup.add(lore);

    // Dark orbital eyeliner rim + glossy amber-gold owl eye
    const eyeRing = new THREE.Mesh(eyeRingGeo, beakMat);
    eyeRing.position.set(side * 0.047, 0.014, 0.114);
    eyeRing.rotation.y = side * 0.14;
    headGroup.add(eyeRing);

    const iris = new THREE.Mesh(irisGeo, amberEyeMat);
    iris.scale.set(1, 1, 0.76);
    iris.position.set(side * 0.047, 0.014, 0.107);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, beakMat);
    pupil.scale.set(1, 1, 0.72);
    pupil.position.set(side * 0.047, 0.014, 0.118);
    headGroup.add(pupil);

    const glintA = new THREE.Mesh(glintBigGeo, mats.furWhite);
    glintA.position.set(side * 0.053, 0.021, 0.13);
    headGroup.add(glintA);

    const glintB = new THREE.Mesh(glintSmallGeo, mats.furWhite);
    glintB.position.set(side * 0.042, 0.008, 0.129);
    headGroup.add(glintB);

    // Upper eyelid pivoted around eye center for natural blinking
    eyelidPivot.position.set(side * 0.047, 0.014, 0.107);
    eyelidPivot.rotation.x = -1.04;
    const lidMesh = new THREE.Mesh(eyelidGeo, plumageMat);
    lidMesh.scale.set(1, 1, 0.8);
    eyelidPivot.add(lidMesh);
    headGroup.add(eyelidPivot);

    // Layered 3-blade feathered ear-horn tuft (sweeping cleanly along crown)
    earPivot.position.set(side * 0.068, 0.09, 0.012);
    earPivot.rotation.set(-0.24, 0, -side * 0.44);
    headGroup.add(earPivot);

    const tuftMain = new THREE.Mesh(tuftGeo, wingFeatherMat);
    tuftMain.rotation.x = Math.PI;
    earPivot.add(tuftMain);

    const tuftMid = new THREE.Mesh(tuftGeo, wingCovertMat);
    tuftMid.scale.set(0.84, 0.84, 0.9);
    tuftMid.position.set(-side * 0.006, 0.007, 0.005);
    tuftMid.rotation.set(Math.PI + 0.06, 0, -side * 0.12);
    earPivot.add(tuftMid);

    const tuftInner = new THREE.Mesh(tuftGeo, plumageMat);
    tuftInner.scale.set(0.68, 0.66, 0.85);
    tuftInner.position.set(-side * 0.011, 0.012, 0.009);
    tuftInner.rotation.set(Math.PI + 0.1, 0, -side * 0.22);
    earPivot.add(tuftInner);
  }

  // Two-Part Cere Bridge + Curved Hooked Raptor Beak
  const cereGeo = track(new THREE.SphereGeometry(0.019, 12, 10));
  const cere = new THREE.Mesh(cereGeo, cereMat);
  cere.scale.set(1.06, 0.76, 0.86);
  cere.position.set(0, 0.004, 0.114);
  headGroup.add(cere);

  const beakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.0),
    new THREE.Vector3(0, -0.006, 0.024),
    new THREE.Vector3(0, -0.023, 0.041),
    new THREE.Vector3(0, -0.042, 0.044),
  ]);
  const beakGeo = track(
    createTaperedCurveGeometry(beakCurve, 12, 12, (t) => 0.0185 * Math.pow(1 - t * 0.92, 1.15))
  );
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0, -0.002, 0.112);
  headGroup.add(beak);

  return {
    group,
    bodyGroup,
    headGroup,
    leftWing,
    rightWing,
    leftWingOuter,
    rightWingOuter,
    tailGroup,
    legsGroup,
    leftEyelid,
    rightEyelid,
    leftEar,
    rightEar,
    disposables,
  };
}

export function createCandyCane(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  // 1. Sculpted J-Hook Candy Cane (buried shaft from y = -0.22 up into a true semicircular hook)
  const hookRadius = 0.225;
  const hookCenterX = hookRadius;
  const hookBaseY = 1.08;
  const curvePts: THREE.Vector3[] = [
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(0, 0.72, 0),
    new THREE.Vector3(0, hookBaseY, 0),
  ];
  for (let i = 1; i <= 12; i++) {
    const ang = Math.PI - (i / 12) * Math.PI;
    curvePts.push(
      new THREE.Vector3(
        hookCenterX + Math.cos(ang) * hookRadius,
        hookBaseY + Math.sin(ang) * hookRadius,
        0
      )
    );
  }
  curvePts.push(new THREE.Vector3(hookRadius * 2, hookBaseY - 0.14, 0));

  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.5);
  const caneRadius = 0.088;
  const caneGeo = createTaperedCurveGeometry(
    curve,
    96,
    28,
    (t) => {
      // Smooth rounded peppermint tip dome at the hook end
      if (t > 0.962) {
        const u = (t - 0.962) / 0.038;
        return caneRadius * Math.cos(Math.min(1, u) * Math.PI * 0.48);
      }
      return caneRadius;
    },
    true
  );
  const cane = new THREE.Mesh(caneGeo, mats.candyStripe);
  cane.castShadow = true;
  cane.receiveShadow = true;
  group.add(cane);

  // 2. Compacted snowbank collar hugging the cane entry point so it looks firmly jammed in snow
  const snowCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.055, 12, 22),
    mats.snow
  );
  snowCollar.rotation.x = Math.PI / 2;
  snowCollar.scale.set(1.1, 1.0, 0.65);
  snowCollar.position.y = 0.035;
  snowCollar.receiveShadow = true;
  group.add(snowCollar);

  for (let m = 0; m < 5; m++) {
    const ang = (m / 5) * Math.PI * 2 + 0.35;
    const dist = 0.12 + (m % 2) * 0.04;
    const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 1), mats.snow);
    clump.scale.set(1.35, 0.52, 1.15);
    clump.position.set(Math.cos(ang) * dist, 0.028, Math.sin(ang) * dist);
    clump.rotation.y = ang;
    clump.receiveShadow = true;
    group.add(clump);
  }

  // 3. Sculpted Satin Ribbon Bow + Tails + Holly Sprig wrapped snugly at y = 0.88
  const ribbonCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.093, 0.093, 0.068, 22),
    mats.ribbonGreen
  );
  ribbonCollar.position.y = 0.88;
  group.add(ribbonCollar);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.88, 0.09);
  group.add(bowGroup);

  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.024, 12, 24), mats.ribbonGreen);
    loop.scale.set(1.28, 0.82, 0.65);
    loop.position.set(side * 0.095, 0.025, 0);
    loop.rotation.z = side * 0.28;
    loop.rotation.y = -side * 0.25;
    bowGroup.add(loop);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.014), mats.ribbonGreen);
    tail.position.set(side * 0.062, -0.11, 0.01);
    tail.rotation.z = side * 0.32;
    tail.rotation.x = -0.14;
    bowGroup.add(tail);
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), mats.ribbonGreen);
  knot.scale.set(1.0, 0.9, 0.85);
  bowGroup.add(knot);

  // Tiny festive red holly berries nestled in the ribbon knot
  for (const [bx, by, bz] of [
    [-0.018, 0.018, 0.036],
    [0.018, 0.015, 0.036],
    [0.0, -0.012, 0.038],
  ]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), mats.festiveRed);
    berry.position.set(bx, by, bz);
    bowGroup.add(berry);
  }

  return group;
}

export function createGiftBox(
  mats: SharedSceneMaterials,
  boxColor: number,
  ribbonColor: number,
  size = 0.48
): THREE.Group {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.42,
    metalness: 0.06,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.24,
    metalness: 0.72,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.88, size), boxMat);
  body.position.y = (size * 0.88) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.07, size * 0.18, size * 1.07), boxMat);
  lid.position.y = size * 0.88;
  lid.castShadow = true;
  group.add(lid);

  const rib1 = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.09, size * 0.99, size * 0.17),
    ribMat
  );
  rib1.position.y = (size * 0.96) / 2;
  group.add(rib1);

  const rib2 = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.17, size * 0.99, size * 1.09),
    ribMat
  );
  rib2.position.y = (size * 0.96) / 2;
  group.add(rib2);

  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(size * 0.14, size * 0.032, 64, 16), ribMat);
  bow.position.y = size * 1.02;
  bow.rotation.x = Math.PI / 2;
  group.add(bow);

  void mats;
  return group;
}

export function createStump(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  const stumpPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.02, 0.0),
    new THREE.Vector2(0.84, 0.22),
    new THREE.Vector2(0.75, 0.48),
    new THREE.Vector2(0.78, 0.68),
    new THREE.Vector2(0.0, 0.68),
  ];
  const stumpBody = new THREE.Mesh(new THREE.LatheGeometry(stumpPoints, 48), mats.bark);
  stumpBody.castShadow = true;
  stumpBody.receiveShadow = true;
  group.add(stumpBody);

  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(0.77, 48), mats.stumpTop);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = 0.682;
  topDisc.receiveShadow = true;
  group.add(topDisc);

  const snowPatch = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), mats.snow);
  snowPatch.scale.set(1.4, 0.42, 1.1);
  snowPatch.position.set(-0.44, 0.64, 0.34);
  group.add(snowPatch);
  return group;
}

export function createDrum(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.62, 48), mats.walnut);
  shell.position.y = 0.31;
  shell.castShadow = true;
  shell.receiveShadow = true;
  shell.userData.heroShadow = true;
  group.add(shell);

  for (const ry of [0.06, 0.59]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 20, 56), mats.brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = ry;
    group.add(rim);
  }

  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 14), mats.brass);
    rod.position.set(Math.cos(ang) * 0.7, 0.32, Math.sin(ang) * 0.7);
    group.add(rod);
  }

  return group;
}

export function createLadder(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();
  const railGeo = new THREE.CylinderGeometry(0.055, 0.06, 4.1, 20);

  for (const side of [-0.36, 0.36]) {
    const rail = new THREE.Mesh(railGeo, mats.walnut);
    rail.position.set(side, 2.05, 0);
    rail.castShadow = true;
    group.add(rail);
  }

  const rungGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.74, 20);
  for (let i = 0; i < 7; i++) {
    const rung = new THREE.Mesh(rungGeo, mats.walnut);
    rung.rotation.z = Math.PI / 2;
    rung.position.y = 0.45 + i * 0.54;
    rung.castShadow = true;
    group.add(rung);
  }

  return group;
}

export interface MergedMaterialBucket {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
}

function normalizeGeoForMerge(
  srcGeo: THREE.BufferGeometry,
  matrix: THREE.Matrix4
): THREE.BufferGeometry {
  const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  g.applyMatrix4(matrix);
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const pos = g.getAttribute('position');
  if (!g.getAttribute('uv') && pos) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      g.deleteAttribute(attrName);
    }
  }
  g.morphAttributes = {};
  g.morphTargetsRelative = false;
  return g;
}

export function extractMergedBucketsFromPrototype(
  root: THREE.Group,
  options?: {
    isLow?: boolean;
    heroShadowMeshes?: Set<THREE.Object3D>;
    keepPredicate?: (obj: THREE.Object3D) => boolean;
    removeExtracted?: boolean;
  }
): MergedMaterialBucket[] {
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const isLow = options?.isLow ?? false;
  const heroSet = options?.heroShadowMeshes;
  const keepPred = options?.keepPredicate;

  type BucketAcc = {
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geos: THREE.BufferGeometry[];
  };
  const buckets = new Map<string, BucketAcc>();
  const meshesToRemove: THREE.Mesh[] = [];
  const sourceGeosToDispose = new Set<THREE.BufferGeometry>();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (keepPred && keepPred(obj)) return;
    if (Array.isArray(obj.material) || !obj.material) return;

    const castShadow = isLow ? (heroSet ? heroSet.has(obj) : false) : obj.castShadow;
    const receiveShadow = obj.receiveShadow;
    const mat = obj.material;
    const key = `${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;

    const relMatrix = invRoot.clone().multiply(obj.matrixWorld);
    const prepared = normalizeGeoForMerge(obj.geometry, relMatrix);

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, castShadow, receiveShadow, geos: [] };
      buckets.set(key, bucket);
    }
    bucket.geos.push(prepared);
    meshesToRemove.push(obj);
    sourceGeosToDispose.add(obj.geometry);
  });

  if (options?.removeExtracted) {
    for (const m of meshesToRemove) {
      m.parent?.remove(m);
    }
    // Prune empty static child groups (bottom-up)
    const pruneEmpty = (parent: THREE.Object3D) => {
      for (let i = parent.children.length - 1; i >= 0; i--) {
        const c = parent.children[i];
        if (c instanceof THREE.Group) {
          pruneEmpty(c);
          if (c.children.length === 0) {
            parent.remove(c);
          }
        }
      }
    };
    pruneEmpty(root);
    for (const g of sourceGeosToDispose) {
      g.dispose();
    }
  }

  const result: MergedMaterialBucket[] = [];
  for (const b of buckets.values()) {
    if (b.geos.length === 0) continue;
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (b.geos.length > 1) {
      b.geos.forEach((g) => g.dispose());
    }
    if (!merged) continue;
    result.push({
      geo: merged,
      mat: b.mat,
      castShadow: b.castShadow,
      receiveShadow: b.receiveShadow,
    });
  }

  return result;
}

export function mergeStaticGroupByMaterial(
  root: THREE.Group,
  options?: {
    isLow?: boolean;
    heroShadowMeshes?: Set<THREE.Object3D>;
    keepPredicate?: (obj: THREE.Object3D) => boolean;
  }
): THREE.BufferGeometry[] {
  const buckets = extractMergedBucketsFromPrototype(root, {
    ...options,
    removeExtracted: true,
  });
  const createdGeos: THREE.BufferGeometry[] = [];
  for (const b of buckets) {
    const mesh = new THREE.Mesh(b.geo, b.mat);
    mesh.castShadow = b.castShadow;
    mesh.receiveShadow = b.receiveShadow;
    root.add(mesh);
    createdGeos.push(b.geo);
  }
  return createdGeos;
}

export interface InstancedGiftBoxSpec {
  pos: [number, number, number];
  ry: number;
  boxColor: number;
  ribbonColor: number;
  size: number;
}

export function createInstancedGiftBoxes(
  specs: InstancedGiftBoxSpec[],
  isLow = false
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  if (specs.length === 0) {
    return { group, dispose: () => {} };
  }

  // Build unit-sized (size = 1.0) merged box & ribbon geometries once for all instances
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.06,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.72,
  });

  const body = new THREE.BoxGeometry(1, 0.88, 1);
  body.translate(0, 0.44, 0);
  const lid = new THREE.BoxGeometry(1.07, 0.18, 1.07);
  lid.translate(0, 0.88, 0);
  const boxGeo = toMergedNonIndexed([body, lid]);

  const rib1 = new THREE.BoxGeometry(1.09, 0.99, 0.17);
  rib1.translate(0, 0.48, 0);
  const rib2 = new THREE.BoxGeometry(0.17, 0.99, 1.09);
  rib2.translate(0, 0.48, 0);
  const bow = new THREE.TorusKnotGeometry(0.14, 0.032, isLow ? 32 : 56, isLow ? 10 : 14);
  bow.rotateX(Math.PI / 2);
  bow.translate(0, 1.02, 0);
  const ribGeo = toMergedNonIndexed([rib1, rib2, bow]);

  const boxInst = new THREE.InstancedMesh(boxGeo, boxMat, specs.length);
  boxInst.castShadow = !isLow;
  boxInst.receiveShadow = true;

  const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, specs.length);
  ribInst.castShadow = false;
  ribInst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
    dummy.rotation.set(0, s.ry, 0);
    dummy.scale.setScalar(s.size);
    dummy.updateMatrix();

    boxInst.setMatrixAt(i, dummy.matrix);
    ribInst.setMatrixAt(i, dummy.matrix);

    color.setHex(s.boxColor);
    boxInst.setColorAt(i, color);
    color.setHex(s.ribbonColor);
    ribInst.setColorAt(i, color);
  }

  boxInst.instanceMatrix.needsUpdate = true;
  ribInst.instanceMatrix.needsUpdate = true;
  if (boxInst.instanceColor) boxInst.instanceColor.needsUpdate = true;
  if (ribInst.instanceColor) ribInst.instanceColor.needsUpdate = true;
  boxInst.computeBoundingSphere();
  ribInst.computeBoundingSphere();

  group.add(boxInst, ribInst);

  return {
    group,
    dispose: () => {
      boxGeo.dispose();
      ribGeo.dispose();
      boxMat.dispose();
      ribMat.dispose();
    },
  };
}

export interface InstancedCandyCaneSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  scale?: number;
}

export function createInstancedCandyCanes(
  mats: SharedSceneMaterials,
  specs: InstancedCandyCaneSpec[],
  isLow = false
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  if (specs.length === 0) {
    return { group, dispose: () => {} };
  }

  const proto = createCandyCane(mats);
  const buckets = extractMergedBucketsFromPrototype(proto, {
    isLow,
    removeExtracted: true,
  });

  const dummy = new THREE.Object3D();
  const createdGeos: THREE.BufferGeometry[] = [];

  for (const b of buckets) {
    const inst = new THREE.InstancedMesh(b.geo, b.mat, specs.length);
    inst.castShadow = b.castShadow;
    inst.receiveShadow = b.receiveShadow;
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      dummy.scale.setScalar(s.scale ?? 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
    createdGeos.push(b.geo);
  }

  return {
    group,
    dispose: () => {
      createdGeos.forEach((g) => g.dispose());
    },
  };
}

export interface InstancedStumpSpec {
  pos: [number, number, number];
  ry: number;
  scale?: number;
}

export function createInstancedStumps(
  mats: SharedSceneMaterials,
  specs: InstancedStumpSpec[],
  isLow = false
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  if (specs.length === 0) {
    return { group, dispose: () => {} };
  }

  const proto = createStump(mats);
  const buckets = extractMergedBucketsFromPrototype(proto, {
    isLow,
    removeExtracted: true,
  });

  const dummy = new THREE.Object3D();
  const createdGeos: THREE.BufferGeometry[] = [];

  for (const b of buckets) {
    const inst = new THREE.InstancedMesh(b.geo, b.mat, specs.length);
    inst.castShadow = b.castShadow;
    inst.receiveShadow = b.receiveShadow;
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(0, s.ry, 0);
      dummy.scale.setScalar(s.scale ?? 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
    createdGeos.push(b.geo);
  }

  return {
    group,
    dispose: () => {
      createdGeos.forEach((g) => g.dispose());
    },
  };
}

