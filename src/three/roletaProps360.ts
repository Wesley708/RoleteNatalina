import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  extractMergedBucketsFromPrototype,
  mergeStaticGroupByMaterial,
  SharedSceneMaterials,
} from './roletaCharacters';
import {
  createAlpineStoneTexture,
  createCobblePathTexture,
  createRoofShingleTexture,
  createSignpostTexture,
  createWoodTexture,
} from './roletaTextures';

export function createStreetLamp(
  mats: SharedSceneMaterials,
  withPointLight = false
): THREE.Group {
  const group = new THREE.Group();

  // Heavy fluted cast-iron pedestal base & stepped plinth
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 32), mats.castIron);
  basePlinth.position.y = 0.09;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  group.add(basePlinth);

  // High-poly fluted cast-iron lamp post shaft ending in a flared lantern pedestal capital
  const postProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.14, 0.42),
    new THREE.Vector2(0.095, 2.66),
    new THREE.Vector2(0.15, 2.76),
    new THREE.Vector2(0.18, 2.86),
    new THREE.Vector2(0.14, 2.92),
    new THREE.Vector2(0.0, 2.92),
  ];
  const post = new THREE.Mesh(new THREE.LatheGeometry(postProfile, 36), mats.castIron);
  post.position.y = 0.18;
  post.castShadow = true;
  post.receiveShadow = true;
  group.add(post);

  // Ornate brass collar ring midway up the post
  const midCollar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 14, 28), mats.brass);
  midCollar.rotation.x = Math.PI / 2;
  midCollar.position.y = 1.45;
  group.add(midCollar);

  // Brass post-top mounting collar & flared cast-iron lantern cradle directly atop the post
  const topCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 14, 28), mats.brass);
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.y = 3.09;
  group.add(topCollar);

  const lanternPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.13, 0.08, 8),
    mats.castIron
  );
  lanternPedestal.position.y = 3.13;
  lanternPedestal.castShadow = true;
  group.add(lanternPedestal);

  // Upright octagonal Victorian lantern head mounted squarely ON TOP of the post
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0, 3.16, 0);
  group.add(lanternGroup);

  // Lantern glass chamber
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.48, 8), mats.lampGlass);
  glass.position.y = 0.24;
  lanternGroup.add(glass);

  // Brass base & top bezel frames + 8 corner ribs on glass chamber
  const bottomFrame = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.015, 10, 8), mats.brass);
  bottomFrame.rotation.x = Math.PI / 2;
  bottomFrame.position.y = 0.01;
  lanternGroup.add(bottomFrame);

  const topFrame = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.016, 10, 8), mats.brass);
  topFrame.rotation.x = Math.PI / 2;
  topFrame.position.y = 0.47;
  lanternGroup.add(topFrame);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 8), mats.brass);
    rib.position.set(Math.cos(ang) * 0.215, 0.24, Math.sin(ang) * 0.215);
    lanternGroup.add(rib);
  }

  // Roof cap & crown finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.25, 8), mats.castIron);
  cap.position.y = 0.6;
  cap.castShadow = true;
  lanternGroup.add(cap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 14), mats.brass);
  finial.position.y = 0.77;
  lanternGroup.add(finial);

  // Natural snow pile accumulated smoothly on top of lantern cap
  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 16), mats.snow);
  snowCap.position.y = 0.67;
  lanternGroup.add(snowCap);

  // Small festive pine sprig tucked under the snow cap
  const lampSprig = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mats.pineGreen);
  lampSprig.scale.set(1.3, 0.5, 0.8);
  lampSprig.position.set(0.18, 0.56, 0);
  lampSprig.rotation.z = 0.35;
  lanternGroup.add(lampSprig);

  // Glowing warm bulb inside glass chamber
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
  );
  bulb.position.y = 0.24;
  lanternGroup.add(bulb);

  if (withPointLight) {
    const warmLight = new THREE.PointLight(0xffb454, 4.5, 10.5, 2);
    warmLight.position.set(0, 3.4, 0);
    group.add(warmLight);
  }

  return group;
}

export interface InstancedStreetLampSpec {
  pos: [number, number, number];
  hasLight: boolean;
}

export function createInstancedStreetLamps(
  mats: SharedSceneMaterials,
  specs: InstancedStreetLampSpec[],
  isLow = false
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  if (specs.length === 0) {
    return { group, dispose: () => {} };
  }

  const proto = createStreetLamp(mats, false);
  const ownedMats = new Set<THREE.Material>();
  proto.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !Array.isArray(obj.material) && obj.material) {
      // Track the prototype's custom bulb MeshBasicMaterial so it gets disposed cleanly
      const m = obj.material;
      if (m instanceof THREE.MeshBasicMaterial) {
        ownedMats.add(m);
      }
    }
  });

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
      const [lx, ly, lz] = specs[i].pos;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
    createdGeos.push(b.geo);
  }

  for (let i = 0; i < specs.length; i++) {
    if (specs[i].hasLight) {
      const [lx, ly, lz] = specs[i].pos;
      const warmLight = new THREE.PointLight(0xffb454, 4.5, 10.5, 2);
      warmLight.position.set(lx, ly + 3.4, lz);
      group.add(warmLight);
    }
  }

  return {
    group,
    dispose: () => {
      createdGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}

export function createSantaSleigh(
  mats: SharedSceneMaterials,
  isLow = false
): THREE.Group {
  const group = new THREE.Group();

  for (const side of [-0.62, 0.62]) {
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side, 0.12, -1.05),
      new THREE.Vector3(side, 0.08, -0.3),
      new THREE.Vector3(side, 0.08, 0.55),
      new THREE.Vector3(side, 0.28, 1.05),
      new THREE.Vector3(side, 0.52, 1.12),
    ]);
    const runner = new THREE.Mesh(
      new THREE.TubeGeometry(runnerCurve, 48, 0.042, 16, false),
      mats.brass
    );
    runner.castShadow = !isLow;
    group.add(runner);

    for (const sz of [-0.65, 0.4]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 16), mats.brass);
      strut.position.set(side, 0.24, sz);
      group.add(strut);
    }
  }

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.95, 0);
  hullShape.lineTo(0.85, 0);
  hullShape.quadraticCurveTo(1.02, 0.35, 0.72, 0.58);
  hullShape.quadraticCurveTo(0.25, 0.42, -0.15, 0.44);
  hullShape.quadraticCurveTo(-0.68, 0.52, -0.95, 0.88);
  hullShape.quadraticCurveTo(-1.08, 0.45, -0.95, 0);

  const sideGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.08,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 4,
  });
  sideGeo.rotateY(Math.PI / 2);

  for (const side of [-0.56, 0.48]) {
    const hull = new THREE.Mesh(sideGeo, mats.festiveRed);
    hull.position.set(side, 0.36, 0);
    hull.castShadow = true;
    hull.receiveShadow = !isLow;
    group.add(hull);
  }

  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.75), mats.walnut);
  floor.position.set(0, 0.39, -0.05);
  floor.castShadow = true;
  group.add(floor);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.48), mats.walnut);
  seat.position.set(0, 0.52, 0.25);
  group.add(seat);

  return group;
}

export interface NorthPoleSignpostRig {
  group: THREE.Group;
  textures: THREE.CanvasTexture[];
  plankHitTargets: THREE.Object3D[];
  hitPlank: (plankIndex: number, impulseDir?: number) => void;
  hitPlankFromObject: (obj: THREE.Object3D, worldHitPoint?: THREE.Vector3) => number | null;
  testSegmentHit: (
    prevWorld: THREE.Vector3,
    currWorld: THREE.Vector3,
    radius?: number
  ) => { plankIndex: number; hitPoint: THREE.Vector3; impulseDir: number } | null;
  update: (dt: number) => void;
  dispose: () => void;
}

const _signPostWorld = new THREE.Vector3();
const _signInvMat = new THREE.Matrix4();
const _signPivotInvMat = new THREE.Matrix4();
const _signLocalPrev = new THREE.Vector3();
const _signLocalCurr = new THREE.Vector3();
const _signPivotPrev = new THREE.Vector3();
const _signPivotCurr = new THREE.Vector3();
const _signHitLocal = new THREE.Vector3();
const _signHitWorld = new THREE.Vector3();
const _signPivotHit = new THREE.Vector3();

export function createNorthPoleSignpost(
  mats: SharedSceneMaterials,
  maxAnisotropy: number,
  isLow = false
): NorthPoleSignpostRig {
  const group = new THREE.Group();
  const textures: THREE.CanvasTexture[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Heavy stepped rustic wooden base embedded in snow mound
  const basePlinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.38, 0.45, 0.22, 24)),
    mats.walnut
  );
  basePlinth.position.y = 0.11;
  basePlinth.castShadow = !isLow;
  basePlinth.receiveShadow = true;
  group.add(basePlinth);

  const baseRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.37, 0.022, 10, 24)),
    mats.castIron
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.22;
  group.add(baseRing);

  const baseSnowMound = new THREE.Mesh(track(new THREE.SphereGeometry(0.48, 20, 16)), mats.snow);
  baseSnowMound.scale.set(1.15, 0.42, 1.15);
  baseSnowMound.position.set(0, 0.1, 0);
  group.add(baseSnowMound);

  // Main rugged turned cedar post (height & finial preserve owl perch alignment)
  const post = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.125, 2.75, 24)),
    mats.walnut
  );
  post.position.y = 1.375;
  post.castShadow = true;
  post.receiveShadow = !isLow;
  group.add(post);

  // Decorative turned brass neck collar near top finial & forged iron collar below bottom sign
  const topNeckCollar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.104, 0.016, 10, 24)),
    mats.brass
  );
  topNeckCollar.rotation.x = Math.PI / 2;
  topNeckCollar.position.y = 2.66;
  group.add(topNeckCollar);

  const collar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.128, 0.022, 12, 24)),
    mats.castIron
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.16;
  group.add(collar);

  // Plank geometry constants
  const PLANK_W = 1.28;
  const PLANK_H = 0.34;
  const HALF_W = PLANK_W * 0.5;
  const HALF_H = PLANK_H * 0.5;
  const TIP_LEN = 0.21;
  const CHAMFER = 0.028;
  const PLANK_DEPTH = 0.052;
  const PLANK_BEVEL = 0.012;
  const FACE_Z = PLANK_DEPTH * 0.5 + PLANK_BEVEL + 0.0015;
  const PLANK_Z_OFFSET = 0.158;

  const buildArrowShape = (arrow: 'left' | 'right', inset = 0): THREE.Shape => {
    const shape = new THREE.Shape();
    const yT = HALF_H - inset;
    const yB = -HALF_H + inset;
    const c = Math.max(0.012, CHAMFER - inset * 0.4);
    if (arrow === 'right') {
      const xL = -HALF_W + inset;
      const xTip = HALF_W - inset * 1.15;
      const xShoulder = HALF_W - TIP_LEN - inset * 0.4;
      shape.moveTo(xL, yB + c);
      shape.lineTo(xL + c, yB);
      shape.lineTo(xShoulder, yB);
      shape.lineTo(xTip, 0);
      shape.lineTo(xShoulder, yT);
      shape.lineTo(xL + c, yT);
      shape.lineTo(xL, yT - c);
    } else {
      const xR = HALF_W - inset;
      const xTip = -HALF_W + inset * 1.15;
      const xShoulder = -HALF_W + TIP_LEN + inset * 0.4;
      shape.moveTo(xTip, 0);
      shape.lineTo(xShoulder, yB);
      shape.lineTo(xR - c, yB);
      shape.lineTo(xR, yB + c);
      shape.lineTo(xR, yT - c);
      shape.lineTo(xR - c, yT);
      shape.lineTo(xShoulder, yT);
    }
    shape.closePath();
    return shape;
  };

  const buildInsetFaceGeo = (arrow: 'left' | 'right'): THREE.ShapeGeometry => {
    const geo = track(new THREE.ShapeGeometry(buildArrowShape(arrow, 0.022)));
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      uvAttr.setXY(i, (x + HALF_W) / PLANK_W, (y + HALF_H) / PLANK_H);
    }
    uvAttr.needsUpdate = true;
    return geo;
  };

  // Shared extruded 3D arrow plank geometries & hardware geometries
  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: PLANK_DEPTH,
    bevelEnabled: true,
    bevelThickness: PLANK_BEVEL,
    bevelSize: PLANK_BEVEL,
    bevelSegments: 2,
    curveSegments: 1,
  };
  const bodyGeoRight = track(new THREE.ExtrudeGeometry(buildArrowShape('right', 0), extrudeOpts));
  bodyGeoRight.translate(0, 0, -PLANK_DEPTH * 0.5);
  const bodyGeoLeft = track(new THREE.ExtrudeGeometry(buildArrowShape('left', 0), extrudeOpts));
  bodyGeoLeft.translate(0, 0, -PLANK_DEPTH * 0.5);

  const faceGeoRight = buildInsetFaceGeo('right');
  const faceGeoLeft = buildInsetFaceGeo('left');

  const sleeveGeo = track(new THREE.CylinderGeometry(0.116, 0.116, 0.15, 22));
  const sleeveRingGeo = track(new THREE.TorusGeometry(0.118, 0.014, 10, 24));
  const cleatGeo = track(new RoundedBoxGeometry(0.15, 0.23, 0.068, 2, 0.014));
  const clampEarGeo = track(new RoundedBoxGeometry(0.11, 0.042, 0.092, 2, 0.008));
  const rivetGeo = track(new THREE.CylinderGeometry(0.013, 0.013, 0.095, 8));
  const tipCapGeo = track(new THREE.ConeGeometry(0.024, 0.055, 4));
  const snowBlobGeo = track(new THREE.SphereGeometry(0.065, 10, 8));

  const signs: Array<{ text: string; y: number; rotY: number; arrow: 'left' | 'right' }> = [
    { text: 'Polo Norte', y: 2.32, rotY: 0.38, arrow: 'right' },
    { text: 'Oficina do Papai Noel', y: 1.88, rotY: -0.52, arrow: 'left' },
    { text: 'Fábrica de Brinquedos', y: 1.44, rotY: 0.22, arrow: 'right' },
  ];

  interface PlankAnimState {
    pivot: THREE.Group;
    bodyMesh: THREE.Mesh;
    baseRotY: number;
    spinAngle: number;
    spinVel: number;
    settling: boolean;
    targetAngle: number;
    wobble: number;
    wobblePhase: number;
  }

  const plankStates: PlankAnimState[] = [];
  const plankHitTargets: THREE.Object3D[] = [];
  const meshToPlankIdx = new Map<THREE.Object3D, number>();

  signs.forEach((s, idx) => {
    const signPivot = new THREE.Group();
    signPivot.position.y = s.y;
    signPivot.rotation.y = s.rotY;
    group.add(signPivot);

    // Sculpted forged-iron pivoting sleeve collar around the cedar post
    const sleeve = new THREE.Mesh(sleeveGeo, mats.castIron);
    sleeve.castShadow = !isLow;
    signPivot.add(sleeve);

    for (const ry of [-0.072, 0.072]) {
      const ring = new THREE.Mesh(sleeveRingGeo, mats.brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      signPivot.add(ring);
    }

    // Wooden mortise spacer connecting sleeve to the sign plank
    const cleat = new THREE.Mesh(cleatGeo, mats.walnut);
    cleat.position.set(0, 0, 0.105);
    cleat.castShadow = !isLow;
    signPivot.add(cleat);

    // 3D beveled arrow plank body
    const bodyGeo = s.arrow === 'right' ? bodyGeoRight : bodyGeoLeft;
    const bodyMesh = new THREE.Mesh(bodyGeo, mats.walnut);
    bodyMesh.position.set(0, 0, PLANK_Z_OFFSET);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = !isLow;
    signPivot.add(bodyMesh);

    // Front recessed painted signboard plate (+Z)
    const frontTex = createSignpostTexture(s.text, maxAnisotropy, s.arrow);
    textures.push(frontTex);
    const frontMat = track(
      new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.5,
        metalness: 0.04,
      })
    );
    const frontFace = new THREE.Mesh(s.arrow === 'right' ? faceGeoRight : faceGeoLeft, frontMat);
    frontFace.position.z = FACE_Z;
    bodyMesh.add(frontFace);

    // Back recessed painted signboard plate (-Z, flipped arrow orientation so 3D tip aligns & text reads cleanly)
    const backArrow: 'left' | 'right' = s.arrow === 'right' ? 'left' : 'right';
    const backTex = createSignpostTexture(s.text, maxAnisotropy, backArrow);
    textures.push(backTex);
    const backMat = track(
      new THREE.MeshStandardMaterial({
        map: backTex,
        roughness: 0.5,
        metalness: 0.04,
      })
    );
    const backFace = new THREE.Mesh(backArrow === 'right' ? faceGeoRight : faceGeoLeft, backMat);
    backFace.position.z = -FACE_Z;
    backFace.rotation.y = Math.PI;
    bodyMesh.add(backFace);

    // Top & bottom forged iron saddle bracket ears wrapping center of plank + brass rivets
    for (const ey of [-HALF_H - 0.008, HALF_H + 0.008]) {
      const ear = new THREE.Mesh(clampEarGeo, mats.castIron);
      ear.position.set(0, ey, 0);
      bodyMesh.add(ear);

      const rivet = new THREE.Mesh(rivetGeo, mats.brass);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(0, ey, 0);
      bodyMesh.add(rivet);
    }

    // Brass arrow-tip cap accent catching light at the pointed tip
    const tipCap = new THREE.Mesh(tipCapGeo, mats.brass);
    tipCap.rotation.z = s.arrow === 'right' ? -Math.PI / 2 : Math.PI / 2;
    tipCap.rotation.x = Math.PI / 4;
    tipCap.position.set(s.arrow === 'right' ? HALF_W - 0.012 : -HALF_W + 0.012, 0, 0);
    bodyMesh.add(tipCap);

    // Sculpted 3D snow ridge resting naturally along the flat top timber edge
    const ridgeStart = s.arrow === 'right' ? -0.54 : -0.34;
    const ridgeEnd = s.arrow === 'right' ? 0.34 : 0.54;
    const ridgeCount = 6;
    for (let k = 0; k < ridgeCount; k++) {
      const t = k / (ridgeCount - 1);
      const sx = THREE.MathUtils.lerp(ridgeStart, ridgeEnd, t);
      const bulge = 0.85 + Math.sin(t * Math.PI) * 0.32 + (k % 2) * 0.12;
      const snowCap = new THREE.Mesh(snowBlobGeo, mats.snow);
      snowCap.scale.set(1.65, 0.34 * bulge, 0.72);
      snowCap.position.set(sx, HALF_H + 0.014, 0.002);
      bodyMesh.add(snowCap);
    }

    meshToPlankIdx.set(bodyMesh, idx);
    meshToPlankIdx.set(frontFace, idx);
    meshToPlankIdx.set(backFace, idx);
    plankHitTargets.push(bodyMesh);

    plankStates.push({
      pivot: signPivot,
      bodyMesh,
      baseRotY: s.rotY,
      spinAngle: 0,
      spinVel: 0,
      settling: false,
      targetAngle: 0,
      wobble: 0,
      wobblePhase: idx * 1.7,
    });
  });

  // Snowy pine bough resting on top of the top sign & sculpted swinging brass bell hanging under its tip
  const topPivot = plankStates[0].pivot;
  const branchGroup = new THREE.Group();
  branchGroup.position.set(0.28, 0.19, PLANK_Z_OFFSET);
  branchGroup.rotation.set(0, 0, -0.08);
  topPivot.add(branchGroup);

  const pineSphereGeo = track(new THREE.SphereGeometry(0.065, 12, 10));
  for (let k = 0; k < 3; k++) {
    const pNeedle = new THREE.Mesh(pineSphereGeo, mats.pineGreen);
    pNeedle.scale.set(1.4, 0.6, 0.8);
    pNeedle.position.set(k * 0.11, -k * 0.02, 0);
    branchGroup.add(pNeedle);
  }
  const pSnow = new THREE.Mesh(track(new THREE.SphereGeometry(0.082, 12, 10)), mats.snow);
  pSnow.scale.set(1.3, 0.55, 0.8);
  pSnow.position.set(0.11, 0.03, 0);
  branchGroup.add(pSnow);

  // Articulated brass bell hanging from a small bracket under the top Polo Norte plank
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.42, -HALF_H - 0.01, PLANK_Z_OFFSET);
  topPivot.add(bellPivot);

  const bellRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.022, 0.005, 8, 16)),
    mats.castIron
  );
  bellRing.position.y = -0.015;
  bellPivot.add(bellRing);

  const bellProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.024, -0.004),
    new THREE.Vector2(0.032, -0.035),
    new THREE.Vector2(0.054, -0.068),
    new THREE.Vector2(0.062, -0.078),
    new THREE.Vector2(0.048, -0.078),
    new THREE.Vector2(0.022, -0.032),
    new THREE.Vector2(0.0, -0.024),
  ];
  const bellMesh = new THREE.Mesh(track(new THREE.LatheGeometry(bellProfile, 18)), mats.brass);
  bellMesh.position.y = -0.026;
  bellMesh.castShadow = !isLow;
  bellPivot.add(bellMesh);

  const bellClapper = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 10, 8)), mats.castIron);
  bellClapper.position.y = -0.105;
  bellPivot.add(bellClapper);

  let bellAngleZ = 0;
  let bellVelZ = 0;
  let bellAngleX = 0;
  let bellVelX = 0;

  // Snowy cap finial on top of post (matches owl perch height y + 2.94)
  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 24, 18)), mats.snow);
  finial.position.y = 2.82;
  group.add(finial);

  const hitPlank = (plankIndex: number, impulseDir = 1) => {
    const st = plankStates[plankIndex];
    if (!st) return;
    const dir = impulseDir >= 0 ? 1 : -1;
    const kick = 14.5 + Math.random() * 3.5;
    if (Math.sign(st.spinVel) === dir) {
      st.spinVel = dir * Math.min(25, Math.abs(st.spinVel) + kick * 0.85);
    } else {
      st.spinVel = dir * kick;
    }
    st.settling = false;
    st.wobble = Math.min(1.25, st.wobble + 0.95);
    if (plankIndex === 0) {
      bellVelZ += dir * 8.5;
      bellVelX += (Math.random() - 0.5) * 5.0;
    }
  };

  const hitPlankFromObject = (obj: THREE.Object3D, worldHitPoint?: THREE.Vector3): number | null => {
    let cur: THREE.Object3D | null = obj;
    let foundIdx: number | null = null;
    while (cur) {
      const idx = meshToPlankIdx.get(cur);
      if (idx !== undefined) {
        foundIdx = idx;
        break;
      }
      cur = cur.parent;
    }
    if (foundIdx === null) return null;

    let dir = foundIdx % 2 === 0 ? 1 : -1;
    if (worldHitPoint) {
      const st = plankStates[foundIdx];
      st.bodyMesh.updateWorldMatrix(true, false);
      _signInvMat.copy(st.bodyMesh.matrixWorld).invert();
      _signHitLocal.copy(worldHitPoint).applyMatrix4(_signInvMat);
      if (Math.abs(_signHitLocal.x) > 0.04) {
        dir = _signHitLocal.x >= 0 ? 1 : -1;
      }
    }
    hitPlank(foundIdx, dir);
    return foundIdx;
  };

  const testSegmentHit = (
    prevWorld: THREE.Vector3,
    currWorld: THREE.Vector3,
    radius = 0.11
  ): { plankIndex: number; hitPoint: THREE.Vector3; impulseDir: number } | null => {
    // O(1) broadphase against signpost center
    group.updateWorldMatrix(true, false);
    group.getWorldPosition(_signPostWorld);
    const minX = Math.min(prevWorld.x, currWorld.x) - 1.2;
    const maxX = Math.max(prevWorld.x, currWorld.x) + 1.2;
    const minZ = Math.min(prevWorld.z, currWorld.z) - 1.2;
    const maxZ = Math.max(prevWorld.z, currWorld.z) + 1.2;
    if (
      _signPostWorld.x < minX ||
      _signPostWorld.x > maxX ||
      _signPostWorld.z < minZ ||
      _signPostWorld.z > maxZ
    ) {
      return null;
    }

    const boxMinX = -HALF_W - radius;
    const boxMaxX = HALF_W + radius;
    const boxMinY = -HALF_H - radius;
    const boxMaxY = HALF_H + radius;
    const boxMinZ = -(PLANK_DEPTH * 0.5 + PLANK_BEVEL) - radius;
    const boxMaxZ = PLANK_DEPTH * 0.5 + PLANK_BEVEL + radius;

    let bestT = Infinity;
    let bestIdx = -1;
    let bestDir = 1;

    for (let i = 0; i < plankStates.length; i++) {
      const st = plankStates[i];
      st.bodyMesh.updateWorldMatrix(true, false);
      _signInvMat.copy(st.bodyMesh.matrixWorld).invert();
      _signLocalPrev.copy(prevWorld).applyMatrix4(_signInvMat);
      _signLocalCurr.copy(currWorld).applyMatrix4(_signInvMat);

      const dx = _signLocalCurr.x - _signLocalPrev.x;
      const dy = _signLocalCurr.y - _signLocalPrev.y;
      const dz = _signLocalCurr.z - _signLocalPrev.z;

      let tMin = 0;
      let tMax = 1;

      const clipAxis = (p0: number, d: number, bMin: number, bMax: number): boolean => {
        if (Math.abs(d) < 1e-6) {
          return p0 >= bMin && p0 <= bMax;
        }
        const inv = 1 / d;
        let t1 = (bMin - p0) * inv;
        let t2 = (bMax - p0) * inv;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        return tMin <= tMax;
      };

      if (
        !clipAxis(_signLocalPrev.x, dx, boxMinX, boxMaxX) ||
        !clipAxis(_signLocalPrev.y, dy, boxMinY, boxMaxY) ||
        !clipAxis(_signLocalPrev.z, dz, boxMinZ, boxMaxZ)
      ) {
        continue;
      }

      if (tMin < bestT) {
        bestT = tMin;
        bestIdx = i;
        _signHitLocal.copy(_signLocalPrev).lerp(_signLocalCurr, tMin);
        _signHitWorld.copy(_signHitLocal).applyMatrix4(st.bodyMesh.matrixWorld);

        // Compute angular torque around the post axis (pivot local Y)
        st.pivot.updateWorldMatrix(true, false);
        _signPivotInvMat.copy(st.pivot.matrixWorld).invert();
        _signPivotPrev.copy(prevWorld).applyMatrix4(_signPivotInvMat);
        _signPivotCurr.copy(currWorld).applyMatrix4(_signPivotInvMat);
        _signPivotHit.copy(_signPivotPrev).lerp(_signPivotCurr, tMin);

        const pvx = _signPivotCurr.x - _signPivotPrev.x;
        const pvz = _signPivotCurr.z - _signPivotPrev.z;
        const torqueY = _signPivotHit.z * pvx - _signPivotHit.x * pvz;
        if (Math.abs(torqueY) > 0.008) {
          bestDir = torqueY >= 0 ? 1 : -1;
        } else if (Math.abs(_signPivotHit.x) > 0.04) {
          bestDir = _signPivotHit.x >= 0 ? 1 : -1;
        } else {
          bestDir = i % 2 === 0 ? 1 : -1;
        }
      }
    }

    if (bestIdx < 0) return null;
    return {
      plankIndex: bestIdx,
      hitPoint: _signHitWorld.clone(),
      impulseDir: bestDir,
    };
  };

  const update = (dt: number) => {
    const stepDt = Math.min(Math.max(dt, 0.0001), 0.05);
    const twoPi = Math.PI * 2;

    for (let i = 0; i < plankStates.length; i++) {
      const st = plankStates[i];
      if (!st.settling) {
        if (Math.abs(st.spinVel) > 0.001) {
          st.spinAngle += st.spinVel * stepDt;
          st.spinVel *= Math.exp(-1.9 * stepDt);
          if (Math.abs(st.spinVel) < 2.2) {
            st.settling = true;
            st.targetAngle = Math.round(st.spinAngle / twoPi) * twoPi;
          }
        }
      } else {
        const err = st.targetAngle - st.spinAngle;
        st.spinVel += (err * 28 - st.spinVel * 7.4) * stepDt;
        st.spinAngle += st.spinVel * stepDt;
        if (Math.abs(err) < 0.002 && Math.abs(st.spinVel) < 0.012) {
          st.spinAngle = 0;
          st.spinVel = 0;
          st.targetAngle = 0;
          st.settling = false;
        }
      }

      st.pivot.rotation.y = st.baseRotY + st.spinAngle;

      if (st.wobble > 0.002) {
        st.wobble *= Math.exp(-5.4 * stepDt);
        st.wobblePhase += stepDt * 28;
        st.pivot.rotation.x = Math.sin(st.wobblePhase) * 0.055 * st.wobble;
        st.pivot.rotation.z = Math.cos(st.wobblePhase * 0.85) * 0.045 * st.wobble;
      } else {
        st.wobble = 0;
        st.pivot.rotation.x = 0;
        st.pivot.rotation.z = 0;
      }
    }

    // Secondary pendulum & centrifugal swing on the hanging brass bell under Polo Norte
    const topSpinVel = plankStates[0].spinVel;
    const targetBellZ = THREE.MathUtils.clamp(-topSpinVel * 0.045, -0.65, 0.65);
    const targetBellX = THREE.MathUtils.clamp(Math.min(0.6, topSpinVel * topSpinVel * 0.0035), 0, 0.6);
    bellVelZ += ((targetBellZ - bellAngleZ) * 42 - bellVelZ * 4.5) * stepDt;
    bellVelX += ((targetBellX - bellAngleX) * 40 - bellVelX * 4.5) * stepDt;
    bellAngleZ += bellVelZ * stepDt;
    bellAngleX += bellVelX * stepDt;
    bellPivot.rotation.set(bellAngleX, 0, bellAngleZ);
  };

  return {
    group,
    textures,
    plankHitTargets,
    hitPlank,
    hitPlankFromObject,
    testSegmentHit,
    update,
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}

