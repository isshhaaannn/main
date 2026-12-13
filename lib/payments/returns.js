/**
 * Return window (rule and wording in lib/policy.js): damage must be reported
 * within 48 hours of delivery. The delivery date comes from the courier's
 * webhook or the team marking the order delivered; without one, the request
 * goes to the team to verify.
 */
import { RETURN_WINDOW_HOURS } from "../policy.js";

export function returnWindowStatus(order, now = new Date()) {
  const delivered = order?.delivered_date ? new Date(order.delivered_date) : null;
  if (!delivered || Number.isNaN(delivered.getTime())) return { open: true, verified: false, hoursLeft: null };
  const elapsed = (now.getTime() - delivered.getTime()) / 3_600_000;
  return {
    open: elapsed <= RETURN_WINDOW_HOURS,
    verified: true,
    hoursLeft: Math.max(0, Math.ceil(RETURN_WINDOW_HOURS - elapsed)),
  };
}
