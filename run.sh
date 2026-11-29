#!/bin/sh
# 途中のコマンドが失敗したら、そこで止める
set -e

yarn install
npx prisma db push
npx prisma generate
node index.js
