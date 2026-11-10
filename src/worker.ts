import localforage from "localforage";

declare const self: ServiceWorkerGlobalScope & {
  readonly __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const manifest = self.__WB_MANIFEST;

const dbName = "__webapp-assets-db";
const db = localforage.createInstance({ name: dbName });

self.addEventListener("fetch", (event: FetchEvent) => {
  if (event.request.method !== "GET") return;
  console.log("WORKER] received request: ", event)

  event.respondWith(getResponse(event.request));
});

async function getResponse(request: Request): Promise<Response> {
  const url = new URL(request.url);

  url.hash = "";
  url.search = "";

  const asset = await db.getItem(url.toString()) as any;

  if (asset) {
    return new Response(asset.body, {
      headers: asset.headers,
    });
  }

  return fetch(url);
}