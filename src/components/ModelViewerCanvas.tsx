import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createModelStudioContext,
  MODEL_CATALOG,
  ModelStudioBuildContext,
  StudioAnimMode,
  StudioBuiltModel,
} from '../three/modelCatalog';

export type StudioLightingPreset = 'studio' | 'night' | 'arctic';

export interface ModelMetrics {
  width: number;
  height: number;
  depth: number;
  meshCount: number;
  triangleCount: number;
  materialCount: number;
  clipNames: string[];
  defaultClipIndex?: number;
}

export interface ExternalGlbAsset {
  id: string;
  fileName: string;
  url: string;
}

export interface ModelViewerCanvasHandle {
  resetCamera: () => void;
  captureScreenshot: () => void;
}

interface ModelViewerCanvasProps {
  selectedModelId: string;
  selectedVariantId?: string;
  externalAsset: ExternalGlbAsset | null;
  animMode: StudioAnimMode;
  animPlaying: boolean;
  animSpeed: number;
  activeClipIndex: number;
  lightingPreset: StudioLightingPreset;
  showGrid: boolean;
  showAxes: boolean;
  showBounds: boolean;
  wireframe: boolean;
  turntable: boolean;
  onMetricsUpdate: (metrics: ModelMetrics) => void;
  onError: (message: string | null) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function computeModelMetrics(
  root: THREE.Object3D,
  clipNames: string[] = []
): ModelMetrics {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  if (!box.isEmpty()) {
    box.getSize(size);
  }

  let meshCount = 0;
  let triangleCount = 0;
  const matSet = new Set<THREE.Material>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      const geo = obj.geometry;
      if (geo) {
        if (geo.index) {
          triangleCount += Math.floor(geo.index.count / 3);
        } else if (geo.attributes.position) {
          triangleCount += Math.floor(geo.attributes.position.count / 3);
        }
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => matSet.add(m));
      } else if (obj.material) {
        matSet.add(obj.material);
      }
    }
  });

  return {
    width: size.x,
    height: size.y,
    depth: size.z,
    meshCount,
    triangleCount,
    materialCount: matSet.size,
    clipNames,
  };
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m?.dispose());
      } else {
        obj.material?.dispose();
      }
    }
  });
}

export const ModelViewerCanvas = forwardRef<
  ModelViewerCanvasHandle,
  ModelViewerCanvasProps
