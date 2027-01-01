# Online media — v1.5 development

The dev editor first tries the configured same-origin `/hosted-media/manifest.json`. If unavailable, it retains the existing local folder workflow. No actual game media is included in this repository. Production v1.4 does not request hosted media.

## Prepare a dataset locally

Use only game files whose intended publication is authorized by the rights holder. The project owner chooses the exact game build and permitted files. With Node.js 22+ and a current built `dist/app.js`:

```sh
node tools/build-hosted-media.cjs --authorized --media "/path/to/ProjectZomboid/media" --out "/new/output-directory" --dataset-id pz-build-r1 --game-version "exact-build-number"
```

Output must be a new directory outside the repository and the game's folder. The tool creates a manifest, one index and extracted PNG atlases, paired map cell files and world-map previews. It writes SHA-256 and byte lengths for every file. It does not fetch, publish or transmit any local files. Never commit the generated package to Git; verify exact source rights, data format, size and supported build first.

## Hosting contract

Serve the package root at `/hosted-media/` on the same origin. The small manifest is revalidated; all objects beneath `versions/<dataset-id>/` are immutable and should be cacheable. Use a fresh dataset ID when changing contents. HTTPS is needed for browser cryptographic verification. A preview deployment may route to a separately approved object-storage backend; actual Cloudflare hosting, storage budget and caching configuration are not yet selected.

Only manifest and index are required to establish a ready library. Visible previews and renderer request their atlases as needed, not every atlas at startup. World-map XML and selected map cells are read on demand (the first import may also read a representative cell to establish grid dimensions). Files have size and integrity checks; downloads share a six-request queue. The CPU atlas cache targets 128 MiB of references; actual decoded/GPU memory and cache effectiveness require measurement. Project JSON records hosted dataset and game build. Existing local file selection remains available.

## Acceptance gates before release

- Owner approves data provenance, exact game build, distribution scope and storage budget.
- Package actual local game files; test complete texture/definition and map coverage, supported lot versions, coordinate/building imports and orientation/room-filter behavior.
- Review index and atlas sizes; benchmark cold/warm startup, preview/render and imported regions on supported browsers, storage, transfer and caching.
- Configure hosted file route and cache policy on dev; test missing/corrupt files, version changes, offline/local fallback and old project JSON.
- Simplify onboarding for the no-manual-media path. Publish only after owner accepts actual game visuals and maps without selecting a folder.

## Synthetic regression

Run from repository root with a current TypeScript build:

```sh
node tests/hosted-regression.cjs
PZ_TEST_MODULES=/tmp/pz-tools node tests/browser-smoke.cjs
```

The test fixture is generated in code from simple shapes and synthetic map metadata; it contains no game assets. Browser dependencies must be installed separately (see browser-smoke.cjs).
