// Lobby 3D stage: squad avatars on a hexagonal altar over a transparent canvas (lobby video stays fully visible behind).
// Solo: drag rotates only your own character. Squad: no rotation; tapping your own character opens the emote wheel.
// Pair emotes (hug/kiss) walk the actor to the nearest squad mate, both turn to face each other, then return.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildAvatar, nameTag, type Avatar } from "@/lib/avatar3d";
import { buildKuyang } from "@/lib/kuyang3d";
import type { CharId } from "@/lib/art";
import { getGfx, pixelRatioFor } from "@/lib/graphics";
import { PAIR_EMOTES } from "@/lib/emotes";

export type StageActor = { key: string; karakter: CharId; nama?: string; emote?: string | null; walk?: boolean; crown?: boolean };

const FACE_CAMERA = Math.PI; // avatars are modelled facing -Z; the camera sits on +Z

export function Stage3D({ actors, kuyang = false, className, kuyangOnly = false, selfKey, onSelfTap }: { actors: StageActor[]; kuyang?: boolean; kuyangOnly?: boolean; className?: string; selfKey?: string; onSelfTap?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [assetError, setAssetError] = useState("");
  const live = useRef(actors); live.current = actors;
  const tapRef = useRef(onSelfTap); tapRef.current = onSelfTap;
  const sig = actors.map((a) => a.key + a.karakter + (a.nama ?? "")).join("|");

  useEffect(() => {
    const host = wrap.current; if (!host) return;
    setAssetError(""); delete host.dataset["sceneReady"];
    let active = true;
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full touch-none"; host.appendChild(canvas);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(pixelRatioFor(getGfx(), window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches, false));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    scene.add(new THREE.HemisphereLight(0xb8a0ff, 0x200808, 1.0));
    const key = new THREE.SpotLight(0xffe2b0, 60, 14, 0.55, 0.5, 1.4); key.position.set(1.5, 5, 4); scene.add(key, key.target);
    const rim = new THREE.PointLight(0xc4121f, 12, 8); rim.position.set(0, 2.5, -2.5); scene.add(rim);
    const stage = new THREE.Group(); scene.add(stage);
    const n = Math.max(1, live.current.length);
    const self = kuyangOnly ? -1 : live.current.findIndex((a) => a.key === selfKey);

    // hexagonal ritual altar (only the podium is drawn, no floor plane, so the video is never cut)
    const altarR = kuyangOnly ? 1.1 : Math.max(1.0, n * 0.62 + 0.3);
    const altar = new THREE.Group(); stage.add(altar);
    const stone = new THREE.MeshStandardMaterial({ color: 0x1c1418, roughness: 0.6, metalness: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(altarR + 0.12, altarR + 0.22, 0.14, 6), stone); base.position.y = -0.09; altar.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(altarR, altarR + 0.06, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0x2a1b22, roughness: 0.4, metalness: 0.5 })); top.position.y = -0.01; altar.add(top);
    const ring = new THREE.Mesh(new THREE.RingGeometry(altarR - 0.08, altarR - 0.02, 6), new THREE.MeshBasicMaterial({ color: 0xc4121f, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.025; altar.add(ring);
    altar.rotation.y = Math.PI / 6;

    const avs: { a: Avatar; key: string; home: THREE.Vector3; baseRot: number; tag: THREE.Object3D | null }[] = [];
    if (!kuyangOnly) live.current.forEach((ac, i) => {
      const a = buildAvatar(ac.karakter, (p) => new THREE.MeshStandardMaterial(p), false);
      const x = (i - (n - 1) / 2) * 1.05;
      const baseRot = FACE_CAMERA + (i - (n - 1) / 2) * 0.12;
      a.root.position.set(x, 0, 0); a.root.rotation.y = baseRot; stage.add(a.root);
      let tag: THREE.Object3D | null = null;
      if (ac.nama) { tag = nameTag(ac.nama, ac.crown ? "#e8b730" : "#f4efe6"); tag.position.set(x, 1.95, 0); stage.add(tag); }
      avs.push({ a, key: ac.key, home: new THREE.Vector3(x, 0, 0), baseRot, tag });
    });
    void Promise.all(avs.map((v) => v.a.ready)).then(() => {
      if (!active) return;
      const failed = avs.find((v) => v.a.root.userData["error"]);
      if (failed) setAssetError(String(failed.a.root.userData["error"]));
    });
    const ku = kuyang || kuyangOnly ? buildKuyang(false) : null;
    if (ku) { ku.root.position.set(0, 0, kuyangOnly ? 0 : -1.4); ku.root.scale.setScalar(kuyangOnly ? 1.6 : 1.2); stage.add(ku.root); }
    const resize = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h;
      const span = kuyangOnly ? 2.6 : Math.max(2.6, n * 1.05 + 0.8);
      const dist = Math.max(3.6, (span / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1.4, camera.aspect) + 1);
      camera.position.set(0, kuyangOnly ? 2.4 : 1.5, dist); camera.lookAt(0, kuyangOnly ? 2.2 : 1.0, 0); camera.updateProjectionMatrix(); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(host);

    // input: solo drag spins only your own avatar; a short tap on your own avatar opens the emote wheel
    const canRotate = n === 1 && !kuyangOnly;
    let spin = 0, vel = 0, drag: number | null = null, lx = 0, sx = 0, sy = 0;
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
    const pd = (e: PointerEvent) => { drag = e.pointerId; lx = sx = e.clientX; sy = e.clientY; };
    const pm = (e: PointerEvent) => { if (drag !== e.pointerId || !canRotate) return; vel = (e.clientX - lx) * 0.01; spin += vel; lx = e.clientX; };
    const pu = (e: PointerEvent) => {
      if (drag !== e.pointerId) return; drag = null;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8 || self < 0) return;
      const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const me = avs[self]; if (me && ray.intersectObject(me.a.root, true).length) tapRef.current?.();
    };
    canvas.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu);

    const tmp = new THREE.Vector3();
    let raf = 0, last = performance.now(); const t0 = last;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
      if (drag === null) vel *= Math.exp(-dt * 3), spin += vel;
      // pair emotes: find who is hugging whom
      const partner = new Map<number, number>();
      avs.forEach((v, i) => {
        const ac = live.current.find((x) => x.key === v.key);
        if (!ac?.emote || !PAIR_EMOTES.includes(ac.emote) || avs.length < 2) return;
        let best = -1, bd = Infinity; avs.forEach((o, j) => { if (j !== i) { const d = Math.abs(o.home.x - v.home.x); if (d < bd) { bd = d; best = j; } } });
        if (best >= 0 && !partner.has(i)) { partner.set(i, best); if (!partner.has(best)) partner.set(best, i); }
      });
      avs.forEach((v, i) => {
        const ac = live.current.find((x) => x.key === v.key);
        const p = partner.get(i);
        let target = v.home, rot = v.baseRot + (i === self && canRotate ? spin : 0), moving = !!ac?.walk;
        if (p !== undefined) {
          const o = avs[p]!; const mid = (v.home.x + o.home.x) / 2; const side = Math.sign(v.home.x - o.home.x) || 1;
          target = tmp.set(mid + side * 0.24, 0, 0.15);
          rot = side > 0 ? Math.PI / 2 : -Math.PI / 2; // face partner along X (model faces -Z)
        }
        const pos = v.a.root.position; const dx = target.x - pos.x, dz = target.z - pos.z;
        if (Math.hypot(dx, dz) > 0.03) { moving = true; const k = 1 - Math.exp(-dt * 4); pos.x += dx * k; pos.z += dz * k; }
        let dr = rot - v.a.root.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); v.a.root.rotation.y += dr * (1 - Math.exp(-dt * 8));
        if (v.tag) v.tag.position.set(pos.x, 1.95, pos.z);
        const emote = p !== undefined && moving ? null : ac?.emote ?? (p !== undefined ? live.current.find((x) => x.key === avs[p]!.key)?.emote ?? null : null);
        v.a.update({ dt, t: t + i * 0.7, moving, pitch: 0, emote });
      });
      if (ku) { ku.update({ t, dt, moving: false }); if (!kuyangOnly) ku.root.position.y += 0.2; else ku.root.position.y -= 0.6; }
      rim.intensity = 10 + Math.sin(t * 5) * 3;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 2) * 0.25;
      renderer.render(scene, camera);
      if (avs.every((v) => !v.a.root.userData["loading"])) host.dataset["sceneReady"] = "1";
    };
    raf = requestAnimationFrame(loop);
    return () => { active = false; cancelAnimationFrame(raf); avs.forEach((v) => v.a.dispose?.()); ro.disconnect(); canvas.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu); renderer.dispose(); canvas.remove(); };
  }, [sig, kuyang, kuyangOnly, selfKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={wrap} className={className}>{assetError && <p role="alert" className="absolute inset-x-2 top-1/2 z-10 text-center text-xs text-destructive">{assetError}</p>}</div>;
}