export function createSnowFence(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  for (const px of [-1.1, 0, 1.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.92, 20), mats.walnut);
    post.position.set(px, 0.46, 0);
    post.castShadow = true;
    group.add(post);

    const snowTop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), mats.snow);
    snowTop.scale.set(1.1, 0.6, 1.1);
    snowTop.position.set(px, 0.94, 0);
    group.add(snowTop);
  }

  for (const ry of [0.34, 0.68]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.05), mats.walnut);
    rail.position.y = ry;
    rail.castShadow = true;
    group.add(rail);
  }

  return group;
}

export function createSnowBoulder(mats: SharedSceneMaterials, radius = 0.7): THREE.Group {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 2), mats.castIron);
  rock.scale.set(1.25, 0.68, 1.05);
  rock.position.y = radius * 0.36;
  rock.castShadow = true;
  rock.receiveShadow = true;
  group.add(rock);

  const snow = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.92, 2), mats.snow);
  snow.scale.set(1.22, 0.42, 1.02);
  snow.position.y = radius * 0.56;
  snow.receiveShadow = true;
  group.add(snow);
  return group;
}

export type VillageHouseVariant =
  | 'workshop'
  | 'bakery'
  | 'chalet'
  | 'postoffice'
  | 'sweetshop'
  | 'inn'
  | 'woodhouse';

