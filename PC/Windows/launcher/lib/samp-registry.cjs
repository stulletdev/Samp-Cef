'use strict';
const path = require('node:path');
const { execFile } = require('node:child_process');

// O samp.exe ignora -n: ele monta a linha do gta_sa.exe com o nome guardado
// em HKCU\Software\SAMP\PlayerName. Também usamos gta_sa_exe para que o jogo
// abra a instalação escolhida na engrenagem, e não outra gravada antes.
const REGISTRY_KEY = 'HKCU\\Software\\SAMP';

function sampRegistryValues(gtaPath, nickname) {
  if (typeof gtaPath !== 'string' || !gtaPath.trim()) throw new Error('Selecione a pasta do GTA nas configurações.');
  if (typeof nickname !== 'string' || !nickname) throw new Error('Defina um nome de jogador válido nas configurações.');
  return {
    PlayerName: nickname,
    gta_sa_exe: path.join(gtaPath, 'gta_sa.exe')
  };
}

function registryExecutable(env) {
  return path.join(env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe');
}

function writeValue(execFileImpl, regExe, name, value) {
  const args = ['add', REGISTRY_KEY, '/v', name, '/t', 'REG_SZ', '/d', value, '/f'];
  return new Promise((resolve, reject) => {
    execFileImpl(regExe, args, { windowsHide: true }, (error, _stdout, stderr) => {
      if (!error) return resolve();
      const detail = String(stderr || '').trim() || error.message;
      reject(new Error(`Não foi possível aplicar ${name} ao SA-MP: ${detail}`));
    });
  });
}

// Em testes automatizados nada é gravado no registro real do usuário.
async function applySampSettings({ gtaPath, nickname, env = process.env, execFileImpl = execFile }) {
  const values = sampRegistryValues(gtaPath, nickname);
  if (env.NODE_ENV === 'test' || env.SAMPCEF_TEST_MODE === '1') return { applied: false, reason: 'test-mode', values };
  const regExe = registryExecutable(env);
  for (const [name, value] of Object.entries(values)) await writeValue(execFileImpl, regExe, name, value);
  return { applied: true, values };
}

module.exports = { REGISTRY_KEY, sampRegistryValues, applySampSettings };
