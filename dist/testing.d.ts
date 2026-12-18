import { At as PluginLocales, Ht as AppEmitter, J as AppPlugin, K as AppMenuSection, W as AppLeaveGuardEntry, Y as AppPluginContext, q as AppNotice, xt as AppShortcutEntry, z as AppComponent } from "./plugin-3dd5ef9b.js";
import { RouteRecordRaw } from "vue-router";
export interface SetupTestPluginOptions {
  /** Raw config of the plugin, as an operator would set it; parsed with the plugin's `configSchema` */
  config?: Record<string, any>;
  /** Overrides of the app state (`room`, `sync`, `visitors`, ...) */
  state?: Partial<AppState>;
  /**
   * The plugin's `plugin-manifest.json` content: checked like the build does
   * it, and the plugin's `name` must equal its `id`.
   */
  manifest?: unknown;
  /** Names of other plugins `ctx.hasPlugin()` should report as active */
  activePlugins?: string[];
}
export interface TestPlugin {
  plugin: AppPlugin;
  /** The context `setup()` received */
  ctx: AppPluginContext;
  /** Components added with `ctx.addComponent()` */
  components: AppComponent[];
  /** Menu sections added with `ctx.addMenuSection()` */
  menus: AppMenuSection[];
  /** Keyboard shortcuts added with `ctx.addShortcuts()`; call `action()` or `hold.down()` to try them */
  shortcuts: AppShortcutEntry[];
  /** Routes added with `ctx.addRoute()` and not removed since */
  routes: RouteRecordRaw[];
  /** Leave guards added with `ctx.addLeaveGuard()` */
  leaveGuards: AppLeaveGuardEntry[];
  /** What the plugin's leave guards say right now */
  leaveReasons: () => string[];
  /** Translations added with `ctx.addLocaleMessages()` */
  locales: PluginLocales[];
  /** Notices shown with `ctx.notify()` and not closed yet, ids prefixed with the plugin's name */
  notices: (AppNotice & {
    id: string;
  })[];
  /** Keys passed on by `ctx.count()` (once per tab, key and day, like in the app) */
  counts: string[];
  /** The event bus, e.g. `await emitter.emit('appDidEnterRoom', ...)` */
  emitter: AppEmitter;
  /** The plugin's parsed config (`ctx.config[plugin.name]`) */
  config: any;
  /** Load the added translations of one language, merged */
  messages: (lang: string) => Promise<Record<string, unknown>>;
  /** Dispose the plugin like the app does on shutdown */
  dispose: () => Promise<void>;
}
/** A fresh app state with the defaults of an app outside a room */
export declare function createTestState(state?: Partial<AppState>): AppState;
/**
 * Run a plugin's `setup()` against a test context, the way the Briefing app
 * does: config parsed with the plugin's `configSchema`, the real context
 * class, a fresh event bus. Everything the plugin registers is recorded.
 *
 * @example
 * ```ts
 * import { setupTestPlugin } from 'briefing-plugin-sdk/testing'
 * import manifest from '../plugin-manifest.json'
 * import Plugin from './index-client'
 *
 * it('adds a stage document', async () => {
 *   const { components } = await setupTestPlugin(Plugin, { manifest })
 *   expect(components.map(c => c.placement)).toEqual(['presentation'])
 * })
 * ```
 */
export declare function setupTestPlugin(PluginClass: new () => AppPlugin, opt?: SetupTestPluginOptions): Promise<TestPlugin>;
/**
 * Mount options for `@vue/test-utils` so a plugin component finds the app
 * context (`getAppContext()`): `mount(Component, provideAppContext(ctx))`.
 */
export declare function provideAppContext(ctx: AppPluginContext): {
  global: {
    provide: {
      app: AppPluginContext;
    };
  };
};