# 1. Use Electron.js for Desktop Application

Date: 2025-06-02

## Status

Accepted

## Context

Need cross platform, desktop app that can capture screenshots and create system wide overlays.

## Decision

Use Electron.js

## Consequences

- ✅ Cross Platform(Windows, MacOS, Linux): Single codebase compiles to native apps for all major desktop platforms.

```shell
npm run make # Creates .exe, .dmg, .deb from same code
```

- ✅ Access to Native APIs (screenshot, global shortcuts): Can use OS Level features through Electrons APIs. Native apps would need platform specific code (Swift for MacOS, C# for Windows)
- ✅ Can create transparent, always-on-top windows. Windows can be invisible, click-through, and float above all other windows.
- ❌ Larger Bundle Size (Include Chromium + Node.js Runtimes)
- ❌ Slower Downloads
- ❌ More Disk Space
- ❌ Higher memory usage (Running a full chromium instance for your app)
