'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const r5Profile = require('./samp-r5-profile.json');

// Read RT_VERSION from the PE resource tree, without loading or executing samp.dll.
function readFileVersion(buffer) {
  const has = (offset, size) => Number.isSafeInteger(offset) && offset >= 0 && offset + size <= buffer.length;
  if (!has(0, 64) || buffer.readUInt16LE(0) !== 0x5a4d) return null;
  const pe = buffer.readUInt32LE(0x3c);
  if (!has(pe, 24) || buffer.readUInt32LE(pe) !== 0x4550 || buffer.readUInt16LE(pe + 4) !== 0x14c) return null;
  const sections = buffer.readUInt16LE(pe + 6), optional = pe + 24, optionalSize = buffer.readUInt16LE(pe + 20);
  if (optionalSize < 120 || !has(optional, optionalSize) || buffer.readUInt16LE(optional) !== 0x10b || buffer.readUInt32LE(optional + 92) < 3) return null;
  const resourceRva = buffer.readUInt32LE(optional + 112), resourceSize = buffer.readUInt32LE(optional + 116);
  const table = optional + optionalSize;
  if (!sections || sections > 96 || !has(table, sections * 40)) return null;
  function rvaOffset(rva, size) {
    for (let i = 0; i < sections; i++) {
      const section = table + i * 40;
      const address = buffer.readUInt32LE(section + 12), rawSize = buffer.readUInt32LE(section + 16), raw = buffer.readUInt32LE(section + 20);
      if (rva >= address && rva - address + size <= rawSize && has(raw + rva - address, size)) return raw + rva - address;
    }
    return null;
  }
  const root = rvaOffset(resourceRva, resourceSize);
  if (!resourceRva || root === null) return null;
  let budget = 4096;
  function find(relative, depth) {
    if (depth > 2 || relative + 16 > resourceSize) return null;
    const dir = root + relative;
    const count = buffer.readUInt16LE(dir + 12) + buffer.readUInt16LE(dir + 14);
    if (count > 4096 || relative + 16 + count * 8 > resourceSize) return null;
    for (let i = 0; i < count; i++) {
      if (--budget < 0) return null;
      const entry = dir + 16 + i * 8, name = buffer.readUInt32LE(entry), target = buffer.readUInt32LE(entry + 4);
      if (depth === 0 && name !== 16) continue;
      if (target & 0x80000000) {
        const result = find(target & 0x7fffffff, depth + 1);
        if (result) return result;
      } else if (depth === 2 && target + 16 <= resourceSize) {
        const dataRva = buffer.readUInt32LE(root + target), size = buffer.readUInt32LE(root + target + 4);
        const data = rvaOffset(dataRva, size);
        if (data === null || size < 92) continue;
        if (buffer.readUInt16LE(data) < 92 || buffer.readUInt16LE(data) > size || buffer.readUInt16LE(data + 2) < 52) continue;
        if (buffer.toString('utf16le', data + 6, data + 38) !== 'VS_VERSION_INFO\0') continue;
        const fixed = data + 40;
        if (!has(fixed, 52) || buffer.readUInt32LE(fixed) !== 0xfeef04bd) continue;
        const ms = buffer.readUInt32LE(fixed + 8), ls = buffer.readUInt32LE(fixed + 12);
        return [ms >>> 16, ms & 0xffff, ls >>> 16, ls & 0xffff].join('.');
      }
    }
    return null;
  }
  return find(0, 0);
}
function describeVersion(version) {
  const supported = { '0.3.7.0': '0.3.7 R1', '0.3.7.2': '0.3.7 R3', '0.3.8.0': '0.3.DL R1' };
  const known = { '0.3.7.1': '0.3.7 R2', '0.3.7.3': '0.3.7 R4', '0.3.7.5': '0.3.7 R5' };
  return { version: version || '', label: Object.hasOwn(supported, version) ? supported[version] : Object.hasOwn(known, version) ? known[version] : (version ? `Versão ${version}` : 'Versão não identificada'), supported: Object.hasOwn(supported, version) };
}
async function inspectSamp(gtaPath) {
  try {
    const file = path.join(gtaPath, 'samp.dll');
    if ((await fs.stat(file)).size > 32 * 1024 * 1024) return describeVersion(null);
    const bytes = await fs.readFile(file);
    const result = describeVersion(readFileVersion(bytes));
    if (result.version === r5Profile.version && matchesR5Profile(bytes)) return { ...result, label: r5Profile.label, supported: true, experimental: true, fingerprint: r5Profile.sha256 };
    return result;
  } catch { return describeVersion(null); }
}
function matchesR5Profile(bytes) {
  if (bytes.length !== r5Profile.fileSize || bytes.readUInt16LE(0) !== 0x5a4d) return false;
  const pe = bytes.readUInt32LE(0x3c);
  return pe + 84 <= bytes.length && bytes.readUInt32LE(pe) === 0x4550 && bytes.readUInt16LE(pe + 4) === 0x14c
    && bytes.readUInt32LE(pe + 40) === r5Profile.entryPoint && bytes.readUInt32LE(pe + 80) === r5Profile.imageSize
    && createHash('sha256').update(bytes).digest('hex') === r5Profile.sha256;
}
module.exports = { readFileVersion, describeVersion, inspectSamp, matchesR5Profile };
