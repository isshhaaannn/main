/**
 * Ask Cloudinary for a copy of an upload resized to `width`, in the best format
 * the browser accepts. Other URLs, and URLs that already carry a transform, are
 * returned unchanged.
 */
export function cdnImage(url, width) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com")) return url;
  const rest = url.split("/image/upload/")[1];
  if (!rest || /^(?:[a-z_]+,|[a-z]{1,2}_)/.test(rest)) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

/** `src` and `srcSet` for a product card: 400px covers most slots, 800px sharp screens. */
export function cardImageProps(url) {
  const src = cdnImage(url, 400);
  if (src === url) return { src };
  return { src, srcSet: `${src} 400w, ${cdnImage(url, 800)} 800w` };
}
