import { createEffect, createSignal, onCleanup, onMount, type Component } from 'solid-js';

import '@material/web/all.js';

import { ExtraAsset, installXdcFile, registerServiceWorker } from '../utils/install_xdc';

async function sleep(ms: number): Promise<void> {
    return new Promise(
        (resolve) => setTimeout(resolve, ms));
}

const RunnerPage: Component = () => {
    const [isDragging, setIsDragging] = createSignal(false);

    const [text, setText] = createSignal("Loading App...");

    const installPackage = async (data: ArrayBuffer) => {

        var extraAssets = new Array<ExtraAsset>();

        let useStub = false;
        let webxdcFile = useStub ? "webxdc_stub.js" : "webxdc.js";

        const webxdcJs = await (await fetch(`/${webxdcFile}`)).blob();
        extraAssets.push({ path: "/webxdc.js", file: webxdcJs });

        console.log("Installing xdc file")
        await installXdcFile(data!, extraAssets, setText)

        console.log("Registering service worker")
        console.log("Current location: ", window.location.toString())
        await registerServiceWorker()

        setText("Reloading...")
        await sleep(100);

        let location = new URL(window.location.toString())
        location.pathname = "/index.html";
        location.search = window.location.search;
        console.log("Switching to url: ", location.toString())
        window.location.replace(location);

    };

    const handleMessage = (event: MessageEvent) => {
        console.log("Runner] Received message:", event.data);

        if(event.data.type == "downloadedAppPackage") {
            installPackage(event.data.data);
        }
    };

    onMount(() => {
        window.addEventListener("message", handleMessage);

        window.parent.postMessage({
            "type": "getAppPackage"
        }, "*")
    });

    onCleanup(() => {
        window.removeEventListener("message", handleMessage);
    });

    return (
        <>
            <div class="bg-surface-container-low flex w-screen h-screen items-center justify-center">

                <div class={`border-dashed ${isDragging() ? "border-primary bg-primary-container" : "border-outline bg-secondary-container"} border-4 text-on-secondary-container justify-center rounded-3xl flex items-center h-[50dvh] w-[50dvw]`}>

                    <div>
                        {text()}
                    </div>

                </div>
            </div>
        </>
    );
};

export default RunnerPage;


