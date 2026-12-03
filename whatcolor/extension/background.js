chrome.action.onClicked.addListener(function (tab) {
  if (!tab.id) return;
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['whatcolor.js'] })
    .catch(function (err) { console.warn('WhatColor: cannot run on this page -', err.message); });
});
