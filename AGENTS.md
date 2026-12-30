# Building a Briefing plugin - instructions for coding agents

Briefing (https://brie.fi) is an end-to-end encrypted video chat in the browser. A plugin adds UI and behavior to it: a document type on the stage, a toolbar button, a sidebar tab, a settings panel, ... This file is all you need to build one. The authoritative API is the type declarations in `node_modules/briefing-plugin-sdk/dist/*.d.ts` - every export has TSDoc; read them before guessing.

## Rules

1. Import plugin code only from `briefing-plugin-sdk`, `vue` and `yjs` (plus libraries you bundle yourself). Never import Briefing's own sources or internal packages. `z`, `Logger`, `uuid`, `uuidShort` come from `briefing-plugin-sdk`.
2. The plugin id is reverse-DNS (`com.example.countdown`). It is the `id` in `plugin-manifest.json`, the `name` of the plugin class, and the prefix of all your i18n keys, sync ids, data channel labels and event names.
3. `src/index-client.ts` default-exports the plugin class (`implements AppPlugin`); `setup(ctx)` registers everything.
4. All user-visible text is an i18n key under the plugin id, with strings in `src/locales/<lang>.json` (at least `en.json`), registered via `void ctx.addLocaleMessages(import.meta.glob('./locales/*.json'))`.
5. Content Security Policy: no `eval`/`new Function`, no inline event handler attributes, no `javascript:` URLs. An external host you contact comes from your config: name the config keys holding such URLs under `csp` in `plugin-manifest.json` (e.g. `"csp": {"connect": ["tilesUrl"]}`), and the server allows the origin of whatever URL the operator configures there. Anything else must be added by the operator to `HTTP__CSP_ALLOWED_DOMAINS` (WebSockets included; script hosts are never allowed either way).
6. Exchange data with other participants only through the provided encrypted channels: `ctx.state.sync` (`getMO` for plain objects, `getYDoc` for Yjs), or `RoomVisitor.getRpc`/`getDataChannel`. Never send room content to a server. Every `getMO` object gets a receive guard (`obj.setReceiveGuard?.(createSyncGuard({ ... }))`, see README): fields keep their type and length. A field that names its author (`owner`, `by`) is signed: write it with `obj.signValue?.(path, record)` (or `signEntry` for records) and guard it with the rule `signed: true` (or `ctx.verifyEntry`/`verifyValue` in an own guard).
7. Keyboard: never add your own `keydown` listener on `window`/`document`. Register keys with `ctx.addShortcuts({ id: '<plugin id>.<name>', title, keys, action | hold, when })`; the app guards text fields and dialogs, lists them in its `?` overview and lets operators turn single keys off. Use `when` for "only while my document is shown" and a `priority` above 0 for keys that should win over the app's meaning of the same key then. Keys for a stage document (paging, stepping) take `scope: 'presentation'`: the document component sets `app.state.keyTarget` to a `markRaw({ plugin, docId, ready, go })` of its own on mount, `pointerdown` and `focusin` (and clears it on unmount if still its own), and the keys go to whichever document was clicked last, across plugins, without counting as a conflict with other plugins' arrows. Repeat the check in `when` (`state.keyTarget?.plugin === pluginName && state.keyTarget.ready()`) for Briefing before 2026-11-28.
8. Notices: show events ("Time is up", "Upload failed") with `ctx.notify({ id, mode, title, message, timeout })`, never a toast or floating box of your own; the app stacks them below the room's status pills. Something that lasts as long as a state (running, recording) is a `room-status` component with class `room-status-pill` instead.
9. Problems the operator should know about but nobody reports ("the background map cannot be drawn: no WebGL") are counted with `ctx.count?.('<word>.<word>')` and listed under `counts` in `plugin-manifest.json` - the server takes no other keys. Only a number per day reaches the statistics, never details about the participant; no own reporting to a server, no Sentry.
10. Settings of this device (last tool, colors, a picked option) go through `deviceStorage` from `briefing-plugin-sdk`, never `localStorage` directly: it follows the participant's "Remember on this device" and keeps nothing beyond the tab on a borrowed computer. With vueuse: `useStorage(key, initial, deviceStorage)`.
11. Everything `setup()` starts ends with the plugin: Briefing disposes a plugin and sets it up again while the app runs (developer mode does that for every new build). What goes through `ctx` is removed for you: `addComponent`, `addMenuSection`, `addShortcuts`, `addLeaveGuard`, `notify`, `ctx.on`, `ctx.addRoute(route)`, `ctx.onBeforeRoute(guard)`/`ctx.onAfterRoute(hook)`, `ctx.scope(() => { watch(...); return useOnline() })` for watchers and composables outside a component (only what starts before the function returns) and `ctx.setState('myApi', api)` for something you publish in the app state. Everything else goes on `ctx.dispose`: `ctx.dispose.add(() => window.removeEventListener(...))`, `ctx.dispose.interval(fn, ms)`, resetting module variables you filled, closing workers and observers. Work in a room goes on the `dispose` that `appDidEnterRoom` hands you. Use `ctx.on(...)`, never `ctx.emitter.on(...)`. Components clean up in `onBeforeUnmount`.

## Skeleton

```ts
// src/index-client.ts
import type { AppPlugin, AppPluginContext } from 'briefing-plugin-sdk'
import { defineAsyncComponent } from 'vue'

import { pluginName } from './_types'

export default class implements AppPlugin {
  name = pluginName

  async setup(ctx: AppPluginContext) {
    void ctx.addLocaleMessages(import.meta.glob('./locales/*.json'))
    ctx.addComponent({
      placement: 'presentation', // see AppComponentPlacement for all places
      title: `${pluginName}.title`,
      component: defineAsyncComponent(() => import('./components/main.vue')),
    })
  }
}
```

```ts
// src/_types.ts - config schema and global type augmentations
import { z } from 'briefing-plugin-sdk'

export const pluginName = 'com.example.countdown'

export const configSchema = z.object({
  seconds: z.number().default(60).describe('Length of the countdown'),
})

declare global {
  interface AppConfig {
    [pluginName]: z.infer<typeof configSchema>
  }
}
```

In a Vue component, get the app with `getAppContext()` (or `inject<AppGlobalContext>('app')` if the component must also run standalone). For a stage document (`placement: 'presentation'`) the component gets the prop `docId`; keep shared state under `documentSyncId(pluginName, docId)`:

```ts
const app = getAppContext()
const shared = app.state.sync!.getMO(documentSyncId(pluginName, props.docId), { count: 0 })
// What the others may write: one whole number, nothing else
shared.setReceiveGuard?.(createSyncGuard({ count: { type: 'number', integer: true } }))
const state = shared.value
state.count++ // every participant sees it
```

A stage document that shows files declares them, so a file dropped on the room window opens it (`files: { extensions: ['gpx'], types: ['application/gpx+xml'], maxSize }` on `addComponent`). The component takes that file once and shares it like one picked in the document:

```ts
const handed = app.state.stageFiles?.take(props.docId)
if (handed) doShareFile(handed)
```

In a moderated room a stage document is read-only for participants and viewers: disable editing while `app.state.moderation?.canEdit ?? true` is `false` (missing means allowed).

A room layout replaces the stage: `placement: 'stage-container'` with a unique `name` and a `title`, picked by the participant in the stage settings. Read people from `state.visitors`/`state.streamsLocal`/`state.people` (plus `state.stageExtras`), speakers from `state.speaker`, documents from `state.stage`; play streams with `StreamView` and wrap other plugins' components in `PluginErrorBoundary` (details in README, "A room layout").

Extension points (augment in `_types.ts` with `declare global`): `AppConfig` (your config), `AppState` (shared app state), `AppEmitterFunctions` (events, prefix names with something unique).

## Recipes

**Context in components.** Components get `app` (`AppGlobalContext`) from `getAppContext()`, one object shared by all plugins. `ctx.notify`, `ctx.addShortcuts`, `ctx.count` and `ctx.addLeaveGuard` belong to your plugin (the app prefixes ids with its name and removes everything with it), so they exist only on the context `setup(ctx)` gets. Call them from `setup()` where you can. For a component, hand over just the function it needs through a module:

```ts
// src/lib/notify.ts
import type { AppNotice } from 'briefing-plugin-sdk'
import { shallowRef } from 'vue'
export const notify = shallowRef<(notice: AppNotice) => void>()
// index-client.ts, in setup():    notify.value = notice => void ctx.notify(notice)
//                                 ctx.dispose.add(() => (notify.value = undefined))
// a component:                    notify.value?.({ id: 'done', mode: 'warn', title: app.i18n.t(`${pluginName}.done`) })
```

**Own events.** Declare them in `_types.ts` with a plain name prefixed by your plugin (`countdownDone: (docId: string) => void` in `interface AppEmitterFunctions`), not a template literal type, and emit with `app.emitter.emit('countdownDone', docId)`.

**Own peer id.** `app.state.room?.peerLocalId`. Peer ids of the others are the keys of `app.state.visitors`.

**Only moderators may do X.** Hiding the controls (`app.state.moderation?.canEdit ?? true`) protects the UI only; any client can still write the shared object. To enforce it, write the field signed and check the author on receipt:

```ts
// writing (an action only moderators see)
shared.value.run = await shared.signValue!(['run'], { endsAt, by: app.state.room?.peerLocalId })
// receiving: only signed values whose signer may edit
shared.setReceiveGuard?.(
  createSyncGuard({
    run: { type: 'string', signed: true, owner: v => parseRun(v)?.by },
  }),
)
// and when showing it: ignore a value whose author fails app.state.moderation?.mayEdit(by)
```

`signValue(path, record)` returns the string to store in a `string` field. `owner` returns the peer id that must have signed it, `undefined` lets anybody who signs it through. Outside moderated rooms `mayEdit` is `true` for everybody.

**Time.** There is no shared clock. Device clocks usually agree within a second, but can be off by minutes (peers up to 10 minutes apart still join). Share a point in time as epoch milliseconds (`endsAt`) and accept that; never share "seconds left" that every peer counts down on its own. Timers in a background tab run at most once a second or slower: compute what to show from `Date.now()` on each tick instead of counting ticks.

**Lifecycle.** A stage document component is mounted while its document is open and unmounted when it closes or the participant leaves; it may also be mounted again when the stage layout changes. Clear intervals and listeners in `onBeforeUnmount`. A participant who joins later gets the shared state as it is now, so derive everything from it.

**Shortcuts for a stage document.** Register in `setup()` with `scope: 'presentation'`; the component makes itself the key target (see `AppKeyTarget` in the .d.ts for the full snippet):

```ts
ctx.addShortcuts({
  id: `${pluginName}.toggle`,
  title: `${pluginName}.toggle`,
  keys: 'Shift+T',
  scope: 'presentation',
  when: () => ctx.state.keyTarget?.plugin === pluginName,
  action: () => ctx.state.keyTarget?.go('toggle'),
})
// component: markRaw({ plugin: pluginName, docId, ready: () => true, go: cmd => cmd === 'toggle' && doToggle() })
```

`go` gets the word your `action` passes. A binding without Mod, Ctrl or Alt counts as a single key, and the operator can switch those off; use one for convenience, not as the only way to an action.

**A status pill.** Something that lasts (a running countdown) is a `room-status` component: one line, a `button` or `div` with class `room-status-pill`, rendering nothing while there is nothing to show.

**Template.** The example (a counter) is meant to be replaced, including its keys and config in `index-client.spec.ts`. `src/client/development.vue` provides a stand-in `app` for `npm run standalone`; when your component uses more of `app` (emitter, room, keyTarget), extend the stand-in, otherwise only standalone mode breaks. That is why the template's component uses `inject('app')`; new components can use `getAppContext()` if they need no standalone mode.

**Testing moderation.** `setupTestPlugin(Plugin, { manifest, state: { moderation: { canEdit: false, mayEdit: () => false, ... } as any } })`. What actually syncs between peers is only testable in Briefing: `npm run dev`, then **Offer in room** on beta.brie.fi to try it with a second browser.

## What you can use

The full list with one line per item is in `node_modules/briefing-plugin-sdk/README.md` ("What a plugin can do"); the TSDoc in `dist/*.d.ts` is the reference. Pick from these before you build something of your own:

- Places (`addComponent`, `AppComponentPlacement`): `presentation` (stage document), `stage-container` (room layout), `stage-overlay`, `stage-tile`, `stage-tile-badge`, `room-status` (pill), `toolbar-left`/`-middle-left`/`-middle-right`/`-right`, `sidebar-right` (tab), `users-header`/`-item`/`-footer`, `settings`, `settings-call`, `lobby-form`, `welcome-middle`, `page-corner`, `bye`, `admin`, `admin-nav`, `app-addition`.
- Menus (`addMenuSection`): `stage`, `camera`, `stage-tile`, `stage-doc`. Keys: `addShortcuts`. Notices: `notify`, `announce`. Before leaving: `addLeaveGuard`. Pages: `addRoute`, `onBeforeRoute`, `onAfterRoute`.
- Shared state: `state.sync.getMO`/`getYDoc` with `documentSyncId`; `signValue`, `setReceiveGuard`, `createSyncGuard` for state only its owner may change.
- Data: `state.openDataChannel`, `setupFileTransport` (files from tab to tab), `serveVirtualFile` (bytes as a URL).
- Room: `state.visitors`, `state.people`, `state.speaker`, `state.moderation`, `state.stage`, `state.stageFiles`, `state.pointer` with `PointerLayer`, `state.transcriber`, `state.translator`.
- Media: `state.media.manager` (`setVideoProcessor`, `setCaptureLimit`, `openUnprocessedAudio`, `setPlaybackMuted`), `StreamView`.
- Settings: `configSchema` (instance), `deviceStorage` (this device), `ctx.i18n`, `ctx.count`.

Not possible: server code, code from other hosts, sending room content to a server.

## Verify - always run before you finish

```sh
npm run check   # vue-tsc + vitest + vite build
```

- Tests use `setupTestPlugin(Plugin, { manifest })` from `briefing-plugin-sdk/testing`: it runs `setup()` like the app, checks the manifest (and that `name` equals its `id`) and records components, menu sections and translations. Errors in `setup()` fail the test.
- `vite build` writes `dist/` - the complete plugin folder, including the checked `plugin-manifest.json`. A manifest typo fails the build.

- `npm run release` runs the check and writes `release/<id>-<version>.zip` plus its SHA-256, the archive an operator unpacks in `data/plugins/`. The version comes from `plugin-manifest.json`. Pushing a tag `v<version>` to GitHub makes a release with both files (`.github/workflows/release.yml`). Raise the version, tag or push only when the person asks for a release.

## Run it in Briefing

```sh
npm run dev     # vite build --watch --sourcemap, plus the dev server for /_dev
docker run -p 8080:8080 \
  -v "$PWD/dist:/app/data/plugins/com.example.countdown" \
  -e APP__THIRD_PARTY_PLUGINS=true -e APP__PLUGINS_ON=com.example.countdown \
  -e AUTH=dev holtwick/briefing-pro
```

Open http://localhost:8080, reload after each rebuild. Without Docker, `npm run dev` opens https://beta.brie.fi/_dev, where a person clicks **Load plugin** once (in Chrome, Edge or Firefox; Safari blocks the dev server, there the person picks `dist/` on the page; an ad blocker such as uBlock Origin can block it too and has to be off for that page); from then on each build replaces the running one by itself, without a page reload (rule 11 is what makes that clean). An agent cannot do that click: run `npm run check` and leave the browser to the person (`BRIEFING_OPEN=0` keeps it closed). The admin area (`/_admin`, token from `AUTH`) shows why a plugin does not load. `--sourcemap` lets the browser's developer tools show your sources (breakpoints, readable stack traces); `localStorage.zeed = '*'` in the browser console, then reload, prints the `Logger` output. Note: `data/plugins/` and `APP__THIRD_PARTY_PLUGINS` need a Briefing release from October 2026 or later.

## Responsibility

Third-party plugins run at the operator's own risk. Briefing's principles and privacy statement cover only Briefing's own code and plugins; a published plugin is not reviewed or endorsed by Briefing.
