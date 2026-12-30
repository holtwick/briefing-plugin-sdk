# Changelog

Versions follow semver: removing or renaming an export is a major version, adding one a minor version.

## Unreleased

- `npx briefing-plugin-sdk pack [folder]`: packs a built plugin into `release/<id>-<version>.zip` for operators, with its SHA-256 next to it. Options `--out`, `--tag` (must match the version in `plugin-manifest.json`) and `--sourcemap`.
- Template: `npm run release` (check, then pack) and a GitHub workflow that attaches the archive to a release for every tag `v*`.
- Docs (README, `AGENTS.md`, template): an ad blocker such as uBlock Origin can block the dev server of `npm run dev`; it has to be off for the developer page.

## 0.4.0 - 2026-12-27

- Developer mode swaps each new build in without a page reload (Briefing from 2026-12-18 on): the running build is disposed and the new one set up, a call and the room's shared state stay. For an external plugin the `dispose` of `appWillEnterRoom`/`appDidEnterRoom` now ends with the plugin as well as with the room, and a plugin set up while a room is entered gets these events handed over.
- README "Cleaning up" and rule 11 in `AGENTS.md`: everything `setup()` starts ends with the plugin, through the context or on `ctx.dispose`.
- New on the context, each removed with the plugin (Briefing from 2026-12-18 on): `ctx.addRoute(route)`, `ctx.onBeforeRoute(guard)`, `ctx.onAfterRoute(hook)`, `ctx.scope(fn)` (runs `fn` in an effect scope that stops with the plugin, for `watch()` and composables outside a component) and `ctx.setState(key, value)` (publishes a value in the app state and takes it back).
- `replaceRoute()` returns a function that puts the original route back.
- `setupTestPlugin()`: `routes` lists what `ctx.addRoute()` added.
- README: "What a plugin can do", every place for components and every capability with the export to look up. `AGENTS.md` has the same list in short, so a coding agent picks existing APIs before it builds its own.
- `create` says how to go on with a coding agent.
- `AGENTS.md`: recipes from a test with a coding agent: `notify` from a component (and in the TSDoc of `AppPluginContext` and `getAppContext` why it is on the setup context only), own events, the own peer id, actions only for moderators (signed value plus receive guard), times across devices, component lifecycle, shortcuts for a stage document, a status pill, the template's stand-in `app`, testing moderation.

## 0.3.0 - 2026-12-18

- Fix: the dev server of `npm run dev` is reached at `http://127.0.0.1:5199` instead of `http://localhost:5199`. Firefox resolves `localhost` to `::1` first, where the server does not listen, so the developer page could not load the plugin there.
- Dev server: every answer carries `Cross-Origin-Resource-Policy: same-origin`, so a foreign site cannot embed the build without CORS. The developer page reads with CORS and is not affected.
- Docs (README, `AGENTS.md`, template): the dev server works in Chrome, Edge and Firefox; Safari and browsers on iPhone and iPad block it, there the developer page takes the `dist/` folder.
- `npm create briefing-plugin <folder>`: the new package `create-briefing-plugin` (folder `create/` of the repository) hands over to `npx briefing-plugin-sdk create`, with any SDK from 0.2.0 on.
- `MediaManager.setCaptureLimit(key, limit?)`: capture the camera with at most `limit` (`maxHeight`, `maxFrameRate`) while it is set under `key`; several keys at once, the strictest applies, a running camera takes it at once. Optional, missing before 2026-12-11.
- `newLinkSecret(keyHash?, { quantum })`: a generated secret with the mark of a quantum-safe room.
- `quantumSecret(base)`, `isQuantumSecret(secret)` and `QUANTUM_SECRET_MARK`: the mark of a quantum-safe room in its secret (`<random>.q`, before a moderator key hash), set by whoever makes the link and fixed with it.
- `MediaManager.setVideoProcessor(processor, options?)` with `VideoProcessorOptions.maxCaptureHeight`: open the camera with at most that many rows while the processor is set, the chosen quality comes back when it is removed. Ignored before 2026-12-04. Event `appVideoSendFramerate(name, maxFramerate)`: the highest frame rate the receivers take of a local stream (`undefined` = full rate), for a plugin that processes the camera. Not emitted before 2026-12-04.

## 0.2.0 - 2026-11-30

