/**
 * Searching by need: "pet friendly", "balcony", "gift". Most of these words are in no product's
 * text, so each need is answered from the catalogue's own facts (light, pets, care, type).
 * Nothing here claims more about a product than its record does.
 */
const subs = (c) => (c.subcategories || []).map((s) => String(s).toLowerCase());
const isPlant = (c) => c.category === "Plants";
const inAny = (c, names) => subs(c).some((s) => names.includes(s));

export const isPetSafe = (c) => Boolean(c.petFriendly) && !/not/i.test(String(c.petFriendly));

export const NEEDS = [
  {
    id: "pets",
    label: "Pet friendly",
    query: "pet friendly",
    words: /\b(pets?|cats?|dogs?)([\s-]+(friendly|safe|proof))?\b/,
    test: (c) => isPlant(c) && isPetSafe(c),
  },
  {
    id: "low-light",
    label: "Low light",
    query: "low light",
    words: /\b(low|less|no|little)[\s-]+(sun)?light\b|\bshad(e|y)\b|\bdark (room|corner)s?\b/,
    test: (c) => isPlant(c) && /low/i.test(c.light || ""),
  },
  {
    id: "easy",
    label: "Easy to keep",
    query: "easy to keep",
    words: /\beasy([\s-]+(to[\s-]+(keep|grow|maintain)|care|plants?))?\b|\b(low|less)[\s-]+maintenance\b|\bbeginners?\b|\bhard to kill\b/,
    test: (c) => isPlant(c) && /low/i.test(c.maintenanceLevel || ""),
  },
  {
    id: "balcony",
    label: "Balcony and terrace",
    query: "balcony",
    words: /\bbalcon(y|ies)\b|\bterraces?\b|\bfull sun\b|\bsunny\b/,
    test: (c) =>
      isPlant(c) && (/full sun/i.test(c.light || "") || inAny(c, ["outdoor plants", "creepers & climbers", "hanging plants"])),
  },
  {
    id: "indoors",
    label: "Desk and bedroom",
    query: "desk",
    words: /\b(desk|office|bedroom|living room|table[\s-]?top)s?\b/,
    test: (c) => isPlant(c) && inAny(c, ["indoor plants", "indoor plant", "terrarium plants", "air plants"]),
  },
  {
    id: "gifts",
    label: "Gifts",
    query: "gift",
    words: /\bgift(s|ing)?\b|\bpresents?\b|\bhousewarming\b/,
    test: (c) => inAny(c, ["kokedama", "terrariums", "bonsai", "ceramic", "moss walls", "garden decor"]),
  },
];

const FILLER = /\b(for|the|a|an|and|with|my|in|of|some|best|plants?)\b/g;

/** { need, rest }: the need named in a search, and the words left over. Null when there is none. */
export function readNeed(query) {
  const q = String(query || "").toLowerCase().trim();
  const need = NEEDS.find((n) => n.words.test(q));
  if (!need) return null;
  const rest = q.replace(need.words, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim();
  return { need, rest };
}
