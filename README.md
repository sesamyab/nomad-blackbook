# Nomad Blackbook — Sesamy reference implementation (Next.js)

A minimal, working Next.js publisher that integrates all three parts of the Sesamy stack:

| Piece | What it does | Where it lives in this repo |
|---|---|---|
| **`@sesamy/sesamy-js`** | Client-side auth + paywall + capsule unlock. Loaded from `scripts.sesamy.dev` / `scripts.sesamy.com` via a bootstrap loader. | `app/layout.tsx`, `next.config.ts` |
| **`@sesamy/capsule-server`** | Server-side DCA publisher — encrypts premium content into DCA v1 markup the client decrypts after unlock. Also exposes the publisher's signing-key JWKS so the issuer can verify resourceJWTs. | `src/lib/dca-publisher.ts`, `app/spot/[id]/page.tsx`, `app/.well-known/dca-publishers.json/route.ts`, `src/lib/publisher-key.ts` |
| **`@sesamy/capsule`** | Capsule client. Its `unlockDcaDelivery` unlocks DCA v1 pages on the server, without a DOM, for the `v1-edge` mode. | `src/lib/edge-unlock.ts` |
| **`<sesamy-login>` / `<sesamy-paywall>`** | Sesamy-hosted web components for login UI and paywall display. | `src/components/Navbar.tsx`, `app/spot/[id]/SpotDetailClient.tsx` |

The app is a directory of travel spots. Every spot has a free intro paragraph and a paywalled body — served encrypted via capsule, unlocked client-side once the reader authenticates and is entitled.

> **DCA v1 requires matching versions.** This app renders DCA v1 pages (`dca-data`). Unlocking them needs sesamy-js 1.146.0 or later, which reads `dca-data`, and a Sesamy issuer that answers DCA v1 unlock requests. With an older sesamy-js, readers only see the free intro.

---

## How the three pieces fit together

```
┌─────────────────────────────────────────────────────────────────────┐
│  Browser                                                            │
│                                                                     │
│  ┌──────────────┐   reads   ┌─────────────────────────────┐         │
│  │ <script id=  │ ◄─────────┤ sesamy-js core (from CDN)   │         │
│  │  "sesamy-js">│           │ + auth0-plugin              │         │
│  │  { config }  │           │ + capsule-plugin            │         │
│  └──────────────┘           │ + sesamy-components         │         │
│                             └─────────────────────────────┘         │
│                                       │                             │
│                                       │ login                       │
│                                       ▼                             │
│                             ┌─────────────────────┐                 │
│                             │ <sesamy-login>      │                 │
│                             └─────────────────────┘                 │
│                                       │                             │
│                 ┌─────────────────────┼─────────────────────┐       │
│                 │                     │                     │       │
│                 ▼                     ▼                     ▼       │
│          /auth/userinfo        /api/profile        /api/… unlock    │
│          /auth/callback        /api/entitlements   (BFF cookie)     │
│          (BFF cookie)          (BFF cookie)                         │
│                 │                     │                     │       │
└─────────────────┼─────────────────────┼─────────────────────┼───────┘
                  │                     │                     │
                  ▼                     ▼                     ▼
       ┌────────────────────────────────────────────────────────┐
       │  Next.js rewrites (next.config.ts)                     │
       │    /auth/*  →  api2.sesamy.dev/auth/*  (Token Handler) │
       │    /api/*   →  api2.sesamy.dev/*        (BFF proxy)    │
       └────────────────────────────────────────────────────────┘

  ┌─────────────────────────────────────────────────────────────────┐
  │  Next.js server (SSR, before the client loads anything)         │
  │                                                                 │
  │  app/spot/[id]/page.tsx                                         │
  │    createDcaPublisher({ origin, signingKey, issuers })           │
  │      .render({ resourceId, data, items })                       │
  │        → resourceJWT + encrypted ciphertext + sealed keys       │
  │      → embedded in HTML as <script type="application/json">     │
  │        with class="dca-data" and class="dca-sealed-content"     │
  └─────────────────────────────────────────────────────────────────┘
```

**Runtime flow:**

