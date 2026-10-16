# RoValk

RoValk is a browser extension for Roblox traders. It adds item values, RAP and
trade calculations, item flags, profile information, trade notifications, and
other quality-of-life features to supported Roblox pages.

## Requirements

- Node.js
- Yarn 3 (the repository uses Yarn `3.6.1`)

## Build

Install dependencies and create a production build:

```bash
yarn install
yarn build
```

The compiled extension is written to `dist/`. Source maps are disabled in the
production build.

For development, run Parcel in watch mode:

```bash
yarn start
```

To load a local build in Chromium-based browsers, open the extensions page,
enable developer mode, choose **Load unpacked**, and select the generated
`dist/` directory.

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
