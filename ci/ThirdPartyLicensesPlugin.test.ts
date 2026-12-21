// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

/// <reference types="jest" />

import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import webpack from "webpack";
import type { Configuration, Stats } from "webpack";

import {
  THIRD_PARTY_LICENSES_FILE,
  ThirdPartyLicensesPlugin,
  withThirdPartyLicenses,
} from "./ThirdPartyLicensesPlugin";
import type { ThirdPartyLicenses } from "./ThirdPartyLicensesPlugin";

/** An app and the packages in its node_modules. Their exports are functions: webpack inlines
 *  constants and then leaves their module out of the bundle. */
const FILES: Record<string, string> = {
  "src/index.js": [
    'import alpha from "alpha";',
    'import { used } from "beta/esm/index.js";',
    'import { unused } from "gamma";',
    'import local from "./local.js";',
    "console.log(alpha(), used(), local());",
  ].join("\n"),
  "src/local.js": "export default function local() { return Math.random(); }",
  // License and notice files, an SPDX expression in package.json.
  "node_modules/alpha/package.json": JSON.stringify({
    name: "alpha",
    version: "1.0.0",
    license: "MIT",
    main: "index.js",
  }),
  "node_modules/alpha/index.js": "export default function alpha() { return Math.random(); }",
  "node_modules/alpha/LICENSE": "MIT License, alpha\n",
  "node_modules/alpha/NOTICE.md": "alpha's notice\n",
  "node_modules/alpha/README.md": "not a license",
  // No license file, the older licenses array, and a nested package.json without a name.
  "node_modules/beta/package.json": JSON.stringify({
    name: "beta",
    version: "2.0.0",
    licenses: [{ type: "Apache-2.0" }],
  }),
  "node_modules/beta/esm/package.json": JSON.stringify({ type: "module" }),
  "node_modules/beta/esm/index.js": "export function used() { return Math.random(); }",
  // Imported but unused, and free of side effects: tree shaking drops it.
  "node_modules/gamma/package.json": JSON.stringify({
    name: "gamma",
    version: "3.0.0",
    license: "ISC",
    main: "index.js",
    sideEffects: false,
  }),
  "node_modules/gamma/index.js": "export function unused() { return Math.random(); }",
};

async function build({
  concatenateModules,
}: {
  concatenateModules: boolean;
}): Promise<ThirdPartyLicenses> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "third-party-licenses-"));
  try {
    for (const [file, content] of Object.entries(FILES)) {
      await fs.mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await fs.writeFile(path.join(dir, file), content);
    }
    const compiler = webpack({
      mode: "production",
      context: dir,
      entry: "./src/index.js",
      output: { path: path.join(dir, "dist") },
      optimization: { concatenateModules },
      plugins: [new ThirdPartyLicensesPlugin({ component: "viewer", version: "1.2.3-er.4" })],
    });
    const stats = await new Promise<Stats | undefined>((resolve, reject) => {
      compiler.run((error, result) => {
        compiler.close(() => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });
    });
    if (stats?.hasErrors() === true) {
      throw new Error(stats.toString("errors-only"));
    }
    return JSON.parse(
      await fs.readFile(path.join(dir, "dist", THIRD_PARTY_LICENSES_FILE), "utf8"),
    ) as ThirdPartyLicenses;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

describe("ThirdPartyLicensesPlugin", () => {
  it.each([
    true,
    false,
  ])("lists the packages in the bundle, with concatenateModules %s", async (concatenateModules) => {
    const licenses = await build({ concatenateModules });

    expect(licenses).toEqual({
      component: "viewer",
      version: "1.2.3-er.4",
      packages: [
        {
          name: "alpha",
          version: "1.0.0",
          type: "npm",
          licenses: ["MIT"],
          text: "MIT License, alpha\n\nalpha's notice",
        },
        { name: "beta", version: "2.0.0", type: "npm", licenses: ["Apache-2.0"] },
      ],
      texts: {},
    });
  }, 30_000);
});

describe("withThirdPartyLicenses", () => {
  it("adds the plugin after the config's own plugins", () => {
    const own = new webpack.DefinePlugin({});
    const config = (mode: string): Configuration => ({
      mode: "production",
      name: mode,
      plugins: [own],
    });

    const resolved = withThirdPartyLicenses(config, "1.2.3-er.4")("main");

    expect(resolved.name).toBe("main");
    expect(resolved.plugins).toHaveLength(2);
    expect(resolved.plugins?.[0]).toBe(own);
    expect(resolved.plugins?.[1]).toBeInstanceOf(ThirdPartyLicensesPlugin);
  });
});
