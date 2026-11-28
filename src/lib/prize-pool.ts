/**
 * A prize pool is a whole-unit amount in one currency. Keeping it numeric (not free text) lets
 * the platform promise participants that a published prize pool never goes down.
 */
export const PRIZE_CURRENCIES = [
  { value: "INR", label: "₹ INR", locale: "en-IN" },
  { value: "USD", label: "$ USD", locale: "en-US" },
  { value: "EUR", label: "€ EUR", locale: "de-DE" },
  { value: "GBP", label: "£ GBP", locale: "en-GB" },
] as const;

export type PrizeCurrency = (typeof PRIZE_CURRENCIES)[number]["value"];
export const PRIZE_CURRENCY_VALUES = PRIZE_CURRENCIES.map((c) => c.value) as [
  PrizeCurrency,
  ...PrizeCurrency[],
];
/** ₹1,000 crore; anything above is a typo. */
export const PRIZE_POOL_MAX = 10_000_000_000;

export function isPrizeCurrency(v: unknown): v is PrizeCurrency {
  return PRIZE_CURRENCY_VALUES.includes(v as PrizeCurrency);
}

/** "₹2,00,000", "$5,000". Zero means no cash prize, so nothing is shown. */
export function formatPrizePool(amount: number, currency: PrizeCurrency): string | null {
  if (!amount) return null;
  const { locale } = PRIZE_CURRENCIES.find((c) => c.value === currency)!;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Why a prize pool change isn't allowed, or null. Before an event is ever published it can be
 * anything; after, it can stay or go up, in the same currency, and can't be removed.
 */
export function prizePoolChangeProblem(
  current: { amount: number | null; currency: string | null; everPublished: boolean },
  next: { amount: number; currency: PrizeCurrency } | null,
): string | null {
  if (!current.everPublished || current.amount === null) return null;
  if (!next) return "A published prize pool can't be removed.";
  if (next.currency !== current.currency) return "A published prize pool can't change currency.";
  if (next.amount < current.amount) return "A published prize pool can only go up, not down.";
  return null;
}

/**
 * What a prize is. Rank prizes ("cash" kind in a plan) split the prize pool; custom prizes can
 * be anything, including cash outside the pool (e.g. a sponsor's track prize).
 */
export const PRIZE_ICONS = ["cash", "credits", "certificate", "swag", "job", "other"] as const;
export type PrizeIcon = (typeof PRIZE_ICONS)[number];
export const CUSTOM_PRIZE_TYPES = [
  { value: "cash", label: "Cash" },
  { value: "swag", label: "Swag / goodies" },
  { value: "credits", label: "Credits" },
  { value: "job", label: "Job / internship" },
  { value: "certificate", label: "Certificate" },
  { value: "other", label: "Other" },
] as const satisfies readonly { value: PrizeIcon; label: string }[];
export type CustomPrizeType = (typeof CUSTOM_PRIZE_TYPES)[number]["value"];
export const CUSTOM_PRIZE_VALUES = CUSTOM_PRIZE_TYPES.map((t) => t.value) as [
  CustomPrizeType,
  ...CustomPrizeType[],
];
export const MAX_PRIZES = 20;

/** A prize planned while creating an event, in the order it is shown. */
export type PlannedPrize =
  | { kind: "cash"; title: string; amount: number }
  | { kind: "custom"; title: string; value: string; icon: CustomPrizeType };

/** "1st place", "2nd place", "11th place". */
export function rankTitle(rank: number) {
  const tens = rank % 100;
  const suffix =
    tens >= 11 && tens <= 13 ? "th" : (({ 1: "st", 2: "nd", 3: "rd" } as const)[rank % 10] ?? "th");
  return `${rank}${suffix} place`;
}

/**
 * Why a prize plan doesn't work with the pool, or null. The pool can be shown as a total only
 * (no rank prizes) or split by rank, when the ranks must add up to exactly the pool. With no
 * cash pool there must be at least one custom prize.
 */
export function prizePlanProblem(total: number, prizes: readonly PlannedPrize[]): string | null {
  if (prizes.length > MAX_PRIZES) return `Keep it to ${MAX_PRIZES} prizes or fewer.`;
  for (const p of prizes) {
    if (p.title.trim().length < 2) return "Give every prize a name.";
    if (p.kind === "cash" && !(Number.isSafeInteger(p.amount) && p.amount > 0))
      return "Give every cash prize an amount above 0.";
    if (p.kind === "custom" && !p.value.trim()) return "Say what each custom prize is.";
  }
  const cash = prizes.filter((p) => p.kind === "cash");
  if (!total) {
    if (cash.length) return "Cash prizes need a prize pool above 0.";
    if (!prizes.length) return "Add at least one prize, or set a cash prize pool.";
    return null;
  }
  if (!cash.length) return null;
  const sum = cash.reduce((n, p) => n + (p.kind === "cash" ? p.amount : 0), 0);
  if (sum !== total) return "The rank prizes must add up to the prize pool.";
  return null;
}
