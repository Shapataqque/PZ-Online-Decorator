# PZ Online Decoration Tool — approved release roadmap

**Approved scope:** 30 December 2026. Production release v1.4.0 approved for `main` on 1 January 2027; ongoing development is on `dev`. Each release is accepted and published separately. The project owner reports that The Indie Stone has granted permission to use game files for the centralized media workflow; verify the exact permitted files, distribution/hosting scope and any conditions before deploying assets. Keep debug/audit tooling dev-only. No new game asset binaries are added by the v1.4 catalog work.

## v1.4 — Core Improvements (owner-approved release: 1 January 2027)
**Goal:** strengthen the existing editor and establish the shared data model for future releases.

- [x] Sticky search and filters on both asset lists.
- [x] Initial local media reconnection and validation: remember an authorized directory handle locally, reconnect when permission is granted, retain the standard folder picker and forget action.
- [x] Indexed catalog search: ranked name, category, identity and metadata fields, synonyms, multi-token queries, pagination with total result count and lazy previews.
- [x] First structural catalog: Building tab with walls, doors, windows, floors, stairs, roofs and ceilings; retain Furniture and Tiles. Classification uses existing definitions/metadata and conservative fallback rules. Keep view filters separate.
- [x] First read-side AssetProvider interface shared by catalog and renderer; canonical tile IDs and stable furniture IDs within the built-in catalog. v1.5 adds the actual hosted provider, asset manifest and version namespaces.
- [x] First Picker/appearance corrections: complete appearances can be selected and rotated, incomplete ones are disabled, direct tile choice is preserved in the Picker dialog, and multi-tile placement rejects missing parts rather than placing half an object.
- [x] Improve raw tile labels and conservative, metadata-based alternative appearances. Exact known object matches are prioritized in Picker; a partial footprint remains a catalog suggestion. Unknown orientations are not guessed.
- [ ] Verify real-game classification and appearance grouping across supported media versions during owner acceptance.
- [x] Sprite drawing order and stack editing: preserve imported base order, handle newly placed floors/structural objects and height offsets correctly, and test overlapping/multi-floor objects.
- [x] Enable Dynamic Room Filter during furniture placement as well as Pencil mode.
- [x] Improve Dynamic Room Filter behavior on imported and edited rooms with directional per-sprite occlusion and bounded room detection; imported room geometry is a fallback. Synthetic fixtures validate edge handling.
- [ ] Extended real-media/browser regression from `TEST_CHECKLIST_v1.4.md` (owner tested RC builds and approved publication; full cross-version/browser matrix remains unverified): valid/invalid/partial media, reload and permission revocation, Chrome/Edge/Firefox/macOS, coordinate and world import, old project JSON, 64x64+ performance, debug/audit workflow.
- [x] Owner approved publication on 1 January 2027. Finalized v1.4 changelog and production build with debug/audit disabled.

**Dependencies:** stable tile identity + classification + read contract → reliable rendering, object operations, hosted data, mod compatibility and game-rule calculations.

## v1.5 — Instant Access (major relaunch)
**Goal:** open the website and design with the authorized original game visuals and map without choosing a local media folder. High implementation and data-hosting complexity.

- [ ] Establish permission/provenance for the exact original files the owner supplies, permitted hosting/distribution conditions, and supported game versions. No unauthorized game data or third-party scraping.
- [x] Implement initial versioned manifests, stable asset names, texture/source indexes, integrity checks and version-specific map dataset indexes.
- [x] Initial hosted provider: lazy verified textures, bounded CPU cache and local-media fallback; synthetic-data validation. Real game data and GPU/performance benchmarking remain pending.
- [x] Initial hosted map access: lazy lotheader/lotpack and world-map preview retrieval; offline packager.
- [ ] Validate actual authorized game formats, full map coverage and visual imports on hosted storage.
- [ ] Benchmark storage, transfer, cache-hit rate, cold/warm startup, request counts and Cloudflare costs; pick hosting architecture and budget with owner before deployment.
- [x] Retain local-media fallback and version-stamped projects; wider alternate-version/mod testing remains pending.
- [ ] Simplify onboarding and Getting Started, validate no-manual-media flow and release once texture and map access both work.
- [ ] Relaunch: announce instant access on Reddit/Discord, reinforce search visibility and measure actual usage.

