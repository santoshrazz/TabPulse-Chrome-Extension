let allTabs = [];
let selectedTabIds = new Set();
let runningTabIds = new Set();
let countdownTimer = null;
let nextRefreshAt = null;
let selectedMs = 5000;

const actionBtn = document.getElementById("actionBtn");
const btnIcon = document.getElementById("btnIcon");
const btnText = document.getElementById("btnText");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const countdown = document.getElementById("countdown");
const tabList = document.getElementById("tabList");
const toggleAllBtn = document.getElementById("toggleAllBtn");
const errorMsg = document.getElementById("errorMsg");
const inputHours = document.getElementById("inputHours");
const inputMinutes = document.getElementById("inputMinutes");
const inputSeconds = document.getElementById("inputSeconds");

// ── Time utilities ──────────────────────────────────────────────────────────

function msToHMS(ms) {
  const total = Math.floor(ms / 1000);
  return {
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

function hmsToMs(h, m, s) {
  return (h * 3600 + m * 60 + s) * 1000;
}

function getInputMs() {
  return hmsToMs(
    Number.parseInt(inputHours.value, 10) || 0,
    Number.parseInt(inputMinutes.value, 10) || 0,
    Number.parseInt(inputSeconds.value, 10) || 0,
  );
}

function setInputFromMs(ms) {
  const { h, m, s } = msToHMS(ms);
  inputHours.value = h;
  inputMinutes.value = m;
  inputSeconds.value = s;
}

function setActivePreset(ms) {
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle("active", Number.parseInt(btn.dataset.ms, 10) === ms);
  });
}

function formatInterval(ms) {
  const { h, m, s } = msToHMS(ms);
  const parts = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s || parts.length === 0) parts.push(`${s}s`);
  return parts.join(" ");
}

// ── Tab list rendering ──────────────────────────────────────────────────────

const FALLBACK_FAV =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236868a0' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cline x1='2' y1='12' x2='22' y2='12'/%3E%3Cpath d='M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'/%3E%3C/svg%3E";

function renderTabList() {
  tabList.innerHTML = "";
  for (const tab of allTabs) {
    const isSelected = selectedTabIds.has(tab.id);
    const isRunning = runningTabIds.has(tab.id);

    const item = document.createElement("label");
    item.className = `tab-item${isSelected ? " selected" : ""}`;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "tab-cb";
    cb.checked = isSelected;
    cb.addEventListener("change", () => {
      if (cb.checked) selectedTabIds.add(tab.id);
      else selectedTabIds.delete(tab.id);
      item.classList.toggle("selected", cb.checked);
      updateToggleAllBtn();
      updateUI();
    });

    const fav = document.createElement("img");
    fav.className = "tab-fav";
    fav.src = tab.favIconUrl || FALLBACK_FAV;
    fav.onerror = () => {
      fav.src = FALLBACK_FAV;
    };
    fav.alt = "";

    const name = document.createElement("span");
    name.className = "tab-name";
    name.textContent = tab.title || tab.url || "New Tab";

    const dot = document.createElement("span");
    dot.className = `tab-run-dot${isRunning ? " running" : ""}`;
    dot.id = `dot-${tab.id}`;

    item.append(cb, fav, name, dot);
    tabList.appendChild(item);
  }
  updateToggleAllBtn();
}

function updateRunningDots() {
  for (const tab of allTabs) {
    const dot = document.getElementById(`dot-${tab.id}`);
    if (dot)
      dot.className = `tab-run-dot${runningTabIds.has(tab.id) ? " running" : ""}`;
  }
}

function updateToggleAllBtn() {
  const allSelected =
    allTabs.length > 0 && allTabs.every((t) => selectedTabIds.has(t.id));
  toggleAllBtn.textContent = allSelected ? "Deselect All" : "Select All";
}

// ── Status bar + action button ──────────────────────────────────────────────

