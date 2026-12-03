import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WheelSlice } from '../types/roleta';
import {
  createCarvedWheelBackTexture,
  createHubButtonTexture,
  createPlazaFloorTexture,
  createWheelFaceTexture,
  createWoodTexture,
} from './roletaTextures';
import { createInstancedGiftBoxes, SharedSceneMaterials } from './roletaCharacters';

export interface MarqueeBulb {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  index: number;
}

export const WHEEL_SCALE = 1.0;
export const WHEEL_PLAZA_RADIUS = 4.75;
export const WHEEL_CENTER_Y = 3.52;
export const WHEEL_DISC_RADIUS = 2.65;
export const WHEEL_RIM_RADIUS = 2.76;
export const WHEEL_HUB_RADIUS = 0.72;
export const WHEEL_FRONT_Z = 0.24;
export const WHEEL_HUB_FACE_Z = 0.282;

export interface WheelRig {
  root: THREE.Group;
  wheelAssembly: THREE.Group;
  wheelDiscGroup: THREE.Group;
  clapperPivot: THREE.Group;
  hubMesh: THREE.Mesh;
  marqueeBulbs: MarqueeBulb[];
  setScale: (s: number) => void;
  getScale: () => number;
  updateSlices: (slices: WheelSlice[], maxAnisotropy: number) => void;
  updateMarquee: (elapsed: number, spinning: boolean) => void;
  setShadowTier: (lowMode: boolean) => void;
  setQualityTier: (lowMode: boolean, maxAnisotropy: number) => void;
  dispose: () => void;
}

const MARQUEE_COLORS = [0xffdf6b, 0xff4b5c, 0x38d399, 0x60a5fa, 0xfbbf24, 0xf472b6];

function addMergedPart(
  list: THREE.Mesh[],
  geometry: THREE.BufferGeometry,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry);
  mesh.position.set(px, py, pz);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  list.push(mesh);
  return mesh;
}

function mergeMeshBatch(
  meshes: THREE.Mesh[],
  keepUv: boolean
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i];
    m.updateMatrix();
    const raw = m.geometry;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    g.applyMatrix4(m.matrix);
    if (!keepUv) {
      if (g.attributes.uv) g.deleteAttribute('uv');
    } else if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (g.attributes.tangent) g.deleteAttribute('tangent');
    if (g.attributes.color) g.deleteAttribute('color');
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) {
    parts[i].dispose();
  }
  return merged ?? new THREE.BufferGeometry();
}

