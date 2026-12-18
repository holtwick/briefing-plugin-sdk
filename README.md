# briefing-plugin-sdk

Build plugins for [Briefing](https://brie.fi), the end-to-end encrypted video chat: the plugin API, a Vite preset that produces the plugin folder, and test helpers. Start from [`template/`](https://github.com/holtwick/briefing-plugin-sdk/tree/main/template) in the [repository](https://github.com/holtwick/briefing-plugin-sdk).

Building with a coding agent? [AGENTS.md](AGENTS.md) has the rules, a skeleton and the verify loop; it ships with the package and the template.

Third-party plugins run at the operator's own risk: Briefing's principles and privacy statement cover only Briefing's own code and plugins. A Briefing instance loads them from `data/plugins/<id>/` only with `APP__THIRD_PARTY_PLUGINS=true`.

## Quick start

```sh
npm create briefing-plugin my-plugin
cd my-plugin
npm install
npm run dev
```

`npm create briefing-plugin` (the same as `npx briefing-plugin-sdk create`) makes a project from the template (an example plugin: a shared counter on stage) with the id `com.example.my-plugin`; `--id` and `--name` set others (after `--`: `npm create briefing-plugin countdown -- --id com.example.countdown`). `npm run dev` rebuilds the plugin on every change and opens https://beta.brie.fi/_dev, which offers to load it into your browser. After one click on **Load plugin** it runs there, and every new build is loaded by itself. Nothing is uploaded, other participants do not get it, and you need no account or admin access. `BRIEFING_URL=http://localhost:8080 npm run dev` uses another instance (it needs the `devmode` plugin), `BRIEFING_OPEN=0` leaves the browser closed.

## Entry points

| Import                        | Use                                                     |
| ----------------------------- | ------------------------------------------------------- |
| `briefing-plugin-sdk`         | Plugin code: types, `getAppContext`, `z`, `Logger`, ... |
| `briefing-plugin-sdk/vite`    | `briefingPlugin()` for `vite.config.ts`                 |
| `briefing-plugin-sdk/testing` | `setupTestPlugin()` for Vitest                          |

Import plugin code only from `briefing-plugin-sdk`, `vue` and `yjs`. The Briefing app provides these three at runtime through its import map; the build never bundles them, so a plugin runs on the app's own instance.

## A plugin

```text
my-plugin/
  plugin-manifest.json   { "id": "com.example.countdown", "name": "Countdown", "version": "1.0.0" }
  vite.config.ts
  src/index-client.ts    default export: the plugin class
  src/locales/en.json    { "title": "Countdown" }
```

```ts
// src/index-client.ts
import type { AppPlugin, AppPluginContext } from 'briefing-plugin-sdk'
import { defineAsyncComponent } from 'vue'

const pluginName = 'com.example.countdown' // = id in plugin-manifest.json

export default class implements AppPlugin {
  name = pluginName

  async setup(ctx: AppPluginContext) {
    void ctx.addLocaleMessages(import.meta.glob('./locales/*.json'))
    ctx.addComponent({
      placement: 'presentation', // a document type on stage
      title: `${pluginName}.title`, // i18n key, from src/locales
      component: defineAsyncComponent(() => import('./countdown.vue')),
    })
  }
}
```

A `presentation` component of an external plugin runs in its own stacking context, so its z-indices never cover the stage's tile buttons. While its tile is minimized, the stage shows a placeholder with the title instead of mounting the component - keep the document's state in the shared doc, not in the component.

A document type that shows files lists them in `files` (extensions, MIME types, `maxSize`, optional `action` label): a file dropped on the room window, picked with "Share file..." in the stage menu or sent from the chat then opens a new document of it. The component gets that file once from `app.state.stageFiles?.take(props.docId)` and shares it as if the participant had picked it in the document. Received files often carry no useful MIME type - list the extensions too. When several document types take a file, the participant chooses; `files.rate(file)` lets a type say from the content how well it suits (higher is better), and the clearly best rated one is offered as the suggestion. `stageFiles.open(file, { type, replace })` opens a file as a given type without asking, optionally in place of another document (the same file shown another way). A plugin that takes files in another way - the chat sends them - offers itself for files dropped on the room window with `app.state.stageFiles?.addTarget({ name, action, accepts?, take })` while in the room (the returned function removes it); the participant is then asked, the target listed after the document types.

Settings of this device - the last tool, a color, a picked option - go through `deviceStorage` instead of `localStorage` (with vueuse: `useStorage(key, initial, deviceStorage)`). It follows the participant's "Remember on this device": on a borrowed computer they live only in the tab and are gone when it closes; `localStorage` written directly is emptied there anyway.

In a moderated room only moderators and presenters change stage documents; for everybody else a document is read-only. Ask `app.state.moderation?.canEdit ?? true` (missing on hosts without the `moderation` plugin or older ones: allowed) and switch editing off while it is `false` - e.g. `editor.setEditable(canEdit)`, `disabled`, no edit buttons. The shared doc itself does not know who wrote a change, so this is the honest-client rule; `state.moderation.mayEdit(peerId)` checks a peer id your plugin wrote next to a value (e.g. who changed a shared setting) on the receiving side.

Shared state (`app.state.sync.getMO`) can be written by anybody in the room. Say what your fields may hold with a receive guard, set right after `getMO`: everything else a peer sends is dropped before it merges.

```ts
import { createSyncGuard, documentSyncId, getAppContext } from 'briefing-plugin-sdk'

const shared = getAppContext().state.sync!.getMO<DocState>(documentSyncId(pluginName, props.docId), {})
shared.setReceiveGuard?.(
  createSyncGuard({
    // The file only as signed by the participant it names as owner
    file: { type: 'string', signed: true, owner: v => parseFileInfo(v)?.owner },
    page: { type: 'string', max: 512 },
    control: { type: 'string', test: v => v === 'owner' || v === 'all' },
    // One entry per peer, written only by that peer
    pointers: { type: 'map', byPeer: true, entry: { type: 'string', max: 4096 } },
  }),
)
const doc = shared.value

// Put up a file: signed with our key, so the others take it as ours only
doc.file = (await shared.signValue?.(['file'], info)) ?? JSON.stringify(info)
```

Keep a field one type: a string stays a string (JSON for values that belong together), a record stays a record - a peer turning a scalar into a record would make it unwritable for everybody. For other shapes write the guard yourself (`SyncReceiveGuard`: changes in, allowed changes out; it may be async). Fields that name an author (`owner`, `by`) should be signed: `shared.signEntry?.(path, entry)` / `signValue?.(path, record)` sign with the participant's key, `ctx.verifyEntry?.(path, entry)` / `verifyValue?.(path, value)` in a guard return who signed it. Peer ids are derived from those keys, so a signature holds whether its author is connected or not; unsigned fields can still be passed on in the name of somebody who is not connected. Yjs documents (`getYDoc`) cannot be guarded, a Yjs update names no author. `?.` keeps the plugin running on Briefing before 2026-10 (no guards) and before 2026-10-30 (no signatures).

## A room layout

A plugin can replace the stage as a whole: a `stage-container` component with a unique `name` and a `title` (i18n key) is a room layout. The participant picks it in the stage settings, kept per device in `app.state.stageLayout`; the app shows only the chosen one and falls back to the stage (`STAGE_LAYOUT_DEFAULT`) when it is missing or does not fit the room (`roomModes: ['video']`). Toolbar, menus and opening documents stay with the stage plugin.

```ts
ctx.addComponent({
  placement: 'stage-container',
  name: 'com.example.circle',
  title: 'com.example.circle.title',
  roomModes: ['video'],
  component: defineAsyncComponent(() => import('./circle.vue')),
})
```

The layout gets no props and reads the room from the app state:

- people: `state.visitors` (remote peers and their `streamsRemote`), `state.streamsLocal` and `state.media.stream` (own streams); `state.people?.nameOf/iconOf/mediaOf(peerId)` for names, pictures (safe for `src`) and microphone/camera, the own peer id included; `state.stageExtras` (cameras without a peer behind them, e.g. the demo mode - show them after the visitors, with their `name`)
- speakers: `state.speaker?.level/speaking/active`
- documents: `state.stage?.docs` (render the `presentation` component named by `type` from `computedComponents('presentation')` with the prop `docId`), `mayEditDocs`, `closeDoc(id)`; people sitting in the toolbar (`isAvatar(peerId)` - leave out their main camera) and `setAvatar(peerId, on)`
- moderation: `state.moderation?.ignoresMediaOf/ignoresAudioOf/mayShare`

Play every camera and screen with `StreamView`: it plays the sound (autoplay retry, chosen speaker), picks up late tracks and reports the size it is seen at, so the sender sends just enough. Pass `view-size` when the element is scaled by a transform, and `detached` when it is shown outside the page (a picture-in-picture window: still seen while the tab is hidden). Decorations of other plugins come from `computedComponents('stage-tile')`/`('stage-tile-badge')` (props: `StageTileProps`), the entries of a camera's menu from `menuSectionItems(app, 'stage-tile', tile)`. Wrap components of other plugins in `PluginErrorBoundary`, so one failing does not take the room down. The in-tree plugin `bubbles` is a complete example.

```vue
<StreamView
  v-slot="{ videoOff }"
  :stream="stream"
  :view-id="id"
  :peer-id="peerId"
  :stream-name="streamName"
  video-class="circle-video"
>
  <img v-if="videoOff" :src="app.state.people?.iconOf(peerId)" alt="">
</StreamView>
```

## Build

```ts
// vite.config.ts
import Vue from '@vitejs/plugin-vue'
import { briefingPlugin } from 'briefing-plugin-sdk/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [Vue(), briefingPlugin()] })
```

`vite build` writes `dist/`: `plugin.js`, `plugin.css`, lazy chunks and the checked `plugin-manifest.json` - copy the folder to `/plugins/<id>/` of a Briefing instance. The manifest is validated strictly (unknown fields are errors here, typos would otherwise go unnoticed). `vite` without `build` stays a normal dev server for working on the plugin standalone.

Options: `entry` (default `src/index-client.ts`), `external` (more modules the app provides), `instance` (Briefing instance of the dev server, default env `BRIEFING_URL` or `https://beta.brie.fi`, `false` for none), `port` (default 5199), `open` (default `true`, env `BRIEFING_OPEN=0`).

## Debug

`npm run standalone` (`vite`) runs the plugin without Briefing, with your sources in the browser's developer tools.

To see it inside Briefing without installing anything, run `npm run dev` (the template's `vite build --watch --sourcemap`): besides `dist/` it serves the build on `http://127.0.0.1:5199` (to that page only) and opens the developer page of beta.brie.fi (`/_dev`). One click on **Load plugin** runs it in your browser, each new build reloads the page with it, and a running call is entered again. Chrome and Firefox may ask once whether the page may access devices on your network: allow it. Safari and every browser on iPhone and iPad block the dev server as mixed content (plain http on an https page); there only the build folder works. Without the dev server, `/_dev` also takes a build folder (Chrome and Edge keep it and follow new builds; Firefox and Safari read it once). Developer mode needs a normal window (no private mode). It is for testing: a finished plugin is installed by the operator in `/plugins/<id>/` of the instance.

For a full instance of your own, with the admin area and several participants, build into a local one and reload after each change:

```sh
npm run build -- --watch --sourcemap
docker run -p 8080:8080 \
  -v "$PWD/dist:/app/data/plugins/com.example.countdown" \
  -e APP__THIRD_PARTY_PLUGINS=true -e APP__PLUGINS_ON=com.example.countdown \
  -e AUTH=dev holtwick/briefing-pro
```

- `--sourcemap` writes `.map` files next to `plugin.js`: breakpoints and stack traces show your sources. Leave it out for the release build, unless you want to publish your sources with it.
- `Logger` output stays silent by default: `localStorage.zeed = '*'` in the browser console, then reload (`'com.example.*'` for your loggers only).
- The admin area (`/_admin`, token from `AUTH`) shows why a plugin does not load (manifest, version, module).

## Test

```ts
import { setupTestPlugin } from 'briefing-plugin-sdk/testing'

import manifest from '../plugin-manifest.json'
import Plugin from './index-client'

it('adds a stage document', async () => {
  const { components, config, emitter, messages } = await setupTestPlugin(Plugin, {
    manifest, // checked like the build does; plugin name must equal its id
    config: { seconds: 90 }, // raw config, parsed with the plugin's configSchema
  })
  expect(components.map(c => c.placement)).toEqual(['presentation'])
  expect(await messages('en')).toMatchObject({ title: 'Countdown' })
})
```

`setupTestPlugin` runs `setup()` the way the app does (real context class, config parsing, fresh event bus) and records components, menu sections, keyboard shortcuts (`shortcuts`, call their `action()` to try them), leave guards (`leaveGuards`, `leaveReasons()` says what they report right now) and translations. Errors of `setup()` fail the test. Further options: `state` (app state overrides), `activePlugins` (for `ctx.hasPlugin`). For components: `mount(Component, provideAppContext(ctx))` with `@vue/test-utils`.

## License

MIT, see [LICENSE](LICENSE).
