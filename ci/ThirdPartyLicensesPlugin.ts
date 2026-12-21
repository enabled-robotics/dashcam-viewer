// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import fs from "node:fs";
import path from "node:path";
import { Compilation, sources } from "webpack";
import type { Compiler, Configuration, Module, WebpackPluginInstance } from "webpack";

/** The file the plugin adds to the build output. */
export const THIRD_PARTY_LICENSES_FILE = "third-party-licenses.json";

/** An npm package in the build output, as the platform's license lists describe one. */
export type ThirdPartyPackage = {
  name: string;
  version: string;
  type: "npm";
  /** The licenses the package's package.json states. */
  licenses: string[];
  /** The package's own license and notice files, if it has any. */
  text?: string;
};

/** third-party-licenses.json: the platform's license list format (its docs/licenses.md). */
export type ThirdPartyLicenses = {
  component: string;
  version: string;
  packages: ThirdPartyPackage[];
  /** Standard license texts by SPDX id, for packages without a file of their own: left
   *  for the reader to fill, as it has them. */
  texts: Record<string, string>;
};

const PLUGIN_NAME = "ThirdPartyLicensesPlugin";
const LICENSE_FILE = /^(?:licen[cs]e|copying|notice)(?:[-._].*)?$/i;

type PackageJson = { name?: unknown; version?: unknown; license?: unknown; licenses?: unknown };

/**
 * Writes third-party-licenses.json into the build output: every npm package with code or
 * assets in the bundle (not those tree shaking dropped), with the licenses its package.json
 * states and the text of its license and notice files. The image carries it next to the
 * app, since tools that scan images (Syft) can't see packages inside bundled JavaScript
 * (FORK.md, "Licences").
 */
export class ThirdPartyLicensesPlugin implements WebpackPluginInstance {
  private readonly component: string;
  private readonly version: string;
  /** Each folder's package root, if it's in one, kept over rebuilds. */
  private readonly roots = new Map<string, string | undefined>();

  public constructor({ component, version }: { component: string; version: string }) {
    this.component = component;
    this.version = version;
  }

  public apply(compiler: Compiler): void {
    compiler.hooks.thisCompilation.tap(PLUGIN_NAME, (compilation) => {
      compilation.hooks.processAssets.tap(
        { name: PLUGIN_NAME, stage: Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL },
        () => {
          const roots = new Set<string>();
          for (const module of compilation.modules) {
            // Modules in no chunk aren't in the output (or are inside a concatenated one).
            if (compilation.chunkGraph.getNumberOfModuleChunks(module) === 0) {
              continue;
            }
            for (const file of resourceFiles(module)) {
              const root = this.packageRoot(path.dirname(file));
              if (root != undefined) {
                roots.add(root);
              }
            }
          }

          const packages = new Map<string, ThirdPartyPackage>();
          for (const root of roots) {
            const thirdParty = readPackage(root);
            packages.set(`${thirdParty.name}@${thirdParty.version}`, thirdParty);
          }
          const licenses: ThirdPartyLicenses = {
            component: this.component,
            version: this.version,
            packages: [...packages.values()].sort((a, b) => {
              const byName = a.name.localeCompare(b.name);
              return byName !== 0 ? byName : a.version.localeCompare(b.version);
            }),
            texts: {},
          };
          compilation.emitAsset(
            THIRD_PARTY_LICENSES_FILE,
            // suite-base's typings let JSON.stringify return undefined; for an object it can't.
            new sources.RawSource(JSON.stringify(licenses) ?? ""),
          );
        },
      );
    });
  }

  /** The nearest folder at or above `dir` inside node_modules whose package.json names a
   *  package and its version: nested package.json files ({"type": "module"}) don't. */
  private packageRoot(dir: string): string | undefined {
    if (this.roots.has(dir)) {
      return this.roots.get(dir);
    }
    let root: string | undefined;
    if (path.basename(dir) !== "node_modules" && dir.split(path.sep).includes("node_modules")) {
      const manifest = readJson(path.join(dir, "package.json"));
      root =
        typeof manifest?.name === "string" && typeof manifest.version === "string"
          ? dir
          : this.packageRoot(path.dirname(dir));
    }
    this.roots.set(dir, root);
    return root;
  }
}

/** The app's webpack config (a function of env and argv) with the plugin added. */
export function withThirdPartyLicenses<Args extends unknown[]>(
  config: (...args: Args) => Configuration,
  version: string,
): (...args: Args) => Configuration {
  return (...args) => {
    const resolved = config(...args);
    return {
      ...resolved,
      plugins: [
        ...(resolved.plugins ?? []),
        new ThirdPartyLicensesPlugin({ component: "dashcam-viewer", version }),
      ],
    };
  };
}

/** The files a module was built from: a concatenated module (scope hoisting) stands for
 *  the modules inside it. */
function* resourceFiles(module: Module): Generator<string> {
  const inner = (module as { modules?: Iterable<Module> }).modules;
  if (inner != undefined) {
    for (const each of inner) {
      yield* resourceFiles(each);
    }
    return;
  }
  const resource = (module as { resourceResolveData?: { path?: unknown } }).resourceResolveData
    ?.path;
  if (typeof resource === "string") {
    yield resource;
  }
}

function readPackage(root: string): ThirdPartyPackage {
  const manifest = readJson(path.join(root, "package.json")) ?? {};
  const files = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && LICENSE_FILE.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
  const text = files
    .map((file) => fs.readFileSync(path.join(root, file), "utf8").trim())
    .join("\n\n");
  return {
    name: String(manifest.name),
    version: String(manifest.version),
    type: "npm",
    licenses: declaredLicenses(manifest),
    ...(text !== "" && { text }),
  };
}

/** An SPDX expression in `license`, or the older `{ "type": … }` forms. */
function declaredLicenses({ license, licenses }: PackageJson): string[] {
  const all: unknown[] = [license, ...(Array.isArray(licenses) ? licenses : [])];
  return all.flatMap((each) => {
    if (typeof each === "string") {
      return [each];
    }
    const type = (each as { type?: unknown } | undefined)?.type;
    return typeof type === "string" ? [type] : [];
  });
}

function readJson(file: string): PackageJson | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as PackageJson;
  } catch {
    return undefined;
  }
}