function updateUI() {
  const selected = [...selectedTabIds];
  const runningSelected = selected.filter((id) => runningTabIds.has(id));
  const anyRunning = runningSelected.length > 0;

  if (anyRunning) {
    statusDot.classList.add("running");
    statusText.classList.add("running");
    statusText.textContent =
      runningSelected.length === 1
        ? `Refreshing 1 tab every ${formatInterval(selectedMs)}`
        : `Refreshing ${runningSelected.length} tabs every ${formatInterval(selectedMs)}`;
    startCountdown(selectedMs);
  } else {
    statusDot.classList.remove("running");
    statusText.classList.remove("running");
    statusText.textContent =
      selected.length === 0 ? "No tabs selected" : "Stopped";
    countdown.textContent = "";
    clearInterval(countdownTimer);
  }

  actionBtn.disabled = selected.length === 0;
  if (anyRunning) {
    actionBtn.classList.add("stop");
    btnIcon.textContent = "■";
    btnText.textContent =
      runningSelected.length === selected.length
        ? "Stop Refresh"
        : `Stop (${runningSelected.length} running)`;
  } else {
    actionBtn.classList.remove("stop");
    btnIcon.textContent = "▶";
    btnText.textContent =
      selected.length === 0 ? "Select a Tab" : "Start Refresh";
  }
}

function startCountdown(intervalMs) {
  clearInterval(countdownTimer);
  nextRefreshAt = Date.now() + intervalMs;
  function tick() {
    const remaining = Math.max(0, nextRefreshAt - Date.now());
    countdown.textContent = `${Math.ceil(remaining / 1000)}s`;
    if (remaining <= 0) nextRefreshAt = Date.now() + intervalMs;
  }
  tick();
  countdownTimer = setInterval(tick, 250);
}

function showError(msg) {
  errorMsg.textContent = msg;
  setTimeout(() => {
    errorMsg.textContent = "";
  }, 3000);
}

// ── Init ────────────────────────────────────────────────────────────────────

async function init() {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  allTabs = await chrome.tabs.query({ currentWindow: true });

  selectedTabIds = new Set([activeTab.id]);

  chrome.runtime.sendMessage({ type: "GET_RUNNING_TABS" }, (runningData) => {
    runningTabIds = new Set(Object.keys(runningData || {}).map(Number));

    if (runningTabIds.has(activeTab.id) && runningData[activeTab.id]) {
      selectedMs = runningData[activeTab.id].intervalMs;
    }

    setInputFromMs(selectedMs);
    setActivePreset(selectedMs);
    renderTabList();
    updateUI();
  });
}

// ── Event listeners ─────────────────────────────────────────────────────────

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedMs = Number.parseInt(btn.dataset.ms, 10);
    setInputFromMs(selectedMs);
    setActivePreset(selectedMs);
    errorMsg.textContent = "";
  });
});

[inputHours, inputMinutes, inputSeconds].forEach((input) => {
  input.addEventListener("input", () => {
    setActivePreset(-1);
    selectedMs = getInputMs();
  });
});

toggleAllBtn.addEventListener("click", () => {
  const allSelected = allTabs.every((t) => selectedTabIds.has(t.id));
  if (allSelected) selectedTabIds.clear();
  else allTabs.forEach((t) => selectedTabIds.add(t.id));
  renderTabList();
  updateUI();
});

actionBtn.addEventListener("click", () => {
  const selected = [...selectedTabIds];
  const runningSelected = selected.filter((id) => runningTabIds.has(id));

  if (runningSelected.length > 0) {
    runningSelected.forEach((tabId) => {
      chrome.runtime.sendMessage({ type: "STOP", tabId });
      runningTabIds.delete(tabId);
    });
    updateRunningDots();
    updateUI();
    return;
  }

  const ms = getInputMs();
  if (ms < 1000) {
    showError("Minimum interval is 1 second.");
    return;
  }

  selectedMs = ms;
  selected.forEach((tabId) => {
    chrome.runtime.sendMessage({ type: "START", tabId, intervalMs: ms });
    runningTabIds.add(tabId);
  });
  updateRunningDots();
  updateUI();
});

init();
