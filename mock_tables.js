const fs = require('fs');
const content = fs.readFileSync('prisma/migrations/20260902130500_enable_rls_on_all_public_tables/migration.sql', 'utf8');
const tables = Array.from(content.matchAll(/ALTER TABLE \"([^\"]+)\"/g)).map(m => m[1]);
let initContent = fs.readFileSync('prisma/migrations/20260824093757_init_schema/migration.sql', 'utf8');
tables.forEach(t => {
  initContent += `\nCREATE TABLE IF NOT EXISTS "${t}" ("id" text PRIMARY KEY);`;
});
fs.writeFileSync('prisma/migrations/20260824093757_init_schema/migration.sql', initContent);
console.log('Mocked tables for shadow DB');
