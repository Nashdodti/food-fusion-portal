import { useId } from "react";
import { cn } from "@/lib/utils";

export type Dish = "pasta" | "curry" | "salad" | "cake" | "rice";

const DISHES: Dish[] = ["pasta", "curry", "salad", "cake", "rice"];

const FIELD: Record<Dish, string> = {
  pasta: "#D6361A",
  curry: "#2F7049",
  salad: "#FFC9B8",
  cake: "#FFD55C",
  rice: "#F08A3C",
};

const KEYWORDS: [Dish, RegExp][] = [
  ["cake", /cake|dessert|sweet|cookie|brownie|pie\b|tart|muffin|pudding|ice cream|chocolate|bak(e|ing)/i],
  ["salad", /salad|slaw|bowl|vegan|avocado|cucumber|raita/i],
  ["pasta", /pasta|spaghetti|noodle|ramen|penne|lasagn|macaroni|linguine|italian/i],
  ["rice", /rice|biryani|pulao|pilaf|risotto|paella|poha|khichdi/i],
  ["curry", /curry|masala|dal\b|daal|soup|stew|chil+i|paneer|sambar|korma|gravy/i],
];

/** Picks a drawing that suits the recipe; the same recipe always gets the same one. */
export const dishFor = (title: string, category?: string | null): Dish => {
  for (const text of [title, category ?? ""]) {
    const hit = KEYWORDS.find(([, pattern]) => pattern.test(text));
    if (hit) return hit[0];
  }
  const sum = [...title].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return DISHES[sum % DISHES.length];
};

// Evenly scattered points (sunflower pattern), so nothing looks random or clumped
const scatter = (count: number, radius: number, offset = 0) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i + offset) * 2.39996;
    const distance = radius * Math.sqrt((i + 0.6) / count);
    return {
      x: 200 + Math.cos(angle) * distance,
      y: 200 + Math.sin(angle) * distance,
      turn: (angle * 180) / Math.PI,
    };
  });

