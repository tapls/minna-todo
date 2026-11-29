'use strict';
// 削除ボタンを押したら、本当に削除するか確認する
const deleteFormElements = document.querySelectorAll('form.delete-form');
deleteFormElements.forEach((deleteFormElement) => {
  deleteFormElement.addEventListener('submit', (event) => {
    if (!window.confirm('このやることを削除しますか？')) {
      // キャンセルされたら送信しない
      event.preventDefault();
    }
  });
});

// ツールチップの有効化
const tooltipTriggerElements = document.querySelectorAll('[data-bs-toggle="tooltip"]');
tooltipTriggerElements.forEach((tooltipTriggerElement) => {
  new bootstrap.Tooltip(tooltipTriggerElement);
});
