

class Webxdc {

    constructor() {
        window.addEventListener("message", this.handleMessage.bind(this));
    }

    post(message) {
        window.parent.postMessage(message, "*")
    }

    sendUpdate(update, descr) {

        console.log("webxdc] sendUpdate: ", update)

        this.post({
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
            this.post({
                "type": "setFirstUpdateListener",
            })
        }

        this.hasSetUpdateListener = true;
    }

    sendToChat(message) {
        console.log("webxdc] sendToChat: ", message)

        this.post({
            "type": "sendToChat",
            "message": message,
        })
    }

    importFiles(filter) {

    }

    joinRealtimeChannel() {
        console.log("webxdc] joinRealtimeChannel: ")

        this.post({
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

    post(message) {
        window.parent.postMessage(message, "*")
    }

    send(data) {
        // console.log("webxdc] realtimeChannelSend: ", data)

        this.post({
            "type": "realtimeChannelSend",
            "data": data
        })
    }

    leave() {
        console.log("webxdc] realtimeChannelLeave: ", data)


        this.post({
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
