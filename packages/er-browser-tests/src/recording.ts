// SPDX-FileCopyrightText: Copyright (C) 2026 Enabled Robotics
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/* eslint-disable @lichtblick/license-header -- our copyright, not BMW's, which the rule requires (FORK.md, "Licences") */

import { CompressedImage, FrameTransforms, Log, SceneUpdate } from "@foxglove/schemas/jsonschema";
import { McapWriter } from "@mcap/core";
import fs from "node:fs/promises";

/**
 * A dashcam recording made up for the tests: the platform's recorder's topics, with what each
 * panel of layout.json shows (an indexed MCAP, as the recorder writes them, but in JSON).
 */

/** When the recording starts, and where the tests open it (`?time=`). */
export const START = Date.UTC(2026, 0, 1, 12, 0, 0);
export const SEEK = new Date(START + 4_000).toISOString();
const SECONDS = 5;

/** What the panels show at SEEK: the Log panel's line, Raw Messages' state. */
export const LOG_LINE = "Hello from the browser tests";
export const STATE_TEXT = "Executing";

/** The camera's image: 64×48 pixels of rgb(0, 170, 0), a JPEG as the robots' cameras send. */
const JPEG =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAwAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDzSiiiv5qP5CCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA//Z";

type Stamp = { sec: number; nsec: number };

function stamp(milliseconds: number): Stamp {
  return { sec: Math.floor(milliseconds / 1000), nsec: (milliseconds % 1000) * 1e6 };
}

/** A JSON schema of ours, for the devices' and the recorder's own messages. */
function objectSchema(properties: Record<string, unknown>): Record<string, unknown> {
  return { type: "object", properties };
}

const TOPICS: { topic: string; schema: string; jsonSchema: unknown }[] = [
  { topic: "/tf", schema: "foxglove.FrameTransforms", jsonSchema: FrameTransforms },
  { topic: "/scene", schema: "foxglove.SceneUpdate", jsonSchema: SceneUpdate },
  {
    topic: "/cameras/camera/image",
    schema: "foxglove.CompressedImage",
    jsonSchema: CompressedImage,
  },
  { topic: "/run/output", schema: "foxglove.Log", jsonSchema: Log },
  {
    topic: "/events",
    schema: "recorder.Event",
    jsonSchema: objectSchema({ reason: { type: "string" } }),
  },
  {
    topic: "/devices/arm/UrState",
    schema: "ur.v1.UrState",
    jsonSchema: objectSchema({ q: { type: "array", items: { type: "number" } } }),
  },
  {
    topic: "/devices/base/MirState",
    schema: "mir_v3.v1.MirState",
    jsonSchema: objectSchema({
      state_text: { type: "string" },
      battery_percent: { type: "number" },
    }),
  },
];

/** Each topic's messages at a time, `at` milliseconds after START. */
function messages(at: number): Record<string, unknown> {
  const time = stamp(START + at);
  const seconds = at / 1000;
  return {
    // The robot drives along x; the 3D panel follows it.
    "/tf": {
      transforms: [
        {
          timestamp: time,
          parent_frame_id: "world",
          child_frame_id: "base",
          translation: { x: seconds * 0.2, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ],
    },
    // The robot: a red cube, 1.5 m.
    "/scene": {
      deletions: [],
      entities: [
        {
          timestamp: time,
          frame_id: "base",
          id: "robot",
          lifetime: { sec: 0, nsec: 0 },
          frame_locked: true,
          metadata: [],
          arrows: [],
          cubes: [
            {
              pose: { position: { x: 0, y: 0, z: 0.75 }, orientation: { x: 0, y: 0, z: 0, w: 1 } },
              size: { x: 1.5, y: 1.5, z: 1.5 },
              color: { r: 1, g: 0, b: 0, a: 1 },
            },
          ],
          spheres: [],
          cylinders: [],
          lines: [],
          triangles: [],
          texts: [],
          models: [],
        },
      ],
    },
    "/cameras/camera/image": { timestamp: time, frame_id: "camera", format: "jpeg", data: JPEG },
    "/devices/arm/UrState": { q: [Math.sin(seconds), -1.5, 1.5] },
    "/devices/base/MirState": { state_text: STATE_TEXT, battery_percent: 87 },
  };
}

/** Writes the recording: 10 messages a second on each device's topic, a log line and the event
 *  that saved it. */
export async function writeRecording(path: string): Promise<void> {
  const file = await fs.open(path, "w");
  let position = 0n;
  const writer = new McapWriter({
    writable: {
      position: () => position,
      write: async (buffer: Uint8Array) => {
        await file.write(buffer);
        position += BigInt(buffer.byteLength);
      },
    },
    useChunks: true,
    useChunkIndex: true,
    useMessageIndex: true,
    useStatistics: true,
    useSummaryOffsets: true,
  });
  await writer.start({ profile: "", library: "er-browser-tests" });

  const encoder = new TextEncoder();
  const channels = new Map<string, number>();
  for (const { topic, schema, jsonSchema } of TOPICS) {
    const schemaId = await writer.registerSchema({
      name: schema,
      encoding: "jsonschema",
      data: encoder.encode(JSON.stringify(jsonSchema)),
    });
    channels.set(
      topic,
      await writer.registerChannel({
        topic,
        schemaId,
        messageEncoding: "json",
        metadata: new Map(),
      }),
    );
  }

  let sequence = 0;
  const add = async (topic: string, at: number, message: unknown) => {
    const time = BigInt(START + at) * 1_000_000n;
    await writer.addMessage({
      channelId: channels.get(topic)!,
      sequence: sequence++,
      logTime: time,
      publishTime: time,
      data: encoder.encode(JSON.stringify(message)),
    });
  };

  for (let at = 0; at <= SECONDS * 1000; at += 100) {
    for (const [topic, message] of Object.entries(messages(at))) {
      await add(topic, at, message);
    }
    if (at === 500) {
      await add("/events", at, { reason: "saved by the browser tests" });
    }
    if (at === 1_000) {
      await add("/run/output", at, {
        timestamp: stamp(START + at),
        level: 2, // INFO
        message: LOG_LINE,
        name: "program",
        file: "",
        line: 0,
      });
    }
  }

  await writer.end();
  await file.close();
}
