# expo-image: `ph://` images fill the shared thread pool on iOS

`expo-image` looks up each `ph://` photo with the blocking `PHAsset.fetchAssets`
on the global queue. A grid that changes size while its photos load starts
enough lookups to fill the pool. Other work on that queue then waits.

## Run it

iOS simulator or device, with at least 24 photos in the library.

```sh
npm install
npx expo run:ios --configuration Release
```

Tap **Run** and allow access to all photos. The app shows 24 photos and changes
their size 60 times in about a second. A small local module
(`modules/pool-probe`) sends an empty block to the global queue every 10 ms and
reports the longest time one waited.

- **Expected:** a new block runs within a few milliseconds, and all 24 photos load.
- **Actual:** a block waits more than a second, and most photos have not loaded
  1.5 seconds after the last size change.

| expo-image 58.0.19 | With lookups on one serial queue |
| --- | --- |
| ![3 of 24 photos loaded, longest wait 1265 ms](docs/before.png) | ![24 of 24 photos loaded, longest wait 1 ms](docs/after.png) |

To see the threads while it runs, use `sample <pid> 2`: they are in
`PhotoLibraryAssetLoader.requestImage` → `PHAsset.fetchAssets`.