export function createWorkshopCabin(
  mats: SharedSceneMaterials,
  withPointLight = false,
  smokeTex?: THREE.Texture,
  variant: VillageHouseVariant = 'workshop',
  options?: {
    puffCount?: number;
    isLow?: boolean;
    sharedStoneTex?: THREE.Texture;
    castShadows?: boolean;
  }
): {
  group: THREE.Group;
  ridgeY: number;
  updateSmoke: (elapsedSeconds: number, halfBufferHeight?: number) => void;
  setCastShadow: (enabled: boolean) => void;
  dispose: () => void;
} {
  const isLow = options?.isLow ?? false;
  const allowCast = options?.castShadows ?? true;
  const group = new THREE.Group();
  const roofSlopes: THREE.Mesh[] = [];

  const variantCfg = {
    workshop: {
      woodBase: '#7f4622',
      woodGrain: '#4c250e',
      shinglePalette: undefined,
      shutterColor: null as number | null,
      wingSide: -1 as -1 | 1,
      dormerSide: 1 as -1 | 0 | 1,
      chimSide: 1 as -1 | 1,
      gablePeakH: 1.82,
      hasBalcony: false,
      hasCupola: false,
      hasMailbox: false,
      candyPorchCols: false,
      smokePhaseOffset: 0,
    },
    bakery: {
      woodBase: '#9c5a2b',
      woodGrain: '#5f3110',
      shinglePalette: {
        bg: '#163c2a',
        shingles: ['#1d4f36', '#15402b', '#235c40', '#133524'],
        stroke: 'rgba(6, 20, 12, 0.45)',
      },
      shutterColor: 0x166534,
      wingSide: 1 as -1 | 1,
      dormerSide: -1 as -1 | 0 | 1,
      chimSide: -1 as -1 | 1,
      gablePeakH: 1.76,
      hasBalcony: false,
      hasCupola: false,
      hasMailbox: false,
      candyPorchCols: true,
      smokePhaseOffset: 0.28,
    },
    chalet: {
      woodBase: '#5d3b24',
      woodGrain: '#331c0d',
      shinglePalette: {
        bg: '#223042',
        shingles: ['#2a3b52', '#233246', '#324661', '#1d293a'],
        stroke: 'rgba(8, 12, 20, 0.48)',
      },
      shutterColor: 0xd99b26,
      wingSide: 1 as -1 | 1,
      dormerSide: 0 as -1 | 0 | 1,
      chimSide: -1 as -1 | 1,
      gablePeakH: 2.16,
      hasBalcony: true,
      hasCupola: false,
      hasMailbox: false,
      candyPorchCols: false,
      smokePhaseOffset: 0.56,
    },
    postoffice: {
      woodBase: '#8f2924',
      woodGrain: '#541411',
      shinglePalette: {
        bg: '#472c18',
        shingles: ['#573720', '#4a2e1a', '#633f25', '#3d2514'],
        stroke: 'rgba(20, 10, 4, 0.45)',
      },
      shutterColor: 0x166534,
      wingSide: 1 as -1 | 1,
      dormerSide: -1 as -1 | 0 | 1,
      chimSide: 1 as -1 | 1,
      gablePeakH: 1.82,
      hasBalcony: false,
      hasCupola: true,
      hasMailbox: true,
      candyPorchCols: false,
      smokePhaseOffset: 0.79,
    },
    sweetshop: {
      woodBase: '#b8824d',
      woodGrain: '#784e26',
      shinglePalette: {
        bg: '#4a1b2d',
        shingles: ['#5e2339', '#49192a', '#6d2a43', '#3b1322'],
        stroke: 'rgba(18, 5, 10, 0.45)',
      },
      shutterColor: 0xd99b26,
      wingSide: -1 as -1 | 1,
      dormerSide: 1 as -1 | 0 | 1,
      chimSide: -1 as -1 | 1,
      gablePeakH: 1.78,
      hasBalcony: false,
      hasCupola: false,
      hasMailbox: true,
      candyPorchCols: true,
      smokePhaseOffset: 0.14,
    },
    inn: {
      woodBase: '#6b4226',
      woodGrain: '#3c210e',
      shinglePalette: {
        bg: '#1c3838',
        shingles: ['#244747', '#1a3535', '#2c5454', '#142929'],
        stroke: 'rgba(6, 16, 16, 0.46)',
      },
      shutterColor: null as number | null,
      wingSide: 1 as -1 | 1,
      dormerSide: 0 as -1 | 0 | 1,
      chimSide: -1 as -1 | 1,
      gablePeakH: 2.12,
      hasBalcony: true,
      hasCupola: true,
      hasMailbox: false,
      candyPorchCols: false,
      smokePhaseOffset: 0.43,
    },
    woodhouse: {
      woodBase: '#996433',
      woodGrain: '#593414',
      shinglePalette: {
        bg: '#2b2d36',
        shingles: ['#363945', '#2c2f3a', '#404452', '#23252e'],
        stroke: 'rgba(10, 12, 16, 0.46)',
      },
      shutterColor: 0x166534,
      wingSide: -1 as -1 | 1,
      dormerSide: -1 as -1 | 0 | 1,
      chimSide: 1 as -1 | 1,
      gablePeakH: 1.88,
      hasBalcony: false,
      hasCupola: false,
      hasMailbox: true,
      candyPorchCols: false,
      smokePhaseOffset: 0.67,
    },
  }[variant];

  // Bespoke warm cottage materials (disposed cleanly with the cabin)
  const ownsStoneTex = !options?.sharedStoneTex;
  const stoneTex = options?.sharedStoneTex ?? createAlpineStoneTexture(isLow ? 2 : 4);
  const cedarTex = createWoodTexture(variantCfg.woodBase, variantCfg.woodGrain, isLow ? 2 : 4);
  const shingleTex = createRoofShingleTexture(isLow ? 2 : 4, variantCfg.shinglePalette);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    map: cedarTex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const shingleMat = new THREE.MeshStandardMaterial({
    map: shingleTex,
    roughness: 0.56,
    metalness: 0.04,
  });
  const customShutterMat =
    variantCfg.shutterColor !== null
      ? new THREE.MeshStandardMaterial({
          color: variantCfg.shutterColor,
          roughness: 0.42,
          metalness: 0.05,
        })
      : null;
  const shutterMat = customShutterMat ?? mats.festiveRed;

  // 1. Warm Alpine Cobblestone Foundation Plinth (extends deep below y=0 so sloped snow never gaps)
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(5.06, 0.96, 4.06, 3, 0.06),
    stoneMat
  );
  plinth.position.y = -0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Staggered corner & perimeter hearth stones hugging the snow base
  const stonePositions: Array<[number, number, number, number]> = [
    [-2.5, 0.2, 1.98, 0.24],
    [-2.12, 0.18, 2.04, 0.2],
    [2.5, 0.2, 1.98, 0.24],
    [2.12, 0.18, 2.04, 0.2],
    [-2.5, 0.2, -1.98, 0.24],
    [2.5, 0.2, -1.98, 0.24],
    [-2.54, 0.18, 0.65, 0.22],
    [-2.54, 0.18, -0.75, 0.22],
    [2.54, 0.18, 0.55, 0.22],
    [2.54, 0.18, -0.85, 0.22],
  ];
  for (const [sx, sy, sz, sr] of stonePositions) {
    const cobble = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), stoneMat);
    cobble.scale.set(1.15, 0.82, 1.05);
    cobble.position.set(sx, sy, sz);
    cobble.rotation.set(sx * 0.4, sz * 0.6, 0.2);
    cobble.castShadow = true;
    group.add(cobble);
  }

  // 2. Warm Timber Cabin Core + Interlocking Notched Logs + Corner Trim
  const wallH = 2.55;
  const wallBaseY = 0.42;
  const wallCenterY = wallBaseY + wallH * 0.5;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.64, wallH, 3.64), cedarMat);
  walls.position.y = wallCenterY;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Interlocking horizontal logs protruding slightly at the corners
  const logCount = 10;
  for (let i = 0; i < logCount; i++) {
    const ly = wallBaseY + 0.14 + (i / (logCount - 1)) * (wallH - 0.28);
    const fbLen = i % 2 === 0 ? 5.04 : 4.9;
    for (const fz of [-1.83, 1.83]) {
      const logFB = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, fbLen, 12), cedarMat);
      logFB.rotation.z = Math.PI / 2;
      logFB.position.set(0, ly, fz);
      logFB.castShadow = true;
      logFB.receiveShadow = true;
      group.add(logFB);
    }
    const lrLen = i % 2 === 1 ? 4.04 : 3.9;
    for (const lx of [-2.33, 2.33]) {
      const logLR = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, lrLen, 12), cedarMat);
      logLR.rotation.x = Math.PI / 2;
      logLR.position.set(lx, ly, 0);
      logLR.castShadow = true;
      logLR.receiveShadow = true;
      group.add(logLR);
    }
  }

  // Dark walnut vertical corner framing & snow-capped top posts
  for (const cx of [-2.34, 2.34]) {
    for (const cz of [-1.84, 1.84]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, wallH + 0.08, 14), mats.bark);
      post.position.set(cx, wallCenterY, cz);
      post.castShadow = true;
      group.add(post);
    }
  }

  // 2B. Asymmetric Side Annex Wing (left or right side depending on variant)
  const wSide = variantCfg.wingSide;
  const wingPlinth = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.88, 2.18, 2, 0.05), stoneMat);
  wingPlinth.position.set(wSide * 2.82, -0.06, 0.05);
  wingPlinth.castShadow = true;
  wingPlinth.receiveShadow = true;
  group.add(wingPlinth);

  const wingWall = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.56, 1.98), cedarMat);
  wingWall.position.set(wSide * 2.82, 1.16, 0.05);
  wingWall.castShadow = true;
  wingWall.receiveShadow = true;
  group.add(wingWall);

  const wingRoof = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.12, 2.34, 2, 0.03), shingleMat);
  wingRoof.position.set(wSide * 2.86, 2.14, 0.05);
  wingRoof.rotation.z = -wSide * 0.42;
  wingRoof.castShadow = true;
  group.add(wingRoof);

  const wingSnow = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.14, 2.4, 3, 0.05), mats.snow);
  wingSnow.position.set(wSide * 2.88, 2.24, 0.05);
  wingSnow.rotation.z = -wSide * 0.42;
  wingSnow.receiveShadow = true;
  group.add(wingSnow);

  // 3. Tall Cream Gable Loft + Exposed Tudor Timber Trusses
  const gableBaseY = wallBaseY + wallH; // 2.97
  const gablePeakH = variantCfg.gablePeakH;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.38, 0);
  gableShape.lineTo(2.38, 0);
  gableShape.lineTo(0, gablePeakH);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 3.66,
    bevelEnabled: false,
  });
  gableGeo.translate(0, gableBaseY, -1.83);
  const gable = new THREE.Mesh(gableGeo, mats.reindeerCream);
  gable.castShadow = true;
  gable.receiveShadow = true;
  group.add(gable);

  const upperTieRelY = gablePeakH * 0.51;
  const upperTieSpan = 2.34;
  const kingPostH = gablePeakH * 0.49;
  const braceAngle = Math.atan2(gablePeakH, 2.38);

  for (const gz of [1.85, -1.85]) {
    const collarBeam = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.14, 0.11), mats.bark);
    collarBeam.position.set(0, gableBaseY + 0.04, gz);
    group.add(collarBeam);

    const upperTie = new THREE.Mesh(new THREE.BoxGeometry(upperTieSpan, 0.11, 0.09), mats.bark);
    upperTie.position.set(0, gableBaseY + upperTieRelY, gz);
    group.add(upperTie);

    const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, kingPostH, 0.09), mats.bark);
    kingPost.position.set(0, gableBaseY + upperTieRelY + kingPostH * 0.5, gz);
    group.add(kingPost);

    for (const side of [-1, 1]) {
      const braceLen = Math.hypot(1.16, upperTieRelY);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(braceLen * 0.88, 0.095, 0.08), mats.bark);
      brace.position.set(side * 1.16, gableBaseY + upperTieRelY * 0.5, gz);
      brace.rotation.z = side * (braceAngle * 0.94);
      group.add(brace);
    }
  }

  // 4. Steep Overhanging Scalloped Shingle Roof + Thick Snow + Rafter Tails + Finials
  const roofAngle = Math.atan2(gablePeakH, 2.38);
  const eaveDrop = 0.18 * (gablePeakH / 2.38);
  const roofHalfSpan = Math.hypot(2.56, gablePeakH + eaveDrop) + 0.06;
  const roofCenterY = gableBaseY + (gablePeakH - eaveDrop) * 0.5 + 0.06;
  const roofDepth = 4.64;

  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(
      new RoundedBoxGeometry(roofHalfSpan, 0.16, roofDepth, 2, 0.03),
      shingleMat
    );
    slope.position.set(side * 1.28, roofCenterY, 0);
    slope.rotation.z = -side * roofAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    roofSlopes.push(slope);
    group.add(slope);

    const snowRoof = new THREE.Mesh(
      new RoundedBoxGeometry(roofHalfSpan + 0.08, 0.2, roofDepth + 0.1, 3, 0.06),
      mats.snow
    );
    snowRoof.position.set(side * 1.32, roofCenterY + 0.15, 0);
    snowRoof.rotation.z = -side * roofAngle;
    snowRoof.castShadow = true;
    snowRoof.receiveShadow = true;
    group.add(snowRoof);

    // Front & back carved dark timber bargeboard fascia
    for (const fz of [2.3, -2.3]) {
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(roofHalfSpan, 0.17, 0.09), mats.walnut);
      fascia.position.set(side * 1.28, roofCenterY - 0.08, fz);
      fascia.rotation.z = -side * roofAngle;
      group.add(fascia);
    }

    // Exposed alpine rafter tails peeking under side eaves
    for (let r = -3; r <= 3; r++) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), mats.bark);
      rafter.position.set(side * 2.48, gableBaseY - 0.06, r * 0.65);
      rafter.rotation.z = -side * roofAngle;
      group.add(rafter);
    }
  }

  // Snow ridge beam & carved front/back gable finial spires
  const ridgeSnow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, roofDepth + 0.14, 18),
    mats.snow
  );
  ridgeSnow.rotation.x = Math.PI / 2;
  ridgeSnow.position.set(0, gableBaseY + gablePeakH + 0.09, 0);
  ridgeSnow.castShadow = true;
  group.add(ridgeSnow);

  for (const fz of [2.32, -2.32]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 12), mats.brass);
    finial.position.set(0, gableBaseY + gablePeakH + 0.24, fz);
    group.add(finial);
  }

  // Optional Cozy Attic Dormer Window jutting cleanly above the left or right roof slope
  if (variantCfg.dormerSide !== 0) {
    const dSide = variantCfg.dormerSide;
    const dormerY = gableBaseY + gablePeakH * (1 - 1.38 / 2.38);
    const dormer = new THREE.Group();
    dormer.position.set(dSide * 1.38, dormerY, 0.74);
    dormer.rotation.y = (dSide * Math.PI) / 2;
    group.add(dormer);

    const dormerBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 1.02), mats.reindeerCream);
    dormerBox.castShadow = true;
    dormer.add(dormerBox);

    for (const side of [-1, 1]) {
      const dSlope = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 1.2, 2, 0.02), shingleMat);
      dSlope.position.set(side * 0.26, 0.48, 0.05);
      dSlope.rotation.z = -side * 0.56;
      dormer.add(dSlope);

      const dSnow = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.1, 1.24, 2, 0.03), mats.snow);
      dSnow.position.set(side * 0.27, 0.56, 0.05);
      dSnow.rotation.z = -side * 0.56;
      dormer.add(dSnow);
    }
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.12), mats.walnut);
    dFrame.position.set(0, 0.0, 0.5);
    dormer.add(dFrame);
    const dGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.4), mats.lampGlass);
    dGlass.position.set(0, 0.0, 0.566);
    dormer.add(dGlass);
    const dMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.03), mats.walnut);
    dMullionV.position.set(0, 0.0, 0.576);
    dormer.add(dMullionV);
    const dMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.03), mats.walnut);
    dMullionH.position.set(0, 0.0, 0.576);
    dormer.add(dMullionH);
  }

  // Optional Bell Cupola Turret on Roof Ridge (for 'postoffice' variant)
  if (variantCfg.hasCupola) {
    const cupola = new THREE.Group();
    cupola.position.set(0, gableBaseY + gablePeakH - 0.05, 1.05);
    group.add(cupola);

    const cBase = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.34, 0.92, 2, 0.03), mats.reindeerCream);
    cBase.position.y = 0.12;
    cBase.castShadow = true;
    cupola.add(cBase);

    for (const cx of [-0.34, 0.34]) {
      for (const cz of [-0.34, 0.34]) {
        const cPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.56, 8), mats.walnut);
        cPost.position.set(cx, 0.54, cz);
        cupola.add(cPost);
      }
    }

    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.62, 4), shingleMat);
    cRoof.rotation.y = Math.PI / 4;
    cRoof.position.y = 1.12;
    cRoof.castShadow = true;
    cupola.add(cRoof);

    const cSnow = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.58, 4), mats.snow);
    cSnow.rotation.y = Math.PI / 4;
    cSnow.position.y = 1.19;
    cupola.add(cSnow);

    const cSpire = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 10), mats.brass);
    cSpire.position.y = 1.56;
    cupola.add(cSpire);

    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 14), mats.brass);
    bell.position.y = 0.56;
    cupola.add(bell);
    const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.brass);
    bellClapper.position.y = 0.44;
    cupola.add(bellClapper);
  }

  // Optional Upper Loft Balcony on Front Gable (for 'chalet' variant)
  if (variantCfg.hasBalcony) {
    const balc = new THREE.Group();
    balc.position.set(0, gableBaseY + 0.06, 2.18);
    group.add(balc);

    const balcDeck = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.12, 0.68, 2, 0.025), cedarMat);
    balcDeck.castShadow = true;
    balc.add(balcDeck);

    for (const bx of [-0.68, 0.68]) {
      const bCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.12), mats.bark);
      bCorbel.position.set(bx, -0.14, -0.16);
      bCorbel.rotation.x = 0.65;
      balc.add(bCorbel);
    }

    const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.075, 0.075), mats.walnut);
    railFront.position.set(0, 0.38, 0.3);
    balc.add(railFront);
    const railSnow = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.09), mats.snow);
    railSnow.position.set(0, 0.43, 0.3);
    balc.add(railSnow);

    for (const sx of [-0.88, 0.88]) {
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.64), mats.walnut);
      sideR.position.set(sx, 0.38, 0);
      balc.add(sideR);
    }
    for (let i = -3; i <= 3; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.34, 8), cedarMat);
      post.position.set(i * 0.27, 0.21, 0.3);
      balc.add(post);
    }

    const balcGarland = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.76, 10),
      mats.pineGreen
    );
    balcGarland.rotation.z = Math.PI / 2;
    balcGarland.position.set(0, 0.3, 0.34);
    balc.add(balcGarland);
    for (let gb = -3; gb <= 3; gb++) {
      const gBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 6),
        mats.ornamentGlows[(gb + 3) % mats.ornamentGlows.length]
      );
      gBulb.position.set(gb * 0.25, 0.26, 0.38);
      balc.add(gBulb);
    }
  }

  // Delicate snow icicles hanging along left & right side eaves
  for (const side of [-1, 1]) {
    for (let k = -4; k <= 4; k++) {
      const iz = k * 0.48;
      const icicleLen = 0.2 + ((Math.abs(k) * 3) % 3) * 0.08;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.038, icicleLen, 8), mats.snow);
      icicle.rotation.x = Math.PI;
      icicle.position.set(side * 2.58, gableBaseY - 0.16 - icicleLen * 0.4, iz);
      group.add(icicle);
    }
  }

  // 5. Tall Alpine Fieldstone Chimney with Masonry Relief, Brass Pot & Billowing Animated Smoke
  const chimX = variantCfg.chimSide * 1.48;
  const chimZ = -0.84;
  const chimExtraH = variantCfg.gablePeakH > 1.9 ? 0.32 : 0;
  const chimneyBase = new THREE.Mesh(
    new RoundedBoxGeometry(0.74, 2.05 + chimExtraH, 0.74, 2, 0.04),
    stoneMat
  );
  chimneyBase.position.set(chimX, 4.42 + chimExtraH * 0.5, chimZ);
  chimneyBase.castShadow = true;
  group.add(chimneyBase);

  for (let s = 0; s < 4; s++) {
    const cStone = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.22, 0.26, 2, 0.04), stoneMat);
    const sx = s % 2 === 0 ? -0.3 : 0.3;
    const sz = s < 2 ? 0.3 : -0.3;
    cStone.position.set(chimX + sx, 4.2 + chimExtraH * 0.5 + s * 0.28, chimZ + sz);
    group.add(cStone);
  }

  const chimneyCrown = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.16, 0.88, 2, 0.03), stoneMat);
  chimneyCrown.position.set(chimX, 5.45 + chimExtraH, chimZ);
  group.add(chimneyCrown);

  const chimneySnow = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.14, 0.9, 2, 0.05), mats.snow);
  chimneySnow.position.set(chimX, 5.56 + chimExtraH, chimZ);
  group.add(chimneySnow);

  const chimneyPot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.3, 14), mats.brass);
  chimneyPot.position.set(chimX, 5.7 + chimExtraH, chimZ);
  group.add(chimneyPot);

  const puffCount = options?.puffCount ?? (isLow ? 4 : 18);
  let smokeGeo: THREE.BufferGeometry | null = null;
  let smokeMat: THREE.ShaderMaterial | null = null;
  if (puffCount > 0) {
    const smokePositions = new Float32Array(puffCount * 3);
    const smokeParams = new Float32Array(puffCount * 3);
    const smokeSpreads = new Float32Array(puffCount * 2);

    for (let i = 0; i < puffCount; i++) {
      const angle = i * 2.39996;
      const radialMag = 0.45 + ((i * 7) % 5) * 0.18;
      smokePositions[i * 3] = chimX;
      smokePositions[i * 3 + 1] = 5.84 + chimExtraH;
      smokePositions[i * 3 + 2] = chimZ;
      smokeParams[i * 3] = (i / puffCount + variantCfg.smokePhaseOffset) % 1;
      smokeParams[i * 3 + 1] = 0.17 + (i % 4) * 0.022;
      smokeParams[i * 3 + 2] = i * 1.73 + variantCfg.smokePhaseOffset * 5.0;
      smokeSpreads[i * 2] = Math.cos(angle) * radialMag;
      smokeSpreads[i * 2 + 1] = Math.sin(angle) * radialMag;
    }

    smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
    smokeGeo.setAttribute('aSmokeParams', new THREE.BufferAttribute(smokeParams, 3));
    smokeGeo.setAttribute('aSpread', new THREE.BufferAttribute(smokeSpreads, 2));
    smokeGeo.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(chimX, 8.4 + chimExtraH, chimZ),
      8.5
    );

    const initHalfH = typeof window !== 'undefined' ? window.innerHeight * 0.5 : 400;
    smokeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uChimX: { value: chimX },
        uChimExtraH: { value: chimExtraH },
        uChimZ: { value: chimZ },
        uHalfBufferHeight: { value: initHalfH },
        uMaxPointSize: { value: isLow ? 42.0 : 68.0 },
        uColor: { value: new THREE.Color(0xd4e4f0) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uChimX;
        uniform float uChimExtraH;
        uniform float uChimZ;
        uniform float uHalfBufferHeight;
        uniform float uMaxPointSize;

        attribute vec3 aSmokeParams;
        attribute vec2 aSpread;

        varying float vAlpha;

        void main() {
          float t = fract(uTime * aSmokeParams.y + aSmokeParams.x);
          float fadeIn = smoothstep(0.0, 0.1, t);
          float fadeOut = pow(max(0.0001, 1.0 - t), 1.45);
          vAlpha = 0.46 * fadeIn * fadeOut;

          float riseY = 5.82 + uChimExtraH + t * 5.2;
          float t2 = t * t;
          float driftX = -t * 1.85 - t2 * 1.45;
          float driftZ = -t * 0.95 - t2 * 0.75;
          float curlAmp = 0.12 + pow(max(0.0001, t), 0.82) * 1.35;
          float swirlX = sin(t * 4.5 + aSmokeParams.z) * curlAmp + aSpread.x * t * 1.9;
          float swirlZ = cos(t * 4.1 + aSmokeParams.z * 1.3) * curlAmp + aSpread.y * t * 1.9;

          vec3 localPos = vec3(uChimX + driftX + swirlX, riseY, uChimZ + driftZ + swirlZ);
          vec4 mvPosition = modelViewMatrix * vec4(localPos, 1.0);
          float viewDist = -mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;

          if (viewDist <= 0.1) {
            vAlpha = 0.0;
            gl_PointSize = 0.0;
          } else {
            float scale = 0.36 + pow(max(0.0001, t), 0.7) * 2.35;
            float ptSize = (scale * 1.08) * projectionMatrix[1][1] * (uHalfBufferHeight / max(0.4, viewDist));
            gl_PointSize = clamp(ptSize, 2.0, uMaxPointSize);
          }
        }
      `,
      fragmentShader: /* glsl */ `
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
      `,
      transparent: true,
      depthWrite: false,
    });

    const smokePoints = new THREE.Points(smokeGeo, smokeMat);
    smokePoints.name = 'Fumaca_Chamine';
    group.add(smokePoints);
  }

  // 6. Grand Covered Front Timber Porch
  const porchDeck = new THREE.Mesh(
    new RoundedBoxGeometry(2.34, 0.22, 1.26, 3, 0.04),
    cedarMat
  );
  porchDeck.position.set(0, 0.34, 2.43);
  porchDeck.castShadow = true;
  porchDeck.receiveShadow = true;
  group.add(porchDeck);

  // Stone piers under porch corners (deep skirt so hillside never shows gaps)
  for (const px of [-1.02, 1.02]) {
    const pier = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.78, 0.34, 2, 0.04), stoneMat);
    pier.position.set(px, -0.07, 2.86);
    group.add(pier);
  }

  // Two wide snow-dusted wooden porch steps
  for (let s = 0; s < 2; s++) {
    const stepW = 1.38 + s * 0.16;
    const stepZ = 3.18 + s * 0.28;
    const stepY = 0.2 - s * 0.11;
    const step = new THREE.Mesh(new RoundedBoxGeometry(stepW, 0.12, 0.32, 2, 0.025), cedarMat);
    step.position.set(0, stepY, stepZ);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);

    const stepSnow = new THREE.Mesh(new THREE.BoxGeometry(stepW - 0.1, 0.045, 0.12), mats.snow);
    stepSnow.position.set(0, stepY + 0.075, stepZ + 0.07);
    group.add(stepSnow);
  }

  // Turned wooden porch columns (or peppermint candy-cane columns for Bakery!)
  const colProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.115, 0.18),
    new THREE.Vector2(0.072, 0.28),
    new THREE.Vector2(0.086, 0.85),
    new THREE.Vector2(0.068, 1.54),
    new THREE.Vector2(0.105, 1.68),
    new THREE.Vector2(0.105, 1.8),
    new THREE.Vector2(0.0, 1.8),
  ];
  const porchColGeo = new THREE.LatheGeometry(colProfile, 16);
  const porchColMat = variantCfg.candyPorchCols ? mats.candyStripe : mats.bark;

  for (const px of [-1.02, 1.02]) {
    const col = new THREE.Mesh(porchColGeo, porchColMat);
    col.position.set(px, 0.44, 2.86);
    col.castShadow = true;
    group.add(col);

    // Side & front porch railings with snow caps
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 1.05), mats.walnut);
    sideRail.position.set(px, 1.12, 2.34);
    group.add(sideRail);

    const sideRailSnow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, 1.02), mats.snow);
    sideRailSnow.position.set(px, 1.18, 2.34);
    group.add(sideRailSnow);

    for (const bz of [2.15, 2.48]) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.66, 8), cedarMat);
      baluster.position.set(px, 0.78, bz);
      group.add(baluster);
    }

    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.075), mats.walnut);
    frontRail.position.set(px * 0.82, 1.12, 2.86);
    group.add(frontRail);

    // Angled knee brace near column top
    const kBrace = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.06), mats.bark);
    kBrace.position.set(px * 0.82, 2.08, 2.86);
    kBrace.rotation.z = px > 0 ? 0.65 : -0.65;
    group.add(kBrace);

    // Warm hanging porch lantern on wrought-iron bracket
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.24), mats.castIron);
    bracket.position.set(px * 0.86, 1.98, 2.94);
    group.add(bracket);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.19, 8), mats.lampGlass);
    lanternGlass.position.set(px * 0.86, 1.84, 3.02);
    group.add(lanternGlass);

    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.09, 8), mats.castIron);
    lanternCap.position.set(px * 0.86, 1.96, 3.02);
    group.add(lanternCap);
  }

  // Pitched Porch Gable Canopy peaking cleanly at y = 2.88 (< gableBaseY 2.97!)
  const porchGableShape = new THREE.Shape();
  porchGableShape.moveTo(-1.18, 0);
  porchGableShape.lineTo(1.18, 0);
  porchGableShape.lineTo(0, 0.66);
  porchGableShape.closePath();
  const porchGableGeo = new THREE.ExtrudeGeometry(porchGableShape, {
    depth: 1.24,
    bevelEnabled: false,
  });
  porchGableGeo.translate(0, 2.22, 1.82);
  const porchGable = new THREE.Mesh(porchGableGeo, mats.reindeerCream);
  porchGable.castShadow = true;
  group.add(porchGable);

  const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.11, 0.1), mats.bark);
  porchBeam.position.set(0, 2.23, 3.04);
  group.add(porchBeam);

  for (const side of [-1, 1]) {
    const pSlope = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.1, 1.46, 2, 0.02), shingleMat);
    pSlope.position.set(side * 0.62, 2.55, 2.46);
    pSlope.rotation.z = -side * 0.5;
    pSlope.castShadow = true;
    group.add(pSlope);

    const pSnow = new THREE.Mesh(new RoundedBoxGeometry(1.54, 0.12, 1.52, 2, 0.04), mats.snow);
    pSnow.position.set(side * 0.64, 2.64, 2.46);
    pSnow.rotation.z = -side * 0.5;
    group.add(pSnow);
  }

  const porchStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.goldStar);
  porchStar.scale.set(1, 1.15, 0.38);
  porchStar.position.set(0, 2.5, 3.08);
  group.add(porchStar);

  // Evergreen pine garland with glowing fairy bulbs along BOTH the porch beam AND main front gable eaves!
  const porchGarlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.1, 2.2, 3.09),
    new THREE.Vector3(-0.54, 2.06, 3.11),
    new THREE.Vector3(0, 2.16, 3.12),
    new THREE.Vector3(0.54, 2.06, 3.11),
    new THREE.Vector3(1.1, 2.2, 3.09),
  ]);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(porchGarlandCurve, 28, 0.065, 10, false), mats.pineGreen)
  );
  for (let b = 0; b < 9; b++) {
    const pt = porchGarlandCurve.getPoint(b / 8);
    const bulbMat = mats.ornamentGlows[b % mats.ornamentGlows.length];
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), bulbMat);
    bulb.position.set(pt.x, pt.y - 0.04, pt.z + 0.05);
    group.add(bulb);
  }

  // Warm fairy lights lining the upper front gable eaves
  for (let g = 0; g <= 10; g++) {
    const u = g / 10;
    const gx = (u - 0.5) * 4.9;
    const gy = gableBaseY + 0.06 + (1 - Math.abs(u - 0.5) * 2) * (gablePeakH - 0.14);
    const eaveBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 10, 8),
      g % 2 === 0 ? mats.lampGlass : mats.ornamentGlows[g % mats.ornamentGlows.length]
    );
    eaveBulb.position.set(gx, gy - 0.06, 2.28);
    group.add(eaveBulb);
  }

  // Optional Festive North Pole Mailbox right beside the front porch steps (for 'postoffice')
  if (variantCfg.hasMailbox) {
    const mbGroup = new THREE.Group();
    mbGroup.position.set(1.42, 0, 3.15);
    group.add(mbGroup);

    const mbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.05, 10), mats.walnut);
    mbPost.position.y = 0.52;
    mbPost.castShadow = true;
    mbGroup.add(mbPost);

    const mbBox = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.26, 0.44, 2, 0.06),
      mats.festiveRed
    );
    mbBox.position.set(0, 1.08, 0.04);
    mbBox.castShadow = true;
    mbGroup.add(mbBox);

    const mbSnow = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.08, 0.45, 2, 0.03), mats.snow);
    mbSnow.position.set(0, 1.22, 0.04);
    mbGroup.add(mbSnow);

    const mbFlag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.06), mats.goldStar);
    mbFlag.position.set(0.15, 1.15, 0.12);
    mbGroup.add(mbFlag);
  }

  // 7. Arched Storybook Front Door + Thick Exterior Frame + Glowing Window + Brass Hinges + Wreath
  const doorFrameShape = new THREE.Shape();
  doorFrameShape.moveTo(-0.54, 0);
  doorFrameShape.lineTo(0.54, 0);
  doorFrameShape.lineTo(0.54, 1.24);
  doorFrameShape.absarc(0, 1.24, 0.54, 0, Math.PI, false);
  doorFrameShape.closePath();

  const doorFrameGeo = new THREE.ExtrudeGeometry(doorFrameShape, {
    depth: 0.17,
    curveSegments: 20,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  doorFrameGeo.translate(0, 0.44, 1.81);
  const doorFrame = new THREE.Mesh(doorFrameGeo, mats.walnut);
  doorFrame.castShadow = true;
  group.add(doorFrame);

  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.44, 0);
  doorShape.lineTo(0.44, 0);
  doorShape.lineTo(0.44, 1.24);
  doorShape.absarc(0, 1.24, 0.44, 0, Math.PI, false);
  doorShape.closePath();

  const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.16,
    curveSegments: 20,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  doorGeo.translate(0, 0.45, 1.86);
  const door = new THREE.Mesh(doorGeo, cedarMat);
  door.castShadow = true;
  group.add(door);

  // Cozy arched door window peek in upper panel
  const doorGlass = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), mats.lampGlass);
  doorGlass.position.set(0, 1.54, 2.04);
  group.add(doorGlass);
  const doorGlassRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 22), mats.walnut);
  doorGlassRing.position.set(0, 1.54, 2.045);
  group.add(doorGlassRing);

  for (const hy of [0.76, 1.32]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.03), mats.brass);
    hinge.position.set(-0.28, hy, 2.04);
    group.add(hinge);
  }
  const doorknob = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 10, 18), mats.brass);
  doorknob.position.set(0.28, 1.06, 2.055);
  group.add(doorknob);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 12, 26), mats.pineGreen);
  wreath.position.set(0, 1.54, 2.075);
  group.add(wreath);

  for (let w = 0; w < 6; w++) {
    const ang = (w / 6) * Math.PI * 2 + 0.3;
    const berry = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 10, 8),
      mats.ornamentGlows[w % mats.ornamentGlows.length]
    );
    berry.position.set(Math.cos(ang) * 0.2, 1.54 + Math.sin(ang) * 0.2, 2.12);
    group.add(berry);
  }
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), mats.festiveRed);
  wreathBow.position.set(0, 1.33, 2.11);
  group.add(wreathBow);

  // 8. Deeply Framed Shuttered Multi-Pane Glowing Windows + Alpine Flowerboxes (proud of logs!)
  const addShutteredWindow = (
    wx: number,
    wy: number,
    wz: number,
    rotY: number,
    withShutters = true,
    frameWidth = 0.72,
    frameHeight = 0.84
  ) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = rotY;
    group.add(winGroup);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(frameWidth, frameHeight, 0.24), mats.walnut);
    frame.castShadow = true;
    winGroup.add(frame);

    const paneW = frameWidth - 0.14;
    const paneH = frameHeight - 0.14;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(paneW, paneH), mats.lampGlass);
    pane.position.z = 0.124;
    winGroup.add(pane);

    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, paneH + 0.04, 0.036), mats.walnut);
    crossV.position.z = 0.132;
    winGroup.add(crossV);

    const crossH = new THREE.Mesh(new THREE.BoxGeometry(paneW + 0.04, 0.05, 0.036), mats.walnut);
    crossH.position.z = 0.132;
    winGroup.add(crossH);

    if (withShutters) {
      const shutterW = 0.16;
      const shutterOffset = frameWidth * 0.5 + shutterW * 0.5 + 0.025;
      for (const side of [-1, 1]) {
        const shutter = new THREE.Mesh(
          new RoundedBoxGeometry(shutterW, frameHeight - 0.04, 0.055, 2, 0.015),
          shutterMat
        );
        shutter.position.set(side * shutterOffset, 0, 0.112);
        shutter.rotation.y = -side * 0.14;
        winGroup.add(shutter);
      }
    }

    const boxW = frameWidth + 0.1;
    const flowerbox = new THREE.Mesh(new RoundedBoxGeometry(boxW, 0.16, 0.24, 2, 0.02), mats.bark);
    flowerbox.position.set(0, -frameHeight * 0.5 - 0.07, 0.18);
    winGroup.add(flowerbox);

    const greenery = new THREE.Mesh(new RoundedBoxGeometry(boxW - 0.08, 0.12, 0.18, 2, 0.04), mats.pineGreen);
    greenery.position.set(0, -frameHeight * 0.5 + 0.03, 0.18);
    winGroup.add(greenery);

    const sillSnow = new THREE.Mesh(new RoundedBoxGeometry(boxW - 0.1, 0.07, 0.16, 2, 0.03), mats.snow);
    sillSnow.position.set(0, -frameHeight * 0.5 + 0.08, 0.19);
    winGroup.add(sillSnow);
  };

  // Front windows centered cleanly in the gaps between porch and corner posts
  addShutteredWindow(-1.72, 1.56, 1.9, 0, true, 0.68, 0.84);
  addShutteredWindow(1.72, 1.56, 1.9, 0, true, 0.68, 0.84);
  // Wing outer window
  addShutteredWindow(wSide * 3.3, 1.25, 0.05, (wSide * Math.PI) / 2, false, 0.72, 0.78);
  // Opposite side wall windows
  const oppSide = -wSide;
  addShutteredWindow(oppSide * 2.39, 1.56, -0.78, (oppSide * Math.PI) / 2, true, 0.76, 0.84);
  addShutteredWindow(oppSide * 2.39, 1.56, 0.78, (oppSide * Math.PI) / 2, true, 0.76, 0.84);
  // Back wall window
  addShutteredWindow(0, 1.56, -1.9, Math.PI, true, 0.82, 0.86);

  // Upper Loft Glowing Round Gable Window (elevated cleanly above balcony when hasBalcony is true)
  const loftWinOffsetY = variantCfg.hasBalcony ? 0.68 : 0.52;
  for (const [gz, rotY] of [
    [1.89, 0],
    [-1.89, Math.PI],
  ]) {
    const loftWin = new THREE.Group();
    loftWin.position.set(0, gableBaseY + loftWinOffsetY, gz);
    loftWin.rotation.y = rotY;
    group.add(loftWin);

    const roundRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 12, 24), mats.walnut);
    loftWin.add(roundRing);

    const roundGlass = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), mats.lampGlass);
    roundGlass.position.z = 0.024;
    loftWin.add(roundGlass);

    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.035), mats.walnut);
    mV.position.z = 0.036;
    loftWin.add(mV);

    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.035), mats.walnut);
    mH.position.z = 0.036;
    loftWin.add(mH);
  }

  // 9. Side Firewood Rack (on opposite side from annex wing)
  const logRack = new THREE.Group();
  logRack.position.set(oppSide * 2.58, 0.14, 0.0);
  group.add(logRack);
  for (let row = 0; row < 3; row++) {
    const count = 4 - row;
    for (let c = 0; c < count; c++) {
      const fLog = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.85, 10), mats.bark);
      fLog.rotation.x = Math.PI / 2;
      fLog.position.set(row * oppSide * 0.02, 0.08 + row * 0.12, (c - (count - 1) * 0.5) * 0.15);
      fLog.castShadow = true;
      logRack.add(fLog);
    }
  }
  const woodSnow = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.07, 0.86, 2, 0.03), mats.snow);
  woodSnow.position.set(oppSide * 0.04, 0.44, 0);
  logRack.add(woodSnow);

  if (withPointLight) {
    const porchLight = new THREE.PointLight(0xffb454, 4.2, 11.0, 2);
    porchLight.position.set(0, 2.05, 3.25);
    group.add(porchLight);
  }

  const updateSmoke = (elapsedSeconds: number, halfBufferHeight?: number) => {
    if (!smokeMat) return;
    smokeMat.uniforms.uTime.value = elapsedSeconds;
    if (halfBufferHeight !== undefined) {
      smokeMat.uniforms.uHalfBufferHeight.value = halfBufferHeight;
    }
  };
  updateSmoke(0);

  const heroShadowMeshes = new Set<THREE.Object3D>([
    walls,
    wingWall,
    wingRoof,
    gable,
    chimneyBase,
    porchDeck,
    ...roofSlopes,
  ]);
  if (isLow) {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.receiveShadow = false;
      }
    });
  }
  const mergedCabinGeos = mergeStaticGroupByMaterial(group, {
    isLow,
    heroShadowMeshes: isLow ? heroShadowMeshes : undefined,
  });

  const shellShadowMeshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.castShadow) {
      shellShadowMeshes.push(obj);
      obj.castShadow = allowCast;
    }
  });

  const setCastShadow = (enabled: boolean) => {
    for (let i = 0; i < shellShadowMeshes.length; i++) {
      shellShadowMeshes[i].castShadow = enabled;
    }
  };

  return {
    group,
    ridgeY: gableBaseY + gablePeakH + 0.28,
    updateSmoke,
    setCastShadow,
    dispose: () => {
      smokeGeo?.dispose();
      smokeMat?.dispose();
      mergedCabinGeos.forEach((g) => g.dispose());
      if (ownsStoneTex) {
        stoneTex.dispose();
      }
      cedarTex.dispose();
      shingleTex.dispose();
      stoneMat.dispose();
      cedarMat.dispose();
      shingleMat.dispose();
      customShutterMat?.dispose();
    },
  };
}

export function createCampfireBrazier(
  mats: SharedSceneMaterials,
  withPointLight = false
): THREE.Group {
  const group = new THREE.Group();

  // 1. Natural Stone Hearth Ring (12 varied river boulders with granite & shale tones)
  const stoneMatA = mats.antlerBone; // warm granite/sandstone
  const stoneMatB = mats.darkCoal;   // dark slate/basalt
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rad = 0.66 + ((i * 3) % 5) * 0.028;
    const stoneGeo = new THREE.DodecahedronGeometry(0.20 + (i % 3) * 0.03, 1);
    const stone = new THREE.Mesh(stoneGeo, i % 3 === 0 ? stoneMatB : stoneMatA);
    const scaleY = 0.68 + (i % 4) * 0.06;
    const scaleXZ = 0.95 + ((i * 2) % 3) * 0.14;
    stone.scale.set(scaleXZ, scaleY, scaleXZ);
    stone.position.set(Math.cos(ang) * rad, 0.12, Math.sin(ang) * rad);
    stone.rotation.set((i * 0.4) % 0.5, ang + 0.3, (i * 0.6) % 0.4);
    stone.castShadow = true;
    group.add(stone);

    // Natural snow pillows nestled on alternating boulders
    if (i % 2 === 0) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mats.snow);
      cap.scale.set(1.2, 0.42, 1.05);
      cap.position.set(Math.cos(ang) * (rad + 0.04), 0.22, Math.sin(ang) * (rad + 0.04));
      group.add(cap);
    }
  }

  // 2. Multi-tier glowing ember bed & ash
  const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.08, 16), mats.darkCoal);
  ashBed.position.y = 0.04;
  group.add(ashBed);

  const glowingEmbers = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.12, 16), mats.lampGlass);
  glowingEmbers.position.y = 0.08;
  group.add(glowingEmbers);

  // Scattered glowing hot coals nestled inside
  for (let c = 0; c < 8; c++) {
    const cAng = (c / 8) * Math.PI * 2 + 0.25;
    const cRad = 0.14 + (c % 3) * 0.08;
    const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), mats.goldStar);
    coal.position.set(Math.cos(cAng) * cRad, 0.11, Math.sin(cAng) * cRad);
    group.add(coal);
  }

  // 3. Conical criss-cross firewood stack (6 authentic birch/pine logs + cut end rings)
  const logGeo = new THREE.CylinderGeometry(0.075, 0.09, 0.86, 12);
  const endRingGeo = new THREE.CircleGeometry(0.088, 12);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.22;
    const logGroup = new THREE.Group();
    logGroup.position.set(Math.cos(ang) * 0.12, 0.18, Math.sin(ang) * 0.12);
    logGroup.rotation.y = ang;
    logGroup.rotation.z = Math.PI / 2 - 0.42;

    const logBody = new THREE.Mesh(logGeo, mats.bark);
    logBody.castShadow = true;
    logGroup.add(logBody);

    // End cap with wood growth rings facing outward
    const endRing = new THREE.Mesh(endRingGeo, mats.stumpTop);
    endRing.position.y = -0.431;
    endRing.rotation.x = Math.PI / 2;
    logGroup.add(endRing);

    // Charred blackened wood tip meeting near center
    const charTip = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.082, 0.26, 12), mats.darkCoal);
    charTip.position.y = 0.31;
    logGroup.add(charTip);

    group.add(logGroup);
  }

  // Small kindling sticks crossing underneath
  for (let k = 0; k < 4; k++) {
    const kang = (k / 4) * Math.PI + 0.4;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.52, 8), mats.walnut);
    stick.position.set(Math.cos(kang) * 0.06, 0.10, Math.sin(kang) * 0.06);
    stick.rotation.y = kang;
    stick.rotation.z = Math.PI / 2;
    group.add(stick);
  }

  // 4. Layered animated flames (core gold + outer festive red/amber)
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.28, 0);
  group.add(flameGroup);

  const flameMeshes: THREE.Mesh[] = [];
  const flameSpecs: Array<{ x: number; y: number; z: number; r: number; h: number; mat: THREE.Material }> = [
    { x: 0, y: 0.22, z: 0, r: 0.18, h: 0.54, mat: mats.goldStar },
    { x: -0.08, y: 0.14, z: 0.07, r: 0.13, h: 0.42, mat: mats.lampGlass },
    { x: 0.09, y: 0.15, z: -0.06, r: 0.12, h: 0.40, mat: mats.festiveRed },
    { x: 0.05, y: 0.18, z: 0.08, r: 0.10, h: 0.36, mat: mats.goldStar },
    { x: -0.06, y: 0.16, z: -0.07, r: 0.11, h: 0.38, mat: mats.lampGlass },
  ];

  for (const spec of flameSpecs) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(spec.r, spec.h, 10), spec.mat);
    flame.position.set(spec.x, spec.y, spec.z);
    flameGroup.add(flame);
    flameMeshes.push(flame);
  }

  // 5. Rustic Wrought Iron Cooking Tripod & Hanging Copper/Iron Kettle
  const tripodGroup = new THREE.Group();
  group.add(tripodGroup);

  const tripodLegGeo = new THREE.CylinderGeometry(0.018, 0.024, 1.76, 8);
  for (let t = 0; t < 3; t++) {
    const tang = (t / 3) * Math.PI * 2 + 0.52;
    const leg = new THREE.Mesh(tripodLegGeo, mats.castIron);
    leg.position.set(Math.cos(tang) * 0.48, 0.84, Math.sin(tang) * 0.48);
    leg.rotation.y = tang;
    leg.rotation.z = 0.31;
    leg.castShadow = true;
    tripodGroup.add(leg);
  }

  // Top forged ring joining the tripod
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 12), mats.castIron);
  topRing.position.set(0, 1.62, 0);
  topRing.rotation.x = Math.PI / 2;
  tripodGroup.add(topRing);

  // Hanging chain & S-hook
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 6), mats.castIron);
  chain.position.set(0, 1.34, 0);
  tripodGroup.add(chain);

  // Traditional campfire kettle (cauldron body + brass rim + arched bail handle)
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(0, 0.98, 0);
  tripodGroup.add(kettleGroup);

  const kettleBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mats.castIron);
  kettleBody.scale.set(1.1, 0.92, 1.1);
  kettleGroup.add(kettleBody);

  const kettleRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 16), mats.brass);
  kettleRim.position.y = 0.12;
  kettleRim.rotation.x = Math.PI / 2;
  kettleGroup.add(kettleRim);

  const kettleLid = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.05, 12), mats.castIron);
  kettleLid.position.y = 0.15;
  kettleGroup.add(kettleLid);

  const kettleHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.012, 6, 12, Math.PI),
    mats.castIron
  );
  kettleHandle.position.y = 0.12;
  kettleGroup.add(kettleHandle);

  // Forged iron fire poker leaning against a stone
  const poker = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 8), mats.castIron);
  poker.position.set(0.68, 0.44, 0.32);
  poker.rotation.z = -0.48;
  poker.rotation.y = 0.35;
  group.add(poker);

  // 6. 3 Alpine Log Stools arranged around the fire (matching exact interactive coords)
  for (let s = 0; s < 3; s++) {
    const ang = s * 2.1 + 0.4;
    const dist = 1.48;
    const stool = new THREE.Group();
    stool.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    stool.rotation.y = ang + Math.PI;
    group.add(stool);

    // Flared bark stump body
    const logBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.42, 16), mats.bark);
    logBody.position.y = 0.21;
    logBody.castShadow = true;
    stool.add(logBody);

    // Carved wood top with tree-rings
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), mats.stumpTop);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.422;
    stool.add(top);

    // On stool 0: Cozy folded festive red camp blanket / seat cushion
    if (s === 0) {
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.038, 0.34), mats.festiveRed);
      blanket.position.set(0, 0.44, 0);
      stool.add(blanket);
    }

    // Gentle snow dusting along the base of the stump
    const baseSnow = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.036, 6, 12), mats.snow);
    baseSnow.position.y = 0.03;
    baseSnow.rotation.x = Math.PI / 2;
    stool.add(baseSnow);
  }

  // 7. Firelight with warm flickering point light
  let fireLight: THREE.PointLight | null = null;
  if (withPointLight) {
    fireLight = new THREE.PointLight(0xff9436, 4.4, 9.2, 2);
    fireLight.position.set(0, 0.85, 0);
    group.add(fireLight);
  }

  // Real-time gentle flame dance update hook (extremely lightweight)
  (group as any).update = (time: number) => {
    const baseFlicker = Math.sin(time * 9.5) * 0.5 + Math.cos(time * 14.2) * 0.5;
    if (fireLight) {
      fireLight.intensity = 4.2 + baseFlicker * 0.75;
    }
    for (let i = 0; i < flameMeshes.length; i++) {
      const fm = flameMeshes[i];
      const ph = time * 8.0 + i * 1.35;
      const scaleY = 1.0 + Math.sin(ph) * 0.12 + Math.cos(ph * 1.7) * 0.08;
      const scaleXZ = 1.0 - (scaleY - 1.0) * 0.5;
      fm.scale.set(scaleXZ, scaleY, scaleXZ);
      fm.rotation.y = time * 1.5 + i * 0.9;
    }
  };

  return group;
}

export function createGiftWagon(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  // 4 Spoked Wheels grounded at y = 0 (radius = 0.26)
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.46, 0.46]) {
      const wheel = new THREE.Group();
      wheel.position.set(wx, 0.26, wz);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);

      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 12, 24), mats.brass);
      tire.castShadow = true;
      wheel.add(tire);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), mats.walnut);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);

      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8), mats.walnut);
        spoke.rotation.z = (sp / 4) * Math.PI;
        wheel.add(spoke);
      }
    }
  }

  // Wooden slatted cart bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 1.38), mats.walnut);
  bed.position.y = 0.34;
  bed.castShadow = true;
  group.add(bed);

  for (const sx of [-0.43, 0.43]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 1.38), mats.festiveRed);
    sideWall.position.set(sx, 0.52, 0);
    sideWall.castShadow = true;
    group.add(sideWall);
  }
  for (const sz of [-0.66, 0.66]) {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.06), mats.festiveRed);
    endWall.position.set(0, 0.52, sz);
    endWall.castShadow = true;
    group.add(endWall);
  }

  // Curved iron pull handle extending forward
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.34, 0.68),
    new THREE.Vector3(0, 0.52, 1.05),
    new THREE.Vector3(0, 0.68, 1.24),
  ]);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 18, 0.024, 10, false), mats.castIron)
  );
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 12), mats.walnut);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0, 0.68, 1.24);
  group.add(grip);

  return group;
}

export function createFestiveBench(mats: SharedSceneMaterials): THREE.Group {
  const group = new THREE.Group();

  // Cast iron stanchions: Left, Right and Center support arch
  for (const sx of [-0.74, 0, 0.74]) {
    const isCenter = sx === 0;

    // Front leg: graceful cabriole curve with grounded foot pad
    const legF = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 0.46, 10), mats.castIron);
    legF.position.set(sx, 0.23, 0.22);
    legF.rotation.x = 0.08;
    group.add(legF);

    const footF = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.024, 10), mats.castIron);
    footF.position.set(sx, 0.012, 0.236);
    group.add(footF);

    // Rear leg: flared splayed back leg extending continuously into backrest upright
    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.48, 10), mats.castIron);
    legB.position.set(sx, 0.23, -0.22);
    legB.rotation.x = -0.16;
    group.add(legB);

    const footB = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.024, 10), mats.castIron);
    footB.position.set(sx, 0.012, -0.256);
    group.add(footB);

    // Backrest upright frame
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.54, 10), mats.castIron);
    upright.position.set(sx, 0.69, -0.245);
    upright.rotation.x = -0.14;
    group.add(upright);

    // Decorative top acorn / ball finial
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.brass);
    finial.position.set(sx, 0.94, -0.285);
    group.add(finial);

    // Armrests (outer stanchions only)
    if (!isCenter) {
      // Horizontal molded arm bar
      const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.46), mats.castIron);
      armBar.position.set(sx, 0.63, 0.01);
      group.add(armBar);

      // Graceful scrolled front curl
      const armScroll = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.022, 8, 12, Math.PI * 1.3),
        mats.castIron
      );
      armScroll.rotation.y = Math.PI / 2;
      armScroll.rotation.x = Math.PI * 0.15;
      armScroll.position.set(sx, 0.61, 0.23);
      group.add(armScroll);

      // Ornamental curved S-bracket under armrest
      const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), mats.castIron);
      bracket.position.set(sx, 0.54, 0.14);
      bracket.rotation.x = 0.68;
      group.add(bracket);

      // Armrest snow dusting
      const armSnow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.32), mats.snow);
      armSnow.position.set(sx, 0.655, 0.01);
      group.add(armSnow);
    }

    // Under-seat horizontal support beam connecting front & rear leg
    const seatBeam = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.44), mats.castIron);
    seatBeam.position.set(sx, 0.435, 0);
    group.add(seatBeam);

    // Decorative under-seat iron rosette / circle bracket
    const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 6, 12), mats.castIron);
    rosette.position.set(sx, 0.34, 0);
    rosette.rotation.y = Math.PI / 2;
    group.add(rosette);
  }

  // Under-seat longitudinal iron tie rod
  const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.48, 8), mats.castIron);
  tieRod.rotation.z = Math.PI / 2;
  tieRod.position.set(0, 0.26, 0);
  group.add(tieRod);

  // 5 Ergonomically contoured wooden seat slats
  const seatSlatZ = [-0.16, -0.075, 0.01, 0.095, 0.18];
  const seatSlatY = [0.46, 0.452, 0.45, 0.455, 0.465];
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.034, 0.072), mats.walnut);
    slat.position.set(0, seatSlatY[i], seatSlatZ[i]);
    slat.castShadow = true;
    group.add(slat);

    // Brass carriage bolts at each iron junction
    for (const bx of [-0.74, 0, 0.74]) {
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), mats.brass);
      bolt.position.set(bx, seatSlatY[i] + 0.018, seatSlatZ[i]);
      group.add(bolt);
    }
  }

  // 4 Contoured reclined wooden backrest slats + Sculpted top crest rail
  const backSlatH = [0.58, 0.68, 0.78, 0.88];
  const backSlatZ = [-0.21, -0.235, -0.26, -0.285];
  for (let i = 0; i < 4; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.082, 0.034), mats.walnut);
    back.position.set(0, backSlatH[i], backSlatZ[i]);
    back.rotation.x = -0.14;
    back.castShadow = true;
    group.add(back);

    for (const bx of [-0.74, 0, 0.74]) {
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), mats.brass);
      bolt.position.set(bx, backSlatH[i] + 0.005, backSlatZ[i] + 0.018);
      group.add(bolt);
    }
  }

  // Sculpted top crest rail cap along the backrest
  const crestRail = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.046, 0.054), mats.walnut);
  crestRail.position.set(0, 0.935, -0.29);
  crestRail.rotation.x = -0.14;
  crestRail.castShadow = true;
  group.add(crestRail);

  // Soft, pillowy snow mounds resting naturally on the crest rail
  for (const [nx, nw, nh, nd] of [
    [-0.52, 0.44, 0.052, 0.082],
    [0.0, 0.58, 0.065, 0.094],
    [0.54, 0.42, 0.054, 0.086],
  ]) {
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(nw, nh, nd), mats.snow);
    snowCap.position.set(nx, 0.965, -0.295);
    snowCap.rotation.x = -0.14;
    group.add(snowCap);
  }

  return group;
}

export interface InstancedFestiveBenchSpec {
  pos: [number, number, number];
  ry: number;
}

export function createInstancedFestiveBenches(
  mats: SharedSceneMaterials,
  specs: InstancedFestiveBenchSpec[],
  isLow = false
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  if (specs.length === 0) {
    return { group, dispose: () => {} };
  }

  const proto = createFestiveBench(mats);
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
      dummy.scale.setScalar(1);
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

export type VillagePickupItem = 'carrot' | 'apple' | 'fish' | 'cookie' | 'candycane' | 'gift';

export interface VillagePickupStation {
  item: VillagePickupItem;
  group: THREE.Group;
  pickTargets: THREE.Object3D[];
  pickupLocalX: number;
  pickupLocalZ: number;
  setHighlight: (active: boolean, elapsed: number) => void;
  triggerPick: () => void;
  dispose: () => void;
}

export function createReindeerHitchStation(mats: SharedSceneMaterials): VillagePickupStation {
  const group = new THREE.Group();
  const hayMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.92,
    metalness: 0.0,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.65,
    metalness: 0.02,
  });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const disposables: Array<{ dispose: () => void }> = [hayMat, leafMat, highlightRingMat];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Sculpted tapered carrot body & leafy green top helper
  const carrotGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.012, 0.03),
        new THREE.Vector2(0.028, 0.12),
        new THREE.Vector2(0.038, 0.21),
        new THREE.Vector2(0.026, 0.235),
        new THREE.Vector2(0.0, 0.238),
      ],
      12
    )
  );
  const leafGeo = track(new THREE.ConeGeometry(0.016, 0.075, 6));
  const createLeafyCarrot = () => {
    const cGroup = new THREE.Group();
    const body = new THREE.Mesh(carrotGeo, mats.carrotOrange);
    body.castShadow = true;
    cGroup.add(body);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const frond = new THREE.Mesh(leafGeo, leafMat);
      frond.position.set(Math.cos(ang) * 0.014, 0.255, Math.sin(ang) * 0.014);
      frond.rotation.z = -Math.cos(ang) * 0.38;
      frond.rotation.x = Math.sin(ang) * 0.38;
      cGroup.add(frond);
    }
    return cGroup;
  };

  // Two rugged cedar hitching posts with snow caps & brass tethering rings
  for (const px of [-1.08, 1.08]) {
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.075, 0.09, 1.02, 16)),
      mats.walnut
    );
    post.position.set(px, 0.51, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const snowCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 14, 12)), mats.snow);
    snowCap.scale.set(1.1, 0.55, 1.1);
    snowCap.position.set(px, 1.04, 0);
    group.add(snowCap);

    const brassRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.065, 0.014, 10, 18)),
      mats.brass
    );
    brassRing.position.set(px, 0.72, -0.08);
    group.add(brassRing);
  }

  // Horizontal hitching rail + draped festive crimson harness rope
  const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 2.34, 14)), mats.walnut);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.86, 0);
  rail.castShadow = true;
  group.add(rail);

  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 0.72, -0.07),
    new THREE.Vector3(-0.55, 0.58, -0.14),
    new THREE.Vector3(0.0, 0.65, -0.08),
    new THREE.Vector3(0.55, 0.58, -0.14),
    new THREE.Vector3(1.05, 0.72, -0.07),
  ]);
  const rope = new THREE.Mesh(
    track(new THREE.TubeGeometry(ropeCurve, 28, 0.018, 8, false)),
    mats.festiveRed
  );
  group.add(rope);

  // Wooden feeding trough nestled between the posts with hay & leafy carrots
  const troughBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.72, 0.28, 0.52, 2, 0.03)),
    mats.bark
  );
  troughBox.position.set(0, 0.26, 0.04);
  troughBox.castShadow = true;
  troughBox.receiveShadow = true;
  group.add(troughBox);

  for (const sx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.22, 0.44)), mats.walnut);
    leg.position.set(sx, 0.11, 0.04);
    leg.castShadow = true;
    group.add(leg);
  }

  const hayBed = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.56, 0.14, 0.38, 2, 0.05)),
    hayMat
  );
  hayBed.position.set(0, 0.39, 0.04);
  group.add(hayBed);

  for (const [cx, cz, ry] of [
    [-0.5, 0.02, 0.4],
    [-0.18, 0.09, -0.5],
    [0.2, -0.02, 0.8],
    [0.52, 0.06, -0.35],
  ]) {
    const carrot = createLeafyCarrot();
    carrot.rotation.set(0, ry, Math.PI / 2 - 0.16);
    carrot.position.set(cx, 0.465, cz);
    group.add(carrot);
  }

  // Overflowing wooden barrel-basket of fresh carrots beside the post for clear visual pickup cue
  const basketGroup = new THREE.Group();
  basketGroup.position.set(1.36, 0, 0.18);
  group.add(basketGroup);

  const basketBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.27, 0.22, 0.44, 16)),
    mats.walnut
  );
  basketBody.position.y = 0.22;
  basketBody.castShadow = true;
  basketBody.receiveShadow = true;
  basketGroup.add(basketBody);

  for (const hy of [0.11, 0.35]) {
    const hoop = new THREE.Mesh(
      track(new THREE.TorusGeometry(hy < 0.2 ? 0.235 : 0.26, 0.015, 8, 20)),
      mats.castIron
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    basketGroup.add(hoop);
  }

  const basketHay = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 14)), hayMat);
  basketHay.position.y = 0.41;
  basketGroup.add(basketHay);

  const basketCarrots: Array<{
    mesh: THREE.Group;
    baseY: number;
    baseRotZ: number;
    baseRotX: number;
    phase: number;
  }> = [];
  for (const [bx, by, bz, rx, rz, ry] of [
    [-0.08, 0.41, 0.06, 0.26, 0.22, 0.3],
    [0.09, 0.42, 0.05, -0.18, -0.28, 1.4],
    [0.0, 0.44, -0.07, -0.32, 0.08, -0.6],
    [-0.09, 0.42, -0.06, 0.15, 0.34, 2.2],
    [0.08, 0.43, -0.05, -0.22, -0.16, 0.8],
    [0.01, 0.46, 0.02, 0.08, -0.08, -1.1],
  ]) {
    const c = createLeafyCarrot();
    c.position.set(bx, by, bz);
    c.rotation.set(rx, ry, rz);
    basketGroup.add(c);
    basketCarrots.push({
      mesh: c,
      baseY: by,
      baseRotZ: rz,
      baseRotX: rx,
      phase: bx * 7 + bz * 5,
    });
  }

  // Subtle golden ground halo around the basket when player approaches empty-handed
  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.32, 0.42, 28)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.set(0, 0.04, 0);
  basketGroup.add(highlightRing);

  // Generous invisible raycast proxy covering both the trough & carrot basket for easy right-click targeting
  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(3.05, 1.05, 1.15)), pickProxyMat);
  pickProxy.position.set(0.28, 0.52, 0.08);
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'carrot' as const,
    group,
    pickTargets: [pickProxy, troughBox, basketGroup],
    pickupLocalX: 1.36,
    pickupLocalZ: 0.18,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) {
        pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      }
      const targetOpacity = active ? 0.42 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < basketCarrots.length; i++) {
        const bc = basketCarrots[i];
        const lift = active ? Math.max(0, Math.sin(elapsed * 3.4 + bc.phase)) * 0.025 : 0;
        bc.mesh.position.y = bc.baseY + lift + pop;
      }
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}

export function createFrozenPondStation(
  mats: SharedSceneMaterials,
  groundHeightAt: (x: number, z: number) => number,
  worldX: number,
  worldZ: number
): VillagePickupStation {
  const group = new THREE.Group();
  const baseGroundY = groundHeightAt(worldX, worldZ);

  // Sample rim heights so the snow embankment skirts cleanly into uneven snowy terrain
  let minRimY = baseGroundY;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ry = groundHeightAt(worldX + Math.cos(a) * 1.95, worldZ + Math.sin(a) * 1.95);
    if (ry < minRimY) minRimY = ry;
  }
  const iceLevelLocalY = minRimY - baseGroundY + 0.05;

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x062033,
    emissive: 0x041827,
    emissiveIntensity: 0.3,
    roughness: 0.08,
    metalness: 0.28,
  });
  const fishBodyMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.52,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.18,
    roughness: 0.45,
    metalness: 0.2,
  });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const disposables: Array<{ dispose: () => void }> = [
    iceMat,
    waterMat,
    fishBodyMat,
    fishFinMat,
    highlightRingMat,
    lineMat,
  ];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Deep water basin & frosted ice pond sheet
  const deepBed = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.76, 1.78, 0.14, 32)),
    waterMat
  );
  deepBed.position.y = iceLevelLocalY - 0.08;
  group.add(deepBed);

  const iceDisc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.82, 1.84, 0.05, 36)),
    iceMat
  );
  iceDisc.position.y = iceLevelLocalY;
  iceDisc.receiveShadow = true;
  group.add(iceDisc);

  // Soft snow embankment rim + perimeter boulders
  const snowRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.86, 0.22, 10, 36)),
    mats.snow
  );
  snowRim.rotation.x = Math.PI / 2;
  snowRim.scale.set(1, 1, 0.55);
  snowRim.position.y = iceLevelLocalY + 0.02;
  snowRim.receiveShadow = true;
  group.add(snowRim);

  // Carved open ice-fishing hole on the west side of the frozen pond
  const holeX = -0.52;
  const holeZ = 0.08;
  const fishingHole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 22)),
    waterMat
  );
  fishingHole.position.set(holeX, iceLevelLocalY + 0.005, holeZ);
  group.add(fishingHole);

  const holeRimGeo = track(new THREE.IcosahedronGeometry(0.065, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const chunk = new THREE.Mesh(holeRimGeo, iceMat);
    chunk.position.set(
      holeX + Math.cos(a) * 0.34,
      iceLevelLocalY + 0.04,
      holeZ + Math.sin(a) * 0.34
    );
    chunk.scale.set(1.2, 0.55, 0.9);
    chunk.rotation.y = a;
    group.add(chunk);
  }

  // Bank height at west fishing dock
  const bankLocalY = groundHeightAt(worldX - 1.38, worldZ + 0.08) - baseGroundY;
  const dockY = Math.max(bankLocalY, iceLevelLocalY + 0.03);

  // Low cedar lantern post beside the fisherman's spot
  const post = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 10)),
    mats.walnut
  );
  post.position.set(-1.55, dockY + 0.52, -0.55);
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 8)), mats.walnut);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-1.38, dockY + 0.98, -0.55);
  group.add(arm);

  const lanternGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.085, 0.07, 0.16, 8)),
    mats.lampGlass
  );
  lanternGlass.position.set(-1.22, dockY + 0.85, -0.55);
  group.add(lanternGlass);

  const lanternCap = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.11, 0.09, 8)),
    mats.castIron
  );
  lanternCap.position.set(-1.22, dockY + 0.96, -0.55);
  group.add(lanternCap);

  // Rustic wooden fisherman's stool
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(-1.22, dockY, 0.58);
  group.add(stoolGroup);
  const stoolSeat = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.2, 0.07, 14)),
    mats.walnut
  );
  stoolSeat.position.y = 0.34;
  stoolSeat.castShadow = true;
  stoolGroup.add(stoolSeat);
  const legGeo = track(new THREE.CylinderGeometry(0.028, 0.024, 0.36, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(legGeo, mats.bark);
    leg.position.set(Math.cos(a) * 0.12, 0.17, Math.sin(a) * 0.12);
    leg.rotation.z = -Math.cos(a) * 0.16;
    leg.rotation.x = Math.sin(a) * 0.16;
    stoolGroup.add(leg);
  }

  // Propped birch fishing rod extending over the hole with bobber
  const rodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, dockY + 0.16, 0.38),
    new THREE.Vector3(-0.98, dockY + 0.52, 0.25),
    new THREE.Vector3(-0.56, dockY + 0.72, 0.1),
  ]);
  const rod = new THREE.Mesh(track(new THREE.TubeGeometry(rodCurve, 16, 0.016, 8, false)), mats.bark);
  rod.castShadow = true;
  group.add(rod);

  const tipWorld = new THREE.Vector3(-0.56, dockY + 0.72, 0.1);
  const waterSpot = new THREE.Vector3(holeX, iceLevelLocalY + 0.03, holeZ);
  const lineLen = tipWorld.distanceTo(waterSpot);
  const lineMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.004, 0.004, lineLen, 5)),
    lineMat
  );
  lineMesh.position.copy(tipWorld).lerp(waterSpot, 0.5);
  lineMesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    waterSpot.clone().sub(tipWorld).normalize()
  );
  group.add(lineMesh);

  const bobber = new THREE.Mesh(track(new THREE.SphereGeometry(0.034, 10, 8)), mats.festiveRed);
  bobber.position.set(holeX, iceLevelLocalY + 0.035, holeZ);
  group.add(bobber);

  // Overflowing cedar bucket of fresh silver-gold river fish on the west bank
  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(-1.36, dockY, 0.08);
  group.add(bucketGroup);

  const bucketBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.25, 0.2, 0.38, 16)),
    mats.walnut
  );
  bucketBody.position.y = 0.19;
  bucketBody.castShadow = true;
  bucketBody.receiveShadow = true;
  bucketGroup.add(bucketBody);

  for (const hy of [0.09, 0.3]) {
    const hoop = new THREE.Mesh(
      track(new THREE.TorusGeometry(hy < 0.2 ? 0.212 : 0.24, 0.013, 8, 20)),
      mats.castIron
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    bucketGroup.add(hoop);
  }

  const crushedIce = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.2, 0.08, 14)), mats.snow);
  crushedIce.position.y = 0.35;
  bucketGroup.add(crushedIce);

  const fishBodyGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.115),
        new THREE.Vector2(0.014, -0.088),
        new THREE.Vector2(0.036, -0.02),
        new THREE.Vector2(0.042, 0.032),
        new THREE.Vector2(0.03, 0.082),
        new THREE.Vector2(0.0, 0.106),
      ],
      12
    )
  );
  const fishTailGeo = track(new THREE.ConeGeometry(0.032, 0.05, 4));
  const createPropFish = () => {
    const fg = new THREE.Group();
    const fb = new THREE.Mesh(fishBodyGeo, fishBodyMat);
    fb.scale.set(0.62, 1.0, 1.15);
    fb.castShadow = true;
    fg.add(fb);
    const ft = new THREE.Mesh(fishTailGeo, fishFinMat);
    ft.position.y = -0.12;
    ft.scale.set(0.28, 1.0, 1.25);
    fg.add(ft);
    return fg;
  };

  const bucketFish: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (const [fx, fy, fz, rx, rz, ry] of [
    [-0.07, 0.37, 0.05, 0.25, 0.24, 0.4],
    [0.08, 0.38, 0.04, -0.2, -0.26, 1.5],
    [0.0, 0.4, -0.07, -0.32, 0.1, -0.7],
    [-0.08, 0.38, -0.05, 0.16, 0.3, 2.1],
    [0.02, 0.42, 0.01, 0.08, -0.12, -1.0],
  ]) {
    const f = createPropFish();
    f.position.set(fx, fy, fz);
    f.rotation.set(rx, ry, rz);
    bucketGroup.add(f);
    bucketFish.push({ mesh: f, baseY: fy, phase: fx * 8 + fz * 6 });
  }

  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.32, 0.42, 28)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.set(0, 0.04, 0);
  bucketGroup.add(highlightRing);

  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.95, 1.35)), pickProxyMat);
  pickProxy.position.set(-1.32, dockY + 0.42, 0.22);
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'fish',
    group,
    pickTargets: [pickProxy, bucketGroup, stoolGroup],
    pickupLocalX: -1.36,
    pickupLocalZ: 0.08,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      const targetOpacity = active ? 0.45 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      bobber.position.y = iceLevelLocalY + 0.032 + Math.sin(elapsed * 2.4) * 0.008;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < bucketFish.length; i++) {
        const bf = bucketFish[i];
        const lift = active ? Math.max(0, Math.sin(elapsed * 3.6 + bf.phase)) * 0.025 : 0;
        bf.mesh.position.y = bf.baseY + lift + pop;
      }
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) disposables[i].dispose();
    },
  };
}

export function createBakeryCookieStation(mats: SharedSceneMaterials): VillagePickupStation {
  const group = new THREE.Group();
  const doughMat = new THREE.MeshStandardMaterial({
    color: 0xc27834,
    emissive: 0x451a03,
    emissiveIntensity: 0.18,
    roughness: 0.72,
  });
  const icingMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.16,
    roughness: 0.34,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.25,
    metalness: 0.06,
  });
  const sprinkleGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const disposables: Array<{ dispose: () => void }> = [
    doughMat,
    icingMat,
    plateMat,
    sprinkleGreenMat,
    highlightRingMat,
  ];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Rustic wooden bakery pastry table
  const tableTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.07, 0.64, 2, 0.02)),
    mats.walnut
  );
  tableTop.position.y = 0.72;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  const lowerShelf = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.9, 0.045, 0.48, 2, 0.015)),
    mats.bark
  );
  lowerShelf.position.y = 0.24;
  lowerShelf.receiveShadow = true;
  group.add(lowerShelf);

  const legGeo = track(new THREE.BoxGeometry(0.07, 0.72, 0.07));
  for (const lx of [-0.44, 0.44]) {
    for (const lz of [-0.24, 0.24]) {
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0.36, lz);
      leg.castShadow = true;
      group.add(leg);
    }
  }

  // Festive crimson cloth runner across the pastry table
  const runner = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.38, 0.018, 0.72, 2, 0.008)),
    mats.festiveRed
  );
  runner.position.y = 0.758;
  group.add(runner);

  // Small brass candle lantern on corner
  const lanternBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 8)),
    mats.lampGlass
  );
  lanternBody.position.set(-0.38, 0.82, -0.16);
  group.add(lanternBody);
  const lanternRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.07, 8)), mats.brass);
  lanternRoof.position.set(-0.38, 0.91, -0.16);
  group.add(lanternRoof);

  // Two stoneware plates piled with iced holiday cookies
  const plateGeo = track(new THREE.CylinderGeometry(0.18, 0.13, 0.024, 18));
  const cookieGeo = track(new THREE.CylinderGeometry(0.068, 0.07, 0.02, 14));
  const glazeGeo = track(new THREE.CylinderGeometry(0.05, 0.052, 0.008, 12));
  const sprinkleGeo = track(new THREE.SphereGeometry(0.009, 6, 6));

  const createCookie = () => {
    const cg = new THREE.Group();
    const dough = new THREE.Mesh(cookieGeo, doughMat);
    dough.castShadow = true;
    cg.add(dough);
    const glaze = new THREE.Mesh(glazeGeo, icingMat);
    glaze.position.y = 0.011;
    cg.add(glaze);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sp = new THREE.Mesh(sprinkleGeo, i % 2 === 0 ? mats.festiveRed : sprinkleGreenMat);
      sp.position.set(Math.cos(a) * 0.026, 0.017, Math.sin(a) * 0.026);
      cg.add(sp);
    }
    return cg;
  };

  const cookies: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (const [px, pz] of [
    [-0.1, 0.04],
    [0.26, -0.02],
  ]) {
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(px, 0.77, pz);
    plate.receiveShadow = true;
    group.add(plate);

    const offsets: Array<[number, number, number, number]> = [
      [-0.045, 0.79, 0.02, 0.2],
      [0.05, 0.792, -0.03, -0.4],
      [0.0, 0.812, 0.01, 0.8],
      [0.02, 0.832, -0.02, 1.3],
    ];
    for (const [ox, oy, oz, ry] of offsets) {
      const ck = createCookie();
      ck.position.set(px + ox, oy, pz + oz);
      ck.rotation.y = ry;
      group.add(ck);
      cookies.push({ mesh: ck, baseY: oy, phase: px * 5 + ox * 10 });
    }
  }

  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.5, 0.62, 32)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 1.05, 0.82)), pickProxyMat);
  pickProxy.position.y = 0.52;
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'cookie',
    group,
    pickTargets: [pickProxy, tableTop],
    pickupLocalX: 0,
    pickupLocalZ: 0,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      const targetOpacity = active ? 0.45 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < cookies.length; i++) {
        const ck = cookies[i];
        const lift = active ? Math.max(0, Math.sin(elapsed * 3.5 + ck.phase)) * 0.022 : 0;
        ck.mesh.position.y = ck.baseY + lift + pop;
      }
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) disposables[i].dispose();
    },
  };
}

export function createSweetshopCandyStation(mats: SharedSceneMaterials): VillagePickupStation {
  const group = new THREE.Group();
  const candyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8f0,
    emissive: 0x3b2f2f,
    emissiveIntensity: 0.1,
    roughness: 0.2,
    metalness: 0.02,
  });
  const mintGreenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x052e16,
    emissiveIntensity: 0.1,
    roughness: 0.22,
    metalness: 0.03,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.54,
    metalness: 0.02,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.12,
    roughness: 0.22,
    metalness: 0.85,
  });
  const bulbGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const jarGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Procedural artisan signboard texture ("DOCES")
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 160;
  const sctx = signCanvas.getContext('2d')!;
  const bgGrad = sctx.createLinearGradient(0, 0, 0, 160);
  bgGrad.addColorStop(0, '#5a1017');
  bgGrad.addColorStop(0.5, '#7f1d1d');
  bgGrad.addColorStop(1, '#450a0a');
  sctx.fillStyle = bgGrad;
  sctx.fillRect(0, 0, 512, 160);

  // Double gold Victorian border
  sctx.strokeStyle = '#fcd34d';
  sctx.lineWidth = 6;
  sctx.strokeRect(10, 10, 492, 140);
  sctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
  sctx.lineWidth = 2;
  sctx.strokeRect(20, 20, 472, 120);

  // Peppermint swirl medallions flanking the title
  const drawPeppermintSwirl = (cx: number, cy: number, r: number) => {
    sctx.save();
    sctx.beginPath();
    sctx.arc(cx, cy, r, 0, Math.PI * 2);
    sctx.fillStyle = '#fffbeb';
    sctx.fill();
    sctx.lineWidth = 2.5;
    sctx.strokeStyle = '#fcd34d';
    sctx.stroke();
    sctx.fillStyle = '#dc2626';
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2;
      sctx.beginPath();
      sctx.moveTo(cx, cy);
      sctx.arc(cx, cy, r - 3, a0, a0 + Math.PI / 6);
      sctx.closePath();
      sctx.fill();
    }
    sctx.restore();
  };
  drawPeppermintSwirl(78, 80, 26);
  drawPeppermintSwirl(434, 80, 26);

  sctx.fillStyle = '#fef3c7';
  sctx.font = 'bold 56px Georgia, "Times New Roman", serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  sctx.shadowBlur = 8;
  sctx.shadowOffsetY = 3;
  sctx.fillText('DOCES', 256, 84);

  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = 4;
  signTex.needsUpdate = true;
  const signFaceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    metalness: 0.08,
  });

  const disposables: Array<{ dispose: () => void }> = [
    candyWhiteMat,
    mintGreenMat,
    creamTrimMat,
    goldFoilMat,
    bulbGlowMat,
    jarGlassMat,
    highlightRingMat,
    signTex,
    signFaceMat,
  ];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Stepped Walnut & Bark Plinth + Paneled Sweetshop Counter
  const plinth = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.04, 0.08, 0.68, 2, 0.02)),
    mats.bark
  );
  plinth.position.y = 0.04;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const cornerBracketGeo = track(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 12));
  for (const cx of [-0.47, 0.47]) {
    for (const cz of [-0.29, 0.29]) {
      const foot = new THREE.Mesh(cornerBracketGeo, mats.brass);
      foot.position.set(cx, 0.045, cz);
      foot.castShadow = true;
      group.add(foot);
    }
  }

  const counterBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.96, 0.5, 0.6, 2, 0.022)),
    mats.walnut
  );
  counterBody.position.y = 0.33;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  group.add(counterBody);

  // Recessed festive front & back wainscot panels with cream molding
  const panelFrameGeo = track(new RoundedBoxGeometry(0.36, 0.34, 0.028, 2, 0.008));
  const panelInnerGeo = track(new RoundedBoxGeometry(0.3, 0.28, 0.034, 2, 0.006));
  for (const pz of [0.298, -0.298]) {
    for (const px of [-0.24, 0.24]) {
      const frame = new THREE.Mesh(panelFrameGeo, creamTrimMat);
      frame.position.set(px, 0.33, pz);
      group.add(frame);
      const inner = new THREE.Mesh(panelInnerGeo, mats.festiveRed);
      inner.position.set(px, 0.33, pz);
      group.add(inner);
    }
  }

  // Side recessed panels
  const sidePanelFrameGeo = track(new RoundedBoxGeometry(0.028, 0.34, 0.42, 2, 0.008));
  const sidePanelInnerGeo = track(new RoundedBoxGeometry(0.034, 0.28, 0.36, 2, 0.006));
  for (const px of [-0.478, 0.478]) {
    const sFrame = new THREE.Mesh(sidePanelFrameGeo, creamTrimMat);
    sFrame.position.set(px, 0.33, 0);
    group.add(sFrame);
    const sInner = new THREE.Mesh(sidePanelInnerGeo, mats.bark);
    sInner.position.set(px, 0.33, 0);
    group.add(sInner);
  }

  // Overhanging beveled countertop + crimson bullnose trim + emerald cloth runner
  const counterTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.08, 0.07, 0.72, 2, 0.02)),
    mats.walnut
  );
  counterTop.position.y = 0.615;
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);

  const counterTrim = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.11, 0.028, 0.75, 2, 0.01)),
    mats.festiveRed
  );
  counterTrim.position.y = 0.595;
  group.add(counterTrim);

  const runner = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.014, 0.735, 2, 0.006)),
    mats.ribbonGreen
  );
  runner.position.set(0.02, 0.652, 0);
  runner.receiveShadow = true;
  group.add(runner);

  // Brass corner studs along countertop edge
  const studGeo = track(new THREE.SphereGeometry(0.014, 8, 8));
  for (const sx of [-0.51, 0.51]) {
    for (const sz of [-0.33, 0.33]) {
      const stud = new THREE.Mesh(studGeo, mats.brass);
      stud.position.set(sx, 0.652, sz);
      group.add(stud);
    }
  }

  // 2. Candy-Striped Brass-Capped Canopy Pillars & Striped Sweetshop Awning
  const postGeo = track(new THREE.CylinderGeometry(0.028, 0.032, 0.84, 14));
  const collarGeo = track(new THREE.TorusGeometry(0.038, 0.011, 8, 16));
  for (const px of [-0.44, 0.44]) {
    const post = new THREE.Mesh(postGeo, mats.candyStripe);
    post.position.set(px, 1.07, -0.24);
    post.castShadow = true;
    group.add(post);

    for (const cy of [0.67, 1.46]) {
      const collar = new THREE.Mesh(collarGeo, mats.brass);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(px, cy, -0.24);
      group.add(collar);
    }
  }

  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0, 1.41, 0.04);
  group.add(canopyGroup);

  // Sloped striped awning ribs (9 alternating crimson & cream panels)
  const ribCount = 9;
  const ribWidth = 1.18 / ribCount;
  const ribGeo = track(new RoundedBoxGeometry(ribWidth + 0.004, 0.055, 0.74, 2, 0.018));
  const scallopGeo = track(new THREE.CylinderGeometry(ribWidth * 0.48, ribWidth * 0.48, 0.04, 12));
  for (let i = 0; i < ribCount; i++) {
    const rx = -1.18 * 0.5 + ribWidth * (i + 0.5);
    const mat = i % 2 === 0 ? mats.festiveRed : creamTrimMat;
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(rx, 0, 0);
    rib.rotation.x = 0.27;
    rib.castShadow = true;
    rib.receiveShadow = true;
    canopyGroup.add(rib);

    const scallop = new THREE.Mesh(scallopGeo, mat);
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(rx, -0.105, 0.355);
    canopyGroup.add(scallop);
  }

  // Dusted snow pillow capping the upper canopy slope
  const canopySnow = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.045, 0.32, 2, 0.02)),
    mats.snow
  );
  canopySnow.position.set(0, 0.072, -0.17);
  canopySnow.rotation.x = 0.27;
  canopySnow.receiveShadow = true;
  canopyGroup.add(canopySnow);

  // Warm fairy-light bulbs tucked under the front awning eaves
  const bulbGeo = track(new THREE.SphereGeometry(0.02, 10, 8));
  const socketGeo = track(new THREE.CylinderGeometry(0.012, 0.014, 0.024, 8));
  for (const bx of [-0.42, -0.21, 0, 0.21, 0.42]) {
    const sock = new THREE.Mesh(socketGeo, mats.brass);
    sock.position.set(bx, -0.115, 0.29);
    canopyGroup.add(sock);
    const bulb = new THREE.Mesh(bulbGeo, bulbGlowMat);
    bulb.position.set(bx, -0.135, 0.29);
    canopyGroup.add(bulb);
  }

  // Crest Signboard ("DOCES") + Brass Frame + Gold Star Finial above canopy
  const signBack = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.66, 0.22, 0.055, 2, 0.014)),
    mats.walnut
  );
  signBack.position.set(0, 0.22, -0.18);
  signBack.castShadow = true;
  canopyGroup.add(signBack);

  const signBorder = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.68, 0.24, 0.036, 2, 0.012)),
    mats.brass
  );
  signBorder.position.set(0, 0.22, -0.18);
  canopyGroup.add(signBorder);

  const signPlaneGeo = track(new THREE.PlaneGeometry(0.61, 0.18));
  const signFront = new THREE.Mesh(signPlaneGeo, signFaceMat);
  signFront.position.set(0, 0.22, -0.151);
  canopyGroup.add(signFront);

  const signBackFace = new THREE.Mesh(signPlaneGeo, signFaceMat);
  signBackFace.rotation.y = Math.PI;
  signBackFace.position.set(0, 0.22, -0.209);
  canopyGroup.add(signBackFace);

  const crestStar = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.055, 0)),
    mats.goldStar
  );
  crestStar.scale.set(1, 1.18, 0.45);
  crestStar.position.set(0, 0.375, -0.18);
  canopyGroup.add(crestStar);

  // 3. Sculpted Curved Candy Cane Builder (Spiral Peppermint + Wintergreen variants)
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.135, 0),
    new THREE.Vector3(0, 0.085, 0),
    new THREE.Vector3(0.022, 0.145, 0),
    new THREE.Vector3(0.068, 0.155, 0),
    new THREE.Vector3(0.095, 0.112, 0),
  ]);
  const caneGeo = track(new THREE.TubeGeometry(caneCurve, 28, 0.0185, 12, false));
  // Align TubeGeometry UVs (u=length, v=circumference) with mats.candyStripe (repeat 1x7 along V)
  const caneUv = caneGeo.getAttribute('uv');
  if (caneUv) {
    for (let i = 0; i < caneUv.count; i++) {
      const u = caneUv.getX(i);
      const v = caneUv.getY(i);
      caneUv.setXY(i, v, u * 0.62);
    }
    caneUv.needsUpdate = true;
  }
  const caneTipGeo = track(new THREE.SphereGeometry(0.0185, 10, 8));
  const mintBandGeo = track(new THREE.TorusGeometry(0.019, 0.0046, 6, 12));
  const caneStartPt = caneCurve.getPoint(0);
  const caneEndPt = caneCurve.getPoint(1);
  const caneBandPoints: Array<{ pos: THREE.Vector3; quat: THREE.Quaternion }> = [];
  const zAxis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 6; i++) {
    const t = 0.09 + i * 0.15;
    caneBandPoints.push({
      pos: caneCurve.getPoint(t),
      quat: new THREE.Quaternion().setFromUnitVectors(zAxis, caneCurve.getTangent(t)),
    });
  }

  const createHeroCane = (style: 'peppermint' | 'wintergreen' = 'peppermint', scale = 1.0) => {
    const cg = new THREE.Group();
    if (style === 'peppermint') {
      const tube = new THREE.Mesh(caneGeo, mats.candyStripe);
      tube.castShadow = true;
      cg.add(tube);
      const capA = new THREE.Mesh(caneTipGeo, candyWhiteMat);
      capA.position.copy(caneStartPt);
      cg.add(capA);
      const capB = new THREE.Mesh(caneTipGeo, mats.festiveRed);
      capB.position.copy(caneEndPt);
      cg.add(capB);
    } else {
      const tube = new THREE.Mesh(caneGeo, candyWhiteMat);
      tube.castShadow = true;
      cg.add(tube);
      const capA = new THREE.Mesh(caneTipGeo, candyWhiteMat);
      capA.position.copy(caneStartPt);
      cg.add(capA);
      const capB = new THREE.Mesh(caneTipGeo, mintGreenMat);
      capB.position.copy(caneEndPt);
      cg.add(capB);
      for (let i = 0; i < caneBandPoints.length; i++) {
        const band = new THREE.Mesh(mintBandGeo, mintGreenMat);
        band.position.copy(caneBandPoints[i].pos);
        band.quaternion.copy(caneBandPoints[i].quat);
        cg.add(band);
      }
    }
    cg.scale.setScalar(scale);
    return cg;
  };

  // Decorative crossed candy canes flanking the crest sign
  for (const dir of [-1, 1]) {
    const signCane = createHeroCane('peppermint', 0.62);
    signCane.position.set(dir * 0.41, 0.21, -0.175);
    signCane.rotation.set(0, dir > 0 ? Math.PI : 0, dir * 0.24);
    canopyGroup.add(signCane);
  }

  const canes: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];

  // 4A. Left Counter: Turned Glass Apothecary Jar filled with peppermint candies & canes
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-0.33, 0.65, 0.04);
  group.add(jarGroup);

  const jarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.115, 0.02),
    new THREE.Vector2(0.06, 0.048),
    new THREE.Vector2(0.145, 0.095),
    new THREE.Vector2(0.155, 0.24),
    new THREE.Vector2(0.125, 0.31),
    new THREE.Vector2(0.135, 0.335),
    new THREE.Vector2(0.118, 0.335),
  ];
  const jarBody = new THREE.Mesh(track(new THREE.LatheGeometry(jarProfile, 24)), jarGlassMat);
  jarBody.renderOrder = 2;
  jarGroup.add(jarBody);

  const jarNeckBrass = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.13, 0.011, 8, 22)),
    mats.brass
  );
  jarNeckBrass.rotation.x = Math.PI / 2;
  jarNeckBrass.position.y = 0.325;
  jarGroup.add(jarNeckBrass);

  // Brass-knobbed glass lid resting tilted beside the jar
  const jarLidGroup = new THREE.Group();
  jarLidGroup.position.set(-0.12, 0.045, 0.17);
  jarLidGroup.rotation.set(0.32, 0.2, -0.25);
  jarGroup.add(jarLidGroup);
  const lidDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.125, 0.132, 0.028, 18)), mats.brass);
  jarLidGroup.add(lidDisc);
  const lidKnob = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 12, 10)), mats.brass);
  lidKnob.position.y = 0.028;
  jarLidGroup.add(lidKnob);

  // Peppermint spheres & canes nestled inside the apothecary jar
  const sweetSphereGeo = track(new THREE.SphereGeometry(0.028, 10, 8));
  for (const [sx, sy, sz, mat] of [
    [-0.045, 0.11, 0.03, mats.festiveRed],
    [0.05, 0.11, -0.02, mintGreenMat],
    [0.0, 0.115, -0.055, candyWhiteMat],
    [-0.02, 0.15, 0.045, mintGreenMat],
    [0.045, 0.15, 0.035, mats.festiveRed],
    [-0.05, 0.145, -0.035, candyWhiteMat],
  ] as Array<[number, number, number, THREE.MeshStandardMaterial]>) {
    const sp = new THREE.Mesh(sweetSphereGeo, mat);
    sp.position.set(sx, sy, sz);
    jarGroup.add(sp);
  }

  for (const [cx, cy, cz, rx, ry, rz, style] of [
    [-0.055, 0.24, 0.02, 0.1, 0.35, -0.14, 'peppermint'],
    [0.048, 0.255, -0.03, -0.08, 2.25, 0.12, 'wintergreen'],
    [0.0, 0.265, 0.035, 0.06, -1.2, 0.08, 'peppermint'],
    [-0.02, 0.245, -0.045, -0.11, 1.4, -0.1, 'peppermint'],
  ] as Array<[number, number, number, number, number, number, 'peppermint' | 'wintergreen']>) {
    const c = createHeroCane(style, 0.92);
    c.position.set(cx, cy, cz);
    c.rotation.set(rx, ry, rz);
    jarGroup.add(c);
    canes.push({ mesh: c, baseY: cy, phase: cx * 9 + cz * 7 });
  }

  // 4B. Center Counter: Two-Tier Brass & Walnut Candy-Cane Carousel Rack (8 hero canes)
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.02, 0.658, 0.04);
  group.add(rackGroup);

  const rackBaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.13, 0.025),
    new THREE.Vector2(0.065, 0.045),
    new THREE.Vector2(0.035, 0.08),
    new THREE.Vector2(0.0, 0.08),
  ];
  const rackFoot = new THREE.Mesh(track(new THREE.LatheGeometry(rackBaseProfile, 20)), mats.walnut);
  rackFoot.castShadow = true;
  rackGroup.add(rackFoot);

  const spindle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.02, 0.38, 12)), mats.brass);
  spindle.position.y = 0.24;
  spindle.castShadow = true;
  rackGroup.add(spindle);

  const lowerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.115, 0.012, 8, 24)), mats.brass);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = 0.14;
  rackGroup.add(lowerRing);

  const upperRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.082, 0.012, 8, 24)), mats.brass);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 0.34;
  rackGroup.add(upperRing);

  const rackFinial = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.032, 0)), mats.goldStar);
  rackFinial.position.y = 0.445;
  rackGroup.add(rackFinial);

  const carouselCount = 8;
  for (let i = 0; i < carouselCount; i++) {
    const ang = (i / carouselCount) * Math.PI * 2 + 0.18;
    const style = i % 3 === 1 ? 'wintergreen' : 'peppermint';
    const c = createHeroCane(style, 1.05);
    const radius = 0.095;
    const cy = 0.255;
    c.position.set(Math.cos(ang) * radius, cy, Math.sin(ang) * radius);
    // Point hooks outward radially with gentle upward presentation tilt
    c.rotation.set(0, -ang, -0.09);
    rackGroup.add(c);
    canes.push({ mesh: c, baseY: cy, phase: i * 0.85 });
  }

  // 4C. Right Counter: Tilted Slatted Festive Candy Crate with Ribbon Bow & Foil Bonbons
  const basketGroup = new THREE.Group();
  basketGroup.position.set(0.35, 0.658, 0.05);
  basketGroup.rotation.y = -0.22;
  group.add(basketGroup);

  const basketBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 0.03, 0.26, 2, 0.01)),
    mats.walnut
  );
  basketBase.position.y = 0.015;
  basketBase.castShadow = true;
  basketGroup.add(basketBase);

  const slatHGeo = track(new RoundedBoxGeometry(0.29, 0.035, 0.022, 2, 0.006));
  const slatSGeo = track(new RoundedBoxGeometry(0.022, 0.035, 0.27, 2, 0.006));
  for (const sy of [0.055, 0.115]) {
    for (const sz of [-0.125, 0.125]) {
      const s = new THREE.Mesh(slatHGeo, mats.walnut);
      s.position.set(0, sy, sz);
      s.castShadow = true;
      basketGroup.add(s);
    }
    for (const sx of [-0.135, 0.135]) {
      const s = new THREE.Mesh(slatSGeo, mats.bark);
      s.position.set(sx, sy, 0);
      s.castShadow = true;
      basketGroup.add(s);
    }
  }

  // Crimson satin band + double bow loop on front of basket
  const basketBand = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.3, 0.028, 0.028, 2, 0.006)),
    mats.festiveRed
  );
  basketBand.position.set(0, 0.085, 0.128);
  basketGroup.add(basketBand);
  const bowLoopGeo = track(new THREE.TorusGeometry(0.022, 0.007, 6, 12));
  for (const dir of [-1, 1]) {
    const loop = new THREE.Mesh(bowLoopGeo, mats.festiveRed);
    loop.position.set(dir * 0.022, 0.095, 0.145);
    loop.rotation.z = dir * 0.35;
    basketGroup.add(loop);
  }

  // Twisted foil peppermint bonbons inside the crate
  const bonbonCoreGeo = track(new THREE.SphereGeometry(0.026, 10, 8));
  const bonbonWingGeo = track(new THREE.ConeGeometry(0.018, 0.034, 8));
  for (const [bx, by, bz, ry, mat] of [
    [-0.06, 0.058, 0.06, 0.4, mats.festiveRed],
    [0.05, 0.058, 0.07, -0.5, goldFoilMat],
    [0.0, 0.062, -0.05, 1.1, mats.festiveRed],
    [-0.07, 0.088, -0.01, -0.8, goldFoilMat],
    [0.06, 0.09, 0.01, 0.7, mintGreenMat],
  ] as Array<[number, number, number, number, THREE.MeshStandardMaterial]>) {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = ry;
    const core = new THREE.Mesh(bonbonCoreGeo, mat);
    core.scale.set(1.25, 0.9, 0.95);
    bg.add(core);
    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(bonbonWingGeo, mat);
      wing.rotation.z = dir * (Math.PI / 2);
      wing.position.x = dir * 0.034;
      bg.add(wing);
    }
    basketGroup.add(bg);
  }

  // Extra leaning candy canes nestled in the festive crate
  for (const [cx, cy, cz, rx, ry, rz, style] of [
    [-0.05, 0.19, 0.02, 0.2, 0.3, -0.22, 'peppermint'],
    [0.045, 0.2, -0.02, -0.18, 2.0, 0.2, 'wintergreen'],
    [0.0, 0.21, 0.03, 0.12, -1.1, 0.16, 'peppermint'],
  ] as Array<[number, number, number, number, number, number, 'peppermint' | 'wintergreen']>) {
    const c = createHeroCane(style, 0.94);
    c.position.set(cx, cy, cz);
    c.rotation.set(rx, ry, rz);
    basketGroup.add(c);
    canes.push({ mesh: c, baseY: cy, phase: cx * 11 + cz * 5 });
  }

  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.56, 0.68, 32)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 1.55, 0.88)), pickProxyMat);
  pickProxy.position.y = 0.78;
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'candycane',
    group,
    pickTargets: [pickProxy, counterBody, counterTop, canopyGroup, rackGroup],
    pickupLocalX: 0,
    pickupLocalZ: 0,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      const targetOpacity = active ? 0.45 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < canes.length; i++) {
        const cn = canes[i];
        const lift = active ? Math.max(0, Math.sin(elapsed * 3.5 + cn.phase)) * 0.022 : 0;
        cn.mesh.position.y = cn.baseY + lift + pop;
      }
      crestStar.rotation.y = elapsed * 0.85;
      rackFinial.rotation.y = -elapsed * 1.1;
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) disposables[i].dispose();
    },
  };
}

export function createAppleOrchardStation(mats: SharedSceneMaterials): VillagePickupStation {
  const group = new THREE.Group();
  const appleRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x450a0a,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.04,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.62,
  });
  const hayMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.92,
  });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const disposables: Array<{ dispose: () => void }> = [
    appleRedMat,
    leafMat,
    hayMat,
    highlightRingMat,
  ];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Cedar orchard basket & wooden harvest crate resting on timber stand
  const crate = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.78, 0.36, 0.56, 2, 0.025)),
    mats.walnut
  );
  crate.position.set(-0.1, 0.18, 0);
  crate.castShadow = true;
  crate.receiveShadow = true;
  group.add(crate);

  const basketBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.22, 0.44, 16)),
    mats.bark
  );
  basketBody.position.set(0.22, 0.22, 0.08);
  basketBody.castShadow = true;
  basketBody.receiveShadow = true;
  group.add(basketBody);

  const hoop = new THREE.Mesh(track(new THREE.TorusGeometry(0.265, 0.014, 8, 20)), mats.castIron);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(0.22, 0.37, 0.08);
  group.add(hoop);

  const strawBed = new THREE.Mesh(track(new THREE.CylinderGeometry(0.25, 0.22, 0.08, 14)), hayMat);
  strawBed.position.set(0.22, 0.42, 0.08);
  group.add(strawBed);

  const appleGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.055),
        new THREE.Vector2(0.036, -0.058),
        new THREE.Vector2(0.068, -0.025),
        new THREE.Vector2(0.073, 0.018),
        new THREE.Vector2(0.055, 0.058),
        new THREE.Vector2(0.02, 0.06),
        new THREE.Vector2(0.0, 0.044),
      ],
      14
    )
  );
  const stemGeo = track(new THREE.CylinderGeometry(0.005, 0.0065, 0.032, 6));
  const leafGeo = track(new THREE.SphereGeometry(0.02, 8, 6));

  const createPropApple = () => {
    const ag = new THREE.Group();
    const body = new THREE.Mesh(appleGeo, appleRedMat);
    body.castShadow = true;
    ag.add(body);
    const stem = new THREE.Mesh(stemGeo, mats.walnut);
    stem.position.y = 0.058;
    stem.rotation.z = -0.18;
    ag.add(stem);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(1.4, 0.32, 0.68);
    leaf.position.set(0.022, 0.066, 0.005);
    leaf.rotation.z = 0.35;
    ag.add(leaf);
    return ag;
  };

  const apples: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (const [ax, ay, az, ry] of [
    [-0.24, 0.41, -0.08, 0.4],
    [-0.1, 0.41, 0.09, 1.3],
    [-0.22, 0.41, 0.1, -0.8],
    [0.14, 0.49, 0.03, 0.2],
    [0.29, 0.49, 0.13, 1.7],
    [0.23, 0.5, -0.02, -0.5],
    [0.22, 0.57, 0.08, 2.2],
  ]) {
    const a = createPropApple();
    a.position.set(ax, ay, az);
    a.rotation.y = ry;
    group.add(a);
    apples.push({ mesh: a, baseY: ay, phase: ax * 8 + az * 7 });
  }

  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.48, 0.6, 30)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.85, 0.82)), pickProxyMat);
  pickProxy.position.y = 0.42;
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'apple',
    group,
    pickTargets: [pickProxy, crate, basketBody],
    pickupLocalX: 0,
    pickupLocalZ: 0,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      const targetOpacity = active ? 0.45 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < apples.length; i++) {
        const ap = apples[i];
        const lift = active ? Math.max(0, Math.sin(elapsed * 3.5 + ap.phase)) * 0.024 : 0;
        ap.mesh.position.y = ap.baseY + lift + pop;
      }
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) disposables[i].dispose();
    },
  };
}

export function createGiftPickupStation(mats: SharedSceneMaterials): VillagePickupStation {
  const group = new THREE.Group();
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x064e3b,
    emissiveIntensity: 0.22,
    roughness: 0.42,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.2,
    roughness: 0.42,
  });
  const highlightRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const disposables: Array<{ dispose: () => void }> = [
    emeraldMat,
    cobaltMat,
    highlightRingMat,
  ];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Wooden sleigh-loading gift pallet
  const pallet = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.12, 0.86, 2, 0.02)),
    mats.walnut
  );
  pallet.position.y = 0.06;
  pallet.castShadow = true;
  pallet.receiveShadow = true;
  group.add(pallet);

  const createGiftProp = (
    w: number,
    h: number,
    d: number,
    wrapMat: THREE.Material,
    ribbonMat: THREE.Material
  ) => {
    const gg = new THREE.Group();
    const box = new THREE.Mesh(track(new RoundedBoxGeometry(w, h, d, 2, 0.015)), wrapMat);
    box.castShadow = true;
    gg.add(box);
    const ribA = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.012, h + 0.012, w * 0.2)),
      ribbonMat
    );
    const ribB = new THREE.Mesh(
      track(new THREE.BoxGeometry(d * 0.2, h + 0.012, d + 0.012)),
      ribbonMat
    );
    gg.add(ribA, ribB);
    const bowGeo = track(new THREE.TorusGeometry(w * 0.16, 0.014, 6, 12));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(bowGeo, ribbonMat);
      loop.position.set(side * w * 0.13, h * 0.5 + 0.025, 0);
      loop.rotation.y = side * 0.35;
      loop.rotation.z = side * 0.32;
      gg.add(loop);
    }
    return gg;
  };

  const gifts: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  const specs: Array<{
    x: number;
    y: number;
    z: number;
    ry: number;
    w: number;
    h: number;
    d: number;
    wrap: THREE.Material;
    rib: THREE.Material;
  }> = [
    { x: -0.22, y: 0.31, z: -0.1, ry: 0.25, w: 0.38, h: 0.36, d: 0.38, wrap: emeraldMat, rib: mats.brass },
    { x: 0.22, y: 0.27, z: 0.12, ry: -0.4, w: 0.32, h: 0.3, d: 0.32, wrap: mats.festiveRed, rib: mats.brass },
    { x: 0.16, y: 0.24, z: -0.2, ry: 0.55, w: 0.26, h: 0.24, d: 0.26, wrap: cobaltMat, rib: mats.festiveRed },
    { x: -0.14, y: 0.61, z: -0.04, ry: -0.22, w: 0.26, h: 0.24, d: 0.26, wrap: mats.festiveRed, rib: mats.brass },
  ];
  for (const sp of specs) {
    const g = createGiftProp(sp.w, sp.h, sp.d, sp.wrap, sp.rib);
    g.position.set(sp.x, sp.y, sp.z);
    g.rotation.y = sp.ry;
    group.add(g);
    gifts.push({ mesh: g, baseY: sp.y, phase: sp.x * 6 + sp.z * 6 });
  }

  const highlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.56, 0.68, 32)),
    highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  const pickProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const pickProxy = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.96, 0.98)), pickProxyMat);
  pickProxy.position.y = 0.48;
  group.add(pickProxy);

  let pickPopTimer = 0;

  return {
    item: 'gift',
    group,
    pickTargets: [pickProxy, pallet],
    pickupLocalX: 0,
    pickupLocalZ: 0,
    setHighlight: (active: boolean, elapsed: number) => {
      if (pickPopTimer > 0) pickPopTimer = Math.max(0, pickPopTimer - 0.016);
      const targetOpacity = active ? 0.45 + 0.18 * Math.sin(elapsed * 4.5) : 0;
      highlightRingMat.opacity += (targetOpacity - highlightRingMat.opacity) * 0.18;
      const pop = pickPopTimer > 0 ? Math.sin((pickPopTimer / 0.32) * Math.PI) * 0.065 : 0;
      for (let i = 0; i < gifts.length; i++) {
        const gf = gifts[i];
        const lift = active && i === gifts.length - 1 ? Math.max(0, Math.sin(elapsed * 3.5 + gf.phase)) * 0.025 : 0;
        gf.mesh.position.y = gf.baseY + lift + (i === gifts.length - 1 ? pop : pop * 0.35);
      }
    },
    triggerPick: () => {
      pickPopTimer = 0.32;
    },
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) disposables[i].dispose();
    },
  };
}

export function createVillagePathway(
  groundHeightAt: (x: number, z: number) => number,
  maxAnisotropy = 4,
  extraAvoidCircles: Array<[number, number, number]> = []
): {
  group: THREE.Group;
  pathClearSpots: Array<{ x: number; z: number; r: number }>;
  dispose: () => void;
} {
  void extraAvoidCircles;
  const group = new THREE.Group();
  const disposableGeos: THREE.BufferGeometry[] = [];
  const pathClearSpots: Array<{ x: number; z: number; r: number }> = [];

  const cobbleTex = createCobblePathTexture(maxAnisotropy);
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    bumpMap: cobbleTex,
    bumpScale: 0.018,
    roughness: 0.8,
    metalness: 0.04,
    envMapIntensity: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const curbStoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b727c,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.3,
  });

  const mortarSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x32373e,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.2,
  });

  const uvScale = 1.45;

  // Helper: test whether a point falls inside one of the 4 widened cardinal plaza collar entrances
  const inPlazaEntrance = (wx: number, wz: number) => {
    if (Math.abs(wx) < 1.68 && wz > 4.6) return true;
    if (Math.abs(wx) < 1.5 && wz < -4.6) return true;
    if (Math.hypot(wx + 5.15, wz - 0.95) < 1.45) return true;
    if (Math.hypot(wx - 5.15, wz + 0.3) < 1.45) return true;
    return false;
  };

  // 1. Outer Stone Courtyard Apron Collar (r = 4.75m .. 5.45m) extending the Roleta circular floor
  {
    const segs = 96;
    const rIn = 4.75;
    const rOut = 5.45;
    const surfY = 0.056;
    const skirtY = -0.05;

    const ringPositions: number[] = [];
    const ringUvs: number[] = [];
    const ringIndices: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      const x0 = cos * rIn;
      const z0 = sin * rIn;
      const x1 = cos * rOut;
      const z1 = sin * rOut;
      const x2 = cos * (rOut + 0.03);
      const z2 = sin * (rOut + 0.03);

      ringPositions.push(x0, surfY, z0);
      ringUvs.push(x0 / uvScale, z0 / uvScale);

      ringPositions.push(x1, surfY, z1);
      ringUvs.push(x1 / uvScale, z1 / uvScale);

      ringPositions.push(x2, skirtY, z2);
      ringUvs.push(x2 / uvScale, z2 / uvScale);
    }

    for (let i = 0; i < segs; i++) {
      const a0 = i * 3;
      const b0 = (i + 1) * 3;
      ringIndices.push(a0, b0, a0 + 1);
      ringIndices.push(a0 + 1, b0, b0 + 1);
      ringIndices.push(a0 + 1, b0 + 1, a0 + 2);
      ringIndices.push(a0 + 2, b0 + 1, b0 + 2);
    }

    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPositions, 3));
    ringGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ringUvs, 2));
    ringGeo.setIndex(ringIndices);
    ringGeo.computeVertexNormals();
    disposableGeos.push(ringGeo);

    const ringMesh = new THREE.Mesh(ringGeo, cobbleMat);
    ringMesh.receiveShadow = true;
    group.add(ringMesh);

    const curbPos: number[] = [];
    const curbIdx: number[] = [];
    const crIn = 5.42;
    const crTopIn = 5.44;
    const crTopOut = 5.52;
    const crOutBot = 5.56;
    const cyBot = 0.045;
    const cyTop = 0.076;
    const cySkirt = -0.05;

    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      curbPos.push(
        cos * crIn, cyBot, sin * crIn,
        cos * crTopIn, cyTop, sin * crTopIn,
        cos * crTopOut, cyTop, sin * crTopOut,
        cos * crOutBot, cySkirt, sin * crOutBot
      );
    }

    for (let i = 0; i < segs; i++) {
      const midAng = ((i + 0.5) / segs) * Math.PI * 2;
      const mx = Math.cos(midAng) * 5.48;
      const mz = Math.sin(midAng) * 5.48;
      if (inPlazaEntrance(mx, mz)) continue;

      const a = i * 4;
      const b = (i + 1) * 4;
      for (let k = 0; k < 3; k++) {
        curbIdx.push(a + k, b + k, a + k + 1);
        curbIdx.push(a + k + 1, b + k, b + k + 1);
      }
    }

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeo.setIndex(curbIdx);
    curbGeo.computeVertexNormals();
    disposableGeos.push(curbGeo);

    const curbMesh = new THREE.Mesh(curbGeo, curbStoneMat);
    curbMesh.receiveShadow = true;
    group.add(curbMesh);
  }

  // 2. Define the Wide Interconnected Village Road Network
  interface RoadSpec {
    pts: Array<[number, number]>;
    halfW: number;
    skipCurbInsidePlaza?: boolean;
  }

  const roadSpecs: RoadSpec[] = [
    // 1. Main South Boulevard: South Workshop Cabin <-> Roleta Plaza (2.96m wide)
    {
      pts: [
        [-1.01, 20.95],
        [-0.65, 16.2],
        [-0.25, 11.4],
        [0.0, 7.8],
        [0.0, 4.95],
      ],
      halfW: 1.48,
      skipCurbInsidePlaza: true,
    },
    // 2. South-East Bakery Boulevard: Main Boulevard <-> SE Glade <-> Bakery Porch (2.52m wide)
    {
      pts: [
        [-0.15, 10.85],
        [4.8, 10.6],
        [9.4, 10.5],
        [13.2, 11.1],
        [16.1, 12.4],
        [18.85, 14.05],
      ],
      halfW: 1.26,
    },
    // 3. South-West Woodhouse Boulevard: Main Boulevard <-> SW Glade <-> Woodhouse Porch (2.48m wide)
    {
      pts: [
        [-0.15, 11.4],
        [-4.6, 11.7],
        [-8.8, 12.1],
        [-12.4, 12.7],
        [-15.1, 13.9],
        [-17.35, 15.15],
      ],
      halfW: 1.24,
    },
    // 4. West Sleigh -> North-West Post Office Avenue: Roleta Plaza <-> Sleigh Yard <-> Post Office Porch (2.48m wide)
    {
      pts: [
        [-4.9, 0.95],
        [-6.4, 0.2],
        [-8.6, -0.8],
        [-9.3, -4.6],
        [-11.8, -9.4],
        [-15.2, -13.4],
        [-19.25, -16.88],
      ],
      halfW: 1.24,
      skipCurbInsidePlaza: true,
    },
    // 5. East Hearth -> North-East Chalet Avenue: Roleta Plaza <-> Campfire Hearth <-> Chalet Porch (2.48m wide)
    {
      pts: [
        [4.9, -0.3],
        [6.8, -1.2],
        [9.6, -3.9],
        [10.4, -7.2],
        [11.8, -11.4],
        [14.2, -14.8],
        [17.1, -17.7],
      ],
      halfW: 1.24,
      skipCurbInsidePlaza: true,
    },
    // 6. Northern Village Boulevard: NW Post Office <-> North Clearing <-> NE Chalet (2.36m wide)
    {
      pts: [
        [-17.1, -15.05],
        [-12.2, -13.3],
        [-5.5, -12.6],
        [0.0, -12.5],
        [5.5, -12.7],
        [11.0, -14.0],
        [15.5, -16.3],
      ],
      halfW: 1.18,
    },
    // 7. East Outer Promenade Connector: SE Bakery <-> East Woodland <-> East Hearth Avenue (2.30m wide)
    {
      pts: [
        [13.2, 11.1],
        [13.2, 6.8],
        [12.9, 2.3],
        [11.9, -1.2],
        [9.6, -3.9],
      ],
      halfW: 1.15,
    },
    // 8. North Roleta-to-Inn Avenue: Roleta Plaza <-> North Gate <-> North Star Inn Porch (2.60m wide)
    {
      pts: [
        [0.0, -4.95],
        [0.0, -8.2],
        [0.0, -12.5],
        [-0.6, -16.8],
        [-1.15, -21.2],
      ],
      halfW: 1.3,
      skipCurbInsidePlaza: true,
    },
    // 9. East Sweetshop Approach: East Outer Connector <-> East Sweetshop Porch (2.36m wide)
    {
      pts: [
        [12.9, 2.3],
        [16.8, 1.75],
        [20.75, 1.3],
      ],
      halfW: 1.18,
    },
    // 10. West Outer Promenade Connector: SW Woodhouse <-> West Clearing <-> West Plaza Avenue (2.30m wide)
    {
      pts: [
        [-12.4, 12.7],
        [-13.0, 8.4],
        [-11.4, 3.8],
        [-8.6, -0.8],
      ],
      halfW: 1.15,
    },
  ];

  // Pass 1: Build curves & dense centerline samples for intersection curb-trimming and tree clearance
  const builtCurves = roadSpecs.map((spec) => {
    const curve = new THREE.CatmullRomCurve3(
      spec.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))
    );
    const totalLen = curve.getLength();
    const centerSamples: Array<[number, number]> = [];
    const sampleCount = Math.max(36, Math.ceil(totalLen * 4.5));
    for (let i = 0; i <= sampleCount; i++) {
      const p = curve.getPointAt(i / sampleCount);
      centerSamples.push([p.x, p.z]);
    }
    const clearCount = Math.max(6, Math.ceil(totalLen / 1.55));
    for (let i = 0; i <= clearCount; i++) {
      const p = curve.getPointAt(i / clearCount);
      pathClearSpots.push({ x: p.x, z: p.z, r: spec.halfW + 1.15 });
    }
    return { spec, curve, totalLen, centerSamples };
  });

  const isInsideOtherRoad = (roadIndex: number, wx: number, wz: number, margin = 0.14): boolean => {
    for (let j = 0; j < builtCurves.length; j++) {
      if (j === roadIndex) continue;
      const other = builtCurves[j];
      const thresholdSq = (other.spec.halfW + margin) * (other.spec.halfW + margin);
      const samples = other.centerSamples;
      for (let k = 0; k < samples.length; k++) {
        const dx = wx - samples[k][0];
        const dz = wz - samples[k][1];
        if (dx * dx + dz * dz < thresholdSq) {
          return true;
        }
      }
    }
    return false;
  };

  // Pass 2: Generate smooth contoured bloquete strips with world-space UVs, flush junctions & cleanly capped curbs
  builtCurves.forEach(({ spec, curve, totalLen }, roadIndex) => {
    const { halfW } = spec;
    const yBaseOffset = 0.0568 + roadIndex * 0.0006;
    const segs = Math.max(28, Math.ceil(totalLen * 4.0));

    const surfPositions: number[] = [];
    const surfUvs: number[] = [];
    const surfIndices: number[] = [];

    const skirtPositions: number[] = [];
    const skirtIndices: number[] = [];

    const curbPositions: number[] = [];
    const curbIndices: number[] = [];

    const sampleRows: Array<{
      lx: number;
      lz: number;
      rx: number;
      rz: number;
      clx: number;
      clz: number;
      crx: number;
      crz: number;
    }> = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const perpX = tan.z;
      const perpZ = -tan.x;

      const lx = p.x - perpX * halfW;
      const lz = p.z - perpZ * halfW;
      const rx = p.x + perpX * halfW;
      const rz = p.z + perpZ * halfW;

      const clx = p.x - perpX * (halfW + 0.07);
      const clz = p.z - perpZ * (halfW + 0.07);
      const crx = p.x + perpX * (halfW + 0.07);
      const crz = p.z + perpZ * (halfW + 0.07);

      const endFade = Math.min(1, (totalLen * Math.min(t, 1 - t)) / 1.8);
      const inJunction =
        (spec.skipCurbInsidePlaza && Math.hypot(p.x, p.z) < 5.62) ||
        isInsideOtherRoad(roadIndex, p.x, p.z, 0.25);
      const crown = inJunction ? 0 : 0.003 * endFade;

      const yL = groundHeightAt(lx, lz) + yBaseOffset;
      const yC = groundHeightAt(p.x, p.z) + yBaseOffset + crown;
      const yR = groundHeightAt(rx, rz) + yBaseOffset;

      sampleRows.push({ lx, lz, rx, rz, clx, clz, crx, crz });

      surfPositions.push(lx, yL, lz, p.x, yC, p.z, rx, yR, rz);
      surfUvs.push(
        lx / uvScale, lz / uvScale,
        p.x / uvScale, p.z / uvScale,
        rx / uvScale, rz / uvScale
      );

      skirtPositions.push(
        lx, yL, lz,
        lx - perpX * 0.05, yL - 0.1, lz - perpZ * 0.05,
        rx, yR, rz,
        rx + perpX * 0.05, yR - 0.1, rz + perpZ * 0.05
      );

      const cInner = halfW - 0.02;
      const cTopIn = halfW + 0.01;
      const cTopOut = halfW + 0.12;
      const cOuter = halfW + 0.16;
      const curbLift = 0.022;
      const curbDrop = -0.09;

      curbPositions.push(
        p.x - perpX * cInner, yL - 0.004, p.z - perpZ * cInner,
        p.x - perpX * cTopIn, yL + curbLift, p.z - perpZ * cTopIn,
        p.x - perpX * cTopOut, yL + curbLift, p.z - perpZ * cTopOut,
        p.x - perpX * cOuter, yL + curbDrop, p.z - perpZ * cOuter,
        p.x + perpX * cInner, yR - 0.004, p.z + perpZ * cInner,
        p.x + perpX * cTopIn, yR + curbLift, p.z + perpZ * cTopIn,
        p.x + perpX * cTopOut, yR + curbLift, p.z + perpZ * cTopOut,
        p.x + perpX * cOuter, yR + curbDrop, p.z + perpZ * cOuter
      );
    }

    const leftActive: boolean[] = [];
    const rightActive: boolean[] = [];

    for (let i = 0; i < segs; i++) {
      const a = i * 3;
      const b = (i + 1) * 3;
      surfIndices.push(a, b, a + 1, a + 1, b, b + 1);
      surfIndices.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);

      const r0 = sampleRows[i];
      const r1 = sampleRows[i + 1];
      const midLx = (r0.lx + r1.lx) * 0.5;
      const midLz = (r0.lz + r1.lz) * 0.5;
      const midRx = (r0.rx + r1.rx) * 0.5;
      const midRz = (r0.rz + r1.rz) * 0.5;
      const midClx = (r0.clx + r1.clx) * 0.5;
      const midClz = (r0.clz + r1.clz) * 0.5;
      const midCrx = (r0.crx + r1.crx) * 0.5;
      const midCrz = (r0.crz + r1.crz) * 0.5;

      const skipLeft =
        (spec.skipCurbInsidePlaza && (Math.hypot(midLx, midLz) < 8.4 || inPlazaEntrance(midLx, midLz))) ||
        isInsideOtherRoad(roadIndex, midLx, midLz, 0.14) ||
        isInsideOtherRoad(roadIndex, midClx, midClz, 0.14);

      const skipRight =
        (spec.skipCurbInsidePlaza && (Math.hypot(midRx, midRz) < 8.4 || inPlazaEntrance(midRx, midRz))) ||
        isInsideOtherRoad(roadIndex, midRx, midRz, 0.14) ||
        isInsideOtherRoad(roadIndex, midCrx, midCrz, 0.14);

      leftActive.push(!skipLeft);
      rightActive.push(!skipRight);

      const sa = i * 4;
      const sb = (i + 1) * 4;
      if (!skipLeft) {
        skirtIndices.push(sa, sa + 1, sb, sb, sa + 1, sb + 1);
      }
      if (!skipRight) {
        skirtIndices.push(sa + 2, sb + 2, sa + 3, sa + 3, sb + 2, sb + 3);
      }

      const ca = i * 8;
      const cb = (i + 1) * 8;

      if (!skipLeft) {
        for (let k = 0; k < 3; k++) {
          curbIndices.push(ca + k, ca + k + 1, cb + k);
          curbIndices.push(ca + k + 1, cb + k + 1, cb + k);
        }
      }
      if (!skipRight) {
        for (let k = 0; k < 3; k++) {
          const rk = 4 + k;
          curbIndices.push(ca + rk, cb + rk, ca + rk + 1);
          curbIndices.push(ca + rk + 1, cb + rk, cb + rk + 1);
        }
      }
    }

    // Add solid stone end-caps wherever a curb segment starts or ends
    for (let i = 0; i < segs; i++) {
      const ca = i * 8;
      const cb = (i + 1) * 8;

      if (leftActive[i] && (i === 0 || !leftActive[i - 1])) {
        curbIndices.push(ca, ca + 3, ca + 1, ca + 1, ca + 3, ca + 2);
      }
      if (leftActive[i] && (i === segs - 1 || !leftActive[i + 1])) {
        curbIndices.push(cb, cb + 1, cb + 3, cb + 1, cb + 2, cb + 3);
      }

      if (rightActive[i] && (i === 0 || !rightActive[i - 1])) {
        curbIndices.push(ca + 4, ca + 5, ca + 7, ca + 5, ca + 6, ca + 7);
      }
      if (rightActive[i] && (i === segs - 1 || !rightActive[i + 1])) {
        curbIndices.push(cb + 4, cb + 7, cb + 5, cb + 5, cb + 7, cb + 6);
      }
    }

    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(surfPositions, 3));
    surfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(surfUvs, 2));
    surfGeo.setIndex(surfIndices);
    surfGeo.computeVertexNormals();
    disposableGeos.push(surfGeo);

    const surfMesh = new THREE.Mesh(surfGeo, cobbleMat);
    surfMesh.receiveShadow = true;
    group.add(surfMesh);

    if (skirtIndices.length > 0) {
      const skirtGeo = new THREE.BufferGeometry();
      skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
      skirtGeo.setIndex(skirtIndices);
      skirtGeo.computeVertexNormals();
      disposableGeos.push(skirtGeo);

      const skirtMesh = new THREE.Mesh(skirtGeo, mortarSkirtMat);
      skirtMesh.receiveShadow = false;
      group.add(skirtMesh);
    }

    if (curbIndices.length > 0) {
      const curbGeo = new THREE.BufferGeometry();
      curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
      curbGeo.setIndex(curbIndices);
      curbGeo.computeVertexNormals();
      disposableGeos.push(curbGeo);

      const curbMesh = new THREE.Mesh(curbGeo, curbStoneMat);
      curbMesh.receiveShadow = true;
      group.add(curbMesh);
    }
  });

  return {
    group,
    pathClearSpots,
    dispose: () => {
      cobbleTex.dispose();
      cobbleMat.dispose();
      curbStoneMat.dispose();
      mortarSkirtMat.dispose();
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}