const Leaf = ({ x, y, turn, size = 1, fill = "#3C8A55" }: { x: number; y: number; turn: number; size?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    <path d="M-26 0C-14-18 12-18 28 0C12 18-14 18-26 0Z" fill={fill} />
    <path d="M-26 0C-14-18 12-18 28 0Z" fill="#fff" opacity=".16" />
    <path d="M-20 0H20" stroke="#1F5535" strokeWidth="2" opacity=".55" />
  </g>
);

const Tomato = ({ x, y, r = 19 }: { x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x + 3} cy={y + 5} r={r} fill="#000" opacity=".14" />
    <circle cx={x} cy={y} r={r} fill="#E2402A" />
    <circle cx={x} cy={y} r={r * 0.72} fill="#F4785C" />
    {[0, 120, 240].map((turn) => (
      <ellipse key={turn} cx={x} cy={y - r * 0.36} rx={r * 0.2} ry={r * 0.26} fill="#FFD9A0" transform={`rotate(${turn} ${x} ${y})`} />
    ))}
  </g>
);

const Pasta = () => (
  <>
    <circle cx="200" cy="200" r="98" fill="#E9B23F" />
    {scatter(20, 74).map(({ x, y, turn }, i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" strokeLinecap="round">
        <path d="M-32 10A34 30 0 0 1 32 10" stroke="#C98A24" strokeWidth="9" />
        <path d="M-32 8A34 30 0 0 1 32 8" stroke={i % 2 ? "#FBD775" : "#F6C957"} strokeWidth="6.5" />
        <path d="M-22 14A24 20 0 0 1 24 14" stroke="#FFE59B" strokeWidth="5" />
      </g>
    ))}
    <path d="M150 178C160 144 236 138 252 176C268 214 232 244 196 240C160 236 142 210 150 178Z" fill="#C92E16" />
    <path d="M162 178C174 154 226 152 238 178C220 166 184 166 162 178Z" fill="#F0644A" />
    <Tomato x={172} y={212} />
    <Tomato x={236} y={198} r={16} />
    <Leaf x={196} y={184} turn={-28} />
    <Leaf x={216} y={198} turn={48} size={0.85} fill="#4FA068" />
  </>
);

const Curry = () => (
  <>
    <circle cx="200" cy="200" r="104" fill="#B9540F" />
    <circle cx="200" cy="203" r="99" fill="#EE8A24" />
    <path d="M118 176C150 130 226 122 268 160C230 146 160 148 118 176Z" fill="#F9AE4C" />
    {scatter(8, 66, 2).map(({ x, y, turn }, i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <rect x="-15" y="-10" width="32" height="27" rx="7" fill="#A94A0C" opacity=".55" />
        <rect x="-16" y="-14" width="32" height="27" rx="7" fill="#FFF0CF" />
        <rect x="-16" y="-14" width="32" height="10" rx="5" fill="#fff" />
      </g>
    ))}
    <path d="M136 214C150 262 236 272 260 220C268 196 238 176 214 190C192 204 206 230 226 220" fill="none" stroke="#FFF6E0" strokeWidth="7" strokeLinecap="round" />
    {scatter(6, 74, 7).map(({ x, y, turn }, i) => (
      <Leaf key={i} x={x} y={y} turn={turn} size={0.5} />
    ))}
  </>
);

const Salad = () => (
  <>
    <circle cx="200" cy="200" r="102" fill="#2E7446" />
    {scatter(17, 82).map(({ x, y, turn }, i) => (
      <Leaf key={i} x={x} y={y} turn={turn} size={1.45} fill={["#5DAE5B", "#3F8F50", "#8CC76A"][i % 3]} />
    ))}
    {scatter(6, 70, 3).map(({ x, y }, i) =>
      i % 2 ? (
        <Tomato key={i} x={x} y={y} r={21} />
      ) : (
        <g key={i}>
          <circle cx={x + 3} cy={y + 5} r="22" fill="#000" opacity=".14" />
          <circle cx={x} cy={y} r="22" fill="#3E8C4C" />
          <circle cx={x} cy={y} r="18.5" fill="#DDF0B8" />
          {[0, 60, 120, 180, 240, 300].map((turn) => (
            <ellipse key={turn} cx={x} cy={y - 9} rx="2.2" ry="4.5" fill="#A9CF7C" transform={`rotate(${turn} ${x} ${y})`} />
          ))}
        </g>
      ),
    )}
    {scatter(7, 78, 11).map(({ x, y, turn }, i) => (
      <rect key={i} x={x - 7} y={y - 7} width="15" height="15" rx="2.5" fill="#fff" transform={`rotate(${turn} ${x} ${y})`} />
    ))}
  </>
);

const Cake = () => (
  <>
    <circle cx="204" cy="208" r="92" fill="#000" opacity=".12" />
    <circle cx="200" cy="200" r="92" fill="#6B3420" />
    <circle cx="200" cy="198" r="82" fill="#8A4930" />
    <path d="M128 168C150 126 236 114 268 158C232 136 166 138 128 168Z" fill="#A9654A" />
    {Array.from({ length: 10 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 36} 200 200)`}>
        <circle cx="200" cy="134" r="18" fill="#F1DCD2" />
        <circle cx="200" cy="132" r="15" fill="#fff" />
        <circle cx="200" cy="131" r="9" fill={i % 2 ? "#D32F45" : "#3E3A78"} />
        <circle cx="197" cy="128" r="2.5" fill="#fff" opacity=".7" />
      </g>
    ))}
    {scatter(8, 32).map(({ x, y }, i) => (
      <g key={i}>
        <circle cx={x + 2} cy={y + 3} r="11" fill="#3D1A0E" opacity=".4" />
        <circle cx={x} cy={y} r="11" fill={i % 3 ? "#D32F45" : "#3E3A78"} />
        <circle cx={x - 3} cy={y - 4} r="3" fill="#fff" opacity=".65" />
      </g>
    ))}
    <Leaf x={204} y={186} turn={-40} size={0.6} />
  </>
);

const Rice = () => (
  <>
    <circle cx="200" cy="200" r="96" fill="#F0D489" />
    {scatter(190, 92).map(({ x, y, turn }, i) => (
      <ellipse key={i} cx={x} cy={y} rx="8.5" ry="3.2" fill={["#FFF8E3", "#FFE9AE", "#FFFDF5", "#F9C94F"][i % 4]} transform={`rotate(${turn * 1.7} ${x} ${y})`} />
    ))}
    {scatter(15, 80, 5).map(({ x, y }, i) => (
      <g key={i}>
        <circle cx={x} cy={y} r="7" fill="#4F9A4C" />
        <circle cx={x - 2} cy={y - 2} r="2.2" fill="#B5DD92" />
      </g>
    ))}
    {scatter(7, 62, 9).map(({ x, y, turn }, i) => (
      <rect key={i} x={x - 9} y={y - 5} width="19" height="11" rx="3" fill="#E9682A" transform={`rotate(${turn} ${x} ${y})`} />
    ))}
    <g transform="translate(262 246) rotate(-32)">
      <path d="M-32 0A32 32 0 0 0 32 0Z" fill="#F2B90F" />
      <path d="M-27 0A27 27 0 0 0 27 0Z" fill="#FFF0A6" />
      <path d="M0 0V25M0 0L18 18M0 0L-18 18" stroke="#F2B90F" strokeWidth="2.5" />
    </g>
    <Leaf x={176} y={168} turn={-20} size={0.8} />
    <Leaf x={196} y={180} turn={50} size={0.65} fill="#4FA068" />
  </>
);

const FOOD: Record<Dish, () => JSX.Element> = { pasta: Pasta, curry: Curry, salad: Salad, cake: Cake, rice: Rice };

/** A plate seen from above. Decorative, so it is hidden from screen readers. */
export const Plate = ({ dish, className }: { dish: Dish; className?: string }) => {
  const id = useId();
  const Food = FOOD[dish];
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#E3E8E2" />
        </linearGradient>
      </defs>
      <circle cx="210" cy="216" r="168" fill="#000" opacity=".16" />
      <circle cx="200" cy="200" r="168" fill={`url(#${id})`} />
      <circle cx="200" cy="200" r="158" fill="none" stroke="#2F7049" strokeWidth="3" opacity=".7" />
      <circle cx="200" cy="200" r="122" fill="#D3DAD2" />
      <circle cx="202" cy="203" r="119" fill="#F4F6F3" />
      <Food />
    </svg>
  );
};

/** Fills its box with a plate on a field of colour. Stands in for a missing photo. */
export const DishArt = ({ title, category, className }: { title: string; category?: string | null; className?: string }) => {
  const dish = dishFor(title, category);
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)} style={{ background: FIELD[dish] }}>
      <Plate dish={dish} className="absolute left-1/2 top-1/2 h-[128%] max-w-none -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
};
