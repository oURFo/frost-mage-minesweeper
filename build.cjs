const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const esbuild=require('esbuild')
const read=name=>fs.readFileSync('src/'+name,'utf8')
const png=name=>'data:image/png;base64,'+fs.readFileSync('src/'+name).toString('base64')
let js=esbuild.buildSync({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline'}).outputFiles[0].text
if(!js.includes('snow.png'))throw Error('missing snow')
js=js.replaceAll('snow.png',png('snow.png')).replace(/<\/script/gi,'<\\/script')
const policy="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src https://script.google.com https://script.googleusercontent.com https://0.peerjs.com wss://0.peerjs.com wss://rms.metered.ca; object-src 'none'; base-uri 'none'"
const html=read('index.html').replace('<title>',()=>'<meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>').replace('forest.png',png('forest.png')).replace('<script type="module" src="game.js"></script>',()=>'<script>'+js+'</script>')+'\n<!--\n'+read('three-license.txt')+'\n'+read('font-license.txt')+'\n'+['peerjs','peerjs-js-binarypack','sdp','eventemitter3','webrtc-adapter','@msgpack/msgpack'].map(n=>n+'\n'+fs.readFileSync('node_modules/'+n+(n==='webrtc-adapter'?'/LICENSE.md':'/LICENSE'),'utf8')).join('\n')+'\n-->'
if(/<script[^>]*src=|url\(forest|snow\.png|type="module"/.test(html))throw Error('external assets')
new Function(js)
fs.writeFileSync('魔法踩地雷.html',html)
console.log(path.resolve('魔法踩地雷.html'),html.length)

fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html)


