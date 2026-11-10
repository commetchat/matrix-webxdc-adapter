import JSZip from "jszip";
import localforage from "localforage";
import { lookupMimetype } from "./mime";

const dbName = "__webapp-assets-db";
import { registerSW } from 'virtual:pwa-register';

import workerUrl from "../worker?worker&url";

function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export type ExtraAsset = {
  path: string,
  file: Blob
}

export async function installXdcFile(file: ArrayBuffer, extraAssets: ExtraAsset[] | null, progressCallback: (progress: string) => void | undefined) {

    progressCallback("Extracting zip...")
    const zip = await JSZip().loadAsync(file);
    progressCallback("Extracted");

    const db = localforage.createInstance({ name: dbName });
    for (const fileObj of Object.values(zip.files)) {
        
        if (fileObj.dir) continue;

        progressCallback(`Installing: ${fileObj.name}`)
        
        const path = "/" + fileObj.name;
        const blob = await fileObj.async("blob");
        const url = new URL(path, location.origin);
        const responseData = {
            body: blob,
            headers: { "Content-Type": lookupMimetype(path) },
        };
        
        await db.setItem(url.toString(), responseData);

        if (path === "/index.html") {
            url.pathname = "/";
            await db.setItem(url.toString(), responseData);
        }

    }

    if(extraAssets) {
      for(var asset of extraAssets) {
        const url = new URL(asset.path, location.origin);
        await db.setItem(url.toString(), {
          body: asset.file,
          headers: {"Content-Type": lookupMimetype(asset.path)}
        })
      }
    }

    progressCallback("Done!")
}

export async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try {
      await registerSW({ immediate: true });


    } catch (err) {
      console.log(err);
      alert(`Error while registering the service worker:\n${err}`);
    }
  } else {
    alert("Error: Your browser does not support Service Workers");
  }
}