import { Plugin } from "vite";
export interface BriefingPluginOptions {
  /** Entry of the plugin. Default `src/index-client.ts` */
  entry?: string;
  /** More modules to leave out of the bundle (the app must provide them) */
  external?: string[];
  /**
   * Briefing instance whose developer mode loads the plugin during `vite
   * build --watch` (`npm run dev` of the template). Default the env
   * `BRIEFING_URL`, else `https://beta.brie.fi`. `false`: no dev server.
   */
  instance?: string | false;
  /** Port of the dev server, the next free one is taken. Default 5199 */
  port?: number;
  /** Open the developer page in the browser. Default `true`, env `BRIEFING_OPEN=0` switches it off */
  open?: boolean;
}
/** Instance of the dev server, see `BriefingPluginOptions.instance` */
export declare const BRIEFING_DEFAULT_INSTANCE = "https://beta.brie.fi";
/** Modules the Briefing app provides to plugins through its import map */
export declare const briefingSharedModules: string[];
/**
 * Vite plugin that builds a Briefing plugin into `dist/`: `plugin.js` (ES
 * module), `plugin.css`, lazy chunks (components, translations) and the
 * checked `plugin-manifest.json` - copy the folder to `/plugins/<id>/` of a
 * Briefing instance. `vue`, `yjs` and `briefing-plugin-sdk` come from the app
 * and are never bundled. Only affects `vite build`.
 *
 * `vite build --watch` also serves `dist/` on `http://127.0.0.1:5199` and
 * opens the developer page of a Briefing instance (`/_dev`, default
 * beta.brie.fi), which loads the plugin into that browser and follows every
 * new build.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import Vue from '@vitejs/plugin-vue'
 * import { briefingPlugin } from 'briefing-plugin-sdk/vite'
 * import { defineConfig } from 'vite'
 *
 * export default defineConfig({ plugins: [Vue(), briefingPlugin()] })
 * ```
 */
export declare function briefingPlugin(opt?: BriefingPluginOptions): Plugin;