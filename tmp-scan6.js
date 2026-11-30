const fs=require('fs');
const s=fs.readFileSync('D:\\LenovoSoftstore\\Obsidian\\resources\\obsidian.asar').toString('latin1');
console.log(s.slice(3169200,3172400).replace(/\s+/g,' '));
