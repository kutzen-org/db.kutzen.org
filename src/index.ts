import { buildCatalog } from "./catalog";
import { renderCatalogHtml } from "./render";

export interface Env {
  DB_BUCKET: R2Bucket;
}

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
} as const;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: {
          Allow: "GET, HEAD",
          ...SECURITY_HEADERS,
        },
      });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/" && url.pathname !== "") {
      return new Response("Not Found", {
        status: 404,
        headers: SECURITY_HEADERS,
      });
    }

    const catalog = await buildCatalog(env.DB_BUCKET);
    const html = renderCatalogHtml(catalog);

    return new Response(request.method === "HEAD" ? null : html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
        ...SECURITY_HEADERS,
      },
    });
  },
};
