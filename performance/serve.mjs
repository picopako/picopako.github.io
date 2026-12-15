// Loopback only. Chrome needs byte ranges to seek the narration to the test frame.
import {createServer} from 'node:http';
import {statSync,createReadStream} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve(process.argv[2]);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.m4a':'audio/mp4','.mp3':'audio/mpeg','.wasm':'application/wasm','.json':'application/json',
  '.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    let file=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+sep))throw Error();
    if(statSync(file).isDirectory())file+='/index.html';
    const {size}=statSync(file);
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    const start=Number(range?.[1]||0),end=Math.min(size-1,Number(range?.[2]||size-1));
    if(start>end){res.writeHead(416).end();return}
    res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
    res.setHeader('Content-Length',end-start+1);
    res.setHeader('Accept-Ranges','bytes');
    res.setHeader('Cache-Control','no-store');
    if(range){res.statusCode=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)}
    const stream=createReadStream(file,{start,end});
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }catch{res.writeHead(404).end()}
}).listen(18641,'127.0.0.1');
