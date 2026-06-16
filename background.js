const ALARM_PREFIX = "refresh_tab_";

chrome.alarms.onAlarm.addListener((alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) return;
  const tabId = Number.parseInt(alarm.name.replace(ALARM_PREFIX, ""), 10);
  chrome.tabs.reload(tabId, { bypassCache: false });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.alarms.clear(`${ALARM_PREFIX}${tabId}`);
  chrome.storage.local.remove(`tab_${tabId}`);
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "START") {
    const alarmName = `${ALARM_PREFIX}${msg.tabId}`;
    chrome.alarms.create(alarmName, { periodInMinutes: msg.intervalMs / 60000 });
    chrome.storage.local.set({
      [`tab_${msg.tabId}`]: { intervalMs: msg.intervalMs, running: true },
    });
    sendResponse({ ok: true });
  } else if (msg.type === "STOP") {
    chrome.alarms.clear(`${ALARM_PREFIX}${msg.tabId}`);
    chrome.storage.local.set({ [`tab_${msg.tabId}`]: { running: false } });
    sendResponse({ ok: true });
  } else if (msg.type === "GET_STATE") {
    chrome.storage.local.get(`tab_${msg.tabId}`, (data) => {
      sendResponse(data[`tab_${msg.tabId}`] || { running: false });
    });
    return true;
  } else if (msg.type === "GET_RUNNING_TABS") {
    chrome.storage.local.get(null, (data) => {
      const result = {};
      for (const [key, val] of Object.entries(data)) {
        if (key.startsWith("tab_") && val.running) {
          result[Number.parseInt(key.replace("tab_", ""), 10)] = val;
        }
      }
      sendResponse(result);
    });
    return true;
  }
});
