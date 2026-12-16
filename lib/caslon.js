// Letter widths of Libre Caslon Display in thousandths of an em, for characters 32 to 126.
// Knowing them lets a title be sized on the server to leave exactly the room its model needs.
const W = [240,240,258,601,516,579,828,168,267,267,408,454,234,356,231,325,622,344,510,516,509,499,512,432,525,511,233,246,423,481,423,363,752,658,615,676,704,614,554,703,731,321,330,656,583,871,734,734,568,734,614,551,665,665,658,945,715,612,587,306,325,306,364,396,194,391,467,406,472,423,263,403,453,229,218,457,223,652,462,476,472,467,315,344,268,443,446,619,460,452,388,305,208,305,444];
const TRACKING = -30; // .spread letter-spacing

/** Width of a line of title text, in em. */
export const titleWidth = (text) =>
  [...String(text)].reduce((sum, ch) => sum + (W[ch.charCodeAt(0) - 32] ?? 600) + TRACKING, 0) / 1000;
