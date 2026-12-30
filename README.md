# briefing-plugin-sdk

Build plugins for [Briefing](https://brie.fi), the end-to-end encrypted video chat: the plugin API, a Vite preset that produces the plugin folder, and test helpers. Start from [`template/`](https://github.com/holtwick/briefing-plugin-sdk/tree/main/template) in the [repository](https://github.com/holtwick/briefing-plugin-sdk).

With a coding agent (Claude Code, Codex, Cursor, ...): create the project as below, open the folder in the agent and describe the plugin you want, for example "a countdown timer on the stage that everybody sees, started by a moderator". The project contains [AGENTS.md](AGENTS.md) (and a `CLAUDE.md` pointing to it) with the rules, what a plugin can use and the check the agent runs before it is done. You then load the result into Briefing with `npm run dev` and one click.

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

## What a plugin can do

A plugin registers Vue components at places in the app, adds entries to menus and keys, and uses the room's encrypted channels. Each item below names the export to look up; the TSDoc in `dist/*.d.ts` has the details.

### Places for components

`ctx.addComponent({ placement, component, ... })`, see `AppComponentPlacement`:

| Placement                                                                      | Where it shows                                                                                                                                       |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation`                                                                 | A document type on the stage (whiteboard, slides, a game). Any number open at once, each gets `docId`. `files` lets it open dropped or shared files. |
| `stage-container`                                                              | A room layout in place of the stage, picked by the participant in the stage settings                                                                 |
| `stage-overlay`                                                                | Above the stage, e.g. a hint or a countdown                                                                                                          |
| `stage-tile`, `stage-tile-badge`                                               | A layer over every camera and screen tile, or a small badge next to the name                                                                         |
| `room-status`                                                                  | A pill at the top right of the room, for state everybody should notice (a running timer, raised hands)                                               |
| `toolbar-left`, `toolbar-middle-left`, `toolbar-middle-right`, `toolbar-right` | Buttons in the room toolbar                                                                                                                          |
| `sidebar-right`                                                                | A tab in the sidebar, with `name` and `iconSvg`                                                                                                      |
| `users-header`, `users-item`, `users-footer`                                   | The people list: above it, in each row, below it                                                                                                     |
| `settings`, `settings-call`                                                    | A panel in the room settings, or a line in its "Call" card                                                                                           |
| `lobby-form`                                                                   | A field in the lobby before joining                                                                                                                  |
| `welcome-middle`, `page-corner`                                                | The start page, and the small controls in its top right corner                                                                                       |
| `bye`                                                                          | The goodbye page after leaving                                                                                                                       |
| `admin`, `admin-nav`                                                           | A section of the admin area of the instance                                                                                                          |
| `app-addition`                                                                 | Anywhere on top of every page (overlays)                                                                                                             |

### Menus, keys and notices

- `ctx.addMenuSection({ placement })`: entries in the stage's share menu (`stage`), the camera menu (`camera`), the menu of a tile (`stage-tile`) or of a stage document (`stage-doc`).
- `ctx.addShortcuts(...)`: keyboard shortcuts, listed in the app's `?` overview. `scope: 'presentation'` gives paging keys to the stage document in focus.
- `ctx.notify(...)`: a short notice below the status pills. `announce(text)` reads a text to screen reader users.
- `ctx.addLeaveGuard(...)`: ask before the page closes or the room is left while something would be lost.
- `ctx.addRoute(route)`: a page of the plugin under its own path; `ctx.onBeforeRoute(guard)` and `ctx.onAfterRoute(hook)` look at navigations.

### Shared state and data

- `state.sync.getMO(id, initial)`: a plain object, the same for everybody in the room, merged per field; `getYDoc(id)` for Yjs. `documentSyncId(pluginName, docId)` gives each stage document its own. Late joiners get the current state.
- Signed entries and receive guards (`signValue`, `setReceiveGuard`, `createSyncGuard`): accept a change only from the participant it belongs to.
- `state.openDataChannel(room, { name })`: an end-to-end encrypted data channel to every participant, for messages or streams of your own.
- `setupFileTransport(channel)`: share a file from this tab, the others fetch byte ranges of it. Nothing is uploaded.
- `serveVirtualFile(source)`: serve bytes the plugin provides (a video streamed from a peer) as a normal URL, with range requests.

### Room, people and media

- `state.visitors`, `state.people`: who is in the room, with name, picture and media. `state.speaker`: who is speaking.
- `state.moderation`: the room is moderated, and whether this participant may edit (`canEdit`).
- `state.stage`: open and prepared stage documents, their titles. `state.stageFiles`: open files as documents, or offer another target for dropped files.
- `state.media.manager` (`MediaManager`): process the own camera (`setVideoProcessor`), limit its capture, take the microphone without processing, mute the call's playback. `StreamView` plays a participant's camera like the stage does.
- `state.pointer` and `PointerLayer`: the laser pointer over your own content.
- `state.transcriber`, `state.translator`: speech to text and translation in the browser, where a plugin providing them is active.

### Settings and storage

- `configSchema` (with `z` from the SDK): settings of the instance, shown in its admin area and settable by environment variables.
- `deviceStorage`: settings of this device, following the participant's "Remember on this device". Never `localStorage` directly.
- `ctx.i18n.t(key, named)`, `ctx.i18n.locale()`: texts and the current language.
- `ctx.count(key)`: count for the operator's statistics that something happened, only the number.

### Limits

Plugins are client code only: no server part (the manifest field `server` is reserved). No `eval`, no code from other hosts, and every other host a plugin contacts goes into its manifest under `csp`. Content between participants goes over the encrypted channels above, never to a server.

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

The shared state is the source of truth: when the local view drifts from it, rebuild the view from the shared state. Whoever joins later gets the current state and nothing of what happened before.

Settings of the instance are a `configSchema` (`z.object` from the SDK) on the plugin class. The operator sets them in the admin area or as environment variables (`<ID>__<FIELD>`, see the template's `_types.ts`); the plugin reads them from `app.config[pluginName]`.

## Cleaning up

Everything a plugin sets up ends with the plugin. Briefing can take a plugin out while the app runs and set it up again: that is how developer mode swaps in each new build without a page reload, with the call going on. What `setup()` leaves behind then runs twice, or keeps running after the plugin is gone.

What goes through the context is removed for you: `ctx.addComponent`, `ctx.addMenuSection`, `ctx.addShortcuts`, `ctx.addLeaveGuard`, `ctx.notify`, `ctx.on`, and since 2026-12-18 `ctx.addRoute` (a page), `ctx.onBeforeRoute`/`ctx.onAfterRoute` (router guards), `ctx.scope` (watchers and composables) and `ctx.setState` (something you publish in the app state). Everything else you start in `setup()` goes on `ctx.dispose`:

```ts
async setup(ctx: AppPluginContext) {
  // A listener on window or document
  const onResize = () => layout()
  window.addEventListener('resize', onResize)
  ctx.dispose.add(() => window.removeEventListener('resize', onResize))

  // Timers
  ctx.dispose.interval(() => poll(), 5000)

  // Watchers and composables outside a component: stopped with the plugin
  const online = ctx.scope(() => {
    watch(source, update)
    return useOnline()
  })

  // State you publish for others
  ctx.setState('myApi', api)

  // Module variables you fill
  notify.value = notice => void ctx.notify(notice)
  ctx.dispose.add(() => {
    notify.value = undefined
  })

  // A page of your own
  ctx.addRoute({ path: '/_hello', name: pluginName, component: async () => import('./components/page.vue') })

  // Work in a room goes on the dispose of the room, which ends with the room and with the plugin
  ctx.on('appDidEnterRoom', ({ room, dispose }) => {
    const channel = ctx.state.openDataChannel!(room, { name: pluginName })
    dispose.add(() => channel.dispose())
  })
}
```

The same goes for workers, observers, `BroadcastChannel` and anything written to `document`. `ctx.scope(fn)` only covers what `fn` starts before it returns, so a watcher started after an `await` gets a `scope()` call of its own. On a Briefing before 2026-12-18 the four newer helpers are missing: there `ctx.dispose.add(ctx.router.addRoute(...))`, `ctx.dispose.add(watch(...))` and a reset on `ctx.dispose` do the same. Use `ctx.on(event, ...)`, not `ctx.emitter.on(...)`: only the first is removed for you. Components clean up in `onBeforeUnmount` as usual; they are unmounted when the plugin goes.

To check it, change something and save while the plugin runs in developer mode: the new build replaces the old one. If something then happens twice or an old listener still fires, a cleanup is missing. **Reload page** in the yellow strip starts clean.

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

To see it inside Briefing without installing anything, run `npm run dev` (the template's `vite build --watch --sourcemap`): besides `dist/` it serves the build on `http://127.0.0.1:5199` (to that page only) and opens the developer page of beta.brie.fi (`/_dev`). One click on **Load plugin** runs it in your browser. Each new build then replaces the running one without a page reload: the old build is disposed, the new one set up, and a running call and the shared state of the room stay (see "Cleaning up"). Chrome and Firefox may ask once whether the page may access devices on your network: allow it. An ad blocker such as uBlock Origin can block the dev server too: turn it off for this page. Safari and every browser on iPhone and iPad block the dev server as mixed content (plain http on an https page); there only the build folder works. Without the dev server, `/_dev` also takes a build folder (Chrome and Edge keep it and follow new builds; Firefox and Safari read it once). Developer mode needs a normal window (no private mode). It is for testing: a finished plugin is installed by the operator in `/plugins/<id>/` of the instance.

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

## Release

```sh
npm run release    # npm run check, then briefing-plugin-sdk pack
```

This writes two files to `release/`:

- `<id>-<version>.zip` with the built plugin in a folder named like its id. The version is the one in `plugin-manifest.json`.
- `<id>-<version>.zip.sha256`, the checksum. `shasum -a 256 -c <file>` in the download folder checks the archive against it.

The operator unpacks the archive in `data/plugins/` of the instance and switches the plugin on with `APP__THIRD_PARTY_PLUGINS=true` and `APP__PLUGINS_ON=<id>`. For an update, delete the old folder first, the file names change with every build.

On GitHub, the workflow `.github/workflows/release.yml` of the template does the same for every tag that starts with `v` and attaches both files to a release. It needs `package-lock.json` in the repository:

```sh
# "version" in plugin-manifest.json is 1.2.0 and committed
git tag v1.2.0
git push origin HEAD v1.2.0
```

`npx briefing-plugin-sdk pack [folder]` packs an existing build (default `dist`). It stops when `plugin-manifest.json` changed after the build. Options: `--out <folder>` (default `release`), `--tag <tag>` stops when the tag is not the version in the manifest, `--sourcemap` includes the `.map` files, which are left out otherwise.

## License

MIT, see [LICENSE](LICENSE).
