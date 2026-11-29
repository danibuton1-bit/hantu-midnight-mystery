import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { RELOAD_MS, SHOT_MS } from "./hunter-weapon";

let source: Promise<GLTF> | undefined;
/** Eye point of the authored FPS rig (model space, cm): pistol is ~11cm right, ~7cm low, 27cm ahead. */
const RIG_EYE = new THREE.Vector3(0, 152, -20);
export function createMark23(firstPerson: boolean) {
  const root = new THREE.Group();
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0xffd27b, transparent: true, depthWrite: false, fog: false }));
  // First-person: the rig's own eye point sits at the camera, so the muzzle is right/below the eye.
  flash.rotation.x = -Math.PI / 2; flash.position.set(firstPerson ? 0.108 : 0, firstPerson ? -0.005 : 0.025, firstPerson ? -0.41 : -0.15); flash.visible = false;
  const light = new THREE.PointLight(0xffc36a, 0, 3); light.position.copy(flash.position); root.add(flash, light);
  if (!firstPerson) { const fill = new THREE.PointLight(0xfff0de, 0.3, 2); fill.position.set(0.1, 0.25, 0.3); root.add(fill); }
  let mixer: THREE.AnimationMixer | undefined, scene: THREE.Object3D | undefined, dead = false, active = "", until = 0, flashUntil = 0;
  const actions = new Map<string, THREE.AnimationAction>();
  const play = (name: string, duration: number) => {
    const action = actions.get(name); if (!action || !mixer) return;
    mixer.stopAllAction(); action.reset().setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true;
    action.setEffectiveTimeScale(action.getClip().duration / duration).play(); active = name; until = performance.now() + duration * 1000;
  };
  source ??= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/mark-23.glb`);
  void source.then((gltf) => {
    if (dead) return;
    scene = clone(gltf.scene); mixer = new THREE.AnimationMixer(scene);
    for (const original of gltf.animations) {
      // FBX export keeps clips on one global timeline (Shoot starts at 3.77s).
      // Rebase every track so a trigger plays the motion immediately, not dead time.
      const clip = original.clone();
      const start = Math.min(...clip.tracks.map((track) => track.times[0] ?? 0));
      for (const track of clip.tracks) track.shift(-start);
      clip.resetDuration(); actions.set(clip.name, mixer.clipAction(clip));
    }
    // Evaluate the authored ready-to-fire pose before deriving the weapon anchor.
    const idle = actions.get("Shoot"); idle?.play(); mixer.update(0); if (idle) idle.paused = true;
    scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const original = Array.isArray(o.material) ? o.material : [o.material];
      const materials = original.map((m) => {
        const c = m.clone();
        // First-person view is drawn in its own overlay pass; a faint self-glow keeps hands readable in the dark house.
        if (firstPerson && c instanceof THREE.MeshStandardMaterial) { c.fog = false; if (c.map) { c.emissive.set(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0.18; } }
        return c;
      });
      o.material = Array.isArray(o.material) ? materials : materials[0] ?? o.material;
      o.frustumCulled = false;
      const gun = original.some((m) => m.name === "Mark23_D");
      if (gun) bounds.union(new THREE.Box3().setFromObject(o));
    });
    // The rig is authored in centimetres looking down +Z; turn it to face three.js -Z.
    const normalized = new THREE.Group(); normalized.rotation.y = Math.PI;
    if (firstPerson) {
      // Put the rig's eye point at the camera origin so hands and pistol sit in the lower-right of view.
      normalized.scale.setScalar(0.01); scene.position.copy(RIG_EYE).negate();
    } else {
      const size = bounds.getSize(new THREE.Vector3()); const center = bounds.getCenter(new THREE.Vector3());
      normalized.scale.setScalar(0.28 / Math.max(size.x, size.y, size.z, 0.001)); scene.position.sub(center);
    }
    normalized.add(scene); root.add(normalized);
    root.userData["ready"] = true;
  }).catch(() => { root.userData["failed"] = true; source = undefined; });
  return {
    root,
    fire() { play("Shoot", SHOT_MS / 1000); flashUntil = performance.now() + 80; },
    reload() { play("Reload", RELOAD_MS / 1000); },
    draw() { play("Draw", 0.65); },
    hide() { play("Hide", 0.45); },
    update(dt: number) {
      mixer?.update(dt);
      if (active && performance.now() >= until) {
        mixer?.stopAllAction(); const idle = actions.get("Shoot"); idle?.reset().play(); if (idle) idle.paused = true; mixer?.update(0); active = "";
      }
      flash.visible = performance.now() < flashUntil; light.intensity = flash.visible ? 5 : 0;
    },
    dispose() {
      dead = true; mixer?.stopAllAction(); if (scene && mixer) mixer.uncacheRoot(scene);
      scene?.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose(); });
      flash.geometry.dispose(); flash.material.dispose(); root.removeFromParent();
    },
  };
}