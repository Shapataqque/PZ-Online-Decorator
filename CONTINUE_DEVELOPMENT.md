# Continuation prompt for a new ChatGPT / Codex conversation

Copy the following prompt into the new conversation.

---

We are developing **PZ Online Decoration Tool** at https://pzdecorator.org. GitHub repository: https://github.com/Shapataqque/PZ-Online-Decorator. This is an existing project, not a new app. The approved release roadmap is `ROADMAP.md` in the `dev` branch, and development history is in `CHANGELOG.md`. Read both files, TEST_CHECKLIST_v1.4.md, and the latest dev commit before doing anything; use the current repository as the authoritative state rather than assuming a remembered version. Review the relevant TypeScript source and regression tests.

Follow the approved roadmap and continue from the next unfinished task, one tested increment at a time. Releases are v1.4 Core Improvements, v1.5 Instant Access, v1.6 Advanced Editor, v1.7 Mod Support, v1.8 Survival Planning, v1.9 Accessibility & Sharing and v2.0 Community Platform. The project owner reports permission from The Indie Stone for centralized game media. For v1.5, confirm permitted file/hosting scope and work from owner-provided authorized original files; design both automatic texture/asset loading and automatic world-map loading, with local media retained as an alternative. Do not bundle new game-file data before this stage.

You have permission to develop and commit directly to **dev**. Do not commit to or merge into **main**, alter production deployment, force-push, or publish a release without my separate approval. Preserve Debug and Audit tooling in dev. Maintain compatibility with old JSON designs, the current editor workflow, original TypeScript source and Cloudflare Pages deployment. Rebuild the compiled `dist/app.js` after code changes. Run automated tests and browser smoke tests; identify any real-media/browser tests I need to perform. Update the roadmap checkboxes and changelog, verify the pushed dev commit, and give a concise Turkish report and test steps. State limitations accurately. Do not merely describe code changes—implement the next agreed development step.

---
