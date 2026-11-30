const fs=require('fs');
const b=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar');
const s=b.toString('latin1');
function ctx(kw,n=6,before=200,after=400){
  let i=0,c=0;
  while((i=s.indexOf(kw,i))!==-1 && c<n){
    console.log('----',kw,i);
    console.log(s.slice(Math.max(0,i-before),i+after).replace(/\s+/g,' '));
    i+=kw.length;c++;
  }
  if(c===0) console.log('---- not found:',kw);
}
ctx('.setting-page',4,120,500);

