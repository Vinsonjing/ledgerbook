const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
let i=0,c=0;
while((i=s.indexOf('type==="page"',i))!==-1 && c<6){ console.log('@'+i); console.log(s.slice(i-500,i+900).replace(/\s+/g,' ')); console.log(''); i+=5;c++; }
