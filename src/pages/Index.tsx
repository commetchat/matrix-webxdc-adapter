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

const IndexPage: Component = () => {


    return (
        <div class='bg-surface-container-lowest w-screen h-screen'>
            <div class="justify-center flex flex-col h-full ">
                 <div class='p-3 flex-10' >

                        <div class={`text-on-secondary-container justify-center rounded-3xl flex items-center h-full w-full`}>

                            <div>
                                <h1 class='text-lg'>Matrix WebXDC Adapter</h1>
                                <div class='text-sm'>
                                <p class='text-on-surface py-3'>
                                    Hi! you are meant to access this page through a widget in a [matrix] client!
                                    <br/>
                                    Use the following command to that this page as a widget in a compatible client:
                                </p>

                                <div class='w-125 overflow-scroll border-2 rounded-lg'>
                                <pre class='p-2'>
                                    /addwidget https://commet-webxdc.space/widget?widgetId=$matrix_widget_id&perParticipantE2EE=true&userId=$matrix_user_id&displayName=$matrix_display_name&deviceId=$org.matrix.msc3819.matrix_device_id&baseUrl=$org.matrix.msc4039.matrix_base_url&roomId=$matrix_room_id&safeArea=$chat.commet.safe_area&chat.commet.color_scheme=$chat.commet.color_scheme&sessionId=$chat.commet.webxdc-adapter.session_id&applicationKey=$chat.commet.webxdc-adapter.application_key&isSender=$chat.commet.webxdc-adapter.is_sender
                                </pre>

                                </div>

                                    <div class='py-2'>

                                <a class='text-tertiary underline'  href='https://github.com/commetchat/matrix-webxdc-adapter'>Source Code</a>
                                </div>
                                    </div>
                            </div>

                        </div>
                    </div>
            </div>
        </div>
    );
};

export default IndexPage;
