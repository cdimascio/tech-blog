import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { build, base } from './build.mjs';
build();
const root = path.resolve('dist');
const types = {'.js':'text/javascript; charset=utf-8','.json':'application/json','.pdf':'application/pdf','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
http.createServer(async (req,res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/mailing-config.json') {
    try {
      const upstream = await fetch('https://ravello.rocks/mailing-config.json');
      if (!upstream.ok) throw Error();
      res.writeHead(200, {'content-type':'application/json','cache-control':'no-store'});
      return res.end(await upstream.text());
    } catch { res.writeHead(503); return res.end('{}'); }
  }
  if (pathname === '/') { res.writeHead(302,{location:base}); return res.end(); }
  if (!pathname.startsWith(base)) { res.writeHead(404); return res.end('Not found'); }
  let target = path.resolve(root, '.' + pathname.slice(base.length - 1));
  if (!target.startsWith(root + path.sep) && target !== root) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target,'index.html');
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, {'content-type':types[path.extname(target)] || 'application/octet-stream'});
  fs.createReadStream(target).pipe(res);
}).listen(Number(process.env.PORT || 4173), () => console.log('http://localhost:' + (process.env.PORT || 4173) + base));
if (process.argv.includes('--watch')) {
  let timer;
  for (const dir of ['src','public']) fs.watch(dir,{recursive:true},() => {
    clearTimeout(timer); timer = setTimeout(() => { try { build(); console.log('Rebuilt'); } catch (e) { console.error(e); } },150);
  });
}
