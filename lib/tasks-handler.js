'use strict';
const pug = require('pug');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({ log: [ 'query' ] });
const util = require('./handler-util');
const oneTimeToken = require('./one-time-token');

const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const relativeTime = require('dayjs/plugin/relativeTime');
require('dayjs/locale/ja');
dayjs.locale('ja');
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.tz.setDefault('Asia/Tokyo');

// やること・担当者の最大文字数（データベースの VarChar(255) に合わせる）
const maxTextLength = 255;

// GET /tasks（一覧表示）と POST /tasks（追加）
async function handle(req, res) {
  switch (req.method) {
    case 'GET':
      await showTasks(req, res);
      break;
    case 'POST':
      await addTask(req, res);
      break;
    default:
      util.handleBadRequest(req, res);
      break;
  }
}

async function showTasks(req, res) {
  const currentTheme = util.getCurrentTheme(req, res);
  const tasks = await prisma.task.findMany({
    orderBy: {
      id: 'asc'
    }
  });
  tasks.forEach((task) => {
    task.relativeCreatedAt = dayjs(task.createdAt).tz().fromNow();
    task.absoluteCreatedAt = dayjs(task.createdAt).tz().format('YYYY年MM月DD日 HH時mm分ss秒');
  });
  const html = pug.renderFile('./views/tasks.pug', {
    currentTheme,
    todoTasks: tasks.filter((task) => !task.done),
    doneTasks: tasks.filter((task) => task.done),
    user: req.user,
    oneTimeToken: oneTimeToken.issue(req.user)
  });
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    // 古いワンタイムトークンが入ったページをブラウザが使い回さないようにする
    'Cache-Control': 'no-store'
  });
  res.end(html);
  console.info(
    `閲覧されました: user: ${req.user}, ` +
    `remoteAddress: ${req.socket.remoteAddress}, ` +
    `userAgent: ${req.headers['user-agent']} `
  );
}

async function addTask(req, res) {
  const params = await receivePost(req, res);
  if (!params) {
    return;
  }
  const title = (params.get('title') || '').trim();
  const assignee = (params.get('assignee') || '').trim();
  if (title.length === 0 || title.length > maxTextLength || assignee.length > maxTextLength) {
    util.handleBadRequest(req, res, `やることは1〜${maxTextLength}文字、担当者は${maxTextLength}文字以内で入力してください`);
    return;
  }
  const task = await prisma.task.create({
    data: {
      title,
      assignee: assignee || null,
      createdBy: req.user
    }
  });
  console.info(`追加されました: id: ${task.id}, user: ${req.user}`);
  util.handleRedirectTasks(req, res);
}

// POST /tasks/toggle（完了・未完了の切り替え。ログインユーザなら誰でもできる）
async function handleToggle(req, res) {
  if (req.method !== 'POST') {
    util.handleBadRequest(req, res);
    return;
  }
  const params = await receivePost(req, res);
  if (!params) {
    return;
  }
  const task = await findTask(params.get('id'));
  if (task) {
    await prisma.task.update({
      where: { id: task.id },
      data: { done: !task.done }
    });
    console.info(`切り替えられました: id: ${task.id}, done: ${!task.done}, user: ${req.user}`);
  }
  // すでに他の人が削除していた場合は、何もせず最新の一覧に戻す
  util.handleRedirectTasks(req, res);
}

// POST /tasks/delete（削除。作成者か admin だけができる）
async function handleDelete(req, res) {
  if (req.method !== 'POST') {
    util.handleBadRequest(req, res);
    return;
  }
  const params = await receivePost(req, res);
  if (!params) {
    return;
  }
  const task = await findTask(params.get('id'));
  if (!task) {
    // すでに他の人が削除していた場合は、何もせず最新の一覧に戻す
    util.handleRedirectTasks(req, res);
    return;
  }
  // 画面で削除ボタンを隠すだけでなく、サーバ側でも権限をチェックする
  if (req.user !== task.createdBy && req.user !== 'admin') {
    util.handleForbidden(req, res);
    return;
  }
  await prisma.task.delete({
    where: { id: task.id }
  });
  console.info(
    `削除されました: id: ${task.id}, user: ${req.user}, ` +
    `remoteAddress: ${req.socket.remoteAddress}, ` +
    `userAgent: ${req.headers['user-agent']} `
  );
  util.handleRedirectTasks(req, res);
}

// POST の本文を読み、ワンタイムトークンを照合する。
// 正しければ送られてきた値を返し、正しくなければ 400 を返して null を返す
async function receivePost(req, res) {
  const params = await util.readBody(req);
  if (!params || !oneTimeToken.consume(req.user, params.get('oneTimeToken'))) {
    util.handleInvalidToken(req, res);
    return null;
  }
  return params;
}

// フォームから送られた id（文字列）でタスクを探す。数字でない場合や見つからない場合は null
async function findTask(idText) {
  if (!/^[0-9]{1,9}$/.test(idText || '')) {
    return null;
  }
  return await prisma.task.findUnique({
    where: { id: parseInt(idText) }
  });
}

module.exports = {
  handle,
  handleToggle,
  handleDelete,
};
