// The math for a new build's first two Texas tax years and its escrow catch-up. Pure: no network, no DOM, so the page
// and the tests share it.
//
// Each year's tax = the sum over the taxing units of value × adopted rate / 100, each rounded half up to the cent
// (rates are per $100 of value), with no exemptions. The first year is at the recorded value (often the lot alone on
// January 1), the second at the finished value, both at this year's adopted rates (next year's are not set). A unit
// with no adopted rate yet is left out and named; a PID's assessment is not a tax and is not passed here.
//
// The escrow, under the federal escrow rule, 12 CFR 1024.17, in whole cents:
//   p1       = the lender's monthly figure, else round(T1 / 12): "the preceding year's charge" ((c)(7)); when closing is
//              on or after October of the year after the recorded tax year the second bill is known, so round(T2 / 12)
//   cushion  = 2 × the monthly payment, the most the rule allows ((c)(1)(ii))
//   p2       = round(T2 / 12), with a new cushion of 2 × p2
//   review   = the first yearly review ((c)(3): at the end of each 12 months from the first payment, two months after
//              closing) ending in or after October of the year after the tax year, when the second bill is known; if
//              it falls before January, k = the payments at p2 still due before the January payment (1–3), else the
//              analysis is at that payment and k = 0
//   on hand  = (14 − k) × p1 at the review (the cushion and the payments since the first bill)
//   shortage = max(0, T2 + (2 − k) × p2 − on hand) ((b): the target "taking into account the remaining scheduled
//              periodic payments"); the part past the balance, T2 − on hand − k × p2, is a deficiency
//   spread   = round(shortage / 12) a month for 12 months from the month after the review ((f)(3)(ii))
//   catch-up year's monthly = p2 + spread, split into catching up on the bill, round((T2 − (12 − k) × p1 − k × p2) / 12)
//   (at least 0, at most the spread), and refilling the cushion (the rest)
//   surplus  = max(0, on hand − T2 − (2 − k) × p2): $50 or more is refunded within 30 days ((f)(2))
//
// This file is self-contained on purpose: copy the folder and it runs.

const RATE_PLACES = 10;

/** A non-negative decimal string as a BigInt scaled by 10^places, or null if it is not one. */
function scaled(s, places) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(s).trim());
  if (!m) return null;
  const frac = (m[2] ?? "").padEnd(places, "0");
  if (frac.length > places) return null; // more precision than we keep: refuse rather than round silently
  return BigInt(m[1] + frac);
}

/** Whole cents (a Number) as "1234.56". */
const money = (c) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;

/** A non-negative number of cents over 12, half up. */
const twelfth = (c) => Math.round(Math.max(0, c) / 12);

/**
 * The tax for `value` dollars over `units` ({ name, adopted }, adopted a rate string or null).
 * Returns { total (cents), units (each unit's tax as "1234.56", or null when left out), left_out }, or null.
 */
function tax(value, units) {
  const v = scaled(typeof value === "number" ? value.toFixed(2) : value, 2);
  if (v === null) return null;
  const d = 100n * 10n ** BigInt(RATE_PLACES);
  let total = 0;
  const left_out = [];
  const each = units.map((u) => {
    const r = u.adopted === null ? null : scaled(u.adopted, RATE_PLACES);
    if (r === null) {
      left_out.push(u.name);
      return null;
    }
    const c = Number((v * r * 2n + d) / (2n * d)); // half up to the cent
    total += c;
    return money(c);
  });
  return { total, units: each, left_out };
}

/** The month `add` months after "YYYY-MM". */
const month = (ym, add) => {
  const i = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + add;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
};

/**
 * Both years and the escrow for { recorded_value, tax_year, finished_value, closing_month ("YYYY-MM"),
 * lender_monthly (or null) } over `units`. Returns the figures as "1234.56" strings, or null if an input is not one.
 */
export function escrow(input, units) {
  const t1 = tax(input.recorded_value, units);
  const t2 = tax(input.finished_value, units);
  const raw = input.lender_monthly === null ? "" : String(input.lender_monthly).trim();
  const lender = raw === "" ? null : Number(raw);
  if (
    !t1 ||
    !t2 ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.closing_month) ||
    !Number.isInteger(input.tax_year) ||
    (lender !== null && !(Number.isFinite(lender) && lender >= 0))
  )
    return null;
  const y = input.tax_year;
  const T1 = t1.total;
  const T2 = t2.total;
  const known = input.closing_month >= `${y + 1}-10`; // the second bill is set by then
  const p1 = lender !== null ? Math.round(lender * 100) : twelfth(known ? T2 : T1);
  // Months as year × 12 + (month − 1): the first payment, January Y+2, and the first yearly review ending in or after
  // October Y+1.
  const first = Number(input.closing_month.slice(0, 4)) * 12 + Number(input.closing_month.slice(5, 7)) + 1;
  const jan = (y + 2) * 12;
  const review = first + 11 + 12 * Math.max(0, Math.ceil(((y + 1) * 12 + 9 - first - 11) / 12));
  const k = review < jan ? jan - review : 0;
  const onHand = (14 - k) * p1;
  const p2 = twelfth(T2);
  const need = T2 + (2 - k) * p2 - onHand;
  const shortage = Math.max(0, need);
  const spread = twelfth(shortage);
  const catchUp = Math.min(spread, twelfth(T2 - (12 - k) * p1 - k * p2));
  const from = k > 0 ? review + 1 : jan + 1;
  const z = "0.00";
  return {
    first_year_tax: money(T1),
    second_year_tax: money(T2),
    left_out: t1.left_out,
    first_year_units: t1.units,
    second_year_units: t2.units,
    escrow_basis: lender !== null ? "lender" : known ? "second_year_tax" : "first_year_tax",
    monthly_before: money(p1),
    cushion_before: money(2 * p1),
    on_hand_at_review: money(onHand),
    payments_before_bill: k,
    monthly_after: money(p2),
    cushion_after: money(2 * p2),
    shortage: money(shortage),
    deficiency: money(Math.max(0, T2 - onHand - k * p2)),
    surplus: money(Math.max(0, -need)),
    shortage_monthly: money(spread),
    // The three columns: [the year ahead, catching up on the second bill, refilling the cushion].
    columns: {
      Before: [money(p1), z, z],
      "Catch-up year": [money(p2), money(catchUp), money(spread - catchUp)],
      After: [money(p2), z, z],
    },
    catch_up_monthly: money(p2 + spread),
    dates: {
      first_payment: month(input.closing_month, 2), // the first of the second month after closing
      first_bill_due: `${y + 1}-01-31`, // Tax Code 31.02: delinquent February 1
      second_bill_due: `${y + 2}-01-31`,
      review: month("0000-01", from - 1),
      catch_up_from: month("0000-01", from),
      catch_up_to: month("0000-01", from + 11),
      after_from: month("0000-01", from + 12),
    },
  };
}
