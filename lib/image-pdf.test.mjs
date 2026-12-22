import assert from "node:assert/strict";
import test from "node:test";
import { createImagePdf } from "./image-pdf.ts";

test("single-page PDF preserves image bytes and has valid object offsets", async () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x01, 0x02, 0xff, 0xd9]);
  const pdf = createImagePdf(jpeg.buffer, 20, 30, 100, 150);
  assert.equal(pdf.type, "application/pdf");
  const bytes = Buffer.from(await pdf.arrayBuffer());
  const text = bytes.toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.includes("/MediaBox [0 0 100.00 150.00]"));
  assert.ok(text.includes("/Count 1"));
  const imageObject = text.indexOf("4 0 obj");
  const streamStart = text.indexOf("stream\n", imageObject) + 7;
  assert.deepEqual(
    bytes.subarray(streamStart, streamStart + jpeg.length),
    Buffer.from(jpeg),
  );
  const xref = Number(text.match(/startxref\n(\d+)/)[1]);
  const lines = text.slice(xref).split("\n");
  assert.equal(lines[0], "xref");
  for (let id = 1; id <= 5; id++) {
    const offset = Number(lines[id + 2].slice(0, 10));
    assert.equal(text.slice(offset, offset + 7), `${id} 0 obj`);
  }
});
