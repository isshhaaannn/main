// next/image asks this for a picture at a given width. Nothing is resized on the
// server: Cloudinary does its own, and large files in public/ have smaller copies
// made in advance by tools/image-sizes.mjs.
import sizes from "./imageSizes.json";
import { cdnImage } from "./cdnImage";

export default function imageLoader({ src, width }) {
  if (src.includes("res.cloudinary.com")) return cdnImage(src, width);
  let key = src;
  try {
    key = decodeURI(src);
  } catch {}
  const fit = sizes[key]?.find((w) => w >= width);
  if (fit) return encodeURI(`/_sizes${key.replace(/\.\w+$/, "")}-${fit}.webp`);
  // the fragment changes nothing that is downloaded; Next expects the width in the address
  return `${src}#w=${width}`;
}