export function buildWheelRig(
  slices: WheelSlice[],
  mats: SharedSceneMaterials,
  maxAnisotropy: number,
  isLow = false
): WheelRig {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const tempSourceGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackTemp = <T extends THREE.BufferGeometry>(g: T): T => {
    tempSourceGeos.push(g);
    return g;
  };

  const ringSegs = isLow ? 36 : 64;
  const drumSegs = isLow ? 32 : 56;
  const latheSegs = isLow ? 22 : 40;
  const boxSegs = isLow ? 2 : 3;

  const root = new THREE.Group();
  root.name = 'Roleta_Natalina_Principal';

  const wheelAssembly = new THREE.Group();
  wheelAssembly.name = 'Conjunto_Roleta_Principal';
  wheelAssembly.scale.setScalar(1.0);
  wheelAssembly.position.y = 0;
  root.add(wheelAssembly);

  const wheelCenterY = 3.52;
  const wheelRadius = 2.65;
  const rimRadius = 2.76;

  // Lightweight Wheel-Specific Material Pairs (Médio = Phong/Lambert zero-IBL, Alto = full PBR)
  const wheelWalnutMatLow = new THREE.MeshPhongMaterial({
    map: mats.walnut.map,
    specular: 0x3b2416,
    shininess: 14,
    emissive: 0x0c0603,
    emissiveIntensity: 0.25,
  });
  const wheelGoldMatLow = new THREE.MeshPhongMaterial({
    color: 0xeab646,
    specular: 0xfff3b8,
    shininess: 46,
    emissive: 0x5c3e10,
    emissiveIntensity: 0.52,
  });
  const wheelRedMatLow = new THREE.MeshLambertMaterial({
    color: 0xa8161e,
  });
  const wheelPineMatLow = new THREE.MeshLambertMaterial({
    color: 0x225538,
  });
  disposableMats.push(wheelWalnutMatLow, wheelGoldMatLow, wheelRedMatLow, wheelPineMatLow);

  const walnutMatRefs: THREE.Mesh[] = [];
  const brassMatRefs: Array<THREE.Mesh | THREE.InstancedMesh> = [];
  const redMatRefs: THREE.Mesh[] = [];
  const pineMatRefs: Array<THREE.Mesh | THREE.InstancedMesh> = [];

  const initialWalnutMat: THREE.Material = isLow ? wheelWalnutMatLow : mats.walnut;
  const initialBrassMat: THREE.Material = isLow ? wheelGoldMatLow : mats.brass;
  const initialRedMat: THREE.Material = isLow ? wheelRedMatLow : mats.festiveRed;
  const initialPineMat: THREE.Material = isLow ? wheelPineMatLow : mats.pineGreen;

  // 1. Circular Paved Stone Plaza Floor + Stepped Walnut Stage + Rear A-Frame Axle Tower
  const plazaFloorTex = createPlazaFloorTexture(maxAnisotropy);
  const plazaFloorMatHigh = new THREE.MeshStandardMaterial({
    map: plazaFloorTex,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const plazaFloorMatLow = new THREE.MeshLambertMaterial({
    map: plazaFloorTex,
  });
  const plazaStoneMatHigh = new THREE.MeshStandardMaterial({
    color: 0x8c7b6b,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.3,
  });
  const plazaStoneMatLow = new THREE.MeshLambertMaterial({
    color: 0x8c7b6b,
  });
  disposableMats.push(plazaFloorMatHigh, plazaFloorMatLow, plazaStoneMatHigh, plazaStoneMatLow);

  const plazaBaseGeo = trackGeo(
    new THREE.CylinderGeometry(WHEEL_PLAZA_RADIUS, WHEEL_PLAZA_RADIUS + 0.12, 0.14, ringSegs)
  );
  const plazaBase = new THREE.Mesh(plazaBaseGeo, isLow ? plazaStoneMatLow : plazaStoneMatHigh);
  plazaBase.name = 'Piso_Circular_Praca_Roleta';
  plazaBase.position.set(0, 0.0, 0);
  plazaBase.receiveShadow = true;
  root.add(plazaBase);

  const plazaSurfaceGeo = trackGeo(new THREE.CircleGeometry(WHEEL_PLAZA_RADIUS - 0.04, ringSegs));
  const plazaSurface = new THREE.Mesh(plazaSurfaceGeo, isLow ? plazaFloorMatLow : plazaFloorMatHigh);
  plazaSurface.rotation.x = -Math.PI / 2;
  plazaSurface.position.set(0, 0.072, 0);
  plazaSurface.receiveShadow = true;
  root.add(plazaSurface);

  const plazaCurbGeo = trackGeo(
    new THREE.TorusGeometry(WHEEL_PLAZA_RADIUS - 0.01, 0.055, isLow ? 8 : 10, ringSegs)
  );
  const plazaCurb = new THREE.Mesh(plazaCurbGeo, isLow ? plazaStoneMatLow : plazaStoneMatHigh);
  plazaCurb.rotation.x = Math.PI / 2;
  plazaCurb.position.set(0, 0.055, 0);
  plazaCurb.receiveShadow = true;
  root.add(plazaCurb);

  // Merge static Walnut, Brass, and Festive Red frame/rim/stage parts to slash draw calls
  const heroWalnutParts: THREE.Mesh[] = [];
  const detailWalnutParts: THREE.Mesh[] = [];
  const heroBrassParts: THREE.Mesh[] = [];
  const detailBrassParts: THREE.Mesh[] = [];
  const staticBrassParts: THREE.Mesh[] = [];
  const staticRedParts: THREE.Mesh[] = [];

  // Two-tier stepped walnut & brass stage pedestal
  addMergedPart(
    heroWalnutParts,
    trackTemp(new RoundedBoxGeometry(4.61, 0.11, 1.5, boxSegs, 0.035)),
    0,
    0.125,
    -0.15
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new RoundedBoxGeometry(4.66, 0.028, 1.55, 2, 0.012)),
    0,
    0.085,
    -0.15
  );
  addMergedPart(
    heroWalnutParts,
    trackTemp(new RoundedBoxGeometry(4.35, 0.1, 1.23, boxSegs, 0.03)),
    0,
    0.22,
    -0.15
  );

  // Side plinth pads on upper deck
  const stanchionPlinthGeo = trackTemp(new RoundedBoxGeometry(0.51, 0.09, 0.69, 2, 0.025));
  const stanchionTrimGeo = trackTemp(new RoundedBoxGeometry(0.54, 0.022, 0.72, 2, 0.01));
  for (const sx of [-1.9, 1.9]) {
    addMergedPart(heroWalnutParts, stanchionPlinthGeo, sx, 0.31, -0.11);
    addMergedPart(staticBrassParts, stanchionTrimGeo, sx, 0.365, -0.11);
  }

  // Front centered ornate brass plaque cleanly mounted on lower stage front face
  addMergedPart(
    staticBrassParts,
    trackTemp(new RoundedBoxGeometry(1.38, 0.19, 0.05, 2, 0.02)),
    0,
    0.14,
    0.765
  );
  addMergedPart(
    staticRedParts,
    trackTemp(new RoundedBoxGeometry(1.24, 0.13, 0.055, 2, 0.01)),
    0,
    0.14,
    0.77
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.SphereGeometry(0.052, isLow ? 12 : 18, isLow ? 8 : 14)),
    0,
    0.14,
    0.798,
    0,
    0,
    0,
    1.1,
    1.1,
    0.45
  );
  const rivetGeo = trackTemp(new THREE.SphereGeometry(0.022, 8, 6));
  for (const rx of [-0.56, -0.28, 0.28, 0.56]) {
    addMergedPart(staticBrassParts, rivetGeo, rx, 0.14, 0.796);
  }

  // Turned brass & walnut corner bollards framing the 4 upper stage corners
  const bollardBaseGeo = trackTemp(new THREE.CylinderGeometry(0.055, 0.075, 0.18, isLow ? 10 : 18));
  const bollardCapGeo = trackTemp(new THREE.SphereGeometry(0.062, isLow ? 8 : 14, isLow ? 6 : 10));
  for (const bx of [-2.56, 2.56]) {
    for (const bz of [-0.84, 0.48]) {
      addMergedPart(detailWalnutParts, bollardBaseGeo, bx, 0.36, bz);
      addMergedPart(staticBrassParts, bollardCapGeo, bx, 0.47, bz);
    }
  }

  // Rear A-Frame Axle Support Tower
  addMergedPart(
    heroWalnutParts,
    trackTemp(new THREE.CylinderGeometry(0.13, 0.13, 0.41, isLow ? 14 : 24)),
    0,
    wheelCenterY,
    -0.575,
    Math.PI / 2,
    0,
    0
  );
  addMergedPart(
    heroBrassParts,
    trackTemp(new THREE.CylinderGeometry(0.22, 0.22, 0.16, isLow ? 16 : 26)),
    0,
    wheelCenterY,
    -0.68,
    Math.PI / 2,
    0,
    0
  );
  addMergedPart(
    detailWalnutParts,
    trackTemp(new THREE.SphereGeometry(0.14, isLow ? 12 : 18, isLow ? 8 : 12)),
    0,
    wheelCenterY,
    -0.77,
    0,
    0,
    0,
    1,
    1,
    0.6
  );
  addMergedPart(
    heroWalnutParts,
    trackTemp(new RoundedBoxGeometry(0.68, 0.28, 0.26, 2, 0.04)),
    0,
    3.48,
    -0.68
  );
  addMergedPart(
    heroWalnutParts,
    trackTemp(new RoundedBoxGeometry(1.94, 0.14, 0.16, 2, 0.025)),
    0,
    1.65,
    -0.72
  );

  const upAxis = new THREE.Vector3(0, 1, 0);
  const footCollarGeo = trackTemp(new THREE.CylinderGeometry(0.165, 0.185, 0.09, isLow ? 12 : 18));
  const gussetGeo = trackTemp(new THREE.CylinderGeometry(0.145, 0.145, 0.18, isLow ? 12 : 18));
  for (const sign of [-1, 1]) {
    const legStart = new THREE.Vector3(sign * 1.48, 0.26, -0.76);
    const legEnd = new THREE.Vector3(sign * 0.22, 3.46, -0.68);
    const legVec = new THREE.Vector3().subVectors(legEnd, legStart);
    const legLen = legVec.length();
    const legGeo = trackTemp(new THREE.CylinderGeometry(0.11, 0.145, legLen, isLow ? 14 : 22));
    const legMesh = new THREE.Mesh(legGeo);
    legMesh.position.copy(legStart).addScaledVector(legVec, 0.5);
    legMesh.quaternion.setFromUnitVectors(upAxis, legVec.clone().normalize());
    heroWalnutParts.push(legMesh);

    addMergedPart(staticBrassParts, footCollarGeo, sign * 1.48, 0.305, -0.76);

    const gussetMesh = new THREE.Mesh(gussetGeo);
    gussetMesh.position.set(sign * 0.93, 1.65, -0.72);
    gussetMesh.quaternion.copy(legMesh.quaternion);
    staticBrassParts.push(gussetMesh);
  }

  // Festive Wrapped Gift Boxes neatly organized around the stage base
  const stageGifts: Array<{
    pos: [number, number, number];
    ry: number;
    boxColor: number;
    ribbonColor: number;
    size: number;
  }> = [
    { pos: [-0.42, 0.27, 0.12], ry: 0.32, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.28 },
    { pos: [0.4, 0.27, 0.14], ry: -0.45, boxColor: 0x1e6b43, ribbonColor: 0xf6c445, size: 0.28 },
    { pos: [0.0, 0.27, -0.22], ry: 0.18, boxColor: 0x1d4ed8, ribbonColor: 0xf6c445, size: 0.26 },
    { pos: [-0.92, 0.27, 0.12], ry: -0.24, boxColor: 0x1e6b43, ribbonColor: 0xc82333, size: 0.35 },
    { pos: [0.92, 0.27, 0.12], ry: 0.38, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.36 },
    { pos: [-1.45, 0.27, 0.05], ry: 0.14, boxColor: 0x1d4ed8, ribbonColor: 0xf6c445, size: 0.42 },
    { pos: [1.45, 0.27, 0.05], ry: -0.22, boxColor: 0xd99b26, ribbonColor: 0xb91c1c, size: 0.42 },
    { pos: [-1.15, 0.072, 0.95], ry: 0.36, boxColor: 0x1e6b43, ribbonColor: 0xf6c445, size: 0.48 },
    { pos: [-1.15, 0.072 + 0.48 * 0.92, 0.95], ry: -0.28, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.3 },
    { pos: [-1.75, 0.072, 0.88], ry: -0.18, boxColor: 0xc82333, ribbonColor: 0x1e6b43, size: 0.42 },
    { pos: [1.15, 0.072, 0.95], ry: -0.32, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.48 },
    { pos: [1.75, 0.072, 0.88], ry: 0.24, boxColor: 0x1d4ed8, ribbonColor: 0xf6c445, size: 0.42 },
    { pos: [1.75, 0.072 + 0.42 * 0.92, 0.88], ry: -0.42, boxColor: 0x1e6b43, ribbonColor: 0xf6c445, size: 0.28 },
    { pos: [-2.4, 0.072, 0.15], ry: 0.28, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.38 },
    { pos: [2.4, 0.072, 0.15], ry: -0.36, boxColor: 0x1e6b43, ribbonColor: 0xf6c445, size: 0.38 },
    { pos: [-1.4, 0.072, -1.2], ry: 0.4, boxColor: 0x1e6b43, ribbonColor: 0xf6c445, size: 0.42 },
    { pos: [1.4, 0.072, -1.2], ry: -0.25, boxColor: 0xc82333, ribbonColor: 0xf6c445, size: 0.42 },
  ];

  const instancedStageGifts = createInstancedGiftBoxes(stageGifts, isLow);
  wheelAssembly.add(instancedStageGifts.group);

  // 2. Sleek Carved Walnut Frame + Clean Brass Inlay Border (lightweight & refined)
  addMergedPart(
    heroWalnutParts,
    trackTemp(new THREE.TorusGeometry(rimRadius, 0.108, isLow ? 10 : 18, ringSegs)),
    0,
    wheelCenterY,
    0.02
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.TorusGeometry(wheelRadius + 0.018, 0.025, isLow ? 6 : 10, ringSegs)),
    0,
    wheelCenterY,
    0.135
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.TorusGeometry(rimRadius + 0.092, 0.026, isLow ? 6 : 10, ringSegs)),
    0,
    wheelCenterY,
    0.065
  );
  if (!isLow) {
    addMergedPart(
      staticBrassParts,
      trackTemp(new THREE.TorusGeometry(wheelRadius + 0.048, 0.014, 8, ringSegs)),
      0,
      wheelCenterY,
      0.155
    );
  }

  // Rear solid walnut housing drum
  addMergedPart(
    heroWalnutParts,
    trackTemp(new THREE.CylinderGeometry(rimRadius + 0.06, rimRadius + 0.06, 0.2, drumSegs)),
    0,
    wheelCenterY,
    -0.12,
    Math.PI / 2,
    0,
    0
  );

  // Handcrafted carved wood backplate: ultra-lean 2-draw-call version for Médio, sculpted version for Alto
  const carvedBackTex = createCarvedWheelBackTexture(maxAnisotropy);
  const carvedBackMatHigh = new THREE.MeshStandardMaterial({
    map: carvedBackTex,
    roughness: 0.64,
    metalness: 0.03,
    envMapIntensity: 0.35,
  });
  const carvedBackMatLow = new THREE.MeshLambertMaterial({
    map: carvedBackTex,
  });

  const carvedCedarTex = createWoodTexture('#6b3b1f', '#3d1e0d', maxAnisotropy);
  const carvedCedarMat = new THREE.MeshStandardMaterial({
    map: carvedCedarTex,
    roughness: 0.6,
    metalness: 0.03,
    envMapIntensity: 0.36,
  });
  disposableMats.push(carvedBackMatHigh, carvedBackMatLow, carvedCedarMat);

  const rearCarvingGroup = new THREE.Group();
  rearCarvingGroup.name = 'Traseira_Madeira_Entalhada';
  rearCarvingGroup.position.set(0, wheelCenterY, 0);
  wheelAssembly.add(rearCarvingGroup);

  const rearBackplateGeo = trackGeo(new THREE.CircleGeometry(rimRadius - 0.02, ringSegs));
  const rearBackplate = new THREE.Mesh(
    rearBackplateGeo,
    isLow ? carvedBackMatLow : carvedBackMatHigh
  );
  rearBackplate.rotation.y = Math.PI;
  rearBackplate.position.z = -0.223;
  rearBackplate.receiveShadow = !isLow;
  rearCarvingGroup.add(rearBackplate);

  // Lightweight simple back moulding + hub cap for Médio
  const rearSimpleGroup = new THREE.Group();
  rearCarvingGroup.add(rearSimpleGroup);
  const rearSimpleTrimParts: THREE.Mesh[] = [];
  addMergedPart(
    rearSimpleTrimParts,
    trackTemp(new THREE.TorusGeometry(rimRadius - 0.03, 0.058, 8, ringSegs)),
    0,
    0,
    -0.228
  );
  addMergedPart(
    rearSimpleTrimParts,
    trackTemp(new THREE.CylinderGeometry(0.45, 0.62, 0.09, 20)),
    0,
    0,
    -0.255,
    -Math.PI / 2,
    0,
    0
  );
  const rearSimpleTrimMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(rearSimpleTrimParts, true)),
    initialWalnutMat
  );
  walnutMatRefs.push(rearSimpleTrimMesh);
  rearSimpleGroup.add(rearSimpleTrimMesh);
  rearSimpleGroup.visible = isLow;

  // Detailed sculpted rear wood carving for Alto (merged to minimize draw calls)
  const rearDetailedGroup = new THREE.Group();
  rearCarvingGroup.add(rearDetailedGroup);
  const rearDetailedWalnutParts: THREE.Mesh[] = [];
  const rearDetailedCedarParts: THREE.Mesh[] = [];

  addMergedPart(
    rearDetailedWalnutParts,
    trackTemp(new THREE.TorusGeometry(rimRadius - 0.03, 0.062, 12, ringSegs)),
    0,
    0,
    -0.228
  );
  addMergedPart(
    rearDetailedCedarParts,
    trackTemp(new THREE.TorusGeometry(1.72, 0.044, 10, drumSegs)),
    0,
    0,
    -0.228
  );
  addMergedPart(
    rearDetailedWalnutParts,
    trackTemp(new THREE.TorusGeometry(0.72, 0.048, 10, latheSegs)),
    0,
    0,
    -0.232
  );

  const rearHubBaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.66, 0.028),
    new THREE.Vector2(0.55, 0.038),
    new THREE.Vector2(0.52, 0.068),
    new THREE.Vector2(0.0, 0.072),
  ];
  addMergedPart(
    rearDetailedWalnutParts,
    trackTemp(new THREE.LatheGeometry(rearHubBaseProfile, latheSegs)),
    0,
    0,
    -0.22,
    -Math.PI / 2,
    0,
    0
  );

  const rearHubCedarProfile = [
    new THREE.Vector2(0.0, 0.062),
    new THREE.Vector2(0.44, 0.062),
    new THREE.Vector2(0.42, 0.088),
    new THREE.Vector2(0.32, 0.098),
    new THREE.Vector2(0.28, 0.122),
    new THREE.Vector2(0.0, 0.125),
  ];
  addMergedPart(
    rearDetailedCedarParts,
    trackTemp(new THREE.LatheGeometry(rearHubCedarProfile, latheSegs)),
    0,
    0,
    -0.22,
    -Math.PI / 2,
    0,
    0
  );

  const rosetteShape = new THREE.Shape();
  const petalCount = 8;
  const petalSteps = isLow ? 32 : 56;
  for (let i = 0; i <= petalSteps; i++) {
    const t = (i / petalSteps) * Math.PI * 2;
    const r = 0.21 + 0.075 * Math.abs(Math.cos((t * petalCount) / 2));
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) rosetteShape.moveTo(x, y);
    else rosetteShape.lineTo(x, y);
  }
  rosetteShape.closePath();
  const rosetteGeo = trackTemp(
    new THREE.ExtrudeGeometry(rosetteShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  rosetteGeo.center();
  addMergedPart(rearDetailedWalnutParts, rosetteGeo, 0, 0, -0.342);
  addMergedPart(
    rearDetailedCedarParts,
    trackTemp(new THREE.SphereGeometry(0.105, 18, 12)),
    0,
    0,
    -0.365,
    0,
    0,
    0,
    1,
    1,
    0.52
  );
  addMergedPart(
    rearDetailedWalnutParts,
    trackTemp(new THREE.SphereGeometry(0.042, 12, 10)),
    0,
    0,
    -0.405,
    0,
    0,
    0,
    1,
    1,
    0.65
  );

  const rearDetailedWalnutMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(rearDetailedWalnutParts, true)),
    initialWalnutMat
  );
  rearDetailedWalnutMesh.castShadow = !isLow;
  rearDetailedWalnutMesh.receiveShadow = !isLow;
  walnutMatRefs.push(rearDetailedWalnutMesh);

  const rearDetailedCedarMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(rearDetailedCedarParts, true)),
    carvedCedarMat
  );
  rearDetailedCedarMesh.castShadow = !isLow;
  rearDetailedCedarMesh.receiveShadow = !isLow;

  const instDummy = new THREE.Object3D();
  const rearRibGeo = trackGeo(new RoundedBoxGeometry(0.12, 1.98, 0.056, 2, 0.016));
  const rearDowelGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.038, 0.05, 10));
  const rearDiamondGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));

  const rearRibInst = new THREE.InstancedMesh(rearRibGeo, carvedCedarMat, 12);
  rearRibInst.castShadow = !isLow;
  rearRibInst.receiveShadow = !isLow;
  const rearDowelInst = new THREE.InstancedMesh(rearDowelGeo, initialWalnutMat, 12);
  rearDowelInst.castShadow = !isLow;
  const rearDiamondInst = new THREE.InstancedMesh(rearDiamondGeo, initialWalnutMat, 12);
  rearDiamondInst.castShadow = !isLow;

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    instDummy.position.set(cos * 1.71, sin * 1.71, -0.236);
    instDummy.rotation.set(0, 0, ang - Math.PI / 2);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    rearRibInst.setMatrixAt(i, instDummy.matrix);

    instDummy.position.set(cos * 2.66, sin * 2.66, -0.258);
    instDummy.rotation.set(Math.PI / 2, 0, 0);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    rearDowelInst.setMatrixAt(i, instDummy.matrix);

    instDummy.position.set(cos * 1.72, sin * 1.72, -0.258);
    instDummy.rotation.set(0, 0, ang - Math.PI / 2);
    instDummy.scale.set(0.85, 1.35, 0.42);
    instDummy.updateMatrix();
    rearDiamondInst.setMatrixAt(i, instDummy.matrix);
  }
  rearRibInst.instanceMatrix.needsUpdate = true;
  rearRibInst.computeBoundingSphere();
  rearDowelInst.instanceMatrix.needsUpdate = true;
  rearDowelInst.computeBoundingSphere();
  rearDiamondInst.instanceMatrix.needsUpdate = true;
  rearDiamondInst.computeBoundingSphere();

  rearDetailedGroup.add(
    rearDetailedWalnutMesh,
    rearDetailedCedarMesh,
    rearRibInst,
    rearDowelInst,
    rearDiamondInst
  );
  rearDetailedGroup.visible = !isLow;

  // 3. GPU-Driven Carnival Marquee Bulbs + Brass Cup Sockets & Alternating Star Studs
  // (No reflector torus rings & zero per-frame JS loop / bufferSubData upload!)
  const marqueeBulbs: MarqueeBulb[] = [];
  const bulbCount = isLow ? 24 : 32;
  const bulbGeo = trackGeo(
    new THREE.SphereGeometry(0.076, isLow ? 8 : 12, isLow ? 6 : 8)
  );
  const socketGeo = trackGeo(
    new THREE.CylinderGeometry(0.088, 0.058, 0.068, isLow ? 8 : 10)
  );
  const starStudGeo = trackGeo(new THREE.OctahedronGeometry(0.036, 0));

  const socketInst = new THREE.InstancedMesh(socketGeo, initialBrassMat, bulbCount);
  const starStudInst = new THREE.InstancedMesh(starStudGeo, initialBrassMat, bulbCount);
  brassMatRefs.push(socketInst, starStudInst);

  const bulbColorData = new Float32Array(bulbCount * 3);
  const bulbIndexData = new Float32Array(bulbCount);
  for (let i = 0; i < bulbCount; i++) {
    const col = new THREE.Color(MARQUEE_COLORS[i % MARQUEE_COLORS.length]);
    bulbColorData[i * 3] = col.r;
    bulbColorData[i * 3 + 1] = col.g;
    bulbColorData[i * 3 + 2] = col.b;
    bulbIndexData[i] = i;
  }
  const bulbColorAttr = new THREE.InstancedBufferAttribute(bulbColorData, 3);
  const bulbIdxAttr = new THREE.InstancedBufferAttribute(bulbIndexData, 1);
  bulbGeo.setAttribute('aBulbColor', bulbColorAttr);
  bulbGeo.setAttribute('aBulbIdx', bulbIdxAttr);

  const uMarqueeTime = { value: 0 };
  const uMarqueeSpin = { value: 0 };
  const bulbInstMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    fog: true,
  });
  bulbInstMat.customProgramCacheKey = () => 'wheel-marquee-basic-gpu-v2';
  bulbInstMat.onBeforeCompile = (shader) => {
    shader.uniforms.uMarqueeTime = uMarqueeTime;
    shader.uniforms.uMarqueeSpin = uMarqueeSpin;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uMarqueeTime;
uniform float uMarqueeSpin;
attribute vec3 aBulbColor;
attribute float aBulbIdx;
varying vec3 vBulbGlow;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float mqSpeed = mix(4.2, 18.5, uMarqueeSpin);
float mqWave = uMarqueeTime * mqSpeed;
float mqPhase = sin(mqWave - aBulbIdx * 0.45);
float mqShimmer = 0.35 * sin(uMarqueeTime * 8.0 + aBulbIdx * 1.2);
float mqThresh = mix(-0.1, -0.28, uMarqueeSpin);
float mqActive = smoothstep(mqThresh - 0.08, mqThresh + 0.08, mqPhase);
float mqIntensity = mix(1.05, 3.6 + mqShimmer * 1.2, mqActive);
vBulbGlow = aBulbColor * mqIntensity;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBulbGlow;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
diffuseColor.rgb = vBulbGlow;`
      );
  };
  disposableMats.push(bulbInstMat);

  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbInstMat, bulbCount);

  for (let i = 0; i < bulbCount; i++) {
    const ang = (i / bulbCount) * Math.PI * 2;
    const bx = Math.cos(ang) * rimRadius;
    const by = wheelCenterY + Math.sin(ang) * rimRadius;

    instDummy.position.set(bx, by, 0.168);
    instDummy.rotation.set(Math.PI / 2, 0, 0);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    socketInst.setMatrixAt(i, instDummy.matrix);

    instDummy.position.set(bx, by, 0.228);
    instDummy.rotation.set(0, 0, 0);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    bulbInst.setMatrixAt(i, instDummy.matrix);

    const midAng = ((i + 0.5) / bulbCount) * Math.PI * 2;
    const sx = Math.cos(midAng) * (rimRadius + 0.005);
    const sy = wheelCenterY + Math.sin(midAng) * (rimRadius + 0.005);

    instDummy.position.set(sx, sy, 0.155);
    instDummy.rotation.set(0, 0, midAng + Math.PI / 4);
    instDummy.scale.set(1.15, 1.15, 0.65);
    instDummy.updateMatrix();
    starStudInst.setMatrixAt(i, instDummy.matrix);
  }
  socketInst.instanceMatrix.needsUpdate = true;
  socketInst.computeBoundingSphere();
  bulbInst.instanceMatrix.needsUpdate = true;
  bulbInst.computeBoundingSphere();
  starStudInst.instanceMatrix.needsUpdate = true;
  starStudInst.computeBoundingSphere();
  wheelAssembly.add(socketInst, bulbInst, starStudInst);

  // Four Victorian ornate quadrant brass brackets (at 45°, 135°, 225°, 315°) merged cleanly
  const bracketPlateGeo = trackTemp(new RoundedBoxGeometry(0.18, 0.18, 0.06, 2, 0.02));
  const bracketGemGeo = trackTemp(new THREE.SphereGeometry(0.042, isLow ? 8 : 12, isLow ? 6 : 10));
  for (let q = 0; q < 4; q++) {
    const qAng = (q * Math.PI) / 2 + Math.PI / 4;
    const qx = Math.cos(qAng) * (rimRadius + 0.06);
    const qy = wheelCenterY + Math.sin(qAng) * (rimRadius + 0.06);
    addMergedPart(detailBrassParts, bracketPlateGeo, qx, qy, 0.11, 0, 0, qAng);
    if (q % 2 === 0) {
      addMergedPart(staticRedParts, bracketGemGeo, qx, qy, 0.145, 0, 0, 0, 1, 1, 0.5);
    } else {
      addMergedPart(staticBrassParts, bracketGemGeo, qx, qy, 0.145, 0, 0, 0, 1, 1, 0.5);
    }
  }

  // Festive 12 O'Clock Carved Brass Crown Crest & Evergreen Garland behind Clapper
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.TorusGeometry(0.5, 0.05, isLow ? 8 : 14, isLow ? 22 : 44, Math.PI)),
    0,
    wheelCenterY + rimRadius + 0.06,
    0.02
  );
  addMergedPart(
    detailWalnutParts,
    trackTemp(new THREE.CylinderGeometry(0.4, 0.46, 0.12, isLow ? 16 : 28)),
    0,
    wheelCenterY + rimRadius + 0.12,
    0.0,
    Math.PI / 2,
    0,
    0
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.OctahedronGeometry(0.12, 0)),
    0,
    wheelCenterY + rimRadius + 0.62,
    0.03,
    0,
    0,
    0,
    0.95,
    1.25,
    0.55
  );

  // Evergreen pine boughs & holly berries crowning the top arch
  const foliageCountPerSide = isLow ? 4 : 6;
  const foliageGeo = trackGeo(new THREE.SphereGeometry(0.125, isLow ? 7 : 12, isLow ? 6 : 10));
  const berryGeo = trackTemp(new THREE.SphereGeometry(0.05, isLow ? 6 : 10, isLow ? 5 : 8));
  const foliageInst = new THREE.InstancedMesh(
    foliageGeo,
    initialPineMat,
    foliageCountPerSide * 2
  );
  pineMatRefs.push(foliageInst);
  let folIdx = 0;
  for (const side of [-1, 1]) {
    for (let k = 0; k < foliageCountPerSide; k++) {
      const frac = foliageCountPerSide === 4 ? k * 0.125 : k * 0.08;
      const a = Math.PI / 2 - side * (0.13 + frac);
      const gx = Math.cos(a) * (rimRadius + 0.12);
      const gy = wheelCenterY + Math.sin(a) * (rimRadius + 0.12);
      instDummy.position.set(gx, gy, 0.06);
      instDummy.rotation.set(0, 0, a - Math.PI / 2);
      instDummy.scale.set(1.2, 0.85, 0.8);
      instDummy.updateMatrix();
      foliageInst.setMatrixAt(folIdx++, instDummy.matrix);

      if (k === 1 || k === (foliageCountPerSide === 4 ? 2 : 3)) {
        addMergedPart(staticRedParts, berryGeo, gx + side * 0.03, gy + 0.035, 0.13);
      }
    }
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.computeBoundingSphere();
  wheelAssembly.add(foliageInst);

  // 4. Rotating Wheel Disc + Crisp Single-Sample Face Material + Turned Brass Acorn Pins
  const wheelDiscGroup = new THREE.Group();
  wheelDiscGroup.name = 'Disco_Giratorio';
  wheelDiscGroup.position.set(0, wheelCenterY, 0);
  wheelAssembly.add(wheelDiscGroup);

  const discBackGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.16, ringSegs));
  const discBack = new THREE.Mesh(discBackGeo, initialWalnutMat);
  discBack.rotation.x = Math.PI / 2;
  discBack.castShadow = true;
  discBack.receiveShadow = !isLow;
  walnutMatRefs.push(discBack);
  wheelDiscGroup.add(discBack);

  let wheelFaceTex = createWheelFaceTexture(slices, maxAnisotropy);
  const faceMatHigh = new THREE.MeshStandardMaterial({
    map: wheelFaceTex,
    color: 0xe6e6e6,
    roughness: 0.44,
    metalness: 0.03,
    envMapIntensity: 0.25,
  });
  faceMatHigh.customProgramCacheKey = () => 'wheel-face-selflit-pbr-v2';
  faceMatHigh.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.4 );
  diffuseColor *= sampledDiffuseColor;
#endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.34;`
      );
  };

  // Médio: single-sample Lambert with crisp mip-bias + balanced self-illumination for high text contrast
  const faceMatLow = new THREE.MeshLambertMaterial({
    map: wheelFaceTex,
    color: 0xd8d8d8,
  });
  faceMatLow.customProgramCacheKey = () => 'wheel-face-selflit-lambert-v2';
  faceMatLow.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.4 );
  diffuseColor *= sampledDiffuseColor;
#endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.36;`
      );
  };
  disposableMats.push(faceMatHigh, faceMatLow);

  const faceGeo = trackGeo(new THREE.CircleGeometry(wheelRadius - 0.02, ringSegs));
  const faceMesh = new THREE.Mesh(faceGeo, isLow ? faceMatLow : faceMatHigh);
  faceMesh.position.z = 0.088;
  faceMesh.receiveShadow = !isLow;
  wheelDiscGroup.add(faceMesh);

  const spokeCollarGeo = trackGeo(
    new THREE.TorusGeometry(0.67, 0.022, isLow ? 7 : 10, latheSegs)
  );
  const spokeCollar = new THREE.Mesh(spokeCollarGeo, initialBrassMat);
  spokeCollar.position.z = 0.1;
  brassMatRefs.push(spokeCollar);
  wheelDiscGroup.add(spokeCollar);

  // Dynamic slice divider pins & spokes
  const pinsGroup = new THREE.Group();
  wheelDiscGroup.add(pinsGroup);

  const acornProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.058, 0.024),
    new THREE.Vector2(0.042, 0.036),
    new THREE.Vector2(0.05, 0.072),
    new THREE.Vector2(0.032, 0.104),
    new THREE.Vector2(0.0, 0.118),
  ];
  const pinGeo = trackGeo(new THREE.LatheGeometry(acornProfile, isLow ? 9 : 14));
  const spokeGeo = trackGeo(
    new THREE.CylinderGeometry(0.015, 0.015, wheelRadius - 0.68, isLow ? 5 : 6)
  );
  let activePinInst: THREE.InstancedMesh | null = null;
  let activeSpokeInst: THREE.InstancedMesh | null = null;
  let currentLowShadowMode = isLow;
  let currentQualityLowMode = isLow;

  const rebuildPins = (count: number) => {
    if (activePinInst) {
      pinsGroup.remove(activePinInst);
      activePinInst.dispose();
      activePinInst = null;
    }
    if (activeSpokeInst) {
      pinsGroup.remove(activeSpokeInst);
      activeSpokeInst.dispose();
      activeSpokeInst = null;
    }
    const n = Math.max(1, count);
    const activePinMat: THREE.Material = currentQualityLowMode ? wheelGoldMatLow : mats.brass;
    const pinInst = new THREE.InstancedMesh(pinGeo, activePinMat, n);
    pinInst.castShadow = !currentLowShadowMode;
    const spokeInst = new THREE.InstancedMesh(spokeGeo, activePinMat, n);
    for (let i = 0; i < n; i++) {
      const ang = Math.PI / 2 - (i / n) * Math.PI * 2;
      const px = Math.cos(ang) * (wheelRadius - 0.14);
      const py = Math.sin(ang) * (wheelRadius - 0.14);

      instDummy.position.set(px, py, 0.092);
      instDummy.rotation.set(Math.PI / 2, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      pinInst.setMatrixAt(i, instDummy.matrix);

      instDummy.position.set(
        Math.cos(ang) * ((wheelRadius + 0.54) * 0.5),
        Math.sin(ang) * ((wheelRadius + 0.54) * 0.5),
        0.098
      );
      instDummy.rotation.set(0, 0, ang - Math.PI / 2);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      spokeInst.setMatrixAt(i, instDummy.matrix);
    }
    pinInst.instanceMatrix.needsUpdate = true;
    pinInst.computeBoundingSphere();
    spokeInst.instanceMatrix.needsUpdate = true;
    spokeInst.computeBoundingSphere();
    pinsGroup.add(pinInst, spokeInst);
    activePinInst = pinInst;
    activeSpokeInst = spokeInst;
  };
  rebuildPins(slices.length);

  // 5. Perfectly Straight, Upright Center Medallion Hub ("GIRAR")
  addMergedPart(
    detailBrassParts,
    trackTemp(new THREE.CylinderGeometry(0.64, 0.72, 0.14, drumSegs)),
    0,
    wheelCenterY,
    0.18,
    Math.PI / 2,
    0,
    0
  );
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.CylinderGeometry(0.57, 0.62, 0.1, drumSegs)),
    0,
    wheelCenterY,
    0.24,
    Math.PI / 2,
    0,
    0
  );
  if (!isLow) {
    const hubBeadGeo = trackTemp(new THREE.SphereGeometry(0.024, 10, 8));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      addMergedPart(
        staticBrassParts,
        hubBeadGeo,
        Math.cos(a) * 0.59,
        wheelCenterY + Math.sin(a) * 0.59,
        0.278
      );
    }
  }
  addMergedPart(
    staticBrassParts,
    trackTemp(new THREE.TorusGeometry(0.552, 0.022, isLow ? 8 : 12, drumSegs)),
    0,
    wheelCenterY,
    0.284
  );

  // Build merged static frame/rim/stage meshes now
  const heroWalnutMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(heroWalnutParts, true)),
    initialWalnutMat
  );
  heroWalnutMesh.castShadow = true;
  heroWalnutMesh.receiveShadow = true;
  walnutMatRefs.push(heroWalnutMesh);

  const detailWalnutMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(detailWalnutParts, true)),
    initialWalnutMat
  );
  detailWalnutMesh.castShadow = !isLow;
  walnutMatRefs.push(detailWalnutMesh);

  const heroBrassMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(heroBrassParts, false)),
    initialBrassMat
  );
  heroBrassMesh.castShadow = true;
  brassMatRefs.push(heroBrassMesh);

  const detailBrassMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(detailBrassParts, false)),
    initialBrassMat
  );
  detailBrassMesh.castShadow = !isLow;
  brassMatRefs.push(detailBrassMesh);

  const staticBrassMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(staticBrassParts, false)),
    initialBrassMat
  );
  brassMatRefs.push(staticBrassMesh);

  const staticRedMesh = new THREE.Mesh(
    trackGeo(mergeMeshBatch(staticRedParts, false)),
    initialRedMat
  );
  redMatRefs.push(staticRedMesh);

  wheelAssembly.add(
    heroWalnutMesh,
    detailWalnutMesh,
    heroBrassMesh,
    detailBrassMesh,
    staticBrassMesh,
    staticRedMesh
  );

  const hubTex = createHubButtonTexture(maxAnisotropy);
  const hubFaceMatHigh = new THREE.MeshPhysicalMaterial({
    map: hubTex,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
  });
  hubFaceMatHigh.customProgramCacheKey = () => 'wheel-hub-selflit-pbr-v2';
  hubFaceMatHigh.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.4 );
  diffuseColor *= sampledDiffuseColor;
#endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.18;`
      );
  };

  const hubFaceMatLow = new THREE.MeshLambertMaterial({
    map: hubTex,
    color: 0xe6e6e6,
  });
  hubFaceMatLow.customProgramCacheKey = () => 'wheel-hub-selflit-lambert-v2';
  hubFaceMatLow.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.4 );
  diffuseColor *= sampledDiffuseColor;
#endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.24;`
      );
  };
  disposableMats.push(hubFaceMatHigh, hubFaceMatLow);

  const hubFaceGeo = trackGeo(new THREE.CircleGeometry(0.545, drumSegs));
  const hubMesh = new THREE.Mesh(hubFaceGeo, isLow ? hubFaceMatLow : hubFaceMatHigh);
  hubMesh.name = 'Botao_Girar_Centro';
  hubMesh.position.set(0, wheelCenterY, 0.282);
  hubMesh.castShadow = !isLow;
  wheelAssembly.add(hubMesh);

  // 6. Spring-Loaded Top Clapper Pointer (merged brass body + pivot collar = 2 draw calls total)
  const clapperPivot = new THREE.Group();
  clapperPivot.position.set(0, wheelCenterY + rimRadius + 0.03, 0.25);
  wheelAssembly.add(clapperPivot);

  const clapperShape = new THREE.Shape();
  clapperShape.moveTo(0, 0.18);
  clapperShape.bezierCurveTo(0.18, 0.18, 0.14, -0.08, 0, -0.58);
  clapperShape.bezierCurveTo(-0.14, -0.08, -0.18, 0.18, 0, 0.18);

  const clapperGeo = trackTemp(
    new THREE.ExtrudeGeometry(clapperShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    })
  );
  clapperGeo.center();

  const clapperBrassParts: THREE.Mesh[] = [];
  addMergedPart(clapperBrassParts, clapperGeo, 0, -0.19, 0);
  addMergedPart(
    clapperBrassParts,
    trackTemp(new THREE.CylinderGeometry(0.09, 0.09, 0.13, isLow ? 16 : 24)),
    0,
    0,
    0.02,
    Math.PI / 2,
    0,
    0
  );
  addMergedPart(
    clapperBrassParts,
    trackTemp(new THREE.TorusGeometry(0.105, 0.016, isLow ? 8 : 12, isLow ? 16 : 24)),
    0,
    0,
    0.065
  );

  const clapperBody = new THREE.Mesh(
    trackGeo(mergeMeshBatch(clapperBrassParts, false)),
    initialBrassMat
  );
  clapperBody.castShadow = !isLow;
  brassMatRefs.push(clapperBody);
  clapperPivot.add(clapperBody);

  const clapperJewel = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.075, isLow ? 10 : 16, isLow ? 8 : 14)),
    initialRedMat
  );
  clapperJewel.scale.set(1, 1.38, 0.5);
  clapperJewel.position.set(0, -0.21, 0.045);
  redMatRefs.push(clapperJewel);
  clapperPivot.add(clapperJewel);

  // Release temporary primitive source geometries now that merged buffers are built
  for (let i = 0; i < tempSourceGeos.length; i++) {
    tempSourceGeos[i].dispose();
  }
  tempSourceGeos.length = 0;

  const updateSlices = (nextSlices: WheelSlice[], maxAniso: number) => {
    const oldTex = wheelFaceTex;
    wheelFaceTex = createWheelFaceTexture(nextSlices, maxAniso);
    faceMatHigh.map = wheelFaceTex;
    faceMatLow.map = wheelFaceTex;
    faceMatHigh.needsUpdate = true;
    faceMatLow.needsUpdate = true;
    oldTex.dispose();
    rebuildPins(nextSlices.length);
  };

  const updateMarquee = (elapsed: number, spinning: boolean) => {
    uMarqueeTime.value = elapsed;
    uMarqueeSpin.value = spinning ? 1.0 : 0.0;
  };

  const setScale = (s: number) => {
    wheelAssembly.scale.setScalar(s);
    wheelAssembly.position.y = 0.072 * (1 - s);
  };

  const setShadowTier = (lowMode: boolean) => {
    currentLowShadowMode = lowMode;
    const detail = !lowMode;
    detailWalnutMesh.castShadow = detail;
    detailBrassMesh.castShadow = detail;
    rearBackplate.receiveShadow = detail;
    rearDetailedWalnutMesh.castShadow = detail;
    rearDetailedWalnutMesh.receiveShadow = detail;
    rearDetailedCedarMesh.castShadow = detail;
    rearDetailedCedarMesh.receiveShadow = detail;
    rearRibInst.castShadow = detail;
    rearRibInst.receiveShadow = detail;
    rearDowelInst.castShadow = detail;
    rearDiamondInst.castShadow = detail;
    discBack.receiveShadow = detail;
    faceMesh.receiveShadow = detail;
    if (activePinInst) activePinInst.castShadow = detail;
    hubMesh.castShadow = detail;
    clapperBody.castShadow = detail;
  };

  const setQualityTier = (lowMode: boolean, maxAniso: number) => {
    currentQualityLowMode = lowMode;
    const nextWalnut: THREE.Material = lowMode ? wheelWalnutMatLow : mats.walnut;
    const nextBrass: THREE.Material = lowMode ? wheelGoldMatLow : mats.brass;
    const nextRed: THREE.Material = lowMode ? wheelRedMatLow : mats.festiveRed;
    const nextPine: THREE.Material = lowMode ? wheelPineMatLow : mats.pineGreen;

    for (let i = 0; i < walnutMatRefs.length; i++) walnutMatRefs[i].material = nextWalnut;
    for (let i = 0; i < brassMatRefs.length; i++) brassMatRefs[i].material = nextBrass;
    for (let i = 0; i < redMatRefs.length; i++) redMatRefs[i].material = nextRed;
    for (let i = 0; i < pineMatRefs.length; i++) pineMatRefs[i].material = nextPine;
    rearDowelInst.material = nextWalnut;
    rearDiamondInst.material = nextWalnut;
    if (activePinInst) activePinInst.material = nextBrass;
    if (activeSpokeInst) activeSpokeInst.material = nextBrass;

    plazaBase.material = lowMode ? plazaStoneMatLow : plazaStoneMatHigh;
    plazaCurb.material = lowMode ? plazaStoneMatLow : plazaStoneMatHigh;
    plazaSurface.material = lowMode ? plazaFloorMatLow : plazaFloorMatHigh;
    faceMesh.material = lowMode ? faceMatLow : faceMatHigh;
    hubMesh.material = lowMode ? hubFaceMatLow : hubFaceMatHigh;
    rearBackplate.material = lowMode ? carvedBackMatLow : carvedBackMatHigh;

    rearSimpleGroup.visible = lowMode;
    rearDetailedGroup.visible = !lowMode;

    const aniso = Math.max(1, maxAniso);
    if (wheelFaceTex.anisotropy !== aniso) {
      wheelFaceTex.anisotropy = aniso;
      wheelFaceTex.needsUpdate = true;
    }
    if (hubTex.anisotropy !== aniso) {
      hubTex.anisotropy = aniso;
      hubTex.needsUpdate = true;
    }
    if (plazaFloorTex.anisotropy !== aniso) {
      plazaFloorTex.anisotropy = aniso;
      plazaFloorTex.needsUpdate = true;
    }

    setShadowTier(lowMode);
  };

  return {
    root,
    wheelAssembly,
    wheelDiscGroup,
    clapperPivot,
    hubMesh,
    marqueeBulbs,
    setScale,
    getScale: () => wheelAssembly.scale.x,
    updateSlices: (nextSlices: WheelSlice[], maxAniso: number) => {
      updateSlices(nextSlices, maxAniso);
    },
    updateMarquee,
    setShadowTier,
    setQualityTier,
    dispose: () => {
      instancedStageGifts.dispose();
      if (activePinInst) activePinInst.dispose();
      if (activeSpokeInst) activeSpokeInst.dispose();
      rearRibInst.dispose();
      rearDowelInst.dispose();
      rearDiamondInst.dispose();
      socketInst.dispose();
      bulbInst.dispose();
      starStudInst.dispose();
      foliageInst.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      wheelFaceTex.dispose();
      hubTex.dispose();
      carvedBackTex.dispose();
      carvedCedarTex.dispose();
      plazaFloorTex.dispose();
    },
  };
}
