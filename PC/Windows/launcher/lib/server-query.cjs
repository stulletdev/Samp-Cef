'use strict';
const dgram = require('node:dgram');
const dns = require('node:dns/promises');
const { parseAddress } = require('./settings.cjs');
async function queryServer(address, timeout = 1500) {
  const { host, port } = parseAddress(address);
  const { address: ip } = await dns.lookup(host, { family: 4 });
  return new Promise(resolve => {
    const socket = dgram.createSocket('udp4');
    const request = Buffer.alloc(11);
    request.write('SAMP'); ip.split('.').forEach((n, i) => { request[4 + i] = Number(n); });
    request.writeUInt16LE(port, 8); request[10] = 0x69;
    const start = Date.now(); let done = false;
    const finish = data => { if (done) return; done = true; clearTimeout(timer); socket.close(); resolve(data); };
    const timer = setTimeout(() => finish({ online: false }), timeout);
    socket.on('error', () => finish({ online: false }));
    socket.on('message', (msg, remote) => {
      if (remote.address !== ip || remote.port !== port || msg.length < 16 || !msg.subarray(0, 11).equals(request)) return;
      finish({ online: true, players: msg.readUInt16LE(12), maxPlayers: msg.readUInt16LE(14), ping: Date.now() - start });
    });
    socket.send(request, port, ip, error => { if (error) finish({ online: false }); });
  });
}
module.exports = { queryServer };
