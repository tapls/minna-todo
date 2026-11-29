'use strict';
const crypto = require('node:crypto');
const length = 16;
const charset =
  'abcdefghijklmnopqrstuvwxyz' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' + '0123456789';

function passwordGenerator() {
  let password = '';
  for (let i = 0; i < length; i++) {
    // 予測されにくい暗号用の乱数を使う
    password += charset[crypto.randomInt(charset.length)];
  }
  const includeAllTypes =
    /[a-z]/.test(password) && /[A-Z]/.test(password) && /[0-9]/.test(password);
  return includeAllTypes ? password : passwordGenerator();
}

console.log(passwordGenerator());