- Fix: a `presentation` component without `name` (as in the README and the template) showed in the stage menu but opened nothing. Its document type now defaults to the plugin's name.
- Template: the counter brings its own surface; on the dark stage tile its text was hardly readable.
- `npx briefing-plugin-sdk create <folder> [--id] [--name]`: a new plugin project from the template, which ships with the package now.
- `briefingPlugin()`: `vite build --watch` serves the build on `http://localhost:5199` and opens the developer page of a Briefing instance (`instance`, default env `BRIEFING_URL` or `https://beta.brie.fi`; `port`; `open`, env `BRIEFING_OPEN=0`).
- Template: `npm run dev` is `vite build --watch --sourcemap` with that dev server, `npm run standalone` the former `vite`.
- Developer mode: instances with the `devmode` plugin load a plugin's `dist` folder from the developer's device on `/_dev`, in that browser only (README, "Debug"). No change of the API.
- `plugin-manifest.json`: the field `server` is reserved. Briefing refuses a manifest that has it; external plugins are client code only for now.

- Presentation keys: `AppShortcut.scope: 'presentation'` and `AppState.keyTarget` (`AppKeyTarget`: `plugin`, `docId`, `ready()`, `go(command)`) - the stage document clicked, focused or opened last gets the keys, across plugins, so paging keys several plugins share (arrows in slides and photos) go to the right one and are no conflict in the admin check. `scope` is ignored before 2026-11-28: keep the same check in `when`.

- `ctx.count?.(key)`: count that something happened for the operator's statistics (admin area, Statistics → Plugin reports), once per tab, key and day, only the number. The keys go under `counts` in `plugin-manifest.json` (one to three dot-separated words, e.g. `baseMap.webgl`); the server takes no others. `setupTestPlugin` returns them as `counts`. Optional, missing before 2026-11-26.

- `StageDocument.title`: the name given to a document for everybody (by a moderator, or anybody outside moderated rooms); `StageApi.docTitle` returns it before the component's own; `StageApi.renameDoc(id, title)` and `mayRenameDocs` let a room layout offer renaming. Optional, missing before 2026-11-26.

- Document titles: `StageApi.setDocTitle(docId, title?)` and `docTitle(docId)` - a document's component names it (the file a video plays); the stage's head row, the people list and the bubbles layout show it instead of the type's title. Only on this device, kept for the room visit. Optional, missing before 2026-11-26.

- `AppMenuItem.submenu`: entries one level down in a menu section (choices like a size). Ignored before 2026-11-26.

- Companion files: `AppDocumentFiles.companions` (extensions) - files dropped or picked together with a file of the document type go to its document instead of opening one of their own (subtitles of a video), handed by `StageFilesApi.takeAll` after the file. Optional, ignored before 2026-11-24.

- `MediaManager.setPlaybackMuted(muted)` (optional) and `MediaState.playbackMuted`: silence the call's own playback while a plugin routes the sound elsewhere (a studio program); `StreamView` plays muted meanwhile, its tracks stay live for Web Audio. Optional, missing before 2026-11-19.

- Event `roomPeerClockOff(peerId, offsetMs)` on `Room`: we refused a peer's join because its clock is `offsetMs` ahead of ours (negative: behind). Optional, missing before 2026-11-12.

- Why a join was refused: `AppState.roomRejectReason` (type `RoomRejectReason`, `outdated` or `clock`) while `roomState` is `rejected`, and as second argument of the `roomStateUpdate` event. Optional, missing before 2026-11-11.

- New component placement `admin-nav`: an entry in the foot of the admin area's navigation (e.g. a link to a dashboard), rendered without props.

- Data channels through LiveKit: `state.openDataChannel` now works when the call runs through the media server (it did not deliver anything there before), over the transport's encrypted packets (`RoomVisitor.sfu`). Opt-in broadcast: `openDataChannel(room, { name, broadcast: true })` sends `sendAll` as one packet for everybody through the server, signed by the sender (`broadcast: { sign: false }` for fleeting frames); `PeerDataChannel.broadcasting()` tells whether it does right now (`PeerDataChannelOptions`, `Room.broadcast`, `RoomBroadcast`). `setupFileTransport` on such a channel serves a range once for all and keeps broadcast pieces for the own later requests. All optional, missing before 2026-10-31.

