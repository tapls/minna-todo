'use strict';
const pug = require('pug');
const test = require('node:test');
const assert = require('node:assert');
const oneTimeToken = require('./lib/one-time-token');

// テスト用に tasks.pug を HTML にする
function renderTasks(user, todoTasks, doneTasks) {
  return pug.renderFile('./views/tasks.pug', {
    currentTheme: 'light',
    todoTasks,
    doneTasks,
    user,
    oneTimeToken: 'test_token',
  });
}

// テスト用のタスクを作る
function createTask(id, values) {
  return {
    id,
    title: 'テストのやること',
    assignee: null,
    createdBy: 'test_user',
    done: false,
    createdAt: new Date(),
    relativeCreatedAt: '数秒前',
    absoluteCreatedAt: '2026年01月01日 00時00分00秒',
    ...values,
  };
}

test('タスク名に含まれる HTML タグがエスケープされる', () => {
  const html = renderTasks(
    'test_user',
    [createTask(1, { title: '<script>alert("XSS!");</script>' })],
    [],
  );

  // タスク名の <script> タグがそのまま出力されず、エスケープされていることをチェック
  assert(!html.includes('<script>alert('));
  assert(html.includes('&lt;script&gt;alert(&quot;XSS!&quot;);&lt;/script&gt;'));
});

test('担当者名に含まれる HTML タグがエスケープされる', () => {
  const html = renderTasks(
    'test_user',
    [],
    [createTask(1, { assignee: '<img src=x onerror=alert(1)>', done: true })],
  );

  assert(!html.includes('<img src=x'));
  assert(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
});

test('削除ボタンは作成者と admin にだけ表示される', () => {
  const tasks = [createTask(1, { createdBy: 'guest1' })];
  const deleteForm = 'action="/tasks/delete"';

  assert(renderTasks('guest1', tasks, []).includes(deleteForm));
  assert(renderTasks('admin', tasks, []).includes(deleteForm));
  assert(!renderTasks('guest2', tasks, []).includes(deleteForm));
});

test('ワンタイムトークンは発行したユーザが一度だけ使える', () => {
  const token = oneTimeToken.issue('guest1');
  // 他のユーザのトークンやでたらめなトークンは使えない
  assert.strictEqual(oneTimeToken.consume('guest1', 'wrong_token'), false);
  assert.strictEqual(oneTimeToken.consume('guest1', token), true);
  // 一度使ったトークンは削除されているので、二度目は使えない
  assert.strictEqual(oneTimeToken.consume('guest1', token), false);

  const otherToken = oneTimeToken.issue('guest1');
  assert.strictEqual(oneTimeToken.consume('guest2', otherToken), false);
});
