import { describe, expect, it } from "vitest";
import { applyKitchenAction, newKitchen, heldFood, KITCHEN_SEATS, KITCHEN_TABLE, KITCHEN_FRIDGE, kitchenOptions } from "./kitchen";
import parts from "./kitchen/parts.json";
describe("Home Girl interactions", () => {
  it("takes the existing cake, carries it and puts it on the main table", () => {
    const state = newKitchen(), source = parts.foods[0]; if (!source) throw new Error("missing cake");
    expect(applyKitchenAction(state, "a", { ...source, status: "alive" }, { kind: "take", target: source.id })).toBe(true);
    expect(heldFood(state, "a")).toBe(source.id);
    expect(applyKitchenAction(state, "a", { ...KITCHEN_TABLE, status: "alive" }, { kind: "place", target: source.id })).toBe(true);
    expect(state.foods[source.id]).toEqual({ place: "table", owner: null });
  });
  it("eating consumes only the held cake", () => {
    const state = newKitchen(), source = parts.foods[0]; if (!source) throw new Error("missing cake");
    const actor = { ...source, status: "alive" };
    applyKitchenAction(state, "a", actor, { kind: "take", target: source.id });
    expect(applyKitchenAction(state, "a", actor, { kind: "eat", target: source.id })).toBe(true);
    expect(state.foods[source.id]?.place).toBe("eaten");
    expect(applyKitchenAction(state, "a", actor, { kind: "take", target: source.id })).toBe(false);
  });
  it("one player occupies a chair and can stand again", () => {
    const state = newKitchen(), chair = KITCHEN_SEATS[0];
    const actor = { ...chair, status: "alive" };
    expect(applyKitchenAction(state, "a", actor, { kind: "sit", target: chair.id })).toBe(true);
    expect(applyKitchenAction(state, "b", actor, { kind: "sit", target: chair.id })).toBe(false);
    expect(applyKitchenAction(state, "a", actor, { kind: "stand", target: chair.id })).toBe(true);
    expect(state.seats[chair.id]).toBeUndefined();
  });
  it("opens and closes the fridge without changing other objects", () => {
    const state = newKitchen(), actor = { ...KITCHEN_FRIDGE, status: "alive" };
    expect(applyKitchenAction(state, "a", actor, { kind: "fridge", target: "fridge" })).toBe(true);
    expect(state.fridge).toBe(true);
    expect(applyKitchenAction(state, "a", actor, { kind: "fridge", target: "fridge" })).toBe(true);
    expect(state.fridge).toBe(false);
    expect(Object.values(state.foods).every((f) => f.place === "source")).toBe(true);
  });
  it("rejects distant actions and duplicate cake ownership", () => {
    const state = newKitchen(), source = parts.foods[0]; if (!source) throw new Error("missing cake");
    expect(kitchenOptions(state, "a", { x: 0, y: 0, status: "alive" })).toEqual([]);
    expect(applyKitchenAction(state, "a", { x: 0, y: 0, status: "alive" }, { kind: "take", target: source.id })).toBe(false);
    applyKitchenAction(state, "a", { ...source, status: "alive" }, { kind: "take", target: source.id });
    expect(applyKitchenAction(state, "b", { ...source, status: "alive" }, { kind: "take", target: source.id })).toBe(false);
  });
});