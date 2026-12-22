// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import { defineConfig, devices } from "@playwright/test";

import { ORIGIN } from "./src/server";

/**
 * The viewer's image in the browsers our users have: Chrome and Edge as installed (GitHub's
 * runners have both), Firefox as Playwright builds it (`yarn playwright install firefox`).
 * FORK.md, "Browser tests".
 */

const viewport = { width: 1600, height: 900 };

export default defineConfig({
  testDir: "./src",
  globalSetup: require.resolve("./src/globalSetup"),
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  outputDir: "./out/test-results",
  reporter: [["list"], ["html", { outputFolder: "./out/report", open: "never" }]],
  use: {
    baseURL: ORIGIN,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport } },
    { name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge", viewport } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport,
        // Without a GPU (CI's runners), headless Firefox has no WebGL, which the 3D and Image
        // panels need. Visible, on a virtual display (xvfb-run in er-image.yml), it renders in
        // software, as Chrome and Edge do headless (Playwright's --enable-unsafe-swiftshader).
        headless: !process.env.CI,
      },
    },
  ],
});
