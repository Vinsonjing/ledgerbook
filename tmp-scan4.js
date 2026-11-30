const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
let i=0,c=0;const hits=[];
while((i=s.indexOf('setting-page',i))!==-1){hits.push(i);i+=1;}
console.log('total',hits.length);
for(const h of hits.slice(0,40)){
  console.log('@'+h, s.slice(Math.max(0,h-120),h+240).replace(/\s+/g,' '));
  console.log('');
}
