/**
 * The delivery promise, said the same way everywhere. The times are the ones in the shipping
 * policy; change them here and every page follows.
 */
export const DELIVERY_ZONES = {
  metro: { label: "Metro cities", min: 3, max: 4 },
  capital: { label: "State capitals", min: 4, max: 5 },
  city: { label: "Other cities", min: 5, max: 7 },
  remote: { label: "Remote areas", min: 7, max: 10 },
};
export const DELIVERY_RANGE = "3 to 10 business days";
export const DELIVERY_BY_AREA = `Delivery takes ${DELIVERY_RANGE}, depending on where you live: metro cities 3 to 4, state capitals 4 to 5, other cities 5 to 7 and remote areas 7 to 10.`;

// First digits of the pincode (India Post sorting districts)
const METRO = ["110", "400", "560", "600", "500", "700"]; // Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata
const CAPITAL = [
  "834", "800", "226", "302", "462", "492", "751", "382", "248", "171", "160", "695", "781", "403", "180", "190",
];
// the islands, Ladakh, the hills of Kashmir and the North-East beyond Guwahati
const REMOTE = ["744", "682555", "194", "19", "18", "79", "78", "737", "172", "175"];

export const isPincode = (v) => /^[1-9]\d{5}$/.test(String(v || ""));

export function zoneOf(pincode) {
  const p = String(pincode);
  const starts = (list) => list.some((x) => p.startsWith(x));
  if (starts(METRO)) return "metro";
  if (starts(CAPITAL)) return "capital";
  if (starts(REMOTE)) return "remote";
  return "city";
}

function addBusinessDays(from, days) {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return d;
}

/** { zone, from, to } for an order placed now: a day to pack it, then the courier's days. */
export function estimateDelivery(pincode, now = new Date()) {
  if (!isPincode(pincode)) return null;
  const zone = zoneOf(pincode);
  const { min, max } = DELIVERY_ZONES[zone];
  return { zone, from: addBusinessDays(now, 1 + min), to: addBusinessDays(now, 1 + max) };
}

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (d) => `${WEEKDAY[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`;

/** "Tue 23 Dec to Wed 24 Dec" */
export const deliveryDates = (e) => `${day(e.from)} to ${day(e.to)}`;