- `AppState.stageExtras` (type `StageExtraPerson`): camera tiles without a peer behind them (`id`, `name`, `stream`), put on the own stage by a plugin such as the demo mode. Room layouts show them after the visitors. Optional, missing before 2026-10-31.
- Shape of a document type: `AppComponent.aspect` (width by height, without the title row) and `minWidth`/`minHeight` for `presentation` components; room layouts that honor them (`bubbles`) keep the tile in that shape and above that size. Optional, ignored before 2026-10-31. For a shape that depends on the content (a deck's slide size, a video), the component sets `StageApi.setDocShape(docId, StageDocShape)` while mounted and clears it when unmounted; `docShape(docId)` reads it. Both optional, missing before 2026-10-31.
- Library and copies of documents: `StageFilesApi.hold(docId, files)` - document components report the files they show from this device, so they go along with a copy; `heldFiles(docId)`, `hand(docId, files)` (for `take`/`takeAll` of a document about to open). `StageApi.openDoc`, `prepareDoc` (with `StageDocOpenOptions` `seed`/`files`) and `drafts`. Menu placement `stage-doc` (`items(tile, doc)`, `menuSectionItems(app, placement, tile, doc)`). `AppComponent.save: false` keeps a type out of the library. `SyncSnapshot.room`/`id`/`self`: `seed` signs the own signed records again for the copy and leaves out those of others. All optional, missing before 2026-10-31.
- Several files at once: `AppDocumentFiles.multiple` opens files dropped or picked together that a document type takes as one document of it (a photo album), `StageFilesApi.openAll(files, opt)` does that for a list, `StageFilesApi.takeAll(docId)` hands the component all its files (optional, missing before 2026-10-31: fall back to `take`).
- Prepared stage documents: `SyncApi.setLocal(id)` keeps objects in the tab (not sent to the peers), `SyncApi.snapshot(id)` / `seed(id, snapshot)` copy a document's content under another id (types `SyncSnapshot`, `SyncSnapshotObject`); all optional, missing before 2026-10-31. `AppComponent.prepare: false` keeps a `presentation` type out of preparing. Placement `users-footer`: below the people list.
- Menu entries show the key of the shortcut doing the same: `AppMenuItem.shortcutId` (filled into `shortcut` by `menuSectionItems()`), `menuShortcut(app, id)` for menus built directly, `AppComponentSidebar.shortcutId` for sidebar tabs; `state.shortcuts.keyFor(id)` / `labelFor(id)` (`AppShortcutsApi`) while the plugin `shortcuts` runs; `tooltipShortcut(app, text, id)` for button tooltips.
- `StreamView` prop `detached` and `VideoView.detached`: a view outside the page (a picture-in-picture window) still counts as seen while the page is hidden, so the sender keeps sending in full.
- Room layouts: a `stage-container` component with `name` and `title` is a layout in place of the stage, picked per device in the stage settings (`state.stageLayout`); `chooseStageLayout`, `computedStageLayouts()`, `computedStageLayout()` and `STAGE_LAYOUT_DEFAULT` for hosts and settings.
- `StreamView`: plays a participant's camera or screen like the stage (sound, autoplay retry, late tracks, size report for the sender), with a slot for avatar and labels (`StreamViewSlot`).
- `PluginErrorBoundary`: a failing component of another plugin shows a fallback or nothing instead of breaking the room.
- Public state for layouts: `state.people` (`PeopleApi`: name, picture, media by peer id), `state.speaker` (`SpeakerState`), `state.stage` (`StageApi`: open documents, `closeDoc`, and `isAvatar`/`setAvatar` for "Avatar in the toolbar").
- Receive guards for shared state: `SyncedObject.setReceiveGuard?(guard)` checks every incoming change with its sender (`SyncOrigin`), `createSyncGuard({...})` builds one from field rules (`string` with `max`/`owner`, `number`, `boolean`, `map` with `byPeer`); unknown fields are dropped, a field never flips between value and record. Optional method: call it with `?.` for older Briefing.
- Signed shared state (minor version, additions only): `SyncedObject.signEntry?(path, entry)` and `signValue?(path, record)` sign with the participant's key, a guard checks with `ctx.verifyEntry?(path, entry)` / `ctx.verifyValue?(path, value)` (signer's peer id). Peer ids are derived from that key (`Room.peerLocalId`), so signatures prove their author also when it is not connected. `createSyncGuard` string rule `signed` (an empty string clears like `null`); guards may return a promise (`SyncReceiveGuard`). New event `RoomEvents.roomPeerOutdated`. Optional members: call them with `?.` for Briefing before 2026-10-30. Note for plugins that compare `users` entries: `visitors` values are tab certificates (strings) now, not `true` - test them for truthiness.
- `ctx.i18n.t(key, named?)` takes named parameters, `ctx.i18n.locale()` returns the current UI language.
- A plugin whose `requires` are not all active is no longer set up (before: set up anyway, with an error in the log); `hasPlugin()` answers `false` for it.
- `TrackStats.latencyMs`: for received audio, about how long its sound takes from the sender to the playout (half the round trip plus the jitter buffer).
- `StageFilesApi.addTarget(target)` with `StageFileTarget`: somewhere else a file dropped on the room window can go (e.g. the chat), offered next to the document types; `StageFileOpenOptions.targets` asks with them.
- `AppDocumentFiles.rate(file)` (optional): how well a document type suits a file by its content; when several take the file, the clearly best rated one is the suggested choice.
- `StageFilesApi.open(file, opt)` with `StageFileOpenOptions`: `type` opens as that document type without asking, `replace` closes another document once the new one is open.

