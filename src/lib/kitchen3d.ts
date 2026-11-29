import * as THREE from "three";
import parts from "./kitchen/parts.json";
import { foodSpot, type KitchenState } from "./kitchen";

/** Split by authored triangle indices, retaining original UVs, normals and materials. */
export function extractKitchenPart(mesh: THREE.Mesh, faces: number[], parent: THREE.Object3D) {
  const index = mesh.geometry.index;
  if (!index) throw new Error(`Kitchen mesh ${mesh.name} has no index`);
  let geometry = mesh.geometry.clone();
  const indices = faces.flatMap((f) => [index.getX(f * 3), index.getX(f * 3 + 1), index.getX(f * 3 + 2)]);
  geometry.setIndex(indices); geometry.clearGroups();
  const expanded = geometry.toNonIndexed(); geometry.dispose(); geometry = expanded;
  geometry.applyMatrix4(mesh.matrixWorld);
  const center = new THREE.Box3().setFromBufferAttribute(geometry.getAttribute("position") as THREE.BufferAttribute).getCenter(new THREE.Vector3());
  geometry.translate(-center.x, -center.y, -center.z);
  const part = new THREE.Mesh(geometry, mesh.material); part.position.copy(center); parent.add(part);
  return { mesh: part, origin: center, height: new THREE.Box3().setFromObject(part).min.y };
}
export function buildKitchenInteractions(room: THREE.Object3D, scene: THREE.Scene, camera: THREE.Camera) {
  room.updateMatrixWorld(true);
  const foods = new Map<string, ReturnType<typeof extractKitchenPart>>(), removed = new Map<THREE.Mesh, Set<number>>();
  const getMesh = (name: string) => { const o = room.getObjectByName(name); if (!(o instanceof THREE.Mesh)) throw new Error(`Kitchen part missing: ${name}`); return o; };
  const extract = (name: string, faces: number[], parent: THREE.Object3D) => {
    const mesh = getMesh(name), set = removed.get(mesh) ?? new Set<number>(); faces.forEach((f) => set.add(f)); removed.set(mesh, set);
    return extractKitchenPart(mesh, faces, parent);
  };
  parts.foods.forEach((food) => { const part = extract(food.node, food.faces, scene); part.mesh.userData["pick"] = `kitchen:${food.id}`; foods.set(food.id, part); });
  const fridgePivots: THREE.Group[] = [];
  for (const faces of [parts.fridge.upper, parts.fridge.lower]) {
    const pivot = new THREE.Group(); pivot.position.set(12.185, 0, 10.455); scene.add(pivot);
    const door = extract(parts.fridge.node, faces, scene); pivot.attach(door.mesh); door.mesh.userData["pick"] = "kitchen:fridge";
    fridgePivots.push(pivot);
  }
  removed.forEach((faces, mesh) => {
    const index = mesh.geometry.index; if (!index) return;
    const keep: number[] = [];
    for (let f = 0; f < index.count / 3; f++) if (!faces.has(f)) keep.push(index.getX(f * 3), index.getX(f * 3 + 1), index.getX(f * 3 + 2));
    mesh.geometry = mesh.geometry.clone(); mesh.geometry.setIndex(keep);
  });
  const fridge = getMesh(parts.fridge.node); fridge.userData["pick"] = "kitchen:fridge";
  const chairs = ["node_0009", "node_0010", "node_0012", "node_0011", "node_0016"].flatMap((name, i) => {
    const node = room.getObjectByName(name); const meshes: THREE.Object3D[] = [];
    node?.traverse((o) => { if (o instanceof THREE.Mesh) { o.userData["pick"] = `kitchen:seat-${i}`; meshes.push(o); } }); return meshes;
  });
  const pickables = [...Array.from(foods.values(), (f) => f.mesh), ...fridgePivots.flatMap((p) => p.children), fridge, ...chairs];
  let openness = 0;
  return {
    pickables,
    update(state: KitchenState, me: string, dt: number, others: { id: string; x: number; y: number; yaw: number; seatHeight?: number }[]) {
      openness += ((state.fridge ? 1 : 0) - openness) * (1 - Math.exp(-dt * 6));
      fridgePivots.forEach((p) => { p.rotation.y = -openness * Math.PI * .53; });
      foods.forEach((part, id) => {
        const food = state.foods[id]; if (!food) return;
        part.mesh.visible = food.place !== "eaten";
        if (food.place === "held" && food.owner === me) {
          if (part.mesh.parent !== camera) camera.attach(part.mesh);
          part.mesh.position.set(.24, -.25, -.55); part.mesh.rotation.set(0, 0, 0);
        } else {
          if (part.mesh.parent !== scene) scene.attach(part.mesh);
          part.mesh.rotation.set(0, 0, 0);
          if (food.place === "source") part.mesh.position.copy(part.origin);
          else if (food.place === "table") {
            const spot = foodSpot(state, id); if (spot) part.mesh.position.set(spot.x / 50, spot.height + part.origin.y - part.height, spot.y / 50);
          } else if (food.place === "held") {
            const owner = others.find((o) => o.id === food.owner);
            part.mesh.visible = !!owner;
            if (owner) part.mesh.position.set(owner.x / 50 - Math.sin(owner.yaw) * .36 + Math.cos(owner.yaw) * .2, (owner.seatHeight ?? .5) + .45, owner.y / 50 - Math.cos(owner.yaw) * .36 - Math.sin(owner.yaw) * .2);
          }
        }
      });
    },
    dispose() { foods.forEach((p) => { p.mesh.removeFromParent(); p.mesh.geometry.dispose(); }); fridgePivots.forEach((p) => { p.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); p.removeFromParent(); }); },
  };
}