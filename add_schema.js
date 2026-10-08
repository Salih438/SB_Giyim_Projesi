const fs = require('fs');
let lines = fs.readFileSync('prisma/schema.prisma', 'utf8').split('\n');
let out = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('}')) {
    let j = i;
    let isModelOrEnum = false;
    while (j >= 0) {
      if (lines[j].startsWith('model ') || lines[j].startsWith('enum ')) {
        isModelOrEnum = true;
        break;
      }
      j--;
    }
    if (isModelOrEnum && out[out.length-1].indexOf('@@schema') === -1) {
      out.push('  @@schema("public")');
    }
  }
  out.push(lines[i]);
}
fs.writeFileSync('prisma/schema.prisma', out.join('\n'));
