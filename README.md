# db.kutzen.org

Zero-dependency TypeScript Cloudflare Worker serving the public dataset catalog front page at [`https://db.kutzen.org/`](https://db.kutzen.org/).

## Architecture

- **Exact root route only:** `wrangler.jsonc` binds only `db.kutzen.org/` (`zone_name: "kutzen.org"`), with `workers_dev: false` and no wildcard route.
- **Direct R2 downloads:** All subpath requests (for example `/phantom/v1/phantom-db-v1.0.0.tar.zst`) bypass the Worker completely and stream directly from the R2 Custom Domain origin.
- **Edge caching:** `200` responses include `Cache-Control: public, max-age=300, s-maxage=300` to avoid repeated R2 Class A `list()` operations.

## Setup

1. Install dev dependencies:
   ```bash
   npm install
   ```
2. Update `r2_buckets[0].bucket_name` in `wrangler.jsonc` from `<YOUR_R2_BUCKET_NAME>` to your R2 bucket name.

## Local Development

```bash
npx wrangler dev
```

## Testing & Type Checking

```bash
npm test
npx tsc --noEmit
```

## Deployment (Cloudflare Workers Builds)

Connect this repository in **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**:

- **Build command:** `npx tsc --noEmit` (or leave empty)
- **Deploy command:** `npx wrangler deploy`
- **Account / Zone IDs:** Not hardcoded in `wrangler.jsonc`; Cloudflare Workers Builds supplies account context automatically, or set `CLOUDFLARE_ACCOUNT_ID` in CI if deploying via GitHub Actions.
