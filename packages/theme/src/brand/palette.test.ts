// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

/// <reference types="jest" />

import { getContrastRatio } from "@mui/material/styles";

import { createMuiTheme, palette } from "..";
import { brand } from "./colors";
import * as brandPalette from "./palette";

describe("brand palette", () => {
  // Guards our two lines in upstream's createMuiTheme.ts and index.ts through upstream merges.
  it("is the palette of the theme and of the package's palette export", () => {
    expect(palette.light).toBe(brandPalette.light);
    expect(palette.dark).toBe(brandPalette.dark);
    expect(createMuiTheme("light").palette.primary.main).toBe(brand[600]);
    expect(createMuiTheme("dark").palette.primary.main).toBe(brand[300]);
  });

  describe.each(["light", "dark"] as const)("%s", (mode) => {
    const theme = createMuiTheme(mode).palette;

    // WCAG AA for text: 4.5:1.
    it("has readable text", () => {
      const { background, text, primary, appBar } = theme;
      expect(getContrastRatio(text.primary, background.default)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(text.primary, background.paper)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(text.secondary, background.paper)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(primary.main, background.paper)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(primary.contrastText, primary.main)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(String(appBar.text), String(appBar.main))).toBeGreaterThanOrEqual(
        4.5,
      );
    });

    // WCAG AA for icons and other non-text: 3:1.
    it.each([
      "error",
      "warning",
      "success",
      "info",
    ] as const)("has a %s colour that stands out on panels", (status) => {
      expect(getContrastRatio(theme[status].main, theme.background.paper)).toBeGreaterThanOrEqual(
        3,
      );
    });
  });
});
