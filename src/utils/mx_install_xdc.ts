import JSZip from "jszip";
import { WidgetApi } from "matrix-widget-api";
import {load} from 'js-toml';

export async function installXdcFileToRoomState(api: WidgetApi, file: ArrayBuffer, name: string, progressCallback: (progress: string) => void | undefined) {
    const zip = await JSZip().loadAsync(file);

    console.log(zip.files);

    let appName = name;

    progressCallback("Parsing file...");

    let manifest = zip.files["manifest.toml"];
    
    if(manifest != null) {
        console.log(manifest);
        
        let manifestTxt = await manifest.async("text");
        
        let manifestData = load(manifestTxt);
        
        appName = manifestData["name"] as string ?? name;
    }

    let icon = null;
    let iconMime = null;
    if(zip.files["icon.png"] != null) {
        icon = await zip.files["icon.png"].async("arraybuffer");
        iconMime = "image/png"
    }

    if(zip.files["icon.jpg"] != null) {
        icon = await zip.files["icon.jpg"].async("arraybuffer");
        iconMime = "image/jpeg"
    }


    progressCallback("Uploading app...");

    let appUrl = await api.uploadFile(file as ArrayBuffer);

    progressCallback(`Parsing ${appName}...`);

    let content: any = {
        "name": appName,
        "url": appUrl.content_uri,
    }

    let iconUrl: null | string = null;

    if(icon != null) {
        progressCallback("Uploading icon...");

        let response = await api.uploadFile(icon as ArrayBuffer);
        iconUrl = response.content_uri;
        console.log("Icon Url: ", iconUrl);
    }
    
    if(iconUrl != null && iconMime != null) {
        content["icon"] = iconUrl;
        content["icon_mime"] = iconMime;
    }

    
    progressCallback("Updating room state...");

    let state_key = crypto.randomUUID();
    await api.sendStateEvent("chat.commet.webxdc-adapter.app", state_key, content);


    progressCallback("Done!");
}
