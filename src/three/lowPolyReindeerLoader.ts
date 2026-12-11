import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import renaBlenderClassicaUrl from '../assets/models/rena_blender_classica.glb?url';
import renaBlenderRudolphUrl from '../assets/models/rena_blender_rudolph.glb?url';
import renaLowpolyNaturalUrl from '../assets/models/rena_lowpoly_natural.glb?url';
import renaLowpolyRudolphUrl from '../assets/models/rena_lowpoly_rudolph.glb?url';
import type { AnimatedActor } from './roletaCharacters';

export type LowPolyHarnessTheme = 'crimson' | 'emerald' | 'gold';
export type VillageReindeerModelType = 'blender' | 'lowpoly';

export interface LowPolyVillageReindeerOptions {
  isRudolph?: boolean;
  harnessColor?: LowPolyHarnessTheme;
  modelType?: VillageReindeerModelType;
}

interface CachedGlbAsset {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const glbCache = new Map<string, Promise<CachedGlbAsset>>();
const sharedLoader = new GLTFLoader();

function loadCachedReindeerGlb(url: string): Promise<CachedGlbAsset> {
  const existing = glbCache.get(url);
  if (existing) return existing;

  const promise = new Promise<CachedGlbAsset>((resolve, reject) => {
    sharedLoader.load(
      url,
      (gltf) => {
        resolve({
          scene: gltf.scene,
          animations: gltf.animations,
        });
      },
      undefined,
      (err) => {
        glbCache.delete(url);
        reject(err);
      }
    );
  });
  glbCache.set(url, promise);
  return promise;
}

function recolorBlanketVertexColors(
  mesh: THREE.Mesh,
  targetRgb: [number, number, number],
  disposables: Array<() => void>
) {
  const clonedGeo = mesh.geometry.clone();
  disposables.push(() => clonedGeo.dispose());
  const colorAttr = clonedGeo.getAttribute('color');
  if (colorAttr) {
    const itemSize = colorAttr.itemSize || 3;
    const out = new Float32Array(colorAttr.count * itemSize);
    for (let i = 0; i < colorAttr.count; i++) {
      const g = colorAttr.getY(i);
      const shade = THREE.MathUtils.clamp(g / 0.25, 0.72, 1.14);
      const base = i * itemSize;
      out[base] = Math.min(1, targetRgb[0] * shade);
      out[base + 1] = Math.min(1, targetRgb[1] * shade);
      out[base + 2] = Math.min(1, targetRgb[2] * shade);
      if (itemSize === 4) {
        out[base + 3] = 1;
      }
    }
    clonedGeo.setAttribute('color', new THREE.Float32BufferAttribute(out, itemSize));
  }
  mesh.geometry = clonedGeo;
}

export function createLowPolyVillageReindeer(
  options: LowPolyVillageReindeerOptions = {},
  onReady?: (actor: AnimatedActor) => void
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  attachToActor: (actor: AnimatedActor) => () => void;
} {
  const {
    isRudolph = false,
    harnessColor = isRudolph ? 'crimson' : 'emerald',
    modelType = 'blender',
  } = options;

  const group = new THREE.Group();
  group.name =
    modelType === 'lowpoly'
      ? isRudolph
        ? 'Rena_LowPoly_Rudolph'
        : 'Rena_LowPoly_Natural'
      : isRudolph
        ? 'Rena_Blender_Rudolph'
        : 'Rena_Blender_Classica';

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const attachToActor = (actor: AnimatedActor) => {
    let cancelled = false;
    const disposables: Array<() => void> = [];
    actor.deerDisposeFns = disposables;

    const url =
      modelType === 'lowpoly'
        ? isRudolph
          ? renaLowpolyRudolphUrl
          : renaLowpolyNaturalUrl
        : isRudolph
          ? renaBlenderRudolphUrl
          : renaBlenderClassicaUrl;

    loadCachedReindeerGlb(url)
      .then((asset) => {
        if (cancelled) return;

        const clonedRoot = SkeletonUtils.clone(asset.scene) as THREE.Group;

        // Ground flush at y = 0 at rest pose
        clonedRoot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(clonedRoot);
        if (!box.isEmpty() && Number.isFinite(box.min.y)) {
          clonedRoot.position.y -= box.min.y;
        }

        const needsThemeTint = !isRudolph && harnessColor !== 'emerald';
        const clonedMaterials = new Map<THREE.Material, THREE.Material>();

        clonedRoot.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;

          const matName = Array.isArray(obj.material)
            ? obj.material[0]?.name ?? ''
            : obj.material?.name ?? '';

          if (
            matName.includes('Coat') ||
            matName.includes('Fur') ||
            matName.includes('Torso')
          ) {
            obj.userData.heroShadow = true;
          }

          if (needsThemeTint) {
            if (matName.includes('Blanket')) {
              const targetRgb: [number, number, number] =
                harnessColor === 'gold' ? [0.65, 0.40, 0.08] : [0.55, 0.04, 0.14];
              const targetHex = harnessColor === 'gold' ? 0xb4690e : 0x991b2e;

              if (obj.geometry.getAttribute('color')) {
                recolorBlanketVertexColors(obj, targetRgb, disposables);
              }

              const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
              if (origMat instanceof THREE.Material) {
                let tinted = clonedMaterials.get(origMat);
                if (!tinted) {
                  tinted = origMat.clone();
                  if (tinted instanceof THREE.MeshStandardMaterial) {
                    tinted.color.setHex(targetHex);
                  }
                  clonedMaterials.set(origMat, tinted);
                  disposables.push(() => tinted!.dispose());
                }
                obj.material = tinted;
              }
            } else if (matName.includes('Harness')) {
              const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
              if (origMat instanceof THREE.Material) {
                let tinted = clonedMaterials.get(origMat);
                if (!tinted) {
                  tinted = origMat.clone();
                  if (tinted instanceof THREE.MeshStandardMaterial) {
                    tinted.color.setHex(harnessColor === 'gold' ? 0xb4690e : 0x991b2e);
                  }
                  clonedMaterials.set(origMat, tinted);
                  disposables.push(() => tinted!.dispose());
                }
                obj.material = tinted;
              }
            }
          }
        });

        bodyGroup.add(clonedRoot);

        // Bind AnimationMixer and pre-activate all 6 clips for smooth weight blending
        const mixer = new THREE.AnimationMixer(clonedRoot);
        const actions: Record<string, THREE.AnimationAction> = {};
        const weights: Record<string, number> = {};

        for (const clip of asset.animations) {
          const key = clip.name.trim().toLowerCase();
          const action = mixer.clipAction(clip);
          action.enabled = true;
          action.setEffectiveTimeScale(1);
          const initialWeight = key === 'idle' ? 1 : 0;
          action.setEffectiveWeight(initialWeight);
          action.play();
          actions[key] = action;
          weights[key] = initialWeight;
        }

        // Start Idle phase offset uniquely per reindeer so herds never sync identically
        if (actions.idle) {
          actions.idle.time =
            Math.abs(actor.phase * 1.15) %
            Math.max(0.1, actions.idle.getClip().duration);
        }

        mixer.update(0);

        actor.deerMixer = mixer;
        actor.deerActions = actions;
        actor.deerClipWeights = weights;
        actor.deerNeckBone = clonedRoot.getObjectByName('Neck') ?? null;
        actor.deerHeadBone = clonedRoot.getObjectByName('Head') ?? null;

        disposables.push(() => {
          mixer.stopAllAction();
          mixer.uncacheRoot(clonedRoot);
        });

        onReady?.(actor);
      })
      .catch((err) => {
        console.error('Failed to load village reindeer GLB:', err);
      });

    return () => {
      cancelled = true;
      disposables.forEach((fn) => fn());
      disposables.length = 0;
    };
  };

  return { group, bodyGroup, attachToActor };
}
