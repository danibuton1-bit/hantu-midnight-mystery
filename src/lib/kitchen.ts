import parts from "./kitchen/parts.json";

export const KITCHEN_REACH = 110;
export const KITCHEN_TABLE = { x: 731, y: 550, height: 1.067 };
export const KITCHEN_FRIDGE = { x: 617, y: 549 };
export const KITCHEN_SEATS = [
  { id: "seat-0", x: 672, y: 525, height: .56, exit: { x: 625, y: 481 } },
  { id: "seat-1", x: 729, y: 511, height: .56, exit: { x: 729, y: 463 } },
  { id: "seat-2", x: 788, y: 522, height: .56, exit: { x: 839, y: 490 } },
  { id: "seat-3", x: 674, y: 590, height: .56, exit: { x: 631, y: 600 } },
  { id: "seat-4", x: 778, y: 593, height: .56, exit: { x: 836, y: 560 } },
] as const;
export type KitchenActor = { x: number; y: number; status: string };
export type KitchenFood = { place: "source" | "held" | "table" | "eaten"; owner: string | null };
export type KitchenState = { foods: Record<string, KitchenFood>; seats: Record<string, string>; fridge: boolean; revision: number };
export type KitchenAction = { kind: "take" | "place" | "eat" | "sit" | "stand" | "fridge"; target: string };
export type KitchenOption = KitchenAction & { label: string };
export function newKitchen(): KitchenState {
  return { foods: Object.fromEntries(parts.foods.map((f) => [f.id, { place: "source", owner: null }])), seats: {}, fridge: false, revision: 0 };
}
export const heldFood = (state: KitchenState, actor: string) => Object.keys(state.foods).find((id) => state.foods[id]?.place === "held" && state.foods[id]?.owner === actor);
export const seatedAt = (state: KitchenState, actor: string) => KITCHEN_SEATS.find((seat) => state.seats[seat.id] === actor);
export function tableSpot(id: string) {
  const i = Math.max(0, parts.foods.findIndex((f) => f.id === id));
  return { x: KITCHEN_TABLE.x - 30 + (i % 3) * 30, y: KITCHEN_TABLE.y - 14 + Math.floor(i / 3) * 28, height: KITCHEN_TABLE.height };
}
export function foodSpot(state: KitchenState, id: string) {
  return state.foods[id]?.place === "table" ? tableSpot(id) : parts.foods.find((f) => f.id === id);
}
const near = (a: KitchenActor, b: { x: number; y: number }, reach = KITCHEN_REACH) => Math.hypot(a.x - b.x, a.y - b.y) <= reach;
export function kitchenOptions(state: KitchenState, id: string, actor: KitchenActor): KitchenOption[] {
  if (actor.status !== "alive") return [];
  const options: KitchenOption[] = [], held = heldFood(state, id), seat = seatedAt(state, id);
  if (seat) options.push({ kind: "stand", target: seat.id, label: "Berdiri" });
  if (held) {
    if (near(actor, KITCHEN_TABLE, 155)) options.push({ kind: "place", target: held, label: "Taruh di meja" });
    options.push({ kind: "eat", target: held, label: "Makan kue" });
  } else {
    const food = parts.foods.filter((f) => ["source", "table"].includes(state.foods[f.id]?.place ?? ""))
      .map((f) => ({ id: f.id, spot: foodSpot(state, f.id) })).filter((f) => f.spot && near(actor, f.spot))
      .sort((a, b) => Math.hypot(actor.x - (a.spot?.x ?? 0), actor.y - (a.spot?.y ?? 0)) - Math.hypot(actor.x - (b.spot?.x ?? 0), actor.y - (b.spot?.y ?? 0)))[0];
    if (food) options.push({ kind: "take", target: food.id, label: "Ambil kue" });
  }
  if (!seat) {
    const chair = KITCHEN_SEATS.filter((s) => !state.seats[s.id] && near(actor, s, 95)).sort((a, b) => Math.hypot(a.x - actor.x, a.y - actor.y) - Math.hypot(b.x - actor.x, b.y - actor.y))[0];
    if (chair) options.push({ kind: "sit", target: chair.id, label: "Duduk" });
  }
  if (near(actor, KITCHEN_FRIDGE)) options.push({ kind: "fridge", target: "fridge", label: state.fridge ? "Tutup kulkas" : "Buka kulkas" });
  return options;
}
/** The room host validates discrete actions and publishes one revisioned snapshot. */
export function applyKitchenAction(state: KitchenState, id: string, actor: KitchenActor, action: KitchenAction): boolean {
  const food = state.foods[action.target];
  if (actor.status !== "alive") return false;
  if (action.kind === "take") {
    const spot = foodSpot(state, action.target);
    if (!food || !["source", "table"].includes(food.place) || heldFood(state, id) || !spot || !near(actor, spot)) return false;
  } else if (action.kind === "sit") {
    const chair = KITCHEN_SEATS.find((s) => s.id === action.target);
    if (!chair || state.seats[chair.id] || seatedAt(state, id) || !near(actor, chair, 95)) return false;
  } else if (!kitchenOptions(state, id, actor).some((o) => o.kind === action.kind && o.target === action.target)) return false;
  if (action.kind === "take" && food) { food.place = "held"; food.owner = id; }
  else if (action.kind === "place" && food) { food.place = "table"; food.owner = null; }
  else if (action.kind === "eat" && food) { food.place = "eaten"; food.owner = null; }
  else if (action.kind === "sit") state.seats[action.target] = id;
  else if (action.kind === "stand") delete state.seats[action.target];
  else if (action.kind === "fridge") state.fridge = !state.fridge;
  else return false;
  state.revision++;
  return true;
}
export function isKitchenState(value: unknown): value is KitchenState {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<KitchenState>;
  return typeof s.fridge === "boolean" && Number.isSafeInteger(s.revision) && (s.revision ?? -1) >= 0 && !!s.foods && !!s.seats &&
    parts.foods.every((f) => { const food = s.foods?.[f.id]; return !!food && ["source", "held", "table", "eaten"].includes(food.place) && (food.owner === null || typeof food.owner === "string"); }) &&
    Object.entries(s.seats).every(([seat, owner]) => KITCHEN_SEATS.some((s) => s.id === seat) && typeof owner === "string");
}