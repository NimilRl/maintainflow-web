/**
 * @file deliveryLogsState.ts
 * @description Which of the four states the webhook delivery log list shows. A failed request must never
 * fall through to "No deliveries yet": that tells the user nothing was delivered when we simply could not ask.
 */
export type DeliveryLogsView = "loading" | "error" | "empty" | "list";

export function deliveryLogsView(state: { isLoading: boolean; isError: boolean; count: number }): DeliveryLogsView {
  if (state.isLoading) return "loading";
  if (state.isError) return "error";
  return state.count === 0 ? "empty" : "list";
}
