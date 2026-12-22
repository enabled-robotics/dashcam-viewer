// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import { expect, Locator, Page, test } from "@playwright/test";
import { PNG } from "pngjs";

import { LOG_LINE, SEEK, STATE_TEXT } from "./recording";
import { RECORDING_URL } from "./server";

/**
 * The viewer as the platform's Recordings page opens it: at /viewer/, with a recording's URL,
 * the layout of src/layout.json, and here at a time in the recording. Each panel must show what
 * the recording has at that time: the Log panel's line and Raw Messages' state as text, and the
 * 3D panel's robot, the camera's image and the plot's line as pixels of their colours, since
 * those panels draw on canvases (WebGL, workers), which is where browsers differ.
 */

const VIEWER = `/viewer/?ds=remote-file&ds.url=${encodeURIComponent(RECORDING_URL)}&time=${SEEK}`;

/** The warnings of packages/suite-web/src/CompatibilityBanner.tsx, in our wording. */
const UNTESTED = "This browser isn’t tested with the viewer. It works in Chrome, Edge and Firefox.";
const WARNING = /isn’t tested with the viewer|can’t run the viewer|outdated version of Chrome/;

/** How many of an element's pixels match: what's on screen, canvases included. */
async function countPixels(
  element: Locator,
  matches: (r: number, g: number, b: number) => boolean,
): Promise<number> {
  const png = PNG.sync.read(await element.screenshot());
  let count = 0;
  for (let index = 0; index < png.data.length; index += 4) {
    if (matches(png.data[index]!, png.data[index + 1]!, png.data[index + 2]!)) {
      count++;
    }
  }
  return count;
}

function panel(page: Page, id: string): Locator {
  return page.getByTestId(`panel-mouseenter-container ${id}`);
}

/** Errors the page didn't catch, which the tests fail on. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  return errors;
}

test("plays a recording in every panel", async ({ page }, testInfo) => {
  const errors = collectErrors(page);
  await page.goto(VIEWER);

  await expect(panel(page, "RosOut!output")).toContainText(LOG_LINE, { timeout: 30_000 });
  await expect(panel(page, "RawMessages!mir")).toContainText(STATE_TEXT);

  // The robot, a red cube, lit: its faces are shades of red.
  await expect
    .poll(
      async () =>
        await countPixels(panel(page, "3D!robot"), (r, g, b) => r > 100 && g < 60 && b < 60),
    )
    .toBeGreaterThan(2_000);
  // The camera's image, rgb(0, 170, 0), scaled to the panel.
  await expect
    .poll(
      async () =>
        await countPixels(panel(page, "Image!camera"), (r, g, b) => g > 130 && r < 60 && b < 60),
    )
    .toBeGreaterThan(10_000);
  // J0's line, #ff00ff and 3 px wide, the only magenta in the panel (its legend is off).
  await expect
    .poll(
      async () =>
        await countPixels(panel(page, "Plot!arm"), (r, g, b) => r > 200 && b > 200 && g < 100),
    )
    .toBeGreaterThan(200);

  await testInfo.attach("viewer", { body: await page.screenshot(), contentType: "image/png" });
  expect(errors).toEqual([]);
});

test("shows no warning about the browser", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(VIEWER);

  // The app is there: the recording's log line, so the banner had its chance to show.
  await expect(panel(page, "RosOut!output")).toContainText(LOG_LINE, { timeout: 30_000 });
  await expect(page.getByText(WARNING)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe("in a browser the tests don't cover", () => {
  // Safari's, which the app takes for neither Chrome nor Firefox.
  test.use({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  });

  test("warns in our words, not Lichtblick's", async ({ page }) => {
    await page.goto(VIEWER);

    await expect(page.getByText(UNTESTED, { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(panel(page, "RosOut!output")).toContainText(LOG_LINE, { timeout: 30_000 });
    await expect(page.getByText(/Lichtblick/)).toHaveCount(0);
  });
});