- `MediaManager.openUnprocessedAudio()` (optional): a second track of the microphone in use without echo cancellation, noise suppression and automatic gain, e.g. for a lossless recording; `undefined` on iPhone/iPad.
- `MediaManager.setAudioUnprocessed(on)` (optional): send the call's own microphone without processing while `on`, where a second stream is not possible.
- `ctx.addLeaveGuard(() => reason | undefined)` (type `AppLeaveGuard`): say what would be lost if the page closed or the room were left now. The app asks before closing the tab and, when leaving the room within the app, lists every reason. `setupTestPlugin` returns `leaveGuards` and `leaveReasons()`.
- `AppMenuSection.joinPrevious`: a group of menu entries continues the one before it, without a separator.
- `VirtualFileSource.whenWanted(start)` (`serveVirtualFile()`): optional pacing of buffering ahead - the service worker holds back a request that reads on after a shortened response until it resolves.
- `TranslatorApi` (`state.translator`) with `TranslatorPair`: translation in the participant's browser, provided by an engine plugin. `pairs`, `canTranslate(from, to)` and `translate(text, { from, to })`; models load from the instance on first use.
- `TranscriberApi.live` and `.transcribeInterim(pcm, { language })`: interim text of an utterance still being spoken, for words shown while they are said. Never queued and never loads a model - it answers `undefined` at once while the engine is busy or its model is too slow (`live` false), so finished utterances never wait. Both optional.
- `addMenuSection({ placement: 'stage-tile' })`: entries in the **...** menu of a camera or screen tile; `items(tile)` gets its `StageTileProps` and returns nothing for tiles it does not care about.
- `RoomVisitor.getTrackStats(track)` (type `TrackStats`): codec, size, frame rate, byte counter and encoder of the RTP streams carrying a track to or from that peer, for diagnostics, with the path of the connection (`route`) and `sfu` when it runs through a media server (LiveKit). `SendParameters.codecs`: preferred video codecs of a stream's owner.
- `AppComponent.fixedLayout` (sidebar tabs): by default the sidebar now scrolls a page together with its title, so a page must not scroll itself (no `height: 100%` plus own overflow). A page that fills the sidebar height and scrolls its parts itself (a list above fixed actions) sets `fixedLayout: true`.
- `deviceStorage` (type `DeviceStorageLike`) and `deviceRemembered`: storage for settings of this device, to use instead of `localStorage` (with vueuse: `useStorage(key, initial, deviceStorage)`). It follows the participant's "Remember on this device": on, it is localStorage; off, the tab's sessionStorage, gone when the tab closes. A device that remembers nothing empties localStorage at start and when the page goes, so settings written there directly do not last.
- `AppComponent.files` (type `AppDocumentFiles`: `extensions`, `types`, `maxSize`, `action`) on a `presentation` component: the files this document type shows. A file dropped on the room window, picked with "Open file..." in the stage menu or sent from the chat opens a new document of it; the component takes the file once with `state.stageFiles.take(docId)` (`StageFilesApi`, also `typesFor(file)` and `open(file)`; `StageFileInfo`) and shares it as if picked there.
- `PointerLayer` prop `contentBox` (a `PointerBox`): content the plugin places itself - a map, a zoomable canvas - tells the laser pointer where it is drawn right now, in surface pixels; each participant's own box, so a dot lands on the same spot whatever their pan and zoom. Pointer positions now carry nine decimals instead of four.
- `PointerApi.pointing` (optional): the laser points or draws right now (switched on, `L` or Space held) - a surface with own drag gestures leaves them to the laser meanwhile.
- `TranscriberApi.models`, `.model` and `.setModel(id?)` with the type `TranscriberModel` (`id`, `label`, `sizeMb`): an engine may offer the participant a choice of speech models; optional, engines without a choice leave them out.
- `MediaManager.setVideoProcessor(processor)` with the types `VideoProcessor` and `ProcessedVideoTrack`: a plugin turns the camera's track into the one that is sent (background effects, filters). The media plugin disposes the copy, mirrors mute onto it and falls back to the camera when the processor resolves `undefined` or calls `fail()`.
- `AppMenuSection` placement `camera`: entries in the camera menu of the toolbar button and the lobby, below the cameras.
- `AppComponent.visible`: a component (e.g. a sidebar tab) shows only while this returns `true`, read reactively where components are listed.
- `TranscriberApi` (`state.transcriber`) with `TranscriberStatus`, `TRANSCRIBER_SAMPLE_RATE` and `TRANSCRIBER_MAX_SECONDS`: speech to text in the browser, provided by an engine plugin, used by plugins that write down what is said. `transcribe(pcm, { language })` takes mono 16 kHz PCM and answers in order with a `TranscriberResult` (`text`, and the `language` used - detected when none was given). `label` tells what runs ("Whisper large v3 turbo (GPU)").
- `ctx.notify(notice) => close()` and the type `AppNotice`: a short notice (toast), shown below the room's status pills. Same `id` replaces the shown notice, the plugin's notices close with it. `setupTestPlugin()` records the open ones in `notices`.
- `CameraFacing` (`'user' | 'environment'`), `MediaState.videoFacing` (where the running camera points, `undefined` if unknown) and `MediaManagerDeviceInfo.facing`. Mirror the own camera only while `videoFlip` is on and `videoFacing !== 'environment'`.
- `ModerationApi` (`state.moderation`): `canEdit` (this participant may manage and edit stage documents - in a moderated room moderators and presenters; document plugins show their content read-only while it is `false`), `mayEdit(peerId)` (the same for a peer, for receiver-side checks) and `mayPoint(peerId)` (laser pointer: everybody but viewers). Read them optionally (`app.state.moderation?.canEdit ?? true`) to keep running on hosts without them. The template's counter follows `canEdit`.
- `ctx.addShortcuts(shortcut | shortcut[])`: keyboard shortcuts (`AppShortcut`: `id`, `title`, `group`, `keys`, `action` or `hold: { down, up }`, `when`, `allowInEditable`, `allowOnControls`, `repeat`, `priority`), dispatched by the app's `shortcuts` plugin with central guards, listed in its `?` overview, removed with the plugin or by the returned function. `ctx.shortcuts` lists all registered ones. `setupTestPlugin()` returns them as `shortcuts`. Types `AppShortcut`, `AppShortcutEntry`, `AppShortcutHold`.
- `announce(text)`: read a short text to screen reader users (polite live region), e.g. the new state after a shortcut.
- `state.openDataChannel(room, { name })`: an end-to-end encrypted data channel to every participant (`PeerDataChannel`: `send`, `sendAll`, `visitors`, events `dataFrame`/`dataVisitorEnters`/`dataVisitorLeaves`).
- `setupFileTransport(channel)`: share a file of this tab (`offer`, `withdraw`) and fetch byte ranges of files others share (`fetchRange`), nothing uploaded. `createRangeReader()` reads a remote file in cached, prefetched blocks on top of it. Types `FileTransport`, `RangeReader`, `PeerDataChannel`, `OpenPeerDataChannel`.
- `PointerLayer`: the laser pointer (plugin `pointer`) over content the plugin shows, e.g. a video or a PDF page. Pointers are matched by a `target` id and placed in content coordinates (`media`/`contentSize` + `fit`), so they sit on the same spot for everybody. Types `PointerApi` (`AppState.pointer`), `PointerFit`, `PointerSize`.
- `AppComponent.keepClear` (placement `presentation`): participant thumbnails are laid out beside the document instead of over it, e.g. for a video player with controls at the bottom.
- `serveVirtualFile()`: serve bytes the plugin provides (e.g. a video streamed from a peer) as a same-origin URL through the service worker, with range requests for seeking.
- README and `AGENTS.md`: how to debug a plugin inside a local Briefing (`--sourcemap`, `Logger` output, admin area).

## 0.1.0 - 2026-10-07

- Plugin API (`briefing-plugin-sdk`): plugin base classes and contexts, placements and menus, `getAppContext`, events, room/peer/media types, stream-name helpers, shared state (`SyncApi`), translations (`ctx.addLocaleMessages`), and `z`, `Logger`, `uuid`, `uuidShort`.
- `briefing-plugin-sdk/vite`: `briefingPlugin()` builds the plugin folder (`plugin.js`, checked `plugin-manifest.json`).
- `briefing-plugin-sdk/testing`: `setupTestPlugin()`, `provideAppContext()`.
- `AGENTS.md`: instructions for coding agents (rules, skeleton, verify loop).
