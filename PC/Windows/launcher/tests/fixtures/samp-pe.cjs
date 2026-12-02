'use strict';
module.exports = function sampPe(revision) {
  const bytes = Buffer.alloc(1024);
  bytes.writeUInt16LE(0x5a4d, 0); bytes.writeUInt32LE(0x80, 0x3c);
  bytes.writeUInt32LE(0x4550, 0x80); bytes.writeUInt16LE(0x14c, 0x84); bytes.writeUInt16LE(1, 0x86); bytes.writeUInt16LE(224, 0x94);
  const optional = 0x98; bytes.writeUInt16LE(0x10b, optional); bytes.writeUInt32LE(16, optional + 92); bytes.writeUInt32LE(0x1000, optional + 112); bytes.writeUInt32LE(512, optional + 116);
  const section = optional + 224; bytes.writeUInt32LE(0x1000, section + 12); bytes.writeUInt32LE(512, section + 16); bytes.writeUInt32LE(512, section + 20);
  for (const offset of [0, 0x20, 0x40]) bytes.writeUInt16LE(1, 0x200 + offset + 14);
  bytes.writeUInt32LE(16, 0x210); bytes.writeUInt32LE(0x80000020, 0x214);
  bytes.writeUInt32LE(1, 0x230); bytes.writeUInt32LE(0x80000040, 0x234);
  bytes.writeUInt32LE(1033, 0x250); bytes.writeUInt32LE(0x60, 0x254);
  bytes.writeUInt32LE(0x1080, 0x260); bytes.writeUInt32LE(92, 0x264);
  bytes.writeUInt16LE(92, 0x280); bytes.writeUInt16LE(52, 0x282); bytes.write('VS_VERSION_INFO\0', 0x286, 'utf16le');
  bytes.writeUInt32LE(0xfeef04bd, 0x2a8); bytes.writeUInt32LE(3, 0x2b0); bytes.writeUInt32LE((7 << 16) | revision, 0x2b4);
  return bytes;
};
