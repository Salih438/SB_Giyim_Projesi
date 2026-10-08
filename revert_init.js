const fs = require('fs');
let content = fs.readFileSync('prisma/migrations/20260824093757_init_schema/migration.sql', 'utf8');
content = content.replace(/CREATE TABLE IF NOT EXISTS.*/g, '');
content = content.replace(/CREATE OR REPLACE FUNCTION "auth"."uid".*/g, '');
content = content.replace(/CREATE SCHEMA IF NOT EXISTS "auth";/g, '');
fs.writeFileSync('prisma/migrations/20260824093757_init_schema/migration.sql', content);
