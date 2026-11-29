'use strict';
const tasksHandler = require('./tasks-handler');
const util = require('./handler-util');

async function route(req, res) {
  try {
    switch (req.url) {
      case '/':
        util.handleRoot(req, res);
        break;
      case '/tasks':
        await tasksHandler.handle(req, res);
        break;
      case '/tasks/toggle':
        await tasksHandler.handleToggle(req, res);
        break;
      case '/tasks/delete':
        await tasksHandler.handleDelete(req, res);
        break;
      case '/logout':
        util.handleLogout(req, res);
        break;
      case '/changeTheme':
        util.handleChangeTheme(req, res);
        break;
      case '/favicon.ico':
        util.handleFavicon(req, res);
        break;
      case '/style.css':
        util.handleStyleCssFile(req, res);
        break;
      case '/todo.js':
        util.handleTodoJsFile(req, res);
        break;
      default:
        util.handleNotFound(req, res);
        break;
    }
  } catch (error) {
    // データベースのエラーなどが起きてもサーバ全体が止まらないようにする
    console.error('Request Error', error);
    util.handleServerError(req, res);
  }
}

module.exports = {
  route
};
