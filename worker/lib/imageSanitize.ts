/**
 * Strips EXIF / GPS / IPTC / comment metadata segments (APP1–APP15, COM)
 * from JPEG byte arrays without external native dependencies.
 * Preserves APP0 (JFIF header), quantization/Huffman tables, and scan data.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }

  const chunks: Uint8Array[] = [bytes.slice(0, 2)]; // SOI
  let offset = 2;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      // Unexpected byte; keep remainder safely
      chunks.push(bytes.slice(offset));
      break;
    }

    const marker = bytes[offset + 1];
    // Start of Scan (0xDA) or End of Image (0xD9): copy the rest verbatim
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(bytes.slice(offset));
      break;
    }
    // Standalone markers without length field (RST0–RST7, TEM, SOI)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      chunks.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 3 >= bytes.length) break;
    const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const segEnd = offset + 2 + segLen;
    if (segLen < 2 || segEnd > bytes.length) {
      chunks.push(bytes.slice(offset));
      break;
    }

    // Drop APP1–APP15 (0xE1–0xEF: EXIF, GPS, XMP, ICC, IPTC) and COM (0xFE)
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) {
      chunks.push(bytes.slice(offset, segEnd));
    }
    offset = segEnd;
  }

  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}
