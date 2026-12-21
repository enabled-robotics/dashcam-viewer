// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { writeRecording } from "./recording";
import { serve } from "./server";

/**
 * Before the tests: the recording, the viewer's image in a container with layout.json as its
 * default layout (as the platform mounts its own), and the server in front of both. Returns what
 * stops them after the tests.
 *
 * The image is VIEWER_IMAGE: dashcam-viewer:test (what the image workflow builds) by default,
 * or a published one (ghcr.io/enabled-robotics/dashcam-viewer:<version>).
 */
export default async function globalSetup(): Promise<() => Promise<void>> {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "er-browser-tests-"));
  const recording = path.join(folder, "test.mcap");
  await writeRecording(recording);

  const image = process.env.VIEWER_IMAGE ?? "dashcam-viewer:test";
  const layout = path.join(__dirname, "layout.json");
  const container = execFileSync(
    "docker",
    [
      ...["run", "--detach", "--rm", "--publish", "127.0.0.1::8080"],
      ...["--volume", `${layout}:/lichtblick/default-layout.json:ro`, image],
    ],
    { encoding: "utf8" },
  ).trim();
  const stop = async () => {
    execFileSync("docker", ["rm", "--force", container], { stdio: "ignore" });
    await fs.rm(folder, { recursive: true, force: true });
  };

  try {
    // 127.0.0.1:<port>, the port Docker chose.
    const address = execFileSync("docker", ["port", container, "8080/tcp"], { encoding: "utf8" })
      .split("\n")[0]!
      .trim();
    const viewer = `http://${address}`;
    await waitFor(viewer);
    const server = await serve(viewer, recording);
    return async () => {
      await new Promise((resolve) => server.close(resolve));
      await stop();
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

/** Until the viewer answers, for at most 30 s. */
async function waitFor(url: string): Promise<void> {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(url)).ok) {
        return;
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`The viewer at ${url} didn't answer within 30 s`);
}
