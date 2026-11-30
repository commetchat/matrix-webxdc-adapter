import { createEffect, createSignal, For, onCleanup, onMount, Show, type Component } from 'solid-js';

// @ts-ignore
import * as sdk from "../matrixrtc/matrixrtc-sdk";

import '@material/web/all.js';

import { base64ToUint8, uint8ToBase64 } from '../utils/b64';

import {
    WidgetApi,
    WidgetApiToWidgetAction,
    MatrixCapabilities,
    IRoomEvent,
} from "matrix-widget-api";

import { installXdcFileToRoomState } from '../utils/mx_install_xdc';
import { applyMaterialTheme } from '../utils/apply_theme';
import { LazyEventEmitter } from '../matrixrtc/src/LazyEventEmitter';



const getSHA256Hash = async (input: string) => {
    const textAsBuffer = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", textAsBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hash = hashArray
        .map((item) => item.toString(16).padStart(2, "0"))
        .join("");
    return hash;
};

var develop = false;

const WidgetPage: Component = () => {

    let mx: any = null;
    let appDefinitionStateEventType = "chat.commet.webxdc-adapter.app"
    let appSessionStartEvent = "chat.commet.webxdc-adapter.session_start"
    let updateEventType = "chat.commet.webxdc-adapter.update";
    let relationType = updateEventType;

    const [availableApps, setAvailableApps] = createSignal<IRoomEvent[]>([]);
    const [currentSessions, setCurrentSessions] = createSignal<IRoomEvent[]>([]);

    const [isDragging, setIsDragging] = createSignal(false);

    const [currentAppPackage, setCurrentAppPackage] = createSignal<string | null>(null);
    const [currentSubdomain, setCurrentSubdomain] = createSignal<string | null>(null);
    const [currentSelfAddr, setCurrentSelfAddr] = createSignal<string | null>();
    const [currentSessionId, setCurrentSessionId] = createSignal<string | null>();
    const [isAppSender, setIsAppSender] = createSignal<boolean>(false);
    const [currentApplicationKey, setCurrentApplicationKey] = createSignal<string | null>();
    const [appLoading, setAppLoading] = createSignal(true);

    let iframe!: HTMLIFrameElement;


    const [text, setText] = createSignal("Drop .xdc file");

    const [updateQueue, setUpdateQueue] = createSignal<IRoomEvent[]>([]);
    const [readyToReceiveUpdates, setReadyToReceiveUpdates] = createSignal(false);

    const handleMessage = async (event: MessageEvent) => {

        if (event.data.type == "installXdcApp") {
            installXdcFileToRoomState(api(), event.data.file, event.data.name, () => { })
        }

        if (event.data.type == "getAppPackage") {
            console.log("Downloading app package for runner");
            let result = await api().downloadFile(currentAppPackage()!);
            console.log("Got result: ", result);

            let bytes = await (result.file as unknown as Blob).arrayBuffer();

            iframe.contentWindow?.postMessage({
                "type": "downloadedAppPackage",
                "data": bytes,
            }, "*", [bytes])
        }

        if (event.data.type == "sendUpdate") {
            console.log("Sending Update");
            api().sendRoomEvent(updateEventType, {
                "update": event.data.update,
                "application_key": currentApplicationKey(),
                "m.relates_to": {
                    "event_id": currentSessionId(),
                    "rel_type": relationType
                }
            })
        }

        if (event.data.type == "joinRealtimeChannel") {
            setAppLoading(false);
            let rtc = mx as sdk.MatrixRTCSdk
            rtc.join();

            rtc.data$.subscribe(onReceivedData);
        }

        if (event.data.type == "realtimeChannelLeave") {
            let rtc = mx as sdk.MatrixRTCSdk
            rtc.leave();
        }

        if (event.data.type == "realtimeChannelSend") {
            console.log("Sending realtime data: ", event.data.data);

            let str = uint8ToBase64(event.data.data);
            console.log(str);

            let rtc = mx as sdk.MatrixRTCSdk;
            rtc.sendData!(str);
        }

        if (event.data.type == "setFirstUpdateListener") {
            console.log("Received setFirstUpdateListener")
            setReadyToReceiveUpdates(true);
            setAppLoading(false);
            drainUpdateQueue();
        }



        //  console.log("Received message:", event.data);
    };

    function getAppUrl(mxcUrl: string, selfAddr: string, subdomain: string): string {
        var url: URL | null = null;

        const urlParams = new URLSearchParams(window.location.search);

        if (develop) {
            url = new URL(window.location.toString());
        } else {
            url = new URL("https://" + subdomain + ".commet-webxdc.space")
        }


        url.pathname = "/runner"
        url.searchParams.append("selfName", urlParams.get("displayName")!);
        url.searchParams.append("selfAddr", selfAddr);
        url.searchParams.append("isAppSender", isAppSender() ? "true" : "false");
        url.searchParams.append("isBroadcast", "true");

        return url.toString();
    }


    const onReceivedData = (data: any) => {
        console.log("Received data!", data);
        let from = data.rtcBackendIdentity;
        var bytes = base64ToUint8(JSON.parse(data.data));
        console.log("Received bytes: ", bytes);

        iframe.contentWindow?.postMessage({
            "type": "receivedRealtimeData",
            "data": bytes,
        }, "*");
    }

    const sendUpdateToRunner = (event: IRoomEvent) => {
        let relation = event.content["m.relates_to"] as any;

        if (relation["event_id"] != currentSessionId() || event.type != updateEventType) {
            return;
        }

        let update = event.content["update"];

        iframe.contentWindow?.postMessage({
            "type": "receivedUpdate",
            "update": update,
        }, "*");
    }

    const queueUpdate = (event: IRoomEvent) => {
        let updates = updateQueue();
        updates.push(event);

        console.log("Current update queue: ", updates);

        setUpdateQueue(updates);

        if (readyToReceiveUpdates()) {
            drainUpdateQueue();
        }
    }

    const drainUpdateQueue = () => {
        let updates = updateQueue();

        if (readyToReceiveUpdates()) {
            while (updates.length > 0) {
                let event = updates.shift();
                if (event != undefined) {
                    sendUpdateToRunner(event);
                }
            }
        }

        setUpdateQueue(updates);
    }

    const loadUpdates = async () => {
        let nextBatch: string | undefined = undefined;

        while (true) {
            console.log("Loading batch: ", nextBatch);
            var related = await api().readEventRelations(currentSessionId()!, undefined, relationType, updateEventType, 100, nextBatch, undefined, "f")
            console.log("Got related events: ", related);

            for (var i = 0; i < related.chunk.length; i++) {
                var chunkEvent = related.chunk[i];
                queueUpdate(chunkEvent);
            }

            if (related.next_batch == null) {
                break;
            }

            nextBatch = related.next_batch;
        }
    }

    const api = (): WidgetApi => {
        return mx.widget.api;
    }

    onMount(() => {
        window.addEventListener("message", handleMessage);
    });

    onCleanup(() => {
        window.removeEventListener("message", handleMessage);
    });

    var originalSendFunc: any = null

    function patchedSendFunc(...args: any[]) {

        var type = args[0] as string;

        if (type == "send_event") {
            var event = args[1];

            if (event.type == "org.matrix.msc3401.call.member") {
                var content = event.content;
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");
                console.log("RECEIVED SEND EVENT CONTENT!!!!");

                if (currentSessionId() != null && currentApplicationKey() != null) {
                    content["chat.commet.webxdc-adapter.metadata"] = {
                        "session_id": currentSessionId(),
                        "application_key": currentApplicationKey(),
                    }
                }


                console.log(content);
            }
        }

        console.log("Intercepted send func!");
        console.log("Sending! ", args)

        console.log(originalSendFunc);
        return originalSendFunc(...args);
    }


    onMount(async () => {


        console.log("Creating sdk");
        mx = await sdk.createMatrixRTCSdk("chat.commet.webxdc-adapter")

        console.log("patching!");
        console.log(mx);
        originalSendFunc = mx.widget.api.transport.send
        mx.widget.api.transport.send = patchedSendFunc
        console.log(mx);

        console.log("Created Sdk")

        let requiredCapabilities = [
            `org.matrix.msc2762.receive.state_event:${appDefinitionStateEventType}`,
            `org.matrix.msc2762.send.state_event:${appDefinitionStateEventType}`,
            `org.matrix.msc2762.send.event:${updateEventType}`,
            `org.matrix.msc2762.receive.event:${updateEventType}`,
            'org.matrix.msc4039.upload_file',
        ]

        api().transport.timeoutSeconds = 30;

        api().requestCapabilityToReceiveState(appDefinitionStateEventType);
        api().requestCapabilityToSendState(appDefinitionStateEventType);

        api().requestCapabilityToSendEvent(appSessionStartEvent);
        api().requestCapabilityToReceiveEvent(appSessionStartEvent);

        api().requestCapabilityToSendEvent(updateEventType)
        api().requestCapabilityToReceiveEvent(updateEventType);

        api().requestCapability(MatrixCapabilities.MSC4039UploadFile);
        console.log("Requesting additional capabilities");

        api().updateRequestedCapabilities();

        console.log("Finished creating sdk");

        api().on("action:theme_change", (event) => {
            console.log(event.detail);
            let colorScheme = event.detail.data["chat.commet.color_scheme"];
            console.log("Color scheme: ", colorScheme);

            if (colorScheme != undefined) {
                console.log("Applying!")
                applyMaterialTheme(colorScheme)
            }
        });

        api().on(`action:${WidgetApiToWidgetAction.UpdateState}`, (event) => {

            console.log("Received state event!!!");
            console.log(event);

            let events = event.detail.data.state as IRoomEvent[];

            let apps = events.filter((i) => i.type == appDefinitionStateEventType);
            setAvailableApps(apps);
        })

        api().on(`action:${WidgetApiToWidgetAction.SendEvent}`, (event) => {
            console.log("received event from widget host!!!");
            console.log(event);

            if (event.detail.data.type == updateEventType) {
                var content = event.detail.data.content as any;
                var relation = content["m.relates_to"];

                if (relation["event_id"] == currentSessionId()) {
                    console.log("Received new event! adding to queue");
                    queueUpdate(event.detail.data);
                }
            }
        });

        api().readStateEvents(appDefinitionStateEventType).then((result) => {
            setAvailableApps(result);
        });


        api().readRoomEvents(appSessionStartEvent).then((result) => {
            console.log("Got current sessions:");

            setCurrentSessions([...currentSessions(), ...result.filter((i) => Object.keys(i.content).includes("application_key"))]);
        })

        try {
            const urlParams = new URLSearchParams(window.location.search);

            var initialSessionId = urlParams.get("sessionId");
            var initialApplicationKey = urlParams.get("applicationKey");
            var isSender = urlParams.get("isSender");

            if (initialSessionId?.includes("$chat.commet.webxdc-adapter.session_id") == false && initialSessionId?.startsWith("$")) {
                if (initialApplicationKey?.includes("$chat.commet.webxdc-adapter.application_key") == false) {

                    setAppLoading(true);

                    joinExistingSessionFromUrlInfo(initialSessionId!, initialApplicationKey!, isSender == "true");
                    return
                }
            }
        } catch (_) {
            setAppLoading(false);
        }

        setAppLoading(false);
    });

    const dropHandler = async (event: DragEvent) => {
        event.preventDefault();
        console.log("Dropped!", event.dataTransfer?.files[0]);

        let file = event.dataTransfer?.files[0];
        setIsDragging(false);

        let data = await file!.arrayBuffer();
        let name = file!.name;

        installXdcFileToRoomState(api(), data, name, setText);
    };

    function openFile() {
        console.log("Opening file!");

        var input = document.createElement('input');
        input.type = 'file';

        input.onchange = e => {
            var file = (e.target! as any).files[0];

            var reader = new FileReader();
            reader.readAsArrayBuffer(file);
            console.log(input.files);
            let name = input.files![0].name;

            reader.onload = readerEvent => {
                console.log(readerEvent as any);
                var content = (readerEvent as any).target.result;

                console.log(content)

                installXdcFileToRoomState(api(), content, name, setText);
            }
        }

        input.click();
    }

    const handleDragOver = (event: DragEvent) => {
        event.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (event: DragEvent) => {
        setIsDragging(false);
    };

    const startNewSession = async (application: IRoomEvent) => {
        let packageUrl = application.content["url"];

        setAppLoading(true);
        let response = await api().sendRoomEvent(appSessionStartEvent, {
            "application_key": application.state_key
        });

        const urlParams = new URLSearchParams(window.location.search);
        let sessionId = response.event_id!;

        let selfAddr = (await getSHA256Hash(urlParams.get("userId") + "_" + sessionId)).substring(0, 16);

        var subdomain = await getSHA256Hash(selfAddr + "_" + sessionId + "_" + urlParams.get("roomId") + "_" + application.state_key);
        subdomain = subdomain.substring(0, 32)

        setCurrentSubdomain(subdomain)
        setCurrentAppPackage(packageUrl as string);
        setCurrentSessionId(sessionId);
        setIsAppSender(true)
        setCurrentApplicationKey(application.state_key)
        setCurrentSelfAddr(selfAddr);
    }

    const joinExistingSessionFromUrlInfo = async (sessionId: string, applicationKey: string, isAppSender: boolean) => {

        setAppLoading(true);
        setCurrentSessionId(sessionId);

        // load state updates in background while the app itself loads
        setUpdateQueue([]);
        loadUpdates();



        try {
            console.log("Attempting to read application state event");
            let state = await api().readStateEvents(appDefinitionStateEventType, 100, applicationKey);

            var stateEvent = state[0];
            console.log("Got event:");
            console.log(stateEvent)

            let app = stateEvent

            const urlParams = new URLSearchParams(window.location.search);

            let selfAddr = (await getSHA256Hash(urlParams.get("userId") + "_" + sessionId)).substring(0, 16);

            var subdomain = await getSHA256Hash(selfAddr + "_" + sessionId + "_" + urlParams.get("roomId") + "_" + applicationKey);
            subdomain = subdomain.substring(0, 32)

            setIsAppSender(isAppSender)
            setCurrentSubdomain(subdomain)
            setCurrentAppPackage(app!.content["url"] as string);
            setCurrentApplicationKey(app!.state_key);
            setCurrentSelfAddr(selfAddr);
        } catch {
            setCurrentSessionId(null);

        }
    }

    const joinExistingSession = async (sessionStartEvent: IRoomEvent) => {

        const urlParams = new URLSearchParams(window.location.search);
        var isSender = urlParams.get("userId") == sessionStartEvent.sender;

        await joinExistingSessionFromUrlInfo(sessionStartEvent.event_id, sessionStartEvent.content["application_key"] as string, isSender);

    }

    return (
        <div class='bg-surface-container-lowest w-screen h-screen font-sans'>

            <div class="justify-center flex flex-col h-full ">

                <Show when={currentSessionId() == null}>

                    <Show when={availableApps().length > 0}>

                        <div class='p-3 flex-1'>
                            <div class='border-outline bg-surface-container border-2 text-on-secondary-container rounded-3xl items-center '>
                                <div class={"grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 justify-center overflow-clip  place-items-center"}>

                                    <p>
                                        New Session:
                                    </p>
                                    <For each={availableApps()}>
                                        {(item) => <div class='p-3'>

                                            <md-text-button onclick={() => {
                                                startNewSession(item);
                                            }} class='font-sans'>
                                                {item.content["name"]}
                                            </md-text-button>
                                        </div>
                                        }
                                    </For>


                                </div>
                            </div>
                        </div>

                    </Show>

                    <Show when={currentSessions().length > 0}>

                        <div class='p-3 flex-1'>

                            <div class={"border-outline bg-surface-container gap-5 border-2 text-on-secondary-container place-items-center grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 justify-center rounded-3xl items-center overflow-clip"}>
                                <p >
                                    Join Existing Session:
                                </p>
                                <For each={currentSessions()}>
                                    {(item) => {
                                        let app = availableApps().find((i) => i.state_key == item.content["application_key"]);
                                        return <div class='p-3'>

                                            <md-filled-tonal-button class='font-sans' onclick={() => {
                                                joinExistingSession(item);
                                            }}>

                                                <div class='p-2'>
                                                    <div>
                                                        {app!.content["name"] as string} - {app!.sender}
                                                    </div>
                                                </div>
                                            </md-filled-tonal-button>

                                        </div>
                                    }
                                    }
                                </For>
                            </div>
                        </div>

                    </Show>

                    <div class='p-3 flex-10' >

                        <div class={`border-dashed ${isDragging() ? "border-primary bg-primary-container" : "border-outline h-full flex-2 bg-surface-container"} border-2 text-center text-on-secondary-container justify-center rounded-3xl flex items-center h-full w-full`}
                            onDrop={dropHandler} onDragOver={handleDragOver} onDragLeave={handleDragLeave} >

                            <div>
                                <div class='p-4'>
                                {text()}
                                </div>
                                <br></br>
                                <md-text-button onclick={openFile}>
                                    <div class='p-2 font-sans'>

                                    Or open file
                                    </div>
                                </md-text-button>
                            </div>

                        </div>
                    </div>
                </Show>


                <Show when={currentAppPackage() != null && currentSelfAddr() != null && currentSubdomain() != null}>
                    <div class='w-screen h-screen rounded-3xl'>
                        <iframe ref={iframe} class='w-full h-full' src={getAppUrl(currentAppPackage()!, currentSelfAddr()!, currentSubdomain()!)} />
                    </div>
                </Show>

                <Show when={(currentSessionId() != null && currentAppPackage() == null) || appLoading()}>
                    <div class='absolute left-0 top-0 w-dvw h-dvh'>
                        <div class='w-full h-full content-center text-center bg-surface-container-lowest'>
                            <md-circular-progress indeterminate></md-circular-progress>
                        </div>
                    </div>
                </Show>
            </div>
        </div>
    );
};

export default WidgetPage;
