// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import { PaletteOptions } from "@mui/material/styles";

import * as upstream from "../palette";
import { brand, slate } from "./colors";

// Upstream's palette in Enabled Robotics' colours, following the platform app's rule: the
// brand for accents, slate for everything neutral. Accents and status colours are the
// platform's. Each neutral is the slate step closest in lightness to upstream's colour, so
// contrasts stay as upstream designed them. The grey scales are upstream's greys at the same
// lightness in slate's hue: each one mixed from the two slate steps around it.

export const light: PaletteOptions = {
  ...upstream.light,
  appBar: {
    main: slate[800],
    primary: slate[700],
    text: "#FFFFFF",
  },
  primary: { main: brand[600], dark: brand[700], contrastText: "#FFFFFF" },
  secondary: { main: slate[600] },
  error: { main: "#CC3340" },
  warning: { main: "#B86E00" },
  success: { main: "#1E8A5A" },
  info: { main: "#2F7FC1" },
  background: {
    default: slate[100],
    paper: "#FFFFFF",
    menu: "#FFFFFF",
  },
  text: {
    primary: slate[700],
    secondary: slate[500],
  },
  divider: slate[300],
  grey: {
    50: "#F8FAFC",
    100: "#F2F6F9",
    200: "#EAEFF5",
    300: "#D9E1EA",
    400: "#B2BECE",
    500: "#909FB4",
    600: "#687689",
    700: "#566272",
    800: "#3A434F",
    900: "#1C212B",
    A100: "#CCD6E2",
    A200: "#9DABBF",
    A400: "#566272",
    A700: "#2A313B",
  },
};

export const dark: PaletteOptions = {
  ...upstream.dark,
  appBar: {
    main: slate[700],
    primary: slate[500],
    text: "#FFFFFF",
  },
  primary: { main: brand[300], dark: brand[400], contrastText: brand[950] },
  secondary: { main: slate[400] },
  error: { main: "#E06C75" },
  warning: { main: "#E5C07B" },
  success: { main: "#98C379" },
  info: { main: "#56B6C2" },
  text: {
    primary: slate[200],
    secondary: slate[400],
  },
  divider: slate[600],
  background: {
    default: slate[900],
    paper: slate[800],
    menu: slate[700],
  },
  grey: {
    50: "#0E121C",
    100: "#121620",
    200: "#1C222C",
    300: "#222832",
    400: "#272E38",
    500: "#29303A",
    600: "#2D343F",
    700: "#2F3641",
    800: "#343C48",
    900: "#3F4855",
    A100: "#2B323D",
    A200: "#586475",
    A400: "#A4B1C3",
    A700: "#CDD6E2",
  },
};
