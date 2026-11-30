const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
function ctx(kw,n=3,before=200,after=300){
  let i=0,c=0;
  while((i=s.indexOf(kw,i))!==-1 && c<n){ console.log('----',kw,i); console.log(s.slice(Math.max(0,i-before),i+after).replace(/\s+/g,' ')); i+=kw.length;c++; }
  if(c===0) console.log('---- not found:',kw);
}
ctx('--setting-group-max-width:',3,180,120);
ctx('setting-page-content',3,60,300);
