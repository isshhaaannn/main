import crypto from "crypto";
import { adminRoute } from "@/lib/server/adminRoute";
import { CheckoutError } from "@/lib/server/orders";

/**
 * Signs one picture upload; the browser then sends the file straight to
 * Cloudinary, so the secret never leaves the server.
 */
export const POST = adminRoute("upload", async () => {
  const { CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = process.env;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME || "ddnlg9tkj";
  if (!apiKey || !secret) {
    throw new CheckoutError("Picture upload needs CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the host. Until then, paste a Cloudinary link.", 503, "NOT_CONFIGURED");
  }
  const fields = { folder: "products", timestamp: Math.floor(Date.now() / 1000) };
  const toSign = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("&");
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`,
    fields: { ...fields, api_key: apiKey, signature: crypto.createHash("sha1").update(toSign + secret).digest("hex") },
  };
});
