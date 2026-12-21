// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import React from "react";

// The theme's component styles use JSX, which Babel compiles to React.createElement: React
// has to be a global, as webpack's ProvidePlugin makes it in the app.
(globalThis as { React?: typeof React }).React = React;
