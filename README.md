# RoValk

RoValk is a browser extension for Roblox traders. It adds item values, RAP and
trade calculations, item flags, profile information, trade notifications, and
other quality-of-life features to supported Roblox pages.

## Requirements

- Node.js 22 or newer
- Yarn 4 (the repository pins Yarn `4.19.0`)

## Build

Install dependencies and create a production build:

```bash
yarn install
yarn build
```

The compiled extension is written to `dist/`. Source maps are disabled in the
production build.

For development, run esbuild in watch mode:

```bash
yarn start
```

To load a local build in Chromium-based browsers, open the extensions page,
enable developer mode, choose **Load unpacked**, and select the generated
`dist/` directory. Reload the extension and refresh the Roblox tab after a rebuild.

Enable **Other > Developer Logs** in the popup for console output (off by default).

## How the scripts fit together

Both Yarn commands run `scripts/build.js`. It reads the entry points from the
manifest, bundles the extension and popup with esbuild, and copies static files
into a fresh `dist/` directory. Edit files in `src/` because each build replaces
`dist/`. The `--watch` flag used by `yarn start` rebuilds on changes and includes
source maps. `yarn build` minifies the JavaScript for release.

- `src/background.js` handles installation and data requests. It loads
  `cachingSystem.js` to poll trades and `tradeNotifications.js` to handle alerts.
- `src/csTrade.js`, `src/csCatalog.js`, and `src/csUserProfile.js` run on the
  matching Roblox pages and coordinate the modules in `src/features/`.
- `src/popup.js` renders the settings from `src/data/options.json` and saves
  changes in Chrome's extension storage.
- `src/utilities.js` provides shared settings, item data, and page helpers.

## Permissions and Data

RoValk runs only on matching Roblox trade, catalog, profile, and inventory
pages. It stores feature settings, cached item data, and (when trade features
are enabled) cached trade data in the browser's local extension storage.

The extension requests data from Roblox APIs and from the Rolimons API. It
uses the signed-in Roblox session for features that read trades, inventories,
profiles, or trade status. Notification permission is optional and is only
needed for trade notifications. Review the source and the permissions in
`src/manifest.json` before installing an unofficial build.

RoValk is not affiliated with Roblox Corporation or Rolimons.

## Contributing

Pull requests are welcome for bug fixes, new features, and enhancements. Please keep changes focused, describe how you
tested them, and do not include credentials, cookies, generated builds, or
personal data in commits.

## License

RoValk is available under the [MIT License](LICENSE).
