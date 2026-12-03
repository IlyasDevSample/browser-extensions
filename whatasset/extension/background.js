chrome.action.onClicked.addListener(function (tab) {
  if (!tab.id) return;
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['whatasset.js'] })
    .catch(function (err) { console.warn('WhatAsset: cannot run on this page -', err.message); });
});
