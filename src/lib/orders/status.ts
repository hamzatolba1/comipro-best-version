export const orderStatuses = [
  "draft",
  "submitted",
  "under_review",
  "information_required",
  "quote_prepared",
  "quote_sent",
  "quote_accepted",
  "quote_rejected",
  "awaiting_payment",
  "payment_under_review",
  "payment_approved",
  "payment_rejected",
  "scheduled",
  "in_progress",
  "client_review",
  "revision_requested",
  "completed",
  "cancelled",
  "refunded",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export const orderStatusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  information_required: "Information required",
  quote_prepared: "Quote prepared",
  quote_sent: "Quote sent",
  quote_accepted: "Quote accepted",
  quote_rejected: "Quote rejected",
  awaiting_payment: "Awaiting payment",
  payment_under_review: "Payment under review",
  payment_approved: "Payment approved",
  payment_rejected: "Payment rejected",
  scheduled: "Scheduled",
  in_progress: "In progress",
  client_review: "Client review",
  revision_requested: "Revision requested",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const allowedAdminTransitions: Record<OrderStatus, OrderStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["under_review", "information_required", "cancelled"],
  under_review: ["information_required", "quote_prepared", "quote_sent", "scheduled", "cancelled"],
  information_required: ["under_review", "cancelled"],
  quote_prepared: ["quote_sent", "under_review", "cancelled"],
  quote_sent: ["quote_accepted", "quote_rejected", "cancelled"],
  quote_accepted: ["awaiting_payment", "scheduled", "cancelled"],
  quote_rejected: ["under_review", "cancelled"],
  awaiting_payment: ["payment_under_review", "cancelled"],
  payment_under_review: ["payment_approved", "payment_rejected"],
  payment_approved: ["scheduled", "in_progress"],
  payment_rejected: ["awaiting_payment", "cancelled"],
  scheduled: ["in_progress", "cancelled"],
  in_progress: ["client_review", "information_required", "cancelled"],
  client_review: ["revision_requested", "completed"],
  revision_requested: ["in_progress", "client_review"],
  completed: ["refunded"],
  cancelled: ["refunded"],
  refunded: [],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && orderStatuses.includes(value as OrderStatus);
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus) {
  return from === to || allowedAdminTransitions[from]?.includes(to);
}

export function createOrderReference() {
  const date = new Date();
  const day = date.toISOString().slice(0, 10).replaceAll("-", "");
  const random = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
  return `CMP-${day}-${random}`;
}
