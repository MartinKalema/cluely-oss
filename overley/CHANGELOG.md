# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [1.1.0](https://github.com/aibos-dev/aibos-invisible-overlay/compare/v1.0.0...v1.1.0) (2025-06-03)

### 📝 Documentation

- add architectural decision records [skip ci] ([15ea239](https://github.com/aibos-dev/aibos-invisible-overlay/commit/15ea2395210a259dfc14ed14bb0ea3b6106476ff))

### 📦 Build System

- update pre-push to use `make` script ([f8dfc29](https://github.com/aibos-dev/aibos-invisible-overlay/commit/f8dfc29c3931335b8afd2fdff1b25cf80657684e))

### 🚀 Features

- add `start-stop` keyboard shortcuts ([d13d472](https://github.com/aibos-dev/aibos-invisible-overlay/commit/d13d4726d9bf59c5aa2b5060e31bac9556fee3da))
- add analysis panel toggles ([25a5940](https://github.com/aibos-dev/aibos-invisible-overlay/commit/25a59408ba40541fa28fe2721d85b6a0bfb4d285))
- change application name im permissions dialog ([2dca81b](https://github.com/aibos-dev/aibos-invisible-overlay/commit/2dca81b91ff5071546a1da26e543fcfc700155d8))
- remove test trigger automatically sending shortcut after two seconds of startup ([f960c80](https://github.com/aibos-dev/aibos-invisible-overlay/commit/f960c8032e28b9e904e976e7cd18cb0b04d7e17b))
- replace `ask follow up` & `chat` with `start/stop` ([7be6161](https://github.com/aibos-dev/aibos-invisible-overlay/commit/7be6161e34e51ec7f7e2a0bb71ac2e3ce062502e))

### 💄 Styling

- style improvements(icon resizing, text font to monospace) ([8772ef9](https://github.com/aibos-dev/aibos-invisible-overlay/commit/8772ef9b12b4e9c7e6c95fe1e6766ea36bb8a265))

### ♻️ Code Refactoring

- change analysis panel header text to `Overley` ([5455a17](https://github.com/aibos-dev/aibos-invisible-overlay/commit/5455a171c82ca40a60f331321fd8a7cd684faa3d))
- remove `AnalysisPanel` header & relocate copy button ([193ca91](https://github.com/aibos-dev/aibos-invisible-overlay/commit/193ca9104059665c02d19a38df87dbb1b700a66e))
- rename codeq to overley ([00a3391](https://github.com/aibos-dev/aibos-invisible-overlay/commit/00a3391e600416e03ac72f50687fa49db734c713))
- rename codeq to overley ([5e5123b](https://github.com/aibos-dev/aibos-invisible-overlay/commit/5e5123b4558b2ad83ca0b0f5f2d1b3a59ddc3059))

### 🐛 Bug Fixes

- fix analysis panel visibility control with cmd+return ([d9d94b6](https://github.com/aibos-dev/aibos-invisible-overlay/commit/d9d94b6d0a5ae1123d32047d3006396bbecdab20))
- prevent refreshes when trying to re-display analysis panel with cmd+return ([49d8a85](https://github.com/aibos-dev/aibos-invisible-overlay/commit/49d8a85f769144c8e793856511a8b23ab6288ef0))
- remove on `onClose` prop since `AnalysisPanel` nolonger requires it ([887c1ac](https://github.com/aibos-dev/aibos-invisible-overlay/commit/887c1ac77166799782da2753e6afc65ce29fd49e))
- stop analysis panel refreshes on clicking cmd+return & allow side to side movement on startup ([440f9be](https://github.com/aibos-dev/aibos-invisible-overlay/commit/440f9becc7f690815c19a6c0306a815e2cd7366d))

## [1.0.0](///compare/v0.0.1...v1.0.0) (2025-06-02)

### ♻️ Code Refactoring

- Increase `max_value_from_center` from 400 to 1200 [skip ci] 437d746
- reduce transparency and blur [skip ci] 2dfb7e1

### 🚀 Features

- Add copt to clipboard functionality [skip ci] 19978aa
- replace debouncing with throttling for left & right screen navigation 484918b
- Use pixels instead of preset positions c202aa2

### 🐛 Bug Fixes

- allow null refs for `scrollContainerRef` 58918c3
- Fix `Ask follow up` shift key icon rendering [skip ci] ed3decf
- Fix toggle `cmd+backslash` feature d3c6323
- Make overlay background clickable by setting `setIgnoreMouseEvents` 0115401
- Request screen recording permission in startup [skip ci] b9f398b

### 💄 Styling

- A few style changes [skip ci] aa9a863
- create larger key icons with `text-xm` tailwind class [skip ci] 81fe50e
- Lint Codebase [skip ci] 0e06ddb
- Reduce TopBar Padding 27b08d2

### 📝 Documentation

- add CHANGELOG.md [skip ci] 0d10378
- add project todo list [skip ci] 1408f52
