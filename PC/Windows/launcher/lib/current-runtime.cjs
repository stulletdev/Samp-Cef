'use strict';
const fs = require('node:fs');
const path = require('node:path');
function currentRuntime(nativeRoot) {
  try {
    const pointer = JSON.parse(fs.readFileSync(path.join(nativeRoot, 'current-runtime.json'), 'utf8'));
    if (!/^runtime-[a-f0-9-]+$/.test(pointer.directory)) throw new Error('Referência de runtime inválida.');
    return path.join(nativeRoot, 'packages', pointer.directory);
  } catch (error) {
    if (error.code === 'ENOENT') return path.join(nativeRoot, 'redist');
    throw error;
  }
}
module.exports = { currentRuntime };
