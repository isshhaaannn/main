/**
 * The returns rule, said the same way everywhere (policy pages, FAQs, product,
 * cart, home) and enforced by lib/payments/returns.js. Change it here.
 */
export const RETURN_WINDOW_HOURS = 48;

export const RETURN_RULE = `Returns are only for items that arrive damaged. Send us your unboxing video on WhatsApp within ${RETURN_WINDOW_HOURS} hours of delivery.`;

export const RETURN_SHORT = `Arrived damaged? Tell us within ${RETURN_WINDOW_HOURS} hours`;

export const RETURN_REMEDY = "Once we have checked the video we send a replacement or refund you.";

export const COUNTRY_OF_ORIGIN = "India";

/** WhatsApp chat with the message already written, for sending the unboxing video. */
export function damageReportLink(orderId) {
  const text = `Hi Vriksh Valley, my order${orderId ? ` ${orderId}` : ""} arrived damaged. I am sending the unboxing video.`;
  return `https://wa.me/919204745612?text=${encodeURIComponent(text)}`;
}
