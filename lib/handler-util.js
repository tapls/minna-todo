'use strict';
const fs = require('node:fs');
const Cookies = require('cookies');
const { currentThemeKey, themeCookieOptions } = require('../config');

// POST で受け取る本文の最大の長さ（これより長いものは受け付けない）
const maxBodyLength = 10000;

// GET / は /tasks へリダイレクトする
function handleRoot(req, res) {
  if (req.method !== 'GET') {
    handleBadRequest(req, res);
    return;
  }
  handleRedirectTasks(req, res);
}

function handleRedirectTasks(req, res) {
  res.writeHead(303, {
    'Location': '/tasks'
  });
  res.end();
}

function handleLogout(req, res) {
  res.writeHead(401, {
    'Content-Type': 'text/html; charset=utf-8'
  });
  res.end(
    `<!DOCTYPE html><html lang="ja">
        <body>
            <h1>ログアウトしました</h1>
            <a href="/tasks">ログイン</a>
        </body>
    </html>`
  );
}

// Cookie から現在のテーマを読み、有効期限を30日に延ばして保存し直す
function getCurrentTheme(req, res) {
  const cookies = new Cookies(req, res);
  const currentTheme = (cookies.get(currentThemeKey) === 'dark' ? 'dark' : 'light');
  cookies.set(currentThemeKey, currentTheme, themeCookieOptions);
  return currentTheme;
}

function handleChangeTheme(req, res) {
  const cookies = new Cookies(req, res);
  const currentTheme = (cookies.get(currentThemeKey) !== 'light' ? 'light' : 'dark');
  cookies.set(currentThemeKey, currentTheme, themeCookieOptions);
  handleRedirectTasks(req, res);
}

function handleFavicon(req, res) {
  res.writeHead(200, {
    'Content-Type': 'image/vnd.microsoft.icon',
    'Cache-Control': 'public, max-age=604800'
  });
  const favicon = fs.readFileSync('./favicon.ico');
  res.end(favicon);
}

function handleStyleCssFile(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/css',
  });
  const file = fs.readFileSync('./public/style.css');
  res.end(file);
}

function handleTodoJsFile(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/javascript',
  });
  const file = fs.readFileSync('./public/todo.js');
  res.end(file);
}

function handleNotFound(req, res) {
  res.writeHead(404, {
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end('ページがみつかりません');
}

function handleBadRequest(req, res, message = '未対応のメソッドです') {
  res.writeHead(400, {
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end(message);
}

// ワンタイムトークンが正しくないとき
function handleInvalidToken(req, res) {
  res.writeHead(400, {
    'Content-Type': 'text/html; charset=utf-8'
  });
  res.end(
    `<!DOCTYPE html><html lang="ja">
        <body>
            <h1>もう一度お試しください</h1>
            <p>フォームの有効期限が切れたか、不正なリクエストです。</p>
            <a href="/tasks">一覧を開き直す</a>
        </body>
    </html>`
  );
}

function handleForbidden(req, res) {
  res.writeHead(403, {
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end('この操作をする権限がありません');
}

function handleServerError(req, res) {
  if (res.headersSent) {
    res.end();
    return;
  }
  res.writeHead(500, {
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end('サーバでエラーが起きました');
}

// POST の本文を最後まで読み、URLSearchParams にして返す。長すぎるときは null を返す
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let isTooLong = false;
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      if (isTooLong) {
        return;
      }
      body += chunk;
      if (body.length > maxBodyLength) {
        isTooLong = true;
        body = '';
      }
    }).on('end', () => {
      resolve(isTooLong ? null : new URLSearchParams(body));
    }).on('error', reject);
  });
}

module.exports = {
  handleRoot,
  handleRedirectTasks,
  handleLogout,
  getCurrentTheme,
  handleChangeTheme,
  handleFavicon,
  handleStyleCssFile,
  handleTodoJsFile,
  handleNotFound,
  handleBadRequest,
  handleInvalidToken,
  handleForbidden,
  handleServerError,
  readBody,
};
