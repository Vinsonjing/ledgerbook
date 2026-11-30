const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
function ctx(kw,n=4,before=260,after=700){
  let i=0,c=0;
  while((i=s.indexOf(kw,i))!==-1 && c<n){ console.log('----',kw,i); console.log(s.slice(Math.max(0,i-before),i+after).replace(/\s+/g,' ')); i+=kw.length;c++; }
  if(c===0) console.log('---- not found:',kw);
}
ctx('--setting-group-center-offset',3);
ctx('.setting-page-content{',2);
ctx('.setting-group{',2);
