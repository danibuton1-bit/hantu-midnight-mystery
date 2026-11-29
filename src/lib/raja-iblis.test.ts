import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { groundModel } from "./raja-iblis";

describe("repository-bound Raja Iblis model", () => {
  it("includes the animated 66-bone rig and embedded textures", () => {
    const bytes = readFileSync("public/models/raja-iblis.glb");
    expect(bytes.toString("ascii", 0, 4)).toBe("glTF");
    const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))) as {
      skins: { joints: number[] }[]; animations: { channels: unknown[] }[];
      images: { bufferView?: number; uri?: string }[];
    };
    expect(gltf.skins[0]?.joints).toHaveLength(66);
    expect(gltf.animations[0]?.channels.length).toBeGreaterThan(0);
    expect(gltf.images.length).toBeGreaterThan(0);
    expect(gltf.images.every((x) => x.bufferView !== undefined && x.uri === undefined)).toBe(true);
  });
  it("grounds and sizes a model without double-shifting the bones", () => {
    const model = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(80, 200, 40));
    mesh.position.set(25, 100, -10); model.add(mesh);
    const normalized = groundModel(model);
    const bounds = new THREE.Box3().setFromObject(normalized);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.y).toBeCloseTo(1.55);
    expect(bounds.getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    expect(mesh.position.toArray()).toEqual([25, 100, -10]);
  });
});