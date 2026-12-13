/** CSS variables for a category hero; products.scss picks the right one by width. */
export function heroImageVars(imageUrl) {
  const desktop = imageUrl?.desktop;
  const mobile = imageUrl?.mobile || desktop;
  if (!desktop && !mobile) return undefined;
  return { "--hero": `url("${desktop || mobile}")`, "--hero-mobile": `url("${mobile}")` };
}
