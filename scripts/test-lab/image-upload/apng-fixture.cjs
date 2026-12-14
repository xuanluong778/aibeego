const { deflateSync } = require('node:zlib');
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type),
    size = Buffer.alloc(4),
    crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, crc]);
}
module.exports = function apng() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(8, 0);
  ihdr.writeUInt32BE(8, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const actl = Buffer.alloc(8);
  actl.writeUInt32BE(2);
  const frame = (sequence) => {
    const b = Buffer.alloc(26);
    b.writeUInt32BE(sequence);
    b.writeUInt32BE(8, 4);
    b.writeUInt32BE(8, 8);
    b.writeUInt16BE(1, 20);
    b.writeUInt16BE(10, 22);
    return b;
  };
  const pixels = (value) => {
    const b = Buffer.alloc(8 * (1 + 8 * 4));
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const o = y * 33 + 1 + x * 4;
        b[o] = value;
        b[o + 1] = 255 - value;
        b[o + 2] = 128;
        b[o + 3] = 255;
      }
    return deflateSync(b);
  };
  const seq = Buffer.alloc(4);
  seq.writeUInt32BE(2);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('acTL', actl),
    chunk('fcTL', frame(0)),
    chunk('IDAT', pixels(0)),
    chunk('fcTL', frame(1)),
    chunk('fdAT', Buffer.concat([seq, pixels(255)])),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};
