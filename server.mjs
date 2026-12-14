import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import tutor from './api/tutor.js';

const types={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.png':'image/png','.svg':'image/svg+xml'};
export function readerServer() {
  return createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    const [,host,port]=/^(localhost|127\.0\.0\.1):(\d+)$/.exec(req.headers.host||'')||[];
    if(!host || +port!==req.socket.localPort) {res.writeHead(403).end();return;}
    try {
      const path=req.url.split('?')[0];
      if(path==='/api/tutor') return await tutor(req,res);
      const file=path==='/'?'/index.html':path;
      if(!/^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.[a-z]+$/i.test(file) ||
        !types[extname(file)] || !['GET','HEAD'].includes(req.method)) throw Error();
      const data=await readFile(new URL('./public'+file,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache'});
      res.end(data);
    } catch {if(!res.headersSent)res.writeHead(404);res.end();}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(existsSync('.env')) process.loadEnvFile('.env');
  const server=readerServer();
  server.listen(Number(process.env.PORT||3000),'127.0.0.1',()=>{
    console.log('Math Reader · http://127.0.0.1:'+server.address().port);
  });
}