**Dependencies:** v1.4 asset provider, catalog identity, render pipeline; permission & approved source files; hosting and cost decision.

## v1.6 — Advanced Editor
- [ ] Region selection model: Marquee Tool, bulk delete, copy/paste and group move. Preserve multi-tile object integrity, layer/level/height data and Undo/Redo.
- [ ] Wall drawing tool on stable structural categories, including appropriate orientation and intersection handling.
- [ ] Room creation tool (wall perimeter and floor fill) on the wall tool and selection model.
- [ ] Favorites and Recent Items using stable IDs.
- [ ] Local autosave and recovery, schema/version compatibility and safe retention limits.
- [ ] PNG export using the render pipeline with clear handling of missing assets and selected region/level.

**Dependencies:** v1.4 stack/order and object identification; selection model before copy/move, wall tool before rooms; v1.5 accessible assets.

## v1.7 — Mod Support
- [ ] Modded maps, tile and furniture support using authorized local data unless separate distribution rights apply.
- [ ] Namespace/version mod assets and handle conflicts, missing dependencies, load order and required-mod metadata.
- [ ] Save/import projects with mod references and clear missing-content feedback.

**Dependencies:** v1.4/v1.5 provider and stable IDs; v1.6 object/selection and project schema.

## v1.8 — Survival Planning
- [ ] Placed item list with counts, treating complete multi-tile objects as one item where verified.
- [ ] Construction materials calculator.
- [ ] Required tools and skill levels.
- [ ] Generator coverage overlay.
- [ ] Game-rule data versioning, source validation, unit tests, missing/unknown rules and mod exceptions.

**Dependencies:** stable structural/editing/object data and verified rules for the supported game versions.

## v1.9 — Accessibility & Sharing
- [ ] Mobile/tablet responsive panels, touch gestures, zoom/pan, selection and edits with performance testing.
- [ ] Shareable design links, versioned project data, privacy controls, read-only open and editable copy; no local paths, permission handles or game asset binaries in share links.
- [ ] Multi-language interface (prepare the localization architecture in earlier versions), source-English fallback and translation validation.

**Dependencies:** versioned saves, provider/version metadata, selection model and hosting decisions.

## v2.0 — Community Platform
- [ ] Community design gallery, publishing, previews, discovery/categories/tags and editable copies.
- [ ] Likes/favorites, account/storage and visibility policy, reporting, moderation and deletion/ownership controls.
- [ ] Community design challenges and promotion.

**Dependencies:** v1.9 shareable designs; v1.5 hosting; privacy, moderation, identity and storage budget.

## Working and release protocol
1. Inspect the current GitHub `dev` HEAD, source, `ROADMAP.md` and `CHANGELOG.md`; identify the next incomplete milestone.
2. Make incremental, reviewable changes directly on `dev`, keeping the existing TypeScript/Cloudflare Pages architecture and file formats compatible. Preserve debug and audit tools on dev.
3. Rebuild `dist/app.js` from TypeScript; maintain source and bundle together. Run automated tests and browser smoke tests when available. Clearly state synthetic fixture tests vs real-game tests.
4. Update this roadmap/checklist and changelog accurately, then commit to `dev`. Never force-push or overwrite concurrent changes.
5. Share dev results and test instructions for the owner. Do not merge into `main`, publish production or distribute new asset files without the relevant approval.
6. After user acceptance, prepare release changelog, production cleanup (dev-only tools removed), publish and monitor. Follow the owner-approved milestone marketing plan.
