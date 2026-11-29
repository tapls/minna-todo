'use strict';
const crypto = require('node:crypto');

// キーをトークン、値を { user, expiresAt } とする連想配列
const tokenMap = new Map();
// トークンの有効期限（1時間をミリ秒で表したもの）
const lifetime = 60 * 60 * 1000;

// user 用のワンタイムトークンを新しく作って返す
function issue(user) {
  removeExpired();
  const token = crypto.randomBytes(16).toString('hex');
  tokenMap.set(token, { user, expiresAt: Date.now() + lifetime });
  return token;
}

// トークンが正しければ true を返す。一度照合したトークンは削除するので二度は使えない
function consume(user, token) {
  const entry = tokenMap.get(token);
  if (!entry) {
    return false;
  }
  tokenMap.delete(token);
  return entry.user === user && entry.expiresAt > Date.now();
}

// 期限切れのトークンを消して、メモリが増え続けないようにする
function removeExpired() {
  const now = Date.now();
  tokenMap.forEach((entry, token) => {
    if (entry.expiresAt <= now) {
      tokenMap.delete(token);
    }
  });
}

module.exports = {
  issue,
  consume,
};
