import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createRajaEmoteLayer, RAJA_BONES, rajaEmotePose } from "./raja-emotes";

describe("Raja Iblis skeletal emotes", () => {
  it("maps every articulated joint to a bone in the actual uploaded rig", () => {
    const b = readFileSync("public/models/raja-iblis.glb");
    const gltf = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))) as { nodes: { name: string }[]; skins: { joints: number[] }[] };
    const names = gltf.skins[0]?.joints.map((i) => gltf.nodes[i]?.name) ?? [];
    for (const name of Object.values(RAJA_BONES)) expect(names).toContain(name);
  });
  for (const e of ["wave", "dance", "laugh", "salute", "victory", "scared", "shy", "hug", "kiss"]) {
    it(`${e} moves real joints and smoothly returns to the authored pose`, () => {
      const model = new THREE.Group();
      const bones = Object.values(RAJA_BONES).map((name) => { const b = new THREE.Bone(); b.name = name; model.add(b); return b; });
      const layer = createRajaEmoteLayer(model);
      const base = new THREE.Quaternion();
      layer.apply(e, .5, 1 / 60);
      const first = bones.reduce((n, b) => n + b.quaternion.angleTo(base), 0);
      expect(first).toBeGreaterThan(.01);
      layer.restore();
      expect(bones.every((b) => b.quaternion.angleTo(base) < .0001)).toBe(true);
      for (let i = 0; i < 60; i++) { layer.restore(); layer.apply(null, 1, 1 / 60); }
      expect(bones.reduce((n, b) => n + b.quaternion.angleTo(base), 0)).toBeLessThan(first / 100);
      expect(Object.keys(rajaEmotePose(e, .5)).length).toBeGreaterThan(2);
    });
  }
  it("does not accumulate offsets across mixer frames", () => {
    const model = new THREE.Group(), bone = new THREE.Bone(); bone.name = RAJA_BONES.rightArm; model.add(bone);
    const layer = createRajaEmoteLayer(model), animated = new THREE.Quaternion().setFromEuler(new THREE.Euler(.2, .3, .1));
    for (let i = 0; i < 180; i++) { layer.restore(); bone.quaternion.copy(animated); layer.apply("wave", .5, 1 / 60); }
    const posed = bone.quaternion.clone();
    layer.restore(); expect(bone.quaternion.angleTo(animated)).toBeLessThan(.0001);
    bone.quaternion.copy(animated); layer.apply("wave", .5, 1 / 60);
    expect(bone.quaternion.angleTo(posed)).toBeLessThan(.0001);
  });
  it("blends out the source locomotion while an emote is active", () => {
    const model = new THREE.Group(), hips = new THREE.Bone(); hips.name = RAJA_BONES.hips; model.add(hips);
    const layer = createRajaEmoteLayer(model);
    for (let i = 0; i < 60; i++) { layer.restore(); hips.position.set(0, 40, 0); hips.rotation.z = .8; layer.apply("wave", .5, 1 / 60); }
    expect(hips.position.y).toBeLessThan(.01);
    expect(hips.quaternion.angleTo(new THREE.Quaternion())).toBeLessThan(.001);
    layer.restore(); expect(hips.position.y).toBe(40);
  });
});