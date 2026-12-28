const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>>
    0
  );
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  out[0] = (data.length >>> 24) & 0xff;
  out[1] = (data.length >>> 16) & 0xff;
  out[2] = (data.length >>> 8) & 0xff;
  out[3] = data.length & 0xff;
  const typeBytes = new TextEncoder().encode(type);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const sum = crc32(out.subarray(4, 8 + data.length));
  out[8 + data.length] = (sum >>> 24) & 0xff;
  out[9 + data.length] = (sum >>> 16) & 0xff;
  out[10 + data.length] = (sum >>> 8) & 0xff;
  out[11 + data.length] = sum & 0xff;
  return out;
}

function isPng(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return PNG_SIG.every((b, i) => bytes[i] === b);
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export function decodeUtf8Base64(b64: string): string {
  const clean = b64.replace(/\s/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function textChunk(keyword: string, text: string): Uint8Array {
  const key = new TextEncoder().encode(keyword);
  const value = new TextEncoder().encode(text);
  const data = new Uint8Array(key.length + 1 + value.length);
  data.set(key, 0);
  data[key.length] = 0;
  data.set(value, key.length + 1);
  return chunk("tEXt", data);
}

type TextRecord = { key: string; value: string; compressed: boolean; payload: Uint8Array };

function readKeyword(data: Uint8Array): { key: string; rest: Uint8Array } | null {
  const zero = data.indexOf(0);
  if (zero < 1) return null;
  const key = new TextDecoder().decode(data.subarray(0, zero));
  return { key, rest: data.subarray(zero + 1) };
}

function readPngText(type: string, data: Uint8Array): TextRecord | null {
  const head = readKeyword(data);
  if (!head) return null;
  if (type === "tEXt") {
    return {
      key: head.key,
      value: new TextDecoder().decode(head.rest),
      compressed: false,
      payload: head.rest,
    };
  }
  if (type === "zTXt") {
    if (head.rest.length < 2) return null;
    return { key: head.key, value: "", compressed: true, payload: head.rest.subarray(1) };
  }
  if (type === "iTXt") {
    if (head.rest.length < 2) return null;
    const compFlag = head.rest[0];
    let i = 2;
    const next = () => {
      const z = head.rest.indexOf(0, i);
      const end = z < 0 ? head.rest.length : z;
      const slice = head.rest.subarray(i, end);
      i = end + 1;
      return slice;
    };
    next();
    next();
    const text = head.rest.subarray(i);
    if (compFlag === 1) return { key: head.key, value: "", compressed: true, payload: text };
    return { key: head.key, value: new TextDecoder().decode(text), compressed: false, payload: text };
  }
  return null;
}

async function inflate(payload: Uint8Array): Promise<Uint8Array> {
  const copy = new ArrayBuffer(payload.byteLength);
  new Uint8Array(copy).set(payload);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Insert or replace SillyTavern `chara` / `ccv3` tEXt chunks before IEND. */
export function embedCardMetadata(png: Uint8Array, v2Json: string, v3Json: string): Uint8Array {
  if (!isPng(png)) throw new Error("Portrait is not a PNG.");
  const parts: Uint8Array[] = [png.subarray(0, 8)];
  const extra = [textChunk("chara", encodeUtf8Base64(v2Json)), textChunk("ccv3", encodeUtf8Base64(v3Json))];
  let i = 8;
  let inserted = false;
  while (i + 12 <= png.length) {
    const len = u32(png, i);
    const type = new TextDecoder().decode(png.subarray(i + 4, i + 8));
    const end = i + 12 + len;
    if (end > png.length) throw new Error("PNG ended early.");
    if (type === "IEND" && !inserted) {
      parts.push(...extra);
      inserted = true;
    }
    if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      const text = readPngText(type, png.subarray(i + 8, i + 8 + len));
      if (text && (text.key === "chara" || text.key === "ccv3")) {
        i = end;
        continue;
      }
    }
    parts.push(png.subarray(i, end));
    if (type === "IEND") break;
    i = end;
  }
  if (!inserted) throw new Error("PNG has no IEND chunk.");
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export async function extractCardJson(png: Uint8Array): Promise<string | null> {
  if (!isPng(png)) return null;
  const found = new Map<string, string>();
  let i = 8;
  while (i + 12 <= png.length) {
    const len = u32(png, i);
    const type = new TextDecoder().decode(png.subarray(i + 4, i + 8));
    const data = png.subarray(i + 8, i + 8 + len);
    const end = i + 12 + len;
    if (end > png.length) break;
    if (type === "tEXt" || type === "zTXt" || type === "iTXt") {
      const text = readPngText(type, data);
      if (text && (text.key === "chara" || text.key === "ccv3") && !found.has(text.key)) {
        try {
          const value = text.compressed ? new TextDecoder().decode(await inflate(text.payload)) : text.value;
          found.set(text.key, decodeUtf8Base64(value));
        } catch {
          /* try the other chunk */
        }
      }
    }
    if (type === "IEND") break;
    i = end;
  }
  return found.get("ccv3") ?? found.get("chara") ?? null;
}
