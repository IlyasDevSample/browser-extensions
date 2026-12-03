chrome.action.onClicked.addListener(function (tab) {
  if (!tab.id) return;
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['whatfont.js'] })
    .catch(function (err) { console.warn('WhatFont: cannot run on this page -', err.message); });
});
