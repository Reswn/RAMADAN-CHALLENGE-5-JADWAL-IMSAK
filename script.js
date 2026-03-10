const API_BASE = "https://api.myquran.com/v2";
const API_CITIES = `${API_BASE}/sholat/kota/semua`;
const citySelect = document.getElementById("citySelect");
const currentDay = document.getElementById("currentDay");
const todayDisplay = document.getElementById("todayDisplay");
const scheduleLocation = document.getElementById("scheduleLocation");
const metaLocation = document.getElementById("metaLocation");
const monthYear = document.getElementById("monthYear");
const nextPrayerName = document.getElementById("nextPrayerName");
const nextPrayerTime = document.getElementById("nextPrayerTime");
const countdownHours = document.getElementById("countdownHours");
const countdownMinutes = document.getElementById("countdownMinutes");
const countdownSeconds = document.getElementById("countdownSeconds");
const infoDay = document.getElementById("infoDay");
const infoTomorrow = document.getElementById("infoTomorrow");
const infoRemaining = document.getElementById("infoRemaining");
const timelineProgress = document.getElementById("timelineProgress");
const timelineMarker = document.getElementById("timelineMarker");
const loadingState = document.getElementById("loadingState");
const scheduleTable = document.getElementById("scheduleTable");
const tableBody = document.getElementById("tableBody");
const retryBtn = document.getElementById("retryBtn");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const darkModeBtn = document.getElementById("darkModeBtn");
const notifBtn = document.getElementById("notifBtn");
const notificationToast = document.getElementById("notificationToast");
const notificationClose = document.getElementById("notificationClose");
const searchDate = document.getElementById("searchDate");
const exportBtn = document.getElementById("exportBtn");
const scrollIndicator = document.getElementById("scrollIndicator");
const prayerTimes = {
  imsak: document.getElementById("timeImsak"),
  subuh: document.getElementById("timeSubuh"),
  dzuhur: document.getElementById("timeDzuhur"),
  ashar: document.getElementById("timeAshar"),
  maghrib: document.getElementById("timeMaghrib"),
  isya: document.getElementById("timeIsya"),
};
const timelineLabels = {
  imsak: document.getElementById("labelImsak"),
  subuh: document.getElementById("labelSubuh"),
  dzuhur: document.getElementById("labelDzuhur"),
  ashar: document.getElementById("labelAshar"),
  maghrib: document.getElementById("labelMaghrib"),
  isya: document.getElementById("labelIsya"),
};
let cities = [];
let currentCityId = null;
let currentSchedule = null;
let isDarkMode = localStorage.getItem("darkMode") !== "light";
let autoRotateTimer = null;
let autoRotateCountdown = 30;
const AUTO_ROTATE_INTERVAL = 30;
document.addEventListener("DOMContentLoaded", () => {
  applyDarkMode();
  updateDateDisplay();
  updateStats();
  loadCities();
  setupEventListeners();
  startCountdown();
  startAutoRotate();
  setupScrollIndicator();
});
function setupScrollIndicator() {
  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = (scrollTop / docHeight) * 100;
    scrollIndicator.style.width = scrollPercent + "%";
  });
}
function applyDarkMode() {
  if (isDarkMode) {
    document.documentElement.removeAttribute("data-theme");
    darkModeBtn.innerHTML = '<i class="bi bi-sun"></i>';
  } else {
    document.documentElement.setAttribute("data-theme", "light");
    darkModeBtn.innerHTML = '<i class="bi bi-moon"></i>';
  }
}
function toggleDarkMode() {
  isDarkMode = !isDarkMode;
  localStorage.setItem("darkMode", isDarkMode ? "dark" : "light");
  applyDarkMode();
  showNotification(
    "Mode Tema",
    isDarkMode ? "Mode Gelap Diaktifkan" : "Mode Terang Diaktifkan",
    "success"
  );
}
function showNotification(title, message, type = "success") {
  notificationToast.querySelector(".notification-title").textContent = title;
  notificationToast.querySelector(".notification-message").textContent =
    message;
  notificationToast.className = `notification-toast ${type} show`;
  setTimeout(() => notificationToast.classList.remove("show"), 4000);
}
function updateDateDisplay() {
  const now = new Date();
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  currentDay.textContent = `${days[now.getDay()]}, ${now.getDate()} ${
    months[now.getMonth()]
  }`;
  todayDisplay.textContent = `${days[now.getDay()]}, ${now.getDate()} ${
    months[now.getMonth()]
  } ${now.getFullYear()}`;
  monthYear.textContent = `${months[now.getMonth()]} ${now.getFullYear()}`;
}
function updateStats() {
  const now = new Date();
  const dayOfMonth = now.getDate();
  const ramadanDayNum = Math.min(dayOfMonth, 30);
  const remaining = Math.max(30 - ramadanDayNum, 0);
  infoDay.textContent = ramadanDayNum;
  infoTomorrow.textContent = remaining;
  infoRemaining.textContent = remaining;
}
function setupEventListeners() {
  citySelect.addEventListener("change", handleCityChange);
  retryBtn.addEventListener("click", handleRetry);
  menuToggle.addEventListener("click", toggleSidebar);
  darkModeBtn.addEventListener("click", toggleDarkMode);
  notifBtn.addEventListener("click", requestNotificationPermission);
  notificationClose.addEventListener("click", () =>
    notificationToast.classList.remove("show")
  );
  searchDate.addEventListener("input", handleSearch);
  exportBtn.addEventListener("click", handleExport);
  document.addEventListener("click", (e) => {
    if (
      window.innerWidth <= 1024 &&
      !sidebar.contains(e.target) &&
      !menuToggle.contains(e.target)
    ) {
      sidebar.classList.remove("active");
    }
  });
}
function toggleSidebar() {
  sidebar.classList.toggle("active");
}
function startAutoRotate() {
  autoRotateCountdown = AUTO_ROTATE_INTERVAL;
  autoRotateTimer = setInterval(() => {
    autoRotateCountdown--;
    if (autoRotateCountdown <= 0) {
      rotateCity();
      autoRotateCountdown = AUTO_ROTATE_INTERVAL;
    }
  }, 1000);
}
function stopAutoRotate() {
  if (autoRotateTimer) {
    clearInterval(autoRotateTimer);
    autoRotateTimer = null;
  }
}
function rotateCity() {
  if (cities.length === 0) return;
  const randomIndex = Math.floor(Math.random() * cities.length);
  const randomCity = cities[randomIndex];
  currentCityId = randomCity.id;
  citySelect.value = randomCity.id;
  loadSchedule(randomCity.id);
}
async function loadCities() {
  loadingState.classList.remove("hidden");
  scheduleTable.classList.add("hidden");
  try {
    const response = await fetch(API_CITIES);
    if (!response.ok) throw new Error("Gagal mengambil data kota");
    const result = await response.json();
    if (result.status) {
      cities = result.data;
      populateCityDropdown();
      rotateCity();
    }
  } catch (error) {
    console.error("Error:", error);
    loadingState.classList.add("hidden");
  }
}
function populateCityDropdown() {
  citySelect.innerHTML = '<option value="">-- Pilih Kota --</option>';
  const provinces = {};
  cities.forEach((city) => {
    if (!provinces[city.daerah]) provinces[city.daerah] = [];
    provinces[city.daerah].push(city);
  });
  Object.keys(provinces)
    .sort()
    .forEach((province) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = province;
      provinces[province]
        .sort((a, b) => a.lokasi.localeCompare(b.lokasi))
        .forEach((city) => {
          const option = document.createElement("option");
          option.value = city.id;
          option.textContent = city.lokasi;
          optgroup.appendChild(option);
        });
      citySelect.appendChild(optgroup);
    });
}
async function handleCityChange() {
  const cityId = citySelect.value;
  if (!cityId) return;
  stopAutoRotate();
  currentCityId = cityId;
  const selectedCity = cities.find((c) => c.id === cityId);
  if (selectedCity) {
    scheduleLocation.textContent = `${selectedCity.lokasi}, Indonesia`;
    metaLocation.textContent = selectedCity.lokasi;
  }
  await loadSchedule(cityId);
  showNotification(
    "Kota Diubah",
    `Menampilkan ${selectedCity.lokasi}`,
    "success"
  );
  setTimeout(startAutoRotate, 30000);
}
async function loadSchedule(cityId) {
  loadingState.classList.remove("hidden");
  scheduleTable.classList.add("hidden");
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  try {
    const response = await fetch(
      `${API_BASE}/sholat/jadwal/${cityId}/${year}/${month}`
    );
    if (!response.ok) throw new Error("Gagal mengambil jadwal");
    const result = await response.json();
    if (result.status) {
      currentSchedule = result.data;
      renderSchedule(result.data);
      updatePrayerCards(result.data);
      loadingState.classList.add("hidden");
      scheduleTable.classList.remove("hidden");
    }
  } catch (error) {
    console.error("Error:", error);
    loadingState.classList.add("hidden");
  }
}
function renderSchedule(data, filterDate = "") {
  tableBody.innerHTML = "";
  const today = new Date();
  const todayStr = formatDate(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = formatDate(tomorrow);
  const filteredJadwal = data.jadwal.filter((item) => {
    if (!filterDate) return true;
    return item.tanggal.toLowerCase().includes(filterDate.toLowerCase());
  });
  filteredJadwal.forEach((item) => {
    const row = document.createElement("tr");
    const isToday = item.date === todayStr;
    const isTomorrow = item.date === tomorrowStr;
    if (isToday) row.classList.add("today-row");
    let dateDisplay = item.tanggal;
    if (isToday) dateDisplay += ` <span class="today-badge">Hari Ini</span>`;
    if (isTomorrow) dateDisplay += ` <span class="tomorrow-badge">Besok</span>`;
    row.innerHTML = `
<td>${dateDisplay}</td>
<td class="time-cell">${item.imsak}</td>
<td class="time-cell">${item.subuh}</td>
<td class="time-cell ${isToday ? "current" : ""}">${item.dzuhur}</td>
<td class="time-cell">${item.ashar}</td>
<td class="time-cell">${item.maghrib}</td>
<td class="time-cell">${item.isya}</td>
`;
    tableBody.appendChild(row);
  });
}
function updatePrayerCards(data) {
  const today = new Date();
  const todayStr = formatDate(today);
  const todaySchedule = data.jadwal.find((item) => item.date === todayStr);
  if (todaySchedule) {
    prayerTimes.imsak.textContent = todaySchedule.imsak;
    prayerTimes.subuh.textContent = todaySchedule.subuh;
    prayerTimes.dzuhur.textContent = todaySchedule.dzuhur;
    prayerTimes.ashar.textContent = todaySchedule.ashar;
    prayerTimes.maghrib.textContent = todaySchedule.maghrib;
    prayerTimes.isya.textContent = todaySchedule.isya;
    timelineLabels.imsak.textContent = todaySchedule.imsak;
    timelineLabels.subuh.textContent = todaySchedule.subuh;
    timelineLabels.dzuhur.textContent = todaySchedule.dzuhur;
    timelineLabels.ashar.textContent = todaySchedule.ashar;
    timelineLabels.maghrib.textContent = todaySchedule.maghrib;
    timelineLabels.isya.textContent = todaySchedule.isya;
    highlightNextPrayer(todaySchedule);
    updateTimeline(todaySchedule);
  }
}
function highlightNextPrayer(schedule) {
  const prayerOrder = ["imsak", "subuh", "dzuhur", "ashar", "maghrib", "isya"];
  const prayerNames = {
    imsak: "Imsak",
    subuh: "Subuh",
    dzuhur: "Dzuhur",
    ashar: "Ashar",
    maghrib: "Maghrib",
    isya: "Isya",
  };
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();
  document
    .querySelectorAll(".prayer-item")
    .forEach((item) => item.classList.remove("active"));
  let found = false;
  for (let prayer of prayerOrder) {
    const [hours, minutes] = schedule[prayer].split(":").map(Number);
    const prayerTime = hours * 60 + minutes;
    if (prayerTime > currentTime) {
      nextPrayerName.textContent = `Sholat ${prayerNames[prayer]}`;
      nextPrayerTime.textContent = schedule[prayer];
      const prayerItem = document
        .querySelector(
          `#time${prayer.charAt(0).toUpperCase() + prayer.slice(1)}`
        )
        ?.closest(".prayer-item");
      if (prayerItem) prayerItem.classList.add("active");
      found = true;
      break;
    }
  }
  if (!found) {
    nextPrayerName.textContent = "Sholat Subuh";
    nextPrayerTime.textContent = schedule.subuh;
  }
}
function updateTimeline(schedule) {
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();
  const [imsakH, imsakM] = schedule.imsak.split(":").map(Number);
  const [isyaH, isyaM] = schedule.isya.split(":").map(Number);
  const startTime = imsakH * 60 + imsakM;
  const endTime = isyaH * 60 + isyaM;
  const progress = ((currentTime - startTime) / (endTime - startTime)) * 100;
  const clampedProgress = Math.max(0, Math.min(100, progress));
  timelineProgress.style.width = `${clampedProgress}%`;
  timelineMarker.style.left = `${clampedProgress}%`;
}
function startCountdown() {
  setInterval(() => {
    if (currentSchedule) updateCountdown();
  }, 1000);
}
function updateCountdown() {
  const prayerOrder = ["subuh", "dzuhur", "ashar", "maghrib", "isya"];
  const now = new Date();
  const currentTime =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const today = new Date();
  const todayStr = formatDate(today);
  const todaySchedule = currentSchedule.jadwal.find(
    (item) => item.date === todayStr
  );
  if (!todaySchedule) return;
  let nextTime = null;
  let nextPrayer = null;
  for (let prayer of prayerOrder) {
    const [hours, minutes] = todaySchedule[prayer].split(":").map(Number);
    const prayerTime = hours * 60 + minutes / 60;
    if (prayerTime > currentTime) {
      nextTime = prayerTime;
      nextPrayer = prayer;
      break;
    }
  }
  if (!nextTime) {
    const [hours, minutes] = todaySchedule.subuh.split(":").map(Number);
    nextTime = hours * 60 + minutes / 60 + 24 * 60;
    nextPrayer = "subuh";
  }
  const diff = nextTime - currentTime;
  const hours = Math.floor(diff / 60);
  const minutes = Math.floor(diff % 60);
  const seconds = Math.floor((diff % 1) * 60);
  countdownHours.textContent = String(hours).padStart(2, "0");
  countdownMinutes.textContent = String(minutes).padStart(2, "0");
  countdownSeconds.textContent = String(seconds).padStart(2, "0");
  updateTimeline(todaySchedule);
}
function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}
function handleRetry() {
  if (currentCityId) loadSchedule(currentCityId);
  else loadCities();
}
async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    showNotification("Notifikasi", "Browser tidak mendukung", "warning");
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    showNotification("Notifikasi", "Diaktifkan", "success");
  }
}
function handleSearch() {
  const searchTerm = searchDate.value.trim();
  if (currentSchedule) {
    renderSchedule(currentSchedule, searchTerm);
  }
}
function handleExport() {
  if (!currentSchedule) {
    showNotification("Export", "Tidak ada data untuk diekspor", "warning");
    return;
  }
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const now = new Date();
  const monthName = months[now.getMonth()];
  const year = now.getFullYear();
  let csvContent = "text/csv;charset=utf-8,";
  csvContent += "Tanggal,Imsak,Subuh,Dzuhur,Ashar,Maghrib,Isya\n";
  currentSchedule.jadwal.forEach((item) => {
    csvContent += `${item.tanggal},${item.imsak},${item.subuh},${item.dzuhur},${item.ashar},${item.maghrib},${item.isya}\n`;
  });
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Jadwal_Imsakiyah_${monthName}_${year}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showNotification("Export", "Jadwal berhasil diunduh", "success");
}
setInterval(() => {
  updateStats();
}, 60000);
