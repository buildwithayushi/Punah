import test from "node:test";
import assert from "node:assert/strict";
import { stripJpegMetadata } from "./imageSanitize.ts";
import { checkRateLimit, clearRateLimitBuckets } from "./rateLimit.ts";

test("stripJpegMetadata removes EXIF APP1 and COM segments while keeping SOI + SOS + EOI", () => {
  // Minimal JPEG: SOI (FF D8) + APP1 EXIF (FF E1 len=6 'Exif') + COM (FF FE len=5 'GPS') + SOS (FF DA 00 02 01 02) + EOI (FF D9)
  const jpeg = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66, // APP1 "Exif"
    0xff, 0xfe, 0x00, 0x05, 0x47, 0x50, 0x53, // COM "GPS"
    0xff, 0xda, 0x00, 0x02, 0xaa, 0xbb, // SOS + data
    0xff, 0xd9, // EOI
  ]);
  const clean = stripJpegMetadata(jpeg);
  assert.deepEqual(Array.from(clean), [0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xaa, 0xbb, 0xff, 0xd9]);
});

test("checkRateLimit allows up to limit and blocks excess within window", () => {
  clearRateLimitBuckets();
  const t0 = 1_000_000;
  assert.equal(checkRateLimit("write:ip:1.2.3.4", 2, 60_000, t0).allowed, true);
  assert.equal(checkRateLimit("write:ip:1.2.3.4", 2, 60_000, t0 + 1000).allowed, true);
  const blocked = checkRateLimit("write:ip:1.2.3.4", 2, 60_000, t0 + 2000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 57);
  // Resets after window expires
  assert.equal(checkRateLimit("write:ip:1.2.3.4", 2, 60_000, t0 + 61_000).allowed, true);
});
