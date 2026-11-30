const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
function ctx(kw,n,before,after){let i=0,c=0;while((i=s.indexOf(kw,i))!==-1&&c<n){console.log('@'+i);console.log(s.slice(Math.max(0,i-before),i+after).replace(/\s+/g,' '));console.log('');i+=kw.length;c++;}if(c===0)console.log('not found',kw);}
ctx('getSettingDefinitions',6,400,700);
