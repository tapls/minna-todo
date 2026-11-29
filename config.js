'use strict';
// テーマ（ライト / ダーク）を覚えておく Cookie の名前
const currentThemeKey = 'current_theme';
// テーマの Cookie の有効期限（30日をミリ秒で表したもの）
const themeCookieOptions = { maxAge: 30 * 86400 * 1000 };

module.exports = {
  currentThemeKey,
  themeCookieOptions
};
