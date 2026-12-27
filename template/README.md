# My plugin

A plugin for [Briefing](https://brie.fi), made with [briefing-plugin-sdk](https://github.com/holtwick/briefing-plugin-sdk). It starts as a working example: a shared counter as a stage document.

```sh
npm install
npm run dev          # build on every change, open beta.brie.fi/_dev
npm run check        # type-check, tests, build
npm run standalone   # the plugin alone, without Briefing
```

`npm run dev` opens https://beta.brie.fi/_dev. Click **Load plugin** once: the plugin runs in your browser, and every change you save replaces it with the new build, without a page reload: a call you are in goes on. Open a room and pick "My plugin" in the stage menu. Nothing is uploaded, and other participants do not get the plugin. Use Chrome, Edge or Firefox for this: Safari and every browser on iPhone and iPad block the dev server (plain http on an https page), there you choose the `dist/` folder on the page instead, again after each build. `BRIEFING_URL=<instance> npm run dev` uses another Briefing instance with developer mode.

A finished plugin is installed by the operator of an instance: the `dist/` folder goes to `data/plugins/<id>/`. How plugins work: [AGENTS.md](AGENTS.md).
