/** Stacking order in a free-layout section: later children paint on top. */
export type Order = "forward" | "backward" | "front" | "back";

/** Where a layer goes in its section's children for an order change, or null when it's already there. */
export function orderIndex(index: number, count: number, how: Order): number | null {
  const to = how === "front" ? count - 1 : how === "back" ? 0 : how === "forward" ? Math.min(count - 1, index + 1) : Math.max(0, index - 1);
  return to === index ? null : to;
}

export const ORDER_LABEL: Record<Order, string> = { forward: "Bring forward", backward: "Send backward", front: "Bring to front", back: "Send to back" };
