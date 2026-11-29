import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Avatar } from "./avatar3d";
import { createRajaEmoteLayer } from "./raja-emotes";

const MODEL_URL = `${import.meta.env.BASE_URL}models/raja-iblis.glb`;
let cached: Promise<GLTF> | null = null;

function loadModel() {
  if (!cached) cached = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL).catch((error: unknown) => { cached = null; throw error; });
  return cached;
}

/** Normalize the clone once; the authored bones and mesh bind matrices stay untouched. */
export function groundModel(model: THREE.Object3D, height = 1.55) {
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const wrapper = new THREE.Group();
  wrapper.scale.setScalar(height / Math.max(size.y, 0.001));
  model.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
  wrapper.add(model);
  // The uploaded humanoid faces +Z; existing game avatars face -Z.
  wrapper.rotation.y = Math.PI;
  return wrapper;
}

export function buildRajaIblis(): Avatar {
  const root = new THREE.Group();
  root.name = "Raja Iblis";
  root.userData["loading"] = true;
  let mixer: THREE.AnimationMixer | null = null;
  let model: THREE.Object3D | null = null;
  let emoteLayer: ReturnType<typeof createRajaEmoteLayer> | null = null;
  let disposed = false;
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const ready = loadModel().then((gltf) => {
    if (disposed) return;
    model = clone(gltf.scene);
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry = object.geometry.clone(); geometries.push(object.geometry);
      const copy = (m: THREE.Material) => { const n = m.clone(); materials.push(n); return n; };
      object.material = Array.isArray(object.material) ? object.material.map(copy) : copy(object.material);
      object.castShadow = true; object.receiveShadow = true;
      object.frustumCulled = false;
    });
    root.add(groundModel(model));
    mixer = new THREE.AnimationMixer(model);
    // The source ships one combined clip, not separately named idle/run/emote clips.
    for (const clip of gltf.animations) mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play();
    mixer.update(0);
    emoteLayer = createRajaEmoteLayer(model);
    root.userData["loading"] = false;
    root.userData["ready"] = true;
  }).catch((error: unknown) => {
    if (disposed) return;
    root.userData["loading"] = false;
    root.userData["error"] = "Raja Iblis gagal dimuat. Buka kembali tampilan untuk mencoba lagi.";
    console.error("Raja Iblis model failed to load", error);
  });
  return {
    root, ready,
    update({ dt, t, moving, emote, seated = false }) {
      if (!mixer) return;
      emoteLayer?.restore();
      mixer.timeScale = moving ? 1.35 : 1;
      mixer.update(dt);
      emoteLayer?.apply(seated ? "sit" : emote, t, dt);
    },
    dispose() {
      disposed = true;
      mixer?.stopAllAction();
      if (model) mixer?.uncacheRoot(model);
      materials.forEach((m) => m.dispose()); geometries.forEach((g) => g.dispose());
      root.clear();
    },
  };
}