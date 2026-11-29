import * as THREE from "three";

export const RAJA_BONES = {
  hips: "hips_2_01", chest: "chest_2_013", head: "head_2_062",
  leftArm: "L_arm_2_015", rightArm: "R_arm_2_039",
  leftElbow: "L_elbow_2_016", rightElbow: "R_elbow_2_040",
  leftWrist: "L_wrist_2_017", rightWrist: "R_wrist_2_041",
  leftLeg: "L_leg_2_02", rightLeg: "R_leg_2_07",
  leftKnee: "L_knee_2_03", rightKnee: "R_knee_2_08",
} as const;
type Joint = keyof typeof RAJA_BONES;
type Pose = Partial<Record<Joint, [number, number, number]>>;

/** Local axes follow the uploaded rig: -Z along limbs, X/Y bend, Z twists. */
export function rajaEmotePose(emote: string | null, t: number): Pose {
  const s = Math.sin(t * 6), slow = Math.sin(t * 3);
  switch (emote) {
    case "sit": return { leftLeg: [1.5, 0, 0], rightLeg: [1.5, 0, 0], leftKnee: [-1.5, 0, 0], rightKnee: [-1.5, 0, 0] };
    case "wave": return { rightArm: [-.25, 2.1, -.2], rightElbow: [-.8, .15, .3], rightWrist: [.15, .3 * s, .4 * s], head: [0, .08 * slow, 0] };
    case "dance": return { hips: [.06 * s, .12 * slow, .15 * s], chest: [.08 * s, -.15 * slow, -.1 * s], leftArm: [.4, 1.1 + .35 * s, .2], rightArm: [.4, -1.1 + .35 * s, -.2], leftElbow: [-.8 - .25 * s, 0, 0], rightElbow: [-.8 + .25 * s, 0, 0], leftLeg: [.25 * s, 0, 0], rightLeg: [-.25 * s, 0, 0], leftKnee: [-.2 * (1 + s), 0, 0], rightKnee: [-.2 * (1 - s), 0, 0] };
    case "laugh": return { chest: [.22 + .06 * s, 0, 0], head: [-.2 + .08 * s, 0, 0], leftArm: [.7, .3, 0], rightArm: [.7, -.3, 0], leftElbow: [-1.15, 0, 0], rightElbow: [-1.15, 0, 0] };
    case "salute": return { rightArm: [-.5, 1.25, -.3], rightElbow: [-1.9, -.3, 0], rightWrist: [.4, 0, .2], chest: [-.08, 0, 0], head: [0, -.1, 0] };
    case "victory": return { leftArm: [-.2, -2.1, .2], rightArm: [-.2, 2.1, -.2], leftElbow: [-.3, 0, 0], rightElbow: [-.3, 0, 0], chest: [-.12, 0, .05 * s], head: [-.15, 0, 0] };
    case "scared": return { hips: [.12, 0, .035 * s], chest: [.25, 0, .04 * s], head: [.15, .08 * s, 0], leftArm: [.8, .7, 0], rightArm: [.8, -.7, 0], leftElbow: [-1.8, 0, 0], rightElbow: [-1.8, 0, 0], leftKnee: [-.25, 0, 0], rightKnee: [-.25, 0, 0] };
    case "shy": return { head: [.35, .15, .1], chest: [.12, 0, .05 * slow], leftArm: [.6, .2, .2], rightArm: [.6, -.2, -.2], leftElbow: [-1.6, 0, 0], rightElbow: [-1.6, 0, 0] };
    case "hug": return { chest: [.12, 0, 0], leftArm: [-1.05, -.4, .4], rightArm: [-1.05, .4, -.4], leftElbow: [-.9, 0, .2], rightElbow: [-.9, 0, -.2], head: [.08, .15, 0] };
    case "kiss": return { chest: [.18, 0, 0], head: [.1, -.15, 0], rightArm: [-.85, .35, -.2], rightElbow: [-1.7 + .3 * slow, 0, 0], rightWrist: [.2, .2 * slow, 0], leftArm: [-.3, -.3, 0] };
    default: return {};
  }
}

/** Remove last frame's offsets before the mixer, then blend fresh offsets after it. */
export function createRajaEmoteLayer(model: THREE.Object3D) {
  const joints = Object.entries(RAJA_BONES).flatMap(([key, name]) => {
    const bone = model.getObjectByName(name);
    return bone instanceof THREE.Bone ? [{ key: key as Joint, bone, base: bone.quaternion.clone(), neutral: bone.quaternion.clone(), basePosition: bone.position.clone(), neutralPosition: bone.position.clone(), offset: new THREE.Quaternion() }] : [];
  });
  const target = new THREE.Quaternion(), euler = new THREE.Euler();
  let weight = 0;
  return {
    restore() { for (const j of joints) { j.bone.quaternion.copy(j.base); j.bone.position.copy(j.basePosition); } },
    apply(emote: string | null, t: number, dt: number) {
      const pose = rajaEmotePose(emote, t), blend = 1 - Math.exp(-Math.max(0, dt) * 12);
      weight = THREE.MathUtils.lerp(weight, emote ? 1 : 0, blend);
      for (const j of joints) {
        j.base.copy(j.bone.quaternion);
        j.basePosition.copy(j.bone.position);
        const r = pose[j.key] ?? [0, 0, 0];
        target.setFromEuler(euler.set(r[0], r[1], r[2]));
        j.offset.slerp(target, blend);
        j.bone.quaternion.slerp(j.neutral, weight);
        j.bone.position.lerp(j.neutralPosition, weight);
        j.bone.quaternion.multiply(j.offset);
      }
    },
  };
}