1. The browser loads the page. The bootstrap loader (inline in `<head>`) injects four scripts in order, `async=false`: `auth0-plugin` → `capsule-plugin` → `sesamy-components` → sesamy-js core.
2. Core reads `#sesamy-js` config, registers plugins, emits `Events.AUTH_INITIALIZED`. If the reader has a session cookie, it fetches `/auth/userinfo` (proxied to Sesamy's Token Handler).
3. Capsule plugin's `MutationObserver` finds the DCA data embedded in the page, identifies locked content elements (`data-dca-content-name="…"`), and tries to unlock them through the `/api` proxy. A v1 page carries no unlock URL; sesamy-js supplies it.
4. If the reader is entitled, the issuer returns the content keys; the plugin decrypts the ciphertext and writes plaintext HTML into the target element.
5. If not entitled, `<sesamy-paywall>` renders a checkout/subscribe UI based on its `settings-url`.

---

## The minimum publisher setup

Four files carry the entire integration. Everything else in this repo is the travel-directory UI.

### 1. `app/layout.tsx` — bootstrap + runtime config

```tsx
import { renderBootstrapScript } from "@sesamy/sesamy-js/bootstrap";

const SESAMY_CLIENT_ID = "nomad";

// Runtime config consumed by the sesamy-js core after it loads.
const SESAMY_CONFIG = {
    clientId: SESAMY_CLIENT_ID,
    vendorId: "acme",
    environment: "dev",
    auth: { useHttpCookies: true },  // BFF pattern — see note below
    api: { endpoint: "/api" },        // Same-origin proxy for API calls
    capsule: { enabled: true },
};

// Bootstrap script that loads the chain (plugins + components + core).
const bootstrapScript = renderBootstrapScript({
    clientId: SESAMY_CLIENT_ID,
    environment: "dev",   // "prod" in production
    version: "latest",    // or a pinned semver + per-entry overrides
});

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <script
                    type="application/json"
                    id="sesamy-js"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(SESAMY_CONFIG) }}
                />
                <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
```

**Two scripts, both inline in `<head>`:**
- `<script type="application/json" id="sesamy-js">` carries the runtime config. The sesamy-js core reads this on load.
- `<script>` runs the bootstrap. It reads `#sesamy-js` to decide which plugins to load (auth0-plugin unless `auth.useHttpCookies`, capsule-plugin iff `capsule.enabled`, components unless `skipComponents`), then injects the chain.

### 2. `next.config.ts` — proxy `/auth` and `/api` to Sesamy

```ts
const nextConfig: NextConfig = {
    async rewrites() {
        return [
            { source: "/auth/:path*", destination: "https://api2.sesamy.dev/auth/:path*" },
            { source: "/api/:path*",  destination: "https://api2.sesamy.dev/:path*" },
        ];
    },
};
```

Why: with `auth.useHttpCookies: true` the session cookie is set on your origin (HttpOnly, first-party). Sesamy's API lives on `api2.sesamy.*` — a different origin — so the cookie can't travel there directly. These rewrites make every Sesamy API call go to `yourdomain/api/*`, where the cookie *is* attached, and Next forwards it to Sesamy server-side. Same rule for `/auth/*` (login callback, userinfo).

If you ship to `scripts.sesamy.com` / `api2.sesamy.com` (production), swap both URLs.

### 3. `src/lib/dca-publisher.ts` — server-side encrypted rendering

This is the capsule-server side. `app/spot/[id]/page.tsx` splits each spot's body into a free intro + a locked tail and passes the tail to `renderLockedSpot()`, which returns DCA v1 markup the client decrypts once unlocked.

```ts
const publisher = await createDcaPublisher({
    origin: "https://nomad-blackbook.vercel.sesamy.dev", // full https origin, signed into every page
    signingKeyPem: process.env.PUBLISHER_SIGNING_KEY!,   // ES256 private key
    signingKid: kid,                                     // RFC 7638 thumbprint of the public key
    issuers: [{ issuerName: "sesamy", keyId, publicKeyPem }],
});

const { markup } = await publisher.render({
    resourceId: `spot-${spotId}`,
    data: {
        entitlementScopes: ["https://sesamy.dev/digital"], // passes that open the article
        resourceUrl: `${ORIGIN}/spot/${spotId}`,
    },
    items: [{ name: "bodytext", value: lockedContent }],
});
```

- **Issuer key.** capsule-server 1.0 takes one issuer key instead of a `jwksUri`. The module reads Sesamy's key from `https://api2.sesamy.dev/capsule/vendors/acme/.well-known/jwks.json` and switches when the key is rotated out.
- **No access groups.** Sesamy matches `accessGroups` against pass SKUs, and this app's SKU is a URL, which is not a valid DCA group name. Readers therefore get content keys per article instead of period keys they can reuse across articles.

### 4. `app/.well-known/dca-publishers.json/route.ts` — publisher JWKS

The issuer needs the publisher's ES256 public key to verify each `resourceJWT`. Rather than the issuer pinning a PEM out-of-band, we expose the public key as a JWKS document the issuer fetches and caches.

```ts
// app/.well-known/dca-publishers.json/route.ts
import { getPublisherKey } from "@/lib/publisher-key";

export async function GET() {
    const { publicJwk } = await getPublisherKey();
    return Response.json({ keys: [publicJwk] }, {
        headers: { "cache-control": "public, max-age=3600, s-maxage=3600" },
    });
}
```

The JWK and `kid` are derived from `PUBLISHER_SIGNING_KEY` at module scope — see [`src/lib/publisher-key.ts`](src/lib/publisher-key.ts). The `kid` is the **RFC 7638 JWK thumbprint** of the public key, so it auto-rotates with the key and there's no constant or env var to keep in sync between the publisher config and the JWKS.

The corresponding issuer config (in the api-proxy repo) points at this URL:

```ts
trustedPublisherKeys: {
    "nomad-blackbook.vercel.sesamy.dev": {
        jwksUri: "https://nomad-blackbook.vercel.sesamy.dev/.well-known/dca-publishers.json",
    },
}
```

### 5. `app/spot/[id]/SpotDetailClient.tsx` — the paywall & unlock targets

The client component does three things:

```tsx
<article publisher-content-id={spot.id} pass="https://sesamy.dev/digital" price="3" currency="EUR">
    <p>{firstParagraph}</p>  {/* free intro */}

    {/* DCA v1 markup — capsule plugin reads this */}
    <div dangerouslySetInnerHTML={{ __html: encryptedHtml }} />

    {/* Target element — gets decrypted HTML written into it once unlocked */}
    <div data-dca-content-name="bodytext" />

    {/* Paywall UI — hides itself when entitled */}
    <sesamy-paywall settings-url="https://api.sesamy.dev/paywall/paywalls/acme/…json" />
</article>
```

Three attribute contracts to remember:

- `publisher-content-id` on the article root — unique id per article.
- `pass` on the article root — the entitlement SKU the paywall should sell.
- `data-dca-content-name="…"` on the target `<div>` — matches `items[].name` in the server render. That's where decrypted HTML lands.

For `<sesamy-login>`, `<sesamy-paywall>`, and custom `publisher-content-id`/`pass`/`price`/`currency` attributes to typecheck, declare them once. This repo uses `types/sesamy.d.ts` for the `<article>` attributes and a local `declare global { namespace JSX { … } }` in `Navbar.tsx` for the custom elements (see the "Known issue" note below).

---

## Unlock methods

Readers choose a method on `/settings`, which is linked from the login menu and the footer. The choice is stored in the `capsule_mode` cookie; the default is `v1`.

| Cookie value | Page format | Unlocked by |
|---|---|---|
| `v0` | DCA 0.10, from `@sesamy/capsule-server-v0` (an npm alias for `@sesamy/capsule-server@0.13.1`) | Browser |
| `v1` | DCA v1 | Browser |
| `v1-edge` | DCA v1 | Server, in `src/lib/edge-unlock.ts` |

With `v1-edge`, the spot page encrypts the text, then unlocks it with `unlockDcaDelivery` from `@sesamy/capsule`: that sends the sealed key to `/content/unlock` with the reader's `at` and `sesamy_cid` cookies, and decrypts the text with the key it gets back. It also refuses a page that is not signed for this site's origin. If that fails, for example because the access token has expired, the reader gets the encrypted page and the browser unlocks it.

Pages unlocked on the server contain readable text, so they must never be stored in a shared cache. The spot page is `force-dynamic`, which makes Next.js send `no-store`.

---

## Environment variables

```
# capsule-server — publisher identity
PUBLISHER_SIGNING_KEY=-----BEGIN PRIVATE KEY-----\nMIGH...\n-----END PRIVATE KEY-----

# only for the Capsule 0.x unlock method
PERIOD_SECRET=<base64, e.g. from `openssl rand -base64 32`>
```

Put these in `.env.local`. Never commit them.

Without `PERIOD_SECRET`, Capsule 0.x can't be selected on `/settings`. DCA v1 doesn't use it.

The issuer's public key is not an env var; `src/lib/dca-publisher.ts` reads it from the issuer's JWKS, cached by `fetchJwks`.

Symmetrically, this app's own ES256 public key is **not** stored as an env var either — it's derived from `PUBLISHER_SIGNING_KEY` and served at `/.well-known/dca-publishers.json` so the issuer can verify the `resourceJWT`.

---

## Running locally

```bash
npm install
npm run dev                          # http://localhost:3000
```

Articles don't unlock on `localhost`. DCA v1 signs an https origin into every page, and the issuer only accepts requests from that origin. Test unlocking on `https://nomad-blackbook.vercel.sesamy.dev`.

The proxy in `next.config.ts` points at `api2.sesamy.dev` (Sesamy's dev environment), matching `environment: "dev"` in the bootstrap config. To hit prod, flip both.

---

## Things to know

### The BFF / `useHttpCookies` pattern requires both proxies

`/auth/*` handles login; `/api/*` handles every other Sesamy call (profile, entitlements, capsule unlock). If you proxy only `/auth/*`, `<sesamy-login>` works but every subsequent call silently 401s because the HttpOnly cookie can't cross origins. Set `api: { endpoint: "/api" }` in `SESAMY_CONFIG` **and** add the `/api/*` rewrite — both are required.

### `environment: "dev"` vs `"prod"`

Changes the scripts-host origin (`scripts.sesamy.dev` vs `scripts.sesamy.com`). Always pair with the matching `api2.sesamy.*` in `next.config.ts`, and the matching `paywall settings-url`.

### JSX types for `<sesamy-login>` / `<sesamy-paywall>`

`@sesamy/sesamy-components` ships a JSX type declaration, but as of 2.21.13 it doesn't extend `React.HTMLAttributes` — standard props like `style` and `className` error on typecheck. Until upstream fixes it, keep the hand-rolled declaration in `src/components/Navbar.tsx`:

```ts
declare global {
  namespace JSX {
    interface IntrinsicElements {
      "sesamy-login": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
      "sesamy-paywall": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & { "settings-url"?: string },
        HTMLElement
      >;
    }
  }
}
```

### Content encryption is per-render, not per-build

`publisher.render()` is called inside the server component on every request. The signing key stays on the server; only the encrypted markup reaches the browser. For static sites where the content doesn't change per user, you can also pre-encrypt at build time — see `scripts/encrypt-spots.ts` for a standalone tool that does that.

---

## Repository layout

```
app/
├── layout.tsx                     # Sesamy bootstrap + config
├── providers.tsx                  # React Query, toasters, etc. (non-Sesamy)
├── page.tsx                       # Home / directory listing
├── .well-known/
│   └── dca-publishers.json/
│       └── route.ts               # Publisher JWKS — ES256 public key for the issuer
└── spot/[id]/
    ├── page.tsx                   # Server component — capsule-server render
    ├── SpotDetailClient.tsx       # Client component — DCA targets + paywall
    └── SpotMap.tsx                # Leaflet map (non-Sesamy)

src/
├── components/
│   ├── Navbar.tsx                 # <sesamy-login> + JSX types
│   └── ...                        # UI (shadcn, Tailwind)
├── lib/dca-publisher.ts           # Encrypts and renders DCA v1 markup
├── lib/publisher-key.ts           # Derives publisher JWK + RFC 7638 kid from PUBLISHER_SIGNING_KEY
├── data/spots.ts                  # Directory data, also sent to the browser
└── data/spot-texts.json           # Article texts; import only through spot-texts.ts (server only)

next.config.ts                     # /auth and /api proxies
types/sesamy.d.ts                  # <article> attribute typings
scripts/
├── check-client-files.ts          # Fails the build if locked text reaches the browser
├── encrypt-spots.ts               # Build-time pre-encryption
└── fetch-spots.ts                 # Seed data generator
```

---

## Versions used

- `@sesamy/sesamy-js@1.146.0`
- `@sesamy/capsule-server@1.0.0-next.0`
- `@sesamy/capsule@0.14.0-next.1`
- `next@16`
- `react@18`

---

## Further reading

- Bootstrap loader: https://developers.sesamy.com/integrations/cms/bootstrap-loader.html
- Token validation: https://developers.sesamy.com/integrations/cms/token-validation.html
- sesamy-js SDK reference: https://developers.sesamy.com/sdks/sesamy-js/
