---
title: The rules and flags left lowered for now
created: 2026-12-01
status: open
tags: [house-style]
---

# The rules and flags left lowered for now

Until 2026-12-01 each of these sat in its config as a dated comment. The no-comments pass (house style rule 24) took
the comments out, and a lowered rule or a flag left off now keeps its "what turns it back" here. Close an item when the
config is back to the house default; the todo closes with the last one.

- **`backend/knip.config.js`.** Promoted to [brief 42](../briefs/todo/42-drop-the-two-unused-dependencies-and-their-knip-ignores.md). An exception for now (2026-11-11): nothing imports pino (Fastify builds its own logger). When the dependency is dropped from app's package.json, this goes.
- **`frontend/knip.config.js`.** Promoted to [brief 42](../briefs/todo/42-drop-the-two-unused-dependencies-and-their-knip-ignores.md). An exception for now (2026-11-11): the router devtools are listed and never imported. When the dependency is dropped from package.json, this goes.
- **`backend/tsconfig.base.json`.** The house flags, written out here and not extended from the vendored house-style copy: the Docker build stage copies only backend/, so a base one folder up would not exist there. `npm run house-style:sync -- --check` does not see them, so when the house base changes, change this file by hand.
