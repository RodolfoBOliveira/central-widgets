// Verifica a sintaxe de todos os .js e dos scripts dentro dos .html
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.join(__dirname,'..','src');let bad=0,n=0;
const check=(code,name)=>{n++;try{new vm.Script(code,{filename:name})}catch(e){bad++;console.error(name+': '+e.message)}};
for(const f of fs.readdirSync(dir)){const s=fs.readFileSync(path.join(dir,f),'utf8');
 if(f.endsWith('.js'))check(`(function(require,module,exports,__dirname,process){${s}\n})`,f);
 if(f.endsWith('.html'))for(const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g))check(m[1],f)}
console.log(`${n} scripts verificados, ${bad} com erros`);process.exit(bad?1:0);
