# BELIMON unified navigation implementation

**Goal:** five-step language/version/game-menu/create-or-load/play workflow in V1 and V2.
**Architecture:** shared launcher JS/CSS and parallel navigation changes in each existing game page; keep local storage keys and IndexedDB formats untouched. Use validated edition+locale query for switching, explicit back/quit.
**Spec:** docs/superpowers/specs/2026-12-28-menu-belimon.md

- Write failing Playwright test for fresh root, French choice, V1 home, four actions, create and load separate, settings, quit, V2 launch and language continuation. Assert V1 and V2 save contents unchanged across switches/reload. Test direct V2 entry and mobile overflow.
- Implement launcher plus four-button home, wire V1/V2 navigation and localization. Update earlier browser regressions to use the intended new flow without weakening game assertions.
- Run all affected browser tests, current CI regression scripts, syntax checks, compare historical suites against prior main. Publish after verification following user request.
