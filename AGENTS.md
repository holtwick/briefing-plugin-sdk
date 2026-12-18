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

## Verify - always run before you finish

```sh
npm run check   # vue-tsc + vitest + vite build
```

- Tests use `setupTestPlugin(Plugin, { manifest })` from `briefing-plugin-sdk/testing`: it runs `setup()` like the app, checks the manifest (and that `name` equals its `id`) and records components, menu sections and translations. Errors in `setup()` fail the test.
- `vite build` writes `dist/` - the complete plugin folder, including the checked `plugin-manifest.json`. A manifest typo fails the build.

## Run it in Briefing

```sh
npm run dev     # vite build --watch --sourcemap, plus the dev server for /_dev
docker run -p 8080:8080 \
  -v "$PWD/dist:/app/data/plugins/com.example.countdown" \
  -e APP__THIRD_PARTY_PLUGINS=true -e APP__PLUGINS_ON=com.example.countdown \
  -e AUTH=dev holtwick/briefing-pro
```

Open http://localhost:8080, reload after each rebuild. Without Docker, `npm run dev` opens https://beta.brie.fi/_dev, where a person clicks **Load plugin** once (in Chrome, Edge or Firefox; Safari blocks the dev server, there the person picks `dist/` on the page); from then on each build loads by itself. An agent cannot do that click: run `npm run check` and leave the browser to the person (`BRIEFING_OPEN=0` keeps it closed). The admin area (`/_admin`, token from `AUTH`) shows why a plugin does not load. `--sourcemap` lets the browser's developer tools show your sources (breakpoints, readable stack traces); `localStorage.zeed = '*'` in the browser console, then reload, prints the `Logger` output. Note: `data/plugins/` and `APP__THIRD_PARTY_PLUGINS` need a Briefing release from October 2026 or later.

## Responsibility

Third-party plugins run at the operator's own risk. Briefing's principles and privacy statement cover only Briefing's own code and plugins; a published plugin is not reviewed or endorsed by Briefing.
