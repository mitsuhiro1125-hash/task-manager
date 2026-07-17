// ビルド前に、環境に応じて prisma/schema.prisma の中身を差し替えるスクリプト。
//
// - "local"      … 何もしない(SQLite版のまま)
// - "production" … schema.production.prisma(PostgreSQL版)の内容を schema.prisma に上書きコピー
//
// これにより、開発中は手元でSQLiteを使い、Vercelにデプロイした際は
// 自動的にPostgreSQL(Prisma Postgres)を使う構成に切り替わります。

const fs = require('fs');
const path = require('path');

const mode = process.argv[2] || (process.env.VERCEL ? 'production' : 'local');

const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
const prodSchemaPath = path.join(__dirname, '..', 'prisma', 'schema.production.prisma');

if (mode === 'production') {
  const prodContent = fs.readFileSync(prodSchemaPath, 'utf8');
  fs.writeFileSync(schemaPath, prodContent);
  console.log('[prepare-schema] 本番用スキーマ(PostgreSQL)に切り替えました');
} else {
  console.log('[prepare-schema] ローカル用スキーマ(SQLite)のまま進めます');
}
