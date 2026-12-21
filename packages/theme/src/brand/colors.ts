// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

// Enabled Robotics' colour scales, the same as the platform app's
// (services/frontend/src/plugins/theme/colors.ts in the platform repository).

export const brand = {
  50: "#EDF0FF",
  100: "#DAE0FF",
  200: "#B6C1FE",
  300: "#8796FB",
  400: "#5762F3",
  500: "#3A34E3",
  600: "#2923C9",
  700: "#1F1AAB",
  800: "#191586", // The original brand colour
  900: "#110E61",
  950: "#0A083B",
} as const;

export const slate = {
  50: "#F8FAFC", // App background / surface tint
  100: "#F1F5F9", // Card background / muted fills
  200: "#E2E8F0", // Dividers / subtle borders
  300: "#CBD5E1", // Input borders / disabled text
  400: "#94A3B8", // Placeholder text / secondary icons
  500: "#667487", // Secondary text / captions
  600: "#4B5563", // Subtle headings / body text alternative
  700: "#38414D", // Main body text (high contrast)
  800: "#232933", // Dark mode card surfaces / headers
  900: "#131822", // Dark mode background / primary text
  950: "#040710", // Deepest dark mode background
} as const;
