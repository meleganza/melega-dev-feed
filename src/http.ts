const BASE_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "Content-Type, Accept",
  "access-control-max-age": "86400",
  "cross-origin-resource-policy": "cross-origin",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

export function json(data: unknown, status = 200, cacheControl = "no-store"): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...BASE_HEADERS,
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
    },
  });
}

export function text(body: string, contentType: string, cacheControl: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      ...BASE_HEADERS,
      "content-type": contentType,
      "cache-control": cacheControl,
    },
  });
}

export function empty(status: number): Response {
  return new Response(null, {
    status,
    headers: BASE_HEADERS,
  });
}
