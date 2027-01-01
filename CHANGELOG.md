# Changelog

## 1.4.0-rc.2 — 1 January 2027 (dev acceptance fixes)

- Show a modal after media indexing: success, texture-only partial result, or failure with an actionable message. Unrelated folders are rejected before replacing loaded media.
- Deduplicate Picker catalog aliases by actual clicked sprite footprint. Keep individual tile selection as a compact secondary action and incomplete catalog suggestions collapsed.
- Hide front-facing wall trim using catalog orientation and wall-edge information; distinguish non-blocking corner posts from physical walls and include the outer front corner. Regression cases: walls_interior_detailing_01_49 and walls_exterior_house_02_67.
- Clarify Building (structural subset) versus Tiles (all sprites) via tab tooltips.
- Add media result dialog, Picker alias and reported room-filter regression tests. No v1.5 work or production release.

## 1.4.0-rc.1 — 30 December 2026 (dev acceptance candidate)

- Keep asset search and filters visible while scrolling.
- Apply furniture availability before the result limit.
- Improve media validation and retain an authorized local folder handle in supported browsers.
- Add an indexed, ranked asset catalog with name, category, ID, metadata and synonym matching.
- Add a Building tab with separate structural categories; keep Furniture and Tiles.
- Add paginated results, exact counts, lazy tile previews and keyboard-accessible selection.
- Use canonical tile IDs and a shared read-side AssetProvider contract.
- Prefer complete furniture appearances, disable missing variants, refresh placement ghosts on rotation, and prevent partial furniture placement.
- Improve Picker with footprint verification, raw tile selection, readable names and verified alternate appearances.
- Draw newly added flooring and structural sprites beneath existing furniture by default while preserving imported stack order.
- Add Draw order (7) with per-cell front/back controls, reset, Undo/Redo and JSON persistence (schema v5; older saves supported).
- Allow the same raw sprite at different placement heights; retain all parts of multi-tile appearances, including shared cells.
- Improve Dynamic Room Filter with directional sprite-level front-wall occlusion, edited enclosed-room detection, imported-room fallback and caching.
- Explain missing paired map files and distinguish texture readiness from world-map readiness.
- Add synthetic editor regression and Chromium integration tests; real-media acceptance checklist in TEST_CHECKLIST_v1.4.md.
- Record the approved v1.4–v2.0 roadmap and continuation prompt. The hosted original-media workflow is planned for v1.5.

## 1.3.0 — 14 October 2026

- Added an interactive world map picker for selecting locations visually, with zoom, pan, and area previews.
- Added a Getting Started guide for Windows and macOS, with clearer media-folder selection instructions.
- Improved the media setup workflow with direct folder selection and a highlighted Load World Location button.
- Added an experimental Dynamic Room Filter that hides front-facing walls, doors, and windows while using Pencil mode.
- Added a separate Grime view filter and improved object classification across all categories.
- Reduced grid visibility.

## 1.2.0 — 10 October 2026

- Moved media-folder selection to the main toolbar and improved local media indexing performance.
- Added searchable Furniture and Tiles libraries with metadata-aware search and clearer object names.
- Made Furniture the default asset tab and added numbered alternative appearances for furniture variants.
- Simplified editing into a unified scene without user-facing layer controls.
- Kept Imported Base editable and added Picker support for stacked and multi-tile furniture objects.
- Added selective Erase with a checkbox list for stacked objects.
- Added explicit H-code placement heights with Inspector and keyboard controls.
- Added placement previews for Pencil and Rectangle tools and **Esc** to clear the active selection.
- Added Z-level navigation with an adjacent-level reference grid.
- Refined View Filters for walls, roofs, indoor vegetation, railings, furniture, roads, and ground objects.
- Improved imported tree rendering.
- Improved media indexing by reusing texture-pack coverage and reading PNG dimensions without decoding complete images during indexing.
- Added stricter validation for local media files and project JSON files.
- Added a restrictive Content Security Policy, browser security headers, sandboxed feedback, and on-demand loading for the external feedback form.

## 1.0.0 — 10 October 2026

- First public release.
- Project Zomboid location import.
- Furniture and tile catalog.
- Multi-Z-level editing.
- View filters and editable layers.
- Graphics quality settings and performance optimizations.
- Dark and light themes.
- Feedback integration.
