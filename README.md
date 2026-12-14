<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/header-dark.svg">
    <img src=".github/header.svg" width="880" alt="Texas Tax API demos: tax rates for any Texas address, special districts included">
  </picture>
</p>

<p align="center">
  <a href="https://texastaxapi.com"><b>texastaxapi.com</b></a> ·
  <a href="https://texastaxapi.com/demos">Live demos</a> ·
  <a href="https://texastaxapi.com/docs">Docs</a> ·
  <a href="https://texastaxapi.com/account/login">Get a free key</a>
</p>

# texastaxapi-demos

Small, runnable examples of using the [Texas Tax API](https://texastaxapi.com) — the tax rates for a Texas address,
including the special districts (MUDs, PIDs, ESDs) other tax sources miss — from AI agents and ordinary code.

## MCP server

**TexasTaxAPI.com** is the first and only self-serve developer API for Texas district-level tax data, with over 98%
state coverage. Its remote MCP server gives an AI assistant the same lookups as the API: the taxing units at a Texas
address, MUDs, PIDs and ESDs included, each with its rate per $100, tax year and source.

- **Endpoint:** `https://api.texastaxapi.com/mcp` (Streamable HTTP)
- **OpenAPI:** <https://api.texastaxapi.com/v1/openapi.json>
- **Tools** (read-only, each named for its OpenAPI `operationId`): `lookup_address`, `search_owner`, `get_county`
- **Site:** <https://texastaxapi.com/?utm_source=github&utm_medium=directory&utm_campaign=directory-listings>

### Sign-in

Every message needs a credential, sent as `Authorization: Bearer`. There are two ways to give one:

- **OAuth.** Add the endpoint by URL. Without a credential it answers `401` with
  `WWW-Authenticate: Bearer resource_metadata="https://api.texastaxapi.com/.well-known/oauth-protected-resource/mcp"`,
  and your client signs you in from that metadata.
- **API key.** Send `Authorization: Bearer <YOUR_API_KEY>`. Keys start with `tta_`. Get one free at
  <https://texastaxapi.com/account/login>.

### Claude

Claude on the web, Desktop and mobile ([full steps](https://texastaxapi.com/docs/agents/claude)):

1. Open [claude.ai/customize/connectors](https://claude.ai/customize/connectors). In the Desktop app, choose
   **Customize**, then **Connectors**.
2. Choose **Add**, then **Add custom connector**.
3. Name it `texastaxapi.com` and paste `https://api.texastaxapi.com/mcp`. Choose **Continue**.
4. Leave the sign-in options marked **Detected** as they are, and choose **Add**.
5. Choose **Connect**, enter your email, and click the link we send (or type its 8-character code). Then choose
   **Approve**.

### ChatGPT

ChatGPT on the web, on a Business, Enterprise or Edu plan whose admin has turned on **Create plugins with MCPs**
([full steps](https://texastaxapi.com/docs/agents/chatgpt)):

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins) and choose **+**, then **Add custom MCP server**.
2. Name it `texastaxapi.com`, and under **Connection** paste `https://api.texastaxapi.com/mcp`.
3. For authentication, choose **OAuth**.
4. Accept the warning, then choose **Create as a plugin**.
5. The first time ChatGPT uses it, sign in with your email and choose **Approve**.

### Cursor

Put this in `.cursor/mcp.json` in your project, or `~/.cursor/mcp.json` for every project, with your key in the
`TTA_API_KEY` environment variable ([full steps](https://texastaxapi.com/docs/agents/developers)):

```json
{
  "mcpServers": {
    "texastaxapi": {
      "url": "https://api.texastaxapi.com/mcp",
      "headers": { "Authorization": "Bearer ${env:TTA_API_KEY}" }
    }
  }
}
```

### Example tool call

A `tools/call` of `lookup_address`:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "lookup_address",
    "arguments": { "address": "13252 George Bush St, Manor, TX 78653" }
  }
}
```

The result carries the `GET /v1/lookup` body twice: as text in `content`, and as `structuredContent`. Below,
`structuredContent` is abridged: one of the address's six units is shown with some of its fields, most `parcel`
fields are left out, and so are `collectors`, `reconcile`, `appraisal_district` and `keyless`. The
values come from the OpenAPI document's `resolved` example for `/v1/lookup` (read Dec 14, 2026). That example was
served without a key, so its owner fields are withheld; a keyed MCP call fills them.

```json
{
  "content": [{ "type": "text", "text": "<the same body, as JSON text>" }],
  "structuredContent": {
    "address": {
      "input": "13252 George Bush St, Manor, TX 78653",
      "normalized": "13252 GEORGE BUSH ST, MANOR, TX 78653",
      "unit": null
    },
    "county": { "fips": "48453", "name": "Travis", "state": "detail" },
    "parcel": {
      "id": "725831",
      "situs": "13252 GEORGE BUSH ST, TX 78653",
      "value": { "kind": "market", "amount": "23668391", "tax_year": 2026 }
    },
    "units": [
      {
        "name": "COTTONWD CREEK MUD NO 1",
        "type": "mud",
        "levy": "tax",
        "rates": { "proposed": "0.806500", "adopted": "0.806500" },
        "prior_year": { "rate": "0.773500", "tax": null },
        "tax_year": 2026,
        "source": {
          "type": "county-tax-office",
          "name": "Travis County Tax Assessor-Collector",
          "url": "https://tax-office.traviscountytx.gov/"
        },
        "fetched_at": "2026-11-17T20:56:19.643Z",
        "stale": false
      }
    ],
    "total_rate": { "adopted": "1.529216", "summed": 5, "left_out": 1 }
  },
  "isError": false,
  "_meta": { "request_id": "<the route's X-Request-Id>" }
}
```

A missing value is `null`, which means unknown, not zero. An estimated tax is not the bill and not a tax certificate.

### Registries

`server.json` at this repository's root describes the remote server for the
[official MCP Registry](https://registry.modelcontextprotocol.io).

<!-- server.json namespace: a choice for the maintainer. "io.github.InternetComputerOG/texastaxapi" publishes after
`mcp-publisher login github`; the alternative, "com.texastaxapi/mcp", needs `mcp-publisher login dns` (a TXT record on
texastaxapi.com) or `login http` (https://texastaxapi.com/.well-known/mcp-registry-auth). The example above is the
OpenAPI document's `resolved` example for /v1/lookup, read 2026-12-14. -->

## The demos

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="property-tax-estimate/"><picture><source media="(prefers-color-scheme: dark)" srcset="property-tax-estimate/card-dark.svg"><img src="property-tax-estimate/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="property-tax-estimate/">Property tax calculator by address</a></b><br>
      Each taxing unit's adopted rate and tax for a Texas address, and the total.<br>
      <a href="https://texastaxapi.com/demos/property-tax-estimate">Try it live →</a>
    </td>
    <td width="33%" valign="top">
      <a href="special-district-check/"><picture><source media="(prefers-color-scheme: dark)" srcset="special-district-check/card-dark.svg"><img src="special-district-check/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="special-district-check/">MUD, PID and ESD check for an address</a></b><br>
      Whether a Texas address sits in a MUD, PID or ESD, what each levies, and the purchaser notice it carries.<br>
      <a href="https://texastaxapi.com/demos/special-district-check">Try it live →</a>
    </td>
    <td width="33%" valign="top">
      <a href="homestead-savings/"><picture><source media="(prefers-color-scheme: dark)" srcset="homestead-savings/card-dark.svg"><img src="homestead-savings/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="homestead-savings/">Homestead exemption savings by address</a></b><br>
      What the school homestead exemption saves at a Texas address, with the 65+ amount.<br>
      <a href="https://texastaxapi.com/demos/homestead-savings">Try it live →</a>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="tax-proration/"><picture><source media="(prefers-color-scheme: dark)" srcset="tax-proration/card-dark.svg"><img src="tax-proration/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="tax-proration/">Property tax proration at closing</a></b><br>
      The year's property tax at a Texas address split between seller and buyer at closing, and who credits whom.<br>
      <a href="https://texastaxapi.com/demos/tax-proration">Try it live →</a>
    </td>
    <td width="33%" valign="top">
      <a href="mortgage-escrow/"><picture><source media="(prefers-color-scheme: dark)" srcset="mortgage-escrow/card-dark.svg"><img src="mortgage-escrow/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="mortgage-escrow/">Mortgage payment with the address's real tax</a></b><br>
      The monthly mortgage payment on a Texas address with its own property tax in escrow, insurance and HOA.<br>
      <a href="https://texastaxapi.com/demos/mortgage-escrow">Try it live →</a>
    </td>
    <td width="33%" valign="top">
      <a href="dscr/"><picture><source media="(prefers-color-scheme: dark)" srcset="dscr/card-dark.svg"><img src="dscr/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="dscr/">DSCR calculator with the address's real tax</a></b><br>
      The debt service coverage ratio of a Texas rental, rent over the full payment with the address's own tax.<br>
      <a href="https://texastaxapi.com/demos/dscr">Try it live →</a>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="new-construction-tax-escrow/"><picture><source media="(prefers-color-scheme: dark)" srcset="new-construction-tax-escrow/card-dark.svg"><img src="new-construction-tax-escrow/card.svg" width="200" height="150" alt=""></picture></a><br>
      <b><a href="new-construction-tax-escrow/">New construction property tax and escrow calculator</a></b><br>
      A Texas new build's first and second year's tax, unit by unit, and the escrow shortage and catch-up payment.<br>
      <a href="https://texastaxapi.com/demos/new-construction-tax-escrow">Try it live →</a>
    </td>
    <td width="33%" valign="top"></td>
    <td width="33%" valign="top"></td>
  </tr>
</table>

New demos start from [TEMPLATE.md](TEMPLATE.md).

## The API

The Texas Tax API takes a Texas address and returns the tax data for it: the county, city, school and special-district
rates, each value with its source. Each demo here calls `/v1/lookup` and does something useful with the result.

## Get a free key

Give a demo's "Build your own" prompt to an agent that can send HTTP requests: it signs you up by
<https://texastaxapi.com/auth.md>, asks you for the code mailed to you, and writes the key into `.env`. Or sign up
yourself at <https://texastaxapi.com/account/login>; the account page shows your key.

## Run a demo

Needs Node 22 or later. There is nothing to install: no demo has a dependency.

1. Copy `.env.example` to `.env` and put your key in `TEXASTAXAPI_KEY`. `TEXASTAXAPI_API_URL` already points at
   `https://api.texastaxapi.com`.
2. Start a demo by its folder name: `npm run <slug>`, then open the address it prints.
3. Run every demo's tests with `npm test`.

> [!NOTE]
> The key stays on the demo's small server; the page never sees it.

Each folder is self-contained: copy one into your own project and it runs.

## License

MIT, see [LICENSE](LICENSE).
