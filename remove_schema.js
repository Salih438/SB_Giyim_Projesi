const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');
schema = schema.replace(/  @@schema\("public"\)\n/g, '');
schema = schema.replace(/  schemas   = \["public", "auth"\]\n/g, '');
fs.writeFileSync('prisma/schema.prisma', schema);
