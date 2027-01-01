# Changelog

## 1.5.0-dev.1 — 1 January 2027 (development only)

- Introduced versioned online media manifests with integrity verification and lazy texture/map loading.
- Added an offline packaging tool and local-media fallback.
- Added synthetic hosted-media regression tests. Actual authorized game files, hosting and real-data acceptance are still pending.

## 1.4.0 — 1 January 2027

- Improved searchable asset catalog with structural Building categories, synonyms, metadata and tile IDs, pagination and sticky search controls.
- Added local media reconnection in supported browsers and clear success, partial and error messages.
- Improved Picker with deduplicated complete furniture matches, individual tile selection and verified alternative appearances.
- Improved sprite placement, including multi-tile objects and placement heights.
- Added Draw Order (7) to move individual sprites in front of or behind others, with Reset, Undo/Redo and JSON persistence.
- Improved Dynamic Room Filter in imported and manually created enclosed rooms, including wall trims and corner posts.
- Existing local-media and older JSON workflows remain supported.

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
