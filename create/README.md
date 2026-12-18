# create-briefing-plugin

Creates a plugin project for [Briefing](https://brie.fi), the end-to-end encrypted video chat.

```sh
npm create briefing-plugin my-plugin
cd my-plugin
npm install
npm run dev
```

The same as `npx briefing-plugin-sdk create my-plugin`: this package only hands over to the `create` command of [briefing-plugin-sdk](https://www.npmjs.com/package/briefing-plugin-sdk), which holds the template. Without a folder the project goes into `my-plugin`. Options go after `--`, otherwise npm takes them for itself:

```sh
npm create briefing-plugin countdown -- --id com.example.countdown --name "Countdown"
```

What the project contains and how `npm run dev` loads the plugin into Briefing: [briefing-plugin-sdk](https://github.com/holtwick/briefing-plugin-sdk#readme).
