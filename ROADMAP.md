# PZ Online Decoration Tool roadmap

Development starts from the v1.3.0 release and keeps debug/audit tools on the dev branch. New versions must pass regression tests before release to main.

## v1.4 — Core editor and onboarding
- [x] Keep asset search and filters visible while scrolling.
- [x] Apply availability filters before the search result cap.
- [x] Initial local media reconnection and validation: store only an authorized directory handle in IndexedDB, automatically reconnect if permission persists, otherwise ask for permission on a user action. Retain the standard folder input fallback; offer a forget action.
- [ ] No-media first run: design an original schematic planner using generic, independently created graphics and a separate asset provider. It must not depend on local game files or claim to show authentic game graphics.
- [ ] Define the asset provider interface and stable object IDs; improve search ranking, categories (walls, doors, windows, floors), and variant grouping. Existing game sprites remain read from the user's authorized local files.
- [ ] Improve sprite placement, ordering and picker/alternative appearance behavior.
- [ ] Improve Dynamic Room Filter and test import, multi-level edits, and large scenes.
- [ ] Verify Chrome/Edge, Firefox and macOS onboarding and permissions; test empty, damaged, partial and valid media inputs with user-provided fixtures.
- [ ] Any independently distributed authentic game textures/map data require permission and a separate provenance review before implementation. Do not bundle or proxy unauthorized game material.

## v1.5 — Editing productivity
- [ ] Shared selection/region model; marquee, bulk delete, copy/paste and move; undo/redo and multi-tile atomicity.
- [ ] Wall drawing and room creation, on the stable structural categories and selection model.
- [ ] Favorites, recent items and automatic local saves with schema versioning.
- [ ] Export PNG based on render pipeline, with transparent handling of missing assets.

## v1.6 — Compatibility
- [ ] Modded maps; modded tile and furniture support, stable namespaces, user-authorized local data.
- [ ] Localization infrastructure and translations, with source language fallback.

## v1.7 — Game planning
- [ ] Placed item list, material quantities, tools/skills and generator range; use versioned, verified gameplay rules and explicit assumptions.
- [ ] Calculation and validation fixtures after structural editing and object identities are stable.

## v1.8 — Access and sharing
- [ ] Tablet and mobile editing (responsive panels, touch gestures, performance).
- [ ] Shareable design links using versioned project data; no game asset binaries, personal file paths or directory handles in links.

## v2.0 — Community
- [ ] Community design gallery after shareable projects, security, storage budget, moderation, ownership and deletion policies are defined.

## Release gates
Stable local import, save/open JSON compatibility, 64x64 performance, layer/order correctness, debug regression tests, no unintended file uploads, browser accessibility; verify the production branch remains main. Publish a changelog and a short update/demo after each tested release. Track actual usage and search visibility independently of bot-heavy HTTP traffic.
