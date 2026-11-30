import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { buildKitchenInteractions } from "./kitchen3d";
import { HG_MODEL, WORLD } from "./game";
import { newKitchen } from "./kitchen";

async function model() {
  const file = readFileSync("public/models/pink-kitchen.glb");
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  // Keep authored geometry and transforms; omit image loading in the Node test environment.
  delete json.images; delete json.textures;
  json.materials = json.materials.map(() => ({}));
  const encoded = Buffer.from(JSON.stringify(json));
  const padded = Buffer.concat([encoded, Buffer.alloc((4 - encoded.length % 4) % 4, 32)]);
  const bin = file.subarray(20 + jsonLength);
  const header = Buffer.alloc(20); header.write("glTF"); header.writeUInt32LE(2, 4); header.writeUInt32LE(20 + padded.length + bin.length, 8); header.writeUInt32LE(padded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  const glb = Buffer.concat([header, padded, bin]);
  // GLTFLoader checks instanceof ArrayBuffer: copy the Node Buffer into the test realm.
  const data = new ArrayBuffer(glb.byteLength);
  new Uint8Array(data).set(glb);
  const gltf = await new GLTFLoader().parseAsync(data, "");
  const room = gltf.scene; room.scale.setScalar(HG_MODEL.s);
  room.position.set(WORLD.w / 100 - HG_MODEL.cx * HG_MODEL.s, 0, WORLD.h / 100 - HG_MODEL.cz * HG_MODEL.s);
  return room;
}
function vertices(root: THREE.Object3D) {
  root.updateMatrixWorld(true); const points: THREE.Vector3[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const position = o.geometry.getAttribute("position"), index = o.geometry.index;
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      const v = new THREE.Vector3().fromBufferAttribute(position, index?.getX(i) ?? i).applyMatrix4(o.matrixWorld);
      points.push(v);
    }
  }); return points;
}
function expectSameVertices(actual: THREE.Vector3[], expected: THREE.Vector3[]) {
  expect(actual).toHaveLength(expected.length);
  // Baking transformed geometry into float32 introduces sub-micrometre roundoff.
  // Match every vertex once within 0.01 mm; decimal string rounding loses that distinction.
  const tolerance = 0.00001, buckets = new Map<string, THREE.Vector3[]>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  for (const p of expected) {
    const k = key(Math.floor(p.x / tolerance), Math.floor(p.y / tolerance), Math.floor(p.z / tolerance));
    const bucket = buckets.get(k) ?? []; bucket.push(p); buckets.set(k, bucket);
  }
  for (const p of actual) {
    const x = Math.floor(p.x / tolerance), y = Math.floor(p.y / tolerance), z = Math.floor(p.z / tolerance);
    let found = false;
    for (let dx = -1; dx <= 1 && !found; dx++) for (let dy = -1; dy <= 1 && !found; dy++) for (let dz = -1; dz <= 1 && !found; dz++) {
      const bucket = buckets.get(key(x + dx, y + dy, z + dz));
      const i = bucket?.findIndex((v) => v.distanceTo(p) <= tolerance) ?? -1;
      if (bucket && i >= 0) { bucket.splice(i, 1); found = true; }
    }
    if (!found) throw new Error(`Authored vertex missing or displaced: ${p.toArray().join(",")}`);
  }
}
describe("authored Home Girl model", () => {
  it("preserves every triangle and original position after interaction parts are separated", async () => {
    const room = await model(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); scene.add(room, camera);
    const original = vertices(scene);
    const kitchen = buildKitchenInteractions(room, scene, camera);
    kitchen.update(newKitchen(), "a", .05, []);
    expectSameVertices(vertices(scene), original);
    expect(kitchen.pickables.filter((o) => String(o.userData["pick"]).startsWith("kitchen:cake"))).toHaveLength(6);
  });
  it("moves only the fridge doors when opened", async () => {
    const room = await model(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); scene.add(room, camera);
    const kitchen = buildKitchenInteractions(room, scene, camera), state = newKitchen();
    const body = room.getObjectByName("node_0004_jn_0"); if (!body) throw new Error("fridge body missing");
    const before = vertices(body);
    state.fridge = true; kitchen.update(state, "a", 1, []);
    expectSameVertices(vertices(body), before);
    const doors = kitchen.pickables.filter((o) => o.userData["pick"] === "kitchen:fridge" && o !== body);
    expect(doors).toHaveLength(2);
    expect(doors.every((o) => Math.abs(o.parent?.rotation.y ?? 0) > 1)).toBe(true);
  });
});