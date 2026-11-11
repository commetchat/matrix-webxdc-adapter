

class Webxdc {

    constructor() {
        window.addEventListener("message", this.handleMessage.bind(this));
    }

    sendUpdate(update, descr) {

        console.log("webxdc] sendUpdate: ", update)

        window.parent.postMessage({
            "type": "sendUpdate",
            "update": update,
            "descr": descr, 
        })
    }

    hasSetUpdateListener = false;
    updateListener = null;

    handleMessage(event) {
        console.log("Webxdc runner received event: ", event);

        if(event.data.type == "receivedUpdate") {
            if(this.updateListener != null) {
                console.log(this.updateListener);

                console.log("Sending update");
                let update = event.data.update;

                this.updateListener(update);
            }
        }
    }

    setUpdateListener(callback) {
        this.updateListener = callback;

        if(this.hasSetUpdateListener == false) {
            console.log("Set first update listener");
            window.parent.postMessage({
                "type": "setFirstUpdateListener",
            })
        }

        this.hasSetUpdateListener = true;
    }

    sendToChat(message) {
        console.log("webxdc] sendToChat: ", message)

        window.parent.postMessage({
            "type": "sendToChat",
            "message": message,
        })
    }

    importFiles(filter) {

    }

    joinRealtimeChannel() {
        console.log("webxdc] joinRealtimeChannel: ")

        window.parent.postMessage({
            "type": "joinRealtimeChannel",
        })

        return new WebxdcRealtimeChannel();
    }

    get selfName() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get("selfName") ?? "unknown";
    };

    get selfAddr() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get("selfAddr") ?? "";
    }

    get isAppSender() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get("isAppSender") == "true";
    }

    get isBroadcast() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get("isBroadcast") == "true";
    }
}

class WebxdcRealtimeChannel {

    constructor() {
        window.addEventListener("message", this.handleMessage.bind(this));
    }

    callback = null;

    setListener(callback) {
        this.callback = callback;
    }

    send(data) {
        // console.log("webxdc] realtimeChannelSend: ", data)

        window.parent.postMessage({
            "type": "realtimeChannelSend",
            "data": data
        })
    }

    leave() {
        console.log("webxdc] realtimeChannelLeave: ", data)


        window.parent.postMessage({
            "type": "realtimeChannelLeave",
        })
    }

    handleMessage(event) {
        console.log("Webxdc runner received event: ", event);

        if(event.data.type == "receivedRealtimeData") {
            var bytes = event.data.data;

            if(this.callback != null) {
                console.log("Sending to callback: ", this.callback);
                this.callback(bytes);
            }
        }
    }

}


window.webxdc = new Webxdc();
