// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import fs from "node:fs";
import http from "node:http";

/**
 * What the platform's Envoy does for the viewer, on one origin as on a robot: /viewer/ is the
 * viewer's container with the prefix stripped (/viewer redirects to /viewer/), and
 * /recorder/recordings/<name> the recording, with byte ranges as the recorder serves it.
 */

export const PORT = Number(process.env.BROWSER_TESTS_PORT ?? 18_091);
export const ORIGIN = `http://127.0.0.1:${PORT}`;
export const RECORDING_URL = `${ORIGIN}/recorder/recordings/test.mcap`;

function serveFile(path: string, request: http.IncomingMessage, response: http.ServerResponse) {
  const size = fs.statSync(path).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
  let start = 0;
  let end = size - 1;
  if (range) {
    if (range[1] === "") {
      start = Math.max(0, size - Number(range[2]));
    } else {
      start = Number(range[1]);
      end = range[2] === "" ? end : Math.min(end, Number(range[2]));
    }
    if (start > end) {
      response.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
      return;
    }
  }
  response.writeHead(range ? 206 : 200, {
    "Accept-Ranges": "bytes",
    "Content-Type": "application/octet-stream",
    "Content-Length": end - start + 1,
    ...(range ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  fs.createReadStream(path, { start, end }).pipe(response);
}

function proxy(target: string, request: http.IncomingMessage, response: http.ServerResponse) {
  const upstream = http.request(
    target,
    { method: request.method, headers: { ...request.headers, host: new URL(target).host } },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  upstream.on("error", (error) => {
    response.writeHead(502).end(String(error));
  });
  request.pipe(upstream);
}

/** Serves the viewer (at `viewer`, its container's address) and the recording (`recording`, a
 *  file) on PORT, until the server is closed. */
export async function serve(viewer: string, recording: string): Promise<http.Server> {
  const server = http.createServer((request, response) => {
    const url = request.url ?? "/";
    if (url === "/viewer") {
      response.writeHead(301, { Location: "/viewer/" }).end();
    } else if (url.startsWith("/viewer/")) {
      proxy(viewer + url.slice("/viewer".length), request, response);
    } else if (url.split("?")[0] === new URL(RECORDING_URL).pathname) {
      serveFile(recording, request, response);
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORT, "127.0.0.1", resolve);
  });
  return server;
}
