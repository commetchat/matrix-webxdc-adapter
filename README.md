
# Matrix WebXDC Adapter

<p align="left">
    <a href="https://commet.chat/donate"><img alt="Donate" src="https://img.shields.io/badge/donate-534cdd?style=for-the-badge"></a>
    <a href="https://matrix.to/#/#commet:matrix.org"><img alt="Matrix" src="https://img.shields.io/matrix/commet%3Amatrix.org?logo=matrix&style=for-the-badge&color=534cdd"></a>
    <a href="https://fosstodon.org/@commetchat"><img alt="Mastodon" src="https://img.shields.io/mastodon/follow/109894490854601533?domain=https%3A%2F%2Ffosstodon.org&style=for-the-badge&logo=mastodon&color=534cdd&logoColor=white"></a>
    <a href="https://bsky.app/profile/commet.chat"><img alt="Bluesky" src="https://img.shields.io/badge/follow-@commet.chat-whitesmoke?style=for-the-badge&logo=bluesky&logoColor=white&color=534cdd"></a>
</p>

### Use WebXDC Apps in Matrix!

This is a Matrix widget which allows you to use WebXDC apps in any Matrix client which supports the widgets API. It is based on the approach taken [here](https://github.com/davidsm10/web-app-runner) where the contents of the WebXDC app are stored in the browser's local storage, and accessed via a service worker.

Every instance of an app runs under a unique subdomain to ensure that apps cannot access eachothers data.

Do note however, that since this is running as a Matrix widget, and not as an explicitly implemented WebXDC runtime, it does not have the capability to provide the same sandboxing guarantees as a dedicated implementation in other apps.

### Running
```
npm i 
npm run dev
```
