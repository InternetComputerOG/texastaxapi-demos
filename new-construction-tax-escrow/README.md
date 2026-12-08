# New construction property tax and escrow calculator

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="card-dark.svg">
  <img src="card.svg" width="200" height="150" align="right" alt="">
</picture>

<p><a href="https://texastaxapi.com/demos/new-construction-tax-escrow"><b>Try it live</b></a> · <a href="#build-your-own">Build your own</a> · <a href="../">All demos</a></p>

## Who it is for

Buyers of a new build in Texas, and the loan officers and title officers beside them: the first tax bill often taxes
only the lot, so escrow set from it runs short when the finished house is billed. This shows both years' tax, unit by
unit, and the monthly tax escrow before, during and after the catch-up year.

## The formula and its sources

- **Each year's tax** = the sum over the taxing units of the value × adopted rate ÷ 100, each rounded half up to the
  cent ([Tax Code § 26.09](https://statutes.capitol.texas.gov/Docs/TX/htm/TX.26.htm#26.09)): the first year at the
  recorded value (`parcel.value`, the appraisal district's January 1 value, often the lot alone; the user may replace
  it), the second at the price or expected finished value, both at this year's adopted rates (next year's are not set)
  and with no exemption. A unit with no adopted rate yet is named and left out of both totals, so they are low. A
  PID's assessment is not a tax and is left out.
- **The escrow** follows the federal escrow rule,
  [12 CFR 1024.17](https://www.ecfr.gov/current/title-12/chapter-X/part-1024/subpart-B/section-1024.17):
  1. Monthly at closing = the lender's figure, else the first year's tax ÷ 12, "the preceding year's charge"
     (§1024.17(c)(7)). Closing on or after October of the year after the recorded tax year, the second bill is known
     and the servicer "shall use that amount": the second year's tax ÷ 12.
  2. Cushion = two months' payments, the most the rule allows (§1024.17(c)(1)(ii)).
  3. The servicer reviews the account at the end of each 12 months from the first payment, two months after closing
     (§1024.17(c)(3)). The review that sets the catch-up is the first one ending in or after October, when the second
     bill goes out. If it falls before January, the 1 to 3 payments still due before the bill is paid (January 31;
     delinquent February 1 under
     [Tax Code § 31.02](https://statutes.capitol.texas.gov/Docs/TX/htm/TX.31.htm#31.02)) count toward it; otherwise
     it is taken when the bill is paid. On hand: the cushion plus the payments since the first bill.
  4. New monthly = the second year's tax ÷ 12, with a new two-month cushion. Shortage = the second bill + the new
     cushion − the new payments still due before it − what is on hand: the target balance takes "into account the
     remaining scheduled periodic payments" (§1024.17(b)). The part past the balance is a deficiency if the servicer
     pays first.
  5. The shortage is spread over 12 months (§1024.17(f)(3)(ii)): the catch-up year's monthly = the new monthly +
     shortage ÷ 12, from the month after the review, split into catching up on the bill (what the payments leave of
     it, ÷ 12) and refilling the cushion (the rest). A surplus of $50 or more is refunded within 30 days
     (§1024.17(f)(2)).
- Every figure is rounded half up to the cent. The simplifications: taxes are the only escrow item, paid once a year,
  with a full cushion, the account at its cushion after the first bill, no review between the yearly ones (an extra one
  earlier makes the shortage smaller), and a review after January taken when the bill is paid.
  The [CFPB's mortgage servicing FAQs](https://www.consumerfinance.gov/compliance/compliance-resources/mortgage-resources/mortserv/mortgage-servicing-faqs/)
  cover shortages, deficiencies and surpluses.

The math is in `calc.js`; `examples.json` holds worked examples that `calc.test.js` checks.

## Run it

```sh
cp .env.example .env                  # from the repo root; then put your key in TEXASTAXAPI_KEY
npm run new-construction-tax-escrow   # from the repo root; open the address it prints
npm test                              # from the repo root; runs every demo's tests
```

Copying the folder into your own project? Run `node --env-file=.env server.js` beside your `.env`.

## Build your own

Paste this prompt into an agent, or open it in one from [its page](https://texastaxapi.com/demos/new-construction-tax-escrow).
The agent reads this README and the docs, builds your own copy in the form that fits where it runs (an artifact in a
chat app with the texastaxapi.com connector, else what you choose), and walks you through the steps only you can do.

```text
Set up my own copy of the texastaxapi.com demo "New construction property tax and escrow calculator" (https://texastaxapi.com/demos/new-construction-tax-escrow), and walk me through the steps only I can do.

For the details, read these before you build anything:
- https://raw.githubusercontent.com/InternetComputerOG/texastaxapi-demos/main/new-construction-tax-escrow/README.md: the formula, its sources, the fields it reads and the one API call. The demo's code is in that folder; you may start from it.
- https://texastaxapi.com/llms.txt: the API docs for agents, and the Markdown pages it links.

Build what the README describes and nothing more, in the form that fits where you run:
- In a chat app with the texastaxapi.com connector: look up 13252 George Bush St, Manor, TX 78653 with its tool and build an artifact seeded with that result.
- In a chat app without it: tell me how to connect it (https://texastaxapi.com/docs/agents), or build from figures I give you.
- Anywhere else: ask me how I want it built, suggesting the README's small Node server with no dependencies (run with node --env-file=.env).

The key only ever lives on a server, in a .env file with TEXASTAXAPI_KEY and TEXASTAXAPI_API_URL (default https://api.texastaxapi.com), never in browser code or an artifact. If .env exists, keep its values; if not, create it with an empty TEXASTAXAPI_KEY and that default URL.

For a server build, walk me through, one short step at a time:
1. If TEXASTAXAPI_KEY is empty: get my free key by https://texastaxapi.com/auth.md (ask my email; read the code from my mail if you can, else ask me) and write it into .env, never into this chat. If you cannot send that request, walk me through https://texastaxapi.com/account/login instead.
2. Give me the exact command that starts the server.
3. Open the address it prints and look up 13252 George Bush St, Manor, TX 78653.

If you cannot create files or run commands here, give me the files and these steps to do on my computer instead.
```

## The calls it makes

One call per address, from `server.js`:

- `GET {TEXASTAXAPI_API_URL}/v1/lookup?address=<the address>`, header `Authorization: Bearer <TEXASTAXAPI_KEY>`.
- Fields read: `units[].name`, `levy`, `rates.adopted`, `tax_year`; `parcel.value` (`kind`, `amount`, `tax_year`);
  `county.name`; `address.normalized`; the `X-Request-Id` header.
- An error answer is `{ "error": { "code", "message" } }`; the page shows its message.
- A new street may not resolve by the builder's address: try the city and ZIP on the county's tax record, or a
  finished neighbor's address.

## Attribution

```html
<p><small>District tax data by <a href="https://texastaxapi.com/">TexasTaxAPI.com</a></small></p>
```

texastaxapi.com's terms ask for this line on public pages that show its results: https://texastaxapi.com/terms
