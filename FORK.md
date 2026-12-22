# Enabled Robotics' fork of Lichtblick

This is our fork of [Lichtblick](https://github.com/lichtblick-suite/lichtblick) (MPL-2.0).
We've made a few changes; everything else is upstream's, and upstream's
[README.md](README.md), [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md)
still apply.

## Keeping the diff small

We merge every upstream release, and every edit we make to an upstream file has to
survive each of those merges. To keep that cheap:

- Put new code in new files. Only edit an upstream file when there's no other way, keep
  the edit small, mark it with an `Enabled Robotics:` comment, and add the file to the
  table below.
- Don't commit changes to the version in `package.json`, to upstream's workflows or to the
  `Dockerfile`.
- Prefix our own workflows with `er-`.

Files we've added or changed:

| File | Purpose |
|---|---|
| [FORK.md](FORK.md) | This file |
| [.github/workflows/er-image.yml](.github/workflows/er-image.yml) | Builds, tests and publishes the Docker image |
| [ci/ThirdPartyLicensesPlugin.ts](ci/ThirdPartyLicensesPlugin.ts) and its test | Writes `third-party-licenses.json` during the web build |
| [web/webpack.config.ts](web/webpack.config.ts) | Upstream file. We add the licence plugin to the web build |
| [packages/theme/src/brand/](packages/theme/src/brand/) | Our brand colours (the platform's brand and slate scales) and the palette built from them, with its test |
| [packages/theme/jest.config.json](packages/theme/jest.config.json), [packages/theme/src/test/setup.ts](packages/theme/src/test/setup.ts) and one line in upstream's [packages/theme/tsconfig.json](packages/theme/tsconfig.json) | Run the theme package's tests, which upstream doesn't have |
| [packages/theme/src/createMuiTheme.ts](packages/theme/src/createMuiTheme.ts) and [packages/theme/src/index.ts](packages/theme/src/index.ts) | Upstream files. We use our palette instead of upstream's |
| [AppBar/index.tsx](packages/suite-base/src/components/AppBar/index.tsx), [DataSourceDialog/Start.tsx](packages/suite-base/src/components/DataSourceDialog/Start.tsx) and [AppSettingsDialog/AppSettingsDialog.tsx](packages/suite-base/src/components/AppSettingsDialog/AppSettingsDialog.tsx) in `packages/suite-base/src/components/` | Upstream files. We replace Lichtblick's logo with a menu icon in the app bar, and remove it from the start dialog and Settings → About |
| [packages/suite-base/src/components/LichtblickLogoText.tsx](packages/suite-base/src/components/LichtblickLogoText.tsx) | Upstream file, now unused. We mark its export so upstream's unused-exports check passes. Deleting it would conflict every January, when upstream bumps the copyright year in every file |
| [packages/er-browser-tests/](packages/er-browser-tests/), and its block in `yarn.lock` | Tests the image in Chrome, Edge and Firefox (see [Browser tests](#browser-tests)) |
| [packages/suite-web/src/index.tsx](packages/suite-web/src/index.tsx) | Upstream file. No browser warning in Firefox, which our browser tests cover |
| [packages/suite-web/src/CompatibilityBanner.tsx](packages/suite-web/src/CompatibilityBanner.tsx) | Upstream file. The browser warning in our words: it names the browsers we test instead of Lichtblick and its documentation |
| `yarn.lock`: hast-util-raw 9.2.2 and hast-util-from-html 2.1.0 (`corepack yarn up -R hast-util-raw hast-util-from-html`) | Security fix that upstream 1.32.1 doesn't have: the web app gets parse5 8.1.1 ([GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84)). CI's npm audit still fails on parse5 7.3.0 in jsdom, which only the Jest tests use, and on plist, which only the desktop app uses |

Our palette starts from upstream's (`packages/theme/src/palette.ts`) and replaces its
colours. If an upstream release changes that file, check whether ours needs the same
change.

To see everything we've changed since an upstream release, run
`git fetch upstream --tags` and then `git diff v1.32.1 develop --stat`.

## Versions

Our versions look like `<upstream version>-er.<N>`. The first part is the upstream
release we're based on, and N counts our own releases on top of it.

| Situation | Version |
|---|---|
| First release on upstream v1.32.1 | `1.32.1-er.1` |
| Further releases on the same upstream version | `1.32.1-er.2`, `1.32.1-er.3`, … |
| After merging upstream v1.33.0 | `1.33.0-er.1` |

Each release is a git tag (`v1.32.1-er.1`) and an image
(`ghcr.io/enabled-robotics/dashcam-viewer:1.32.1-er.1`).

The upstream part comes from the version in `package.json`, which only upstream changes.
That's why we only merge upstream's release tags and never their `develop` branch.
Cherry-picking a single upstream fix is fine; treat it like one of our own changes.

CI writes the full version into `package.json` right before it builds, without committing
it, so the version shows up in the app's settings dialog. Builds that aren't releases show
`<upstream version>-er.dev+<commit>`.

Semver treats `-er.1` as a pre-release, so `1.32.1-er.1` sorts below `1.32.1`. That
doesn't matter here, because nothing compares these versions: the platform pins an exact
tag and digest. The semver-correct `+er.1` isn't an option, since Docker tags can't
contain `+`.

## Docker image

The [er-image.yml](.github/workflows/er-image.yml) workflow builds the image from
upstream's `Dockerfile`, starts it to check that it serves the app with the right version
and licence list, runs the [browser tests](#browser-tests) on it, and then pushes it:

| Trigger | Image tags |
|---|---|
| Push to `develop` | `develop`, `sha-<commit>` |
| Tag `v<upstream version>-er.<N>` | `<upstream version>-er.<N>`, `latest` |
| Manual run on a branch (Actions → Image) | `<branch>`, `sha-<commit>` |
| Pull request | Built and tested only, not pushed |

The image itself is upstream's: Caddy serving the web app on port 8080. If you mount a
layout at `/lichtblick/default-layout.json`, it becomes the default layout. The entrypoint
writes it into `index.html` the first time the container starts, so after changing the
layout you have to recreate the container; restarting it isn't enough.

## Browser tests

[packages/er-browser-tests/](packages/er-browser-tests/) checks the image the way the
platform uses it, in Chrome, Edge and Firefox. It starts the image in Docker with a layout
that has the same panels as the platform's, and opens a made-up recording through a small
server that stands in for the platform's Envoy and recorder
(`/viewer/?ds=remote-file&ds.url=…`). Every panel has to show the recording: the log line
and the MiR's state as text, and the 3D view, the camera image and the plot by the colours
of their pixels, since those panels draw on canvases, which is where browsers differ. The
tests also fail on uncaught errors and on the browser warning, which we turn off for
Firefox in `packages/suite-web/src/index.tsx`; Edge never showed it. With Safari's user
agent, they check that the warning is ours (`CompatibilityBanner.tsx`) and doesn't mention
Lichtblick.

The image workflow runs the tests on every image before pushing it, and uploads
Playwright's report, with a screenshot from each browser, as the `browser-tests` artifact.
To run them yourself (you need Docker):

```sh
docker build -t dashcam-viewer:test .    # or set VIEWER_IMAGE to a published image
yarn playwright install firefox          # once; Chrome and Edge are the ones you have installed
yarn workspace er-browser-tests test --project chrome --project firefox
```

The report ends up in `packages/er-browser-tests/out/report/`. Safari itself isn't tested
and still shows the warning.

GitHub's runners have no GPU. Chrome and Edge then draw WebGL in software by themselves, but
headless Firefox can't create a WebGL context at all, so with `CI` set, Firefox runs visible
and the workflow starts the tests under `xvfb-run`, on a virtual display.

## Releasing

```sh
git switch develop && git pull
git tag -a v1.32.1-er.1 -m "1.32.1-er.1: <what changed>"
git push origin v1.32.1-er.1
```

Push the tag by name, because `git push --tags` would push upstream's tags too. The
workflow rejects a tag whose upstream version doesn't match `package.json`.

Don't create a GitHub release for the tag while upstream's `post-release.yml` is enabled
(see [GitHub settings](#github-settings)).

## Merging an upstream release

Add the upstream remote once per clone:

```sh
git remote add upstream https://github.com/lichtblick-suite/lichtblick.git
```

Then, for each upstream release:

```sh
git fetch upstream --tags
git switch -c sync/v1.33.0 develop
git merge v1.33.0
```

1. Resolve conflicts. They can only be in the files we've changed (see the table above).
   If `yarn.lock` conflicts, take upstream's version with `git checkout --theirs yarn.lock`
   and run `corepack yarn install`, which adds our browser tests' block back. Then redo
   the security fixes in the table that the upstream release doesn't have yet.
2. Look for new workflows from upstream with
   `git diff --name-status v1.32.1 v1.33.0 -- .github/workflows`. GitHub enables new
   workflows automatically, so disable any that don't belong here and add them to the list
   under [GitHub settings](#github-settings).
3. Run `yarn test ci/` and the [browser tests](#browser-tests), then open a recording
   with the platform's layout in `yarn web:serve`.
4. Open a pull request into `develop` (upstream's branch-naming check accepts `sync/`
   branches). Merge it with a merge commit, not a squash. Squashing drops upstream's
   history, and the next upstream merge then conflicts everywhere.
5. Tag `v1.33.0-er.1` once it's ready to release.

## GitHub settings

We keep upstream's workflow files, since deleting them would cause conflicts on every
merge, but most of them shouldn't run here. GitHub disabled Actions when the fork was
created. Once you turn Actions on (Actions → "I understand my workflows…"), every workflow
runs on its triggers, so disable the ones below before pushing anything. Open each one in
the Actions tab and choose `…` → Disable workflow.

Keep these enabled:

- `ci.yml` (lint, tests and builds)
- `dependency-review.yml`
- `enforce-branch-naming.yml`
- `er-image.yml`

Disable these:

- `post-release.yml`. This is the important one: on a GitHub release it pushes upstream's
  build to our image name and publishes to npm.
- `release.yml`, `release-sync.yml`, `prerelease.yml` and `pre-build.yml`
- `dependabot-fix.yml`
- `cloudflare-pages.yml` and `gh-pages.yml`
- `sonarqube.yml`, `sonarqube-fork.yml` and `sonar-fork-reports.yml`
- `e2e-regression.yml` and `e2e-benchmark.yml`
- `stale.yml`

A few more things to watch:

- Because this is a fork, GitHub suggests upstream's repository (`lichtblick-suite/lichtblick`)
  as the base for new pull requests, both on the web and in `gh pr create`. Pick
  `enabled-robotics/dashcam-viewer`, or the pull request ends up public on upstream's
  repository.
- Upstream's `.github/dependabot.yml` asks for weekly npm updates. Don't merge those here.
  We get dependency updates through upstream releases, and our own would cause `yarn.lock`
  conflicts on every merge. The exception is a security fix that upstream hasn't released
  yet.
- The image package `ghcr.io/enabled-robotics/dashcam-viewer` has to be public so robots
  can pull it without credentials. Check this after the first push, under the
  organisation's Packages → dashcam-viewer → Package settings.

## Licences

Lichtblick is licensed under MPL-2.0. Some of its files also carry an Apache-2.0 notice
from Cruise LLC; they say "This file incorporates work covered by…".

- Anyone who gets the image must be able to find its source (MPL-2.0 §3.2). Every image
  has the labels `org.opencontainers.image.source`, pointing to this public repository,
  and `org.opencontainers.image.revision`, the commit it was built from. Every release is
  also a tag here.
- Never remove or change licence notices in upstream files (MPL-2.0 §3.4).
- New files get our own copyright header. Upstream's `@lichtblick/license-header` lint
  rule only accepts BMW's copyright line, which isn't ours to use, so turn the rule off
  right after the header:

  ```ts
  // SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
  // SPDX-License-Identifier: MPL-2.0

  // This Source Code Form is subject to the terms of the Mozilla Public
  // License, v2.0. If a copy of the MPL was not distributed with this
  // file, You can obtain one at http://mozilla.org/MPL/2.0/

  /* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */
  ```

- If you change a file that has the Cruise notice, Apache-2.0 §4(b) requires it to say
  that it was changed. Add `// Modified by Enabled Robotics, <year>.` after the file's
  header comments, with a blank line in between, so upstream's yearly copyright-year bump
  still merges cleanly. Files that are only MPL-2.0 don't need this.
- Image scanners like Syft can't see npm packages once they're bundled into JavaScript, so
  the web build writes `third-party-licenses.json`
  ([ci/ThirdPartyLicensesPlugin.ts](ci/ThirdPartyLicensesPlugin.ts)). It lists every npm
  package with code or assets in the bundle, the licences in its `package.json`, and the
  text of its licence and notice files. The file is in the image at
  `/src/third-party-licenses.json` and is served next to the app
  (`/viewer/third-party-licenses.json` on a robot). It uses the same format as the
  platform's licence lists (see the platform's `docs/licenses.md`). Packages that don't
  ship a licence file only have licence ids and no `text`; whoever reads the file adds the
  standard texts for those.
- Caddy (Apache-2.0) and the Alpine packages in the image show up when the image is
  scanned, as in any other image.
