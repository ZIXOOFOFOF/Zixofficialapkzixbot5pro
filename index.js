const http = require('http');

let currentIp = process.env.DEFAULT_VPS_IP || '38.45.67.92';
const updateKey = process.env.UPDATE_KEY || 'CHANGE_THIS_KEY';

function validIp(ip) {
  const p = String(ip || '').trim().split('.');
  return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && Number(x) <= 255);
}

function config() {
  return {
    ok: true,
    ip: currentIp,
    endpoints: {
      auth: `http://${currentIp}:3043`,
      features: `http://${currentIp}:3065`,
      socks: `${currentIp}:3056`,
      udpgw: `${currentIp}:7300`
    },
    ports: { auth: 3043, features: 3065, socks: 3056, udpgw: 7300, dns: 53, vpn_dns_gateway: 8091 },
    note: '53 and 26.26.26.1:8091 are internal DNS/VPN settings, not VPS ports.'
  };
}

function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/config' || url.pathname === '/') {
    return res.end(JSON.stringify(config()));
  }

  if (url.pathname === '/api/update') {
    if (url.searchParams.get('key') !== updateKey) {
      res.statusCode = 401;
      return res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
    }
    const ip = (url.searchParams.get('ip') || '').trim();
    if (!validIp(ip)) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ ok: false, error: 'Invalid IPv4' }));
    }
    currentIp = ip;
    return res.end(JSON.stringify({ ok: true, ip: currentIp, ports: config().ports }));
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
}

module.exports = handler;
if (require.main === module) http.createServer(handler).listen(process.env.PORT || 3000, '0.0.0.0');
