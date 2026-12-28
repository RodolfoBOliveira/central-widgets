// Cria dist/CentralWidgets-Setup.exe com o NSIS
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const exe=['C:\\Program Files (x86)\\NSIS\\makensis.exe','C:\\Program Files\\NSIS\\makensis.exe'].find(fs.existsSync)||'makensis';
const r=spawnSync(exe,[path.join(__dirname,'installer.nsi')],{stdio:'inherit'});
if(r.error){console.error('NSIS não encontrado. Instala-o a partir de https://nsis.sourceforge.io');process.exit(1)}
process.exit(r.status);
