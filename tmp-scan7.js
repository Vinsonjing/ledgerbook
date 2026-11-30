const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
let i=s.indexOf('function Dl(');
console.log('idx',i);
if(i<0){ i=s.indexOf('Dl=function'); console.log('alt',i); }
console.log(s.slice(i,i+3000).replace(/\s+/g,' '));
