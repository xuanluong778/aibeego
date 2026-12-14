import { BadRequestException } from '@nestjs/common';

/** libvips reports PNG metadata without APNG pages. Never silently flatten acTL images. */
export function pngAnimationFrames(buffer: Buffer, width: number, height: number): number {
  let offset = 8,
    chunks = 0,
    declared = 0,
    controls = 0,
    sequence = 0;
  let dataSeen = false,
    endSeen = false;
  const invalid = () => {
    throw new BadRequestException('Cấu trúc ảnh PNG/APNG không hợp lệ');
  };
  while (offset < buffer.length) {
    if (++chunks > 4096 || buffer.length - offset < 12) invalid();
    const size = buffer.readUInt32BE(offset),
      end = offset + 12 + size;
    if (end > buffer.length) invalid();
    const type = buffer.toString('ascii', offset + 4, offset + 8),
      start = offset + 8;
    if (type === 'acTL') {
      if (size !== 8 || declared || dataSeen) invalid();
      declared = buffer.readUInt32BE(start);
      if (!declared) invalid();
    } else if (type === 'fcTL') {
      if (!declared || size !== 26 || buffer.readUInt32BE(start) !== sequence++) invalid();
      const w = buffer.readUInt32BE(start + 4),
        h = buffer.readUInt32BE(start + 8);
      const x = buffer.readUInt32BE(start + 12),
        y = buffer.readUInt32BE(start + 16);
      if (
        !w ||
        !h ||
        x + w > width ||
        y + h > height ||
        buffer[start + 24]! > 2 ||
        buffer[start + 25]! > 1
      )
        invalid();
      controls++;
    } else if (type === 'fdAT') {
      if (!declared || !controls || size < 5 || buffer.readUInt32BE(start) !== sequence++)
        invalid();
    } else if (type === 'IDAT') dataSeen = true;
    else if (type === 'IEND') {
      if (size || !dataSeen || end !== buffer.length) invalid();
      endSeen = true;
      break;
    }
    offset = end;
  }
  if (!endSeen || (declared && controls !== declared)) invalid();
  return declared;
}
