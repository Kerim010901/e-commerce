const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname; const allowed={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css'};const file=allowed[pathname];if(!file){res.writeHead(404);return res.end('Not found');}fs.readFile(path.join(root,file),(err,data)=>{if(err){res.writeHead(500);return res.end('Server error');}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8');res.end(data);});}).listen(3000,()=>console.log('http://localhost:3000'));
