import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeUtf8Base64, embedCardMetadata, encodeUtf8Base64, extractCardJson } from "./png.ts";

const TINY_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGMUEZNmwAaYsIoOWgkAPF8AVUnZCG0AAAAASUVORK5CYII=",
    "base64",
  ),
);

describe("png card chunks", () => {
  it("round-trips chara metadata", async () => {
    const payload = JSON.stringify({ spec: "chara_card_v2", data: { name: "Mira Vale", description: "Night stacks." } });
    const embedded = embedCardMetadata(TINY_PNG, payload, JSON.stringify({ spec: "chara_card_v3", data: { name: "Mira Vale" } }));
    const extracted = await extractCardJson(embedded);
    assert.match(extracted ?? "", /Mira/);
    assert.ok(Buffer.from(embedded).includes("chara"));
    assert.ok(Buffer.from(embedded).includes("ccv3"));
    assert.equal(decodeUtf8Base64(encodeUtf8Base64("灯塔")), "灯塔");
  });

  it("rejects a non-png", () => {
    assert.throws(() => embedCardMetadata(new Uint8Array([1, 2, 3]), "{}", "{}"));
  });
});
