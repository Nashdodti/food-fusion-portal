const GLYPHS: Record<string, number> = {
  "⅛": 1 / 8,
  "¼": 1 / 4,
  "⅓": 1 / 3,
  "½": 1 / 2,
  "⅔": 2 / 3,
  "¾": 3 / 4,
};

const AMOUNT = "\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+\\s*[⅛¼⅓½⅔¾]|[⅛¼⅓½⅔¾]|\\d+(?:\\.\\d+)?";
const LEADING_AMOUNT = new RegExp(`^(${AMOUNT})(?:(\\s*(?:-|–|to)\\s*)(${AMOUNT}))?`);

const parseAmount = (text: string) =>
  text
    .replace(/[⅛¼⅓½⅔¾]/, (glyph) => ` ${GLYPHS[glyph]}`)
    .trim()
    .split(/\s+/)
    .reduce((sum, part) => {
      const [top, bottom] = part.split("/").map(Number);
      return sum + (bottom === undefined ? top : top / bottom);
    }, 0);

const formatAmount = (value: number) => {
  if (value >= 10) return String(Math.round(value * 10) / 10);
  const whole = Math.floor(value + 0.02);
  const rest = value - whole;
  if (Math.abs(rest) <= 0.02 && whole > 0) return String(whole);
  const glyph = Object.keys(GLYPHS).find((key) => Math.abs(GLYPHS[key] - rest) <= 0.02);
  if (glyph) return `${whole || ""}${glyph}`;
  return String(Number(value.toPrecision(2)));
};

/**
 * Multiplies the amount an ingredient line starts with ("1 1/2 cups flour").
 * Lines without a clear leading amount are returned untouched.
 */
export const scaleIngredient = (line: string, factor: number) => {
  if (factor === 1) return line;
  const text = line.trim();
  const match = text.match(LEADING_AMOUNT);
  if (!match) return line;

  const [matched, first, separator, second] = match;
  const rest = text.slice(matched.length);
  // "5-spice", "2% milk", "1,000 g": the number is not a simple amount
  if (/^(?:[-–%,./\d]|\s*%)/.test(rest)) return line;

  const amounts = [first, second].filter(Boolean).map(parseAmount);
  if (amounts.some((amount) => !Number.isFinite(amount) || amount <= 0)) return line;

  const [from, to] = amounts.map((amount) => formatAmount(amount * factor));
  return `${from}${to ? separator + to : ""}${rest}`;
};