>(function ModelViewerCanvas(
  {
    selectedModelId,
    selectedVariantId,
    externalAsset,
    animMode,
    animPlaying,
    animSpeed,
    activeClipIndex,
    lightingPreset,
    showGrid,
    showAxes,
    showBounds,
    wireframe,
    turntable,
    onMetricsUpdate,
    onError,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    animMode,
    animPlaying,
    animSpeed,
    activeClipIndex,
    lightingPreset,
    showGrid,
    showAxes,
    showBounds,
    wireframe,
    turntable,
  });
  stateRef.current = {
    animMode,
    animPlaying,
    animSpeed,
    activeClipIndex,
    lightingPreset,
    showGrid,
    showAxes,
    showBounds,
    wireframe,
    turntable,
  };
  const lastModelKeyRef = useRef<string>('');

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    modelHolder: THREE.Group;
    gridHelper: THREE.GridHelper;
    axesHelper: THREE.AxesHelper;
    boxHelper: THREE.Box3Helper;
    studioCtx: ModelStudioBuildContext;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    plinthMat: THREE.MeshStandardMaterial;
    builtModel: StudioBuiltModel | null;
    gltfRoot: THREE.Object3D | null;
    mixer: THREE.AnimationMixer | null;
    actions: THREE.AnimationAction[];
    activeAction: THREE.AnimationAction | null;
    frameCameraToTarget: () => void;
    cameraLerp: {
      active: boolean;
      targetPos: THREE.Vector3;
      targetLook: THREE.Vector3;
    };
  } | null>(null);

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      sceneRefs.current?.frameCameraToTarget();
    },
    captureScreenshot: () => {
      const refs = sceneRefs.current;
      if (!refs) return;
      refs.renderer.render(refs.scene, refs.camera);
      const url = refs.renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `modelo-${selectedModelId || 'preview'}.png`;
      link.href = url;
      link.click();
    },
  }));

  // Initialize Three.js Studio Renderer & Scene
  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1017);
    scene.fog = new THREE.FogExp2(0x0b1017, 0.014);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 300);
    camera.position.set(3.2, 2.2, 4.4);
    renderer.setSize(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.35;
    controls.maxDistance = 80;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 0.8, 0);

    const cameraLerp = {
      active: false,
      targetPos: new THREE.Vector3(3.2, 2.2, 4.4),
      targetLook: new THREE.Vector3(0, 0.8, 0),
    };
    controls.addEventListener('start', () => {
      cameraLerp.active = false;
    });

    // Three-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xcbe2ff, 0x1a222d, 0.68);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.15);
    keyLight.position.set(6, 10, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x9ecbff, 0.72);
    fillLight.position.set(-7, 4, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffdfb0, 0.95);
    rimLight.position.set(-2, 6, -8);
    scene.add(rimLight);

    // Subtle matte studio turntable floor & contact grounding
    const plinthGeo = new THREE.CylinderGeometry(8.5, 9.0, 0.14, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x141b24,
      roughness: 0.85,
      metalness: 0.08,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.072;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const gridHelper = new THREE.GridHelper(24, 24, 0x475569, 0x1e293b);
    gridHelper.position.y = 0.002;
    scene.add(gridHelper);

    const axesHelper = new THREE.AxesHelper(1.6);
    axesHelper.position.y = 0.006;
    axesHelper.visible = false;
    scene.add(axesHelper);

    const modelHolder = new THREE.Group();
    scene.add(modelHolder);

    const boundingBox = new THREE.Box3(
      new THREE.Vector3(-0.5, 0, -0.5),
      new THREE.Vector3(0.5, 1, 0.5)
    );
    const boxHelper = new THREE.Box3Helper(boundingBox, 0xf59e0b);
    boxHelper.visible = false;
    scene.add(boxHelper);

    const studioCtx = createModelStudioContext(
      renderer.capabilities.getMaxAnisotropy()
    );

    const frameCameraToTarget = () => {
      modelHolder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(modelHolder);
      if (box.isEmpty()) return;

      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      boxHelper.box.copy(box);

      const maxDim = Math.max(size.x, size.y, size.z, 0.45);
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const dist = (maxDim * 0.68) / Math.tan(fovRad * 0.5);
      const clampedDist = THREE.MathUtils.clamp(dist, 1.35, 36);

      // Update directional shadow bounds smoothly to fit large or small models
      const shadowBound = Math.max(3, Math.min(18, maxDim * 1.4));
      keyLight.shadow.camera.left = -shadowBound;
      keyLight.shadow.camera.right = shadowBound;
      keyLight.shadow.camera.top = shadowBound;
      keyLight.shadow.camera.bottom = -shadowBound;
      keyLight.shadow.camera.updateProjectionMatrix();

      cameraLerp.targetLook.set(center.x, center.y, center.z);
      cameraLerp.targetPos.set(
        center.x + clampedDist * 0.62,
        center.y + clampedDist * 0.34,
        center.z + clampedDist * 0.88
      );
      cameraLerp.active = true;
    };

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      modelHolder,
      gridHelper,
      axesHelper,
      boxHelper,
      studioCtx,
      keyLight,
      fillLight,
      rimLight,
      hemiLight,
      plinthMat,
      builtModel: null,
      gltfRoot: null,
      mixer: null,
      actions: [],
      activeAction: null,
      frameCameraToTarget,
      cameraLerp,
    };

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);
    window.addEventListener('resize', handleResize);

    // Pre-warm shaders
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedAnim = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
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

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const refs = sceneRefs.current;
      const st = stateRef.current;

      if (refs) {
        refs.gridHelper.visible = st.showGrid;
        refs.axesHelper.visible = st.showAxes;
        refs.boxHelper.visible = st.showBounds;

        if (refs.cameraLerp.active) {
          camera.position.lerp(refs.cameraLerp.targetPos, 1 - Math.exp(-8 * rawDt));
          controls.target.lerp(refs.cameraLerp.targetLook, 1 - Math.exp(-8 * rawDt));
          if (
            camera.position.distanceTo(refs.cameraLerp.targetPos) < 0.015 &&
            controls.target.distanceTo(refs.cameraLerp.targetLook) < 0.015
          ) {
            refs.cameraLerp.active = false;
          }
        }

        const simDt = st.animPlaying ? rawDt * st.animSpeed : 0;
        if (st.animPlaying) {
          elapsedAnim += simDt;
        }

        if (refs.builtModel?.update && simDt > 0) {
          refs.builtModel.update(simDt, elapsedAnim, st.animMode);
        }

        if (refs.mixer && simDt > 0) {
          refs.mixer.update(simDt);
        }

        if (st.turntable) {
          refs.modelHolder.rotation.y += rawDt * 0.55;
        }

        if (st.showBounds) {
          refs.modelHolder.updateMatrixWorld(true);
          refs.boxHelper.box.setFromObject(refs.modelHolder);
        }

        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      const refs = sceneRefs.current;
      if (refs) {
        if (refs.builtModel) {
          refs.modelHolder.remove(refs.builtModel.group);
          refs.builtModel.dispose?.();
        }
        if (refs.gltfRoot) {
          refs.modelHolder.remove(refs.gltfRoot);
          disposeObjectTree(refs.gltfRoot);
        }
        refs.studioCtx.disposeBag.forEach((d) => d.dispose());
      }
      plinthGeo.dispose();
      plinthMat.dispose();
      gridHelper.dispose();
      axesHelper.dispose();
      boxHelper.dispose();
      envTarget.dispose();
      controls.dispose();
      renderer.dispose();
      sceneRefs.current = null;
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Lighting Preset Updates
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const { scene, keyLight, fillLight, rimLight, hemiLight, plinthMat, renderer } = refs;

    if (lightingPreset === 'night') {
      scene.background = new THREE.Color(0x06101a);
      scene.fog = new THREE.FogExp2(0x06101a, 0.018);
      hemiLight.color.setHex(0x6da6e8);
      hemiLight.groundColor.setHex(0x0b1520);
      hemiLight.intensity = 0.56;
      keyLight.color.setHex(0xffd7a1);
      keyLight.intensity = 1.65;
      fillLight.color.setHex(0x4f86c6);
      fillLight.intensity = 0.85;
      rimLight.color.setHex(0x7dd3fc);
      rimLight.intensity = 1.2;
      plinthMat.color.setHex(0x0c1520);
      renderer.toneMappingExposure = 1.12;
    } else if (lightingPreset === 'arctic') {
      scene.background = new THREE.Color(0xdbe8f4);
      scene.fog = new THREE.FogExp2(0xdbe8f4, 0.01);
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0x94a3b8);
      hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xfffbeb);
      keyLight.intensity = 2.35;
      fillLight.color.setHex(0xbae6fd);
      fillLight.intensity = 0.8;
      rimLight.color.setHex(0xfef3c7);
      rimLight.intensity = 0.7;
      plinthMat.color.setHex(0xcbd5e1);
      renderer.toneMappingExposure = 1.0;
    } else {
      scene.background = new THREE.Color(0x0b1017);
      scene.fog = new THREE.FogExp2(0x0b1017, 0.014);
      hemiLight.color.setHex(0xcbe2ff);
      hemiLight.groundColor.setHex(0x1a222d);
      hemiLight.intensity = 0.68;
      keyLight.color.setHex(0xfff4e0);
      keyLight.intensity = 2.15;
      fillLight.color.setHex(0x9ecbff);
      fillLight.intensity = 0.72;
      rimLight.color.setHex(0xffdfb0);
      rimLight.intensity = 0.95;
      plinthMat.color.setHex(0x141b24);
      renderer.toneMappingExposure = 1.08;
    }
  }, [lightingPreset]);

  // Wireframe Material Synchronization
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.modelHolder.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (mat && 'wireframe' in mat) {
            (mat as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
  }, [wireframe, selectedModelId, selectedVariantId, externalAsset]);

  // Load Selected Built-in Model OR External .GLB/.GLTF File
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    let cancelled = false;
    onError(null);

    // Clean up previous active model
    if (refs.mixer) {
      refs.mixer.stopAllAction();
      refs.mixer = null;
    }
    refs.actions = [];
    refs.activeAction = null;

    if (refs.builtModel) {
      refs.modelHolder.remove(refs.builtModel.group);
      refs.builtModel.dispose?.();
      refs.builtModel = null;
    }
    if (refs.gltfRoot) {
      refs.modelHolder.remove(refs.gltfRoot);
      disposeObjectTree(refs.gltfRoot);
      refs.gltfRoot = null;
    }

    refs.modelHolder.rotation.y = 0;

    const currentModelKey = externalAsset
      ? `ext:${externalAsset.id}`
      : `cat:${selectedModelId}`;
    const isSameModelVariantChange = lastModelKeyRef.current === currentModelKey;
    lastModelKeyRef.current = currentModelKey;

    const loadGlbModel = (glbUrl: string) => {
      const loader = new GLTFLoader();
      loader.load(
        glbUrl,
        (gltf) => {
          if (cancelled) {
            disposeObjectTree(gltf.scene);
            return;
          }
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              const mats = Array.isArray(obj.material)
                ? obj.material
                : [obj.material];
              mats.forEach((m) => {
                if (m && 'wireframe' in m) {
                  (m as THREE.MeshStandardMaterial).wireframe =
                    stateRef.current.wireframe;
                }
              });
            }
          });

          // Ground object flush at y = 0 centered on X/Z
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          if (!box.isEmpty()) {
            const center = new THREE.Vector3();
            box.getCenter(center);
            root.position.x -= center.x;
            root.position.z -= center.z;
            root.position.y -= box.min.y;
          }

          refs.modelHolder.add(root);
          refs.gltfRoot = root;

          const preferredOrder = [
            'idle',
            'walk',
            'run',
            'prance',
            'gallop',
            'wave',
            'work',
            'graze',
            'celebrate',
          ];
          const sortedClips = [...gltf.animations].sort((a, b) => {
            const ia = preferredOrder.indexOf((a.name || '').toLowerCase());
            const ib = preferredOrder.indexOf((b.name || '').toLowerCase());
            const ra = ia === -1 ? 999 : ia;
            const rb = ib === -1 ? 999 : ib;
            if (ra !== rb) return ra - rb;
            return (a.name || '').localeCompare(b.name || '');
          });

          const clipNames = sortedClips.map(
            (clip, idx) => clip.name || `Animação ${idx + 1}`
          );
          let resolvedClipIdx = 0;
          if (sortedClips.length > 0) {
            const idleIdx = clipNames.findIndex(
              (n) => n.toLowerCase() === 'idle'
            );
            const fallbackIdx = idleIdx >= 0 ? idleIdx : 0;
            resolvedClipIdx =
              isSameModelVariantChange &&
              stateRef.current.activeClipIndex >= 0 &&
              stateRef.current.activeClipIndex < sortedClips.length
                ? stateRef.current.activeClipIndex
                : fallbackIdx;

            const mixer = new THREE.AnimationMixer(root);
            const actions = sortedClips.map((clip) => mixer.clipAction(clip));
            const initialAction = actions[resolvedClipIdx] ?? actions[0];
            initialAction.play();
            refs.mixer = mixer;
            refs.actions = actions;
            refs.activeAction = initialAction;
          }

          const metrics = computeModelMetrics(root, clipNames);
          metrics.defaultClipIndex = resolvedClipIdx;
          onMetricsUpdate(metrics);
          refs.frameCameraToTarget();
        },
        undefined,
        () => {
          if (!cancelled) {
            onError(
              'Não foi possível carregar esse arquivo .GLB/.GLTF. Verifique se o modelo é válido.'
            );
          }
        }
      );
    };

    if (externalAsset) {
      loadGlbModel(externalAsset.url);
      return () => {
        cancelled = true;
      };
    }

    const entry =
      MODEL_CATALOG.find((m) => m.id === selectedModelId) ?? MODEL_CATALOG[0];
    const variantId = selectedVariantId ?? entry.defaultVariant;

    if (entry.getGlbUrl) {
      loadGlbModel(entry.getGlbUrl(variantId));
      return () => {
        cancelled = true;
      };
    }

    const built = entry.build(refs.studioCtx, variantId);

    // Ensure flush bottom-center grounding on the studio turntable
    built.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.group);
    if (!box.isEmpty()) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      built.group.position.x -= center.x;
      built.group.position.z -= center.z;
      if (box.min.y < -0.02 || box.min.y > 0.05) {
        built.group.position.y -= box.min.y;
      }
    }

    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe =
              stateRef.current.wireframe;
          }
        });
      }
    });

    refs.modelHolder.add(built.group);
    refs.builtModel = built;

    onMetricsUpdate(computeModelMetrics(built.group));
    refs.frameCameraToTarget();

    return () => {
      cancelled = true;
    };
  }, [selectedModelId, selectedVariantId, externalAsset, onMetricsUpdate, onError]);

  // Switch active GLB animation clip smoothly via crossFadeTo
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || refs.actions.length === 0) return;
    const next = refs.actions[activeClipIndex];
    if (!next || next === refs.activeAction) return;

    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (refs.activeAction) {
      refs.activeAction.crossFadeTo(next, 0.25, true);
    }
    refs.activeAction = next;
  }, [activeClipIndex]);

  return (
    <div className="relative h-full w-full select-none">
      <div ref={containerRef} className="h-full w-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0b1017]/95 text-center p-6">
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-semibold text-amber-100">
              Contexto 3D interrompido
            </h2>
            <p className="text-sm text-slate-300">
              O navegador pausou a GPU temporariamente. A cena será restaurada automaticamente.
            </p>
          </div>
        </div>
      )}
    </div>
  );
});
