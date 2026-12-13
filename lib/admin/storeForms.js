/**
 * Checks for the offer and category editors. Pure.
 */
import { CATEGORIES, FormError, slugify } from "./productForm.js";

const text = (v, max) => String(v ?? "").trim().slice(0, max);
const pictureOk = (u) => !u || /^(https:\/\/res\.cloudinary\.com\/|\/(?!\/))/.test(u);

/** `YYYY-MM-DDTHH:mm` from the date boxes is India time. */
export function istDate(value, label) {
  let v = text(value, 40);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) v = `${v}:00+05:30`;
  if (!v || Number.isNaN(Date.parse(v))) throw new FormError(`${label}: pick a date and time`);
  return v;
}

export function cleanOffers(list) {
  if (!Array.isArray(list)) throw new FormError("Offers must be a list");
  const ids = new Set();
  return list.slice(0, 20).map((o) => {
    const title = text(o?.title, 60);
    if (!title) throw new FormError("Every offer needs a title");
    const discountPercent = Number(o.discountPercent);
    if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 90) {
      throw new FormError(`${title}: the discount must be a whole number from 1 to 90`);
    }
    const startsAt = istDate(o.startsAt, `${title} start`);
    const endsAt = istDate(o.endsAt, `${title} end`);
    if (Date.parse(endsAt) <= Date.parse(startsAt)) throw new FormError(`${title}: it must end after it starts`);
    let id = slugify(o.id || title);
    while (ids.has(id)) id += "-2";
    ids.add(id);

    const match = {};
    if (o.match?.featured) match.featured = true;
    if (CATEGORIES.includes(o.match?.category)) match.category = o.match.category;
    if (Number(o.match?.minPrice) > 0) match.minPrice = Number(o.match.minPrice);
    const cycleDays = Number(o.cycleDays);
    return {
      id,
      title,
      tagline: text(o.tagline, 140),
      discountPercent,
      badge: `${discountPercent}% OFF`,
      match,
      href: `/offers#${id}`,
      startsAt,
      endsAt,
      ...(Number.isInteger(cycleDays) && cycleDays > 0 ? { cycleDays: Math.min(cycleDays, 365) } : {}),
    };
  });
}

/**
 * Only the description, the header pictures and the subcategories can change.
 * The category's own name and address stay: products and links point at them.
 */
export function cleanCategory(current, input, subcategoriesInUse = []) {
  const set = {};
  const picture = (value, label) => {
    const url = text(value, 500);
    if (!pictureOk(url)) throw new FormError(`${label}: use a Cloudinary link or a file on this site`);
    return url;
  };
  if ("description" in input) set.description = text(input.description, 500);
  if ("imageUrl" in input) {
    set.imageUrl = {
      ...(current.imageUrl || {}),
      desktop: picture(input.imageUrl?.desktop, "Wide header picture"),
      mobile: picture(input.imageUrl?.mobile, "Phone header picture"),
    };
  }
  if ("subcategories" in input) {
    if (!Array.isArray(input.subcategories)) throw new FormError("Subcategories must be a list");
    const old = new Map((current.subcategories || []).map((s) => [s.slug, s]));
    const seen = new Set();
    set.subcategories = input.subcategories.slice(0, 40).map((s) => {
      const existing = old.get(s?.slug);
      const name = existing ? existing.name : text(s?.name, 60);
      const slug = existing ? existing.slug : slugify(name);
      if (!name || !slug) throw new FormError("Every subcategory needs a name");
      if (seen.has(slug)) throw new FormError(`${name} is listed twice`);
      seen.add(slug);
      return { ...(existing || {}), name, slug };
    });
    const used = new Set(subcategoriesInUse.map(slugify));
    for (const [slug, sub] of old) {
      if (!seen.has(slug) && used.has(slug)) throw new FormError(`Products are still listed under ${sub.name}; move them first`);
    }
  }
  return set;
}
