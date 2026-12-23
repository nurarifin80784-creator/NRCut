const video = document.getElementById('videoPreview');
const emptyState = document.getElementById('emptyState');
const seekBar = document.getElementById('seekBar');
const timeDisplay = document.getElementById('timeDisplay');
const btnPlayPause = document.getElementById('btnPlayPause');

let trimStart = 0;
let trimEnd = 0;

// --- Load Saved Admin Branding ---
function loadBranding() {
  const name = localStorage.getItem('nrcut_name') || 'NRcut';
  const logo = localStorage.getItem('nrcut_logo') || 'https://via.placeholder.com/36/00d4ff/000000?text=NR';
  const theme = localStorage.getItem('nrcut_theme') || '#00d4ff';

  document.getElementById('appName').textContent = name;
  document.title = `${name} - Video Editor`;
  document.getElementById('appLogo').src = logo;
  document.documentElement.style.setProperty('--accent', theme);

  document.getElementById('adminAppName').value = name;
  document.getElementById('adminThemeColor').value = theme;
}
loadBranding();

// --- Tab Navigation ---
document.querySelectorAll('.tool-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tool-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel-content').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// --- Upload Video ---
document.getElementById('videoUpload').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  video.src = URL.createObjectURL(file);
  video.style.display = 'block';
  emptyState.style.display = 'none';
  video.onloadedmetadata = () => {
    trimEnd = video.duration;
    document.getElementById('trimEnd').value = trimEnd.toFixed(1);
    updateTimeDisplay();
  };
});

// --- Playback ---
btnPlayPause.addEventListener('click', () => {
  if (!video.src) return;
  if (video.paused) {
    if (video.currentTime < trimStart || video.currentTime >= trimEnd) {
      video.currentTime = trimStart;
    }
    video.play();
    btnPlayPause.innerHTML = '<i class="fa-solid fa-pause"></i>';
  } else {
    video.pause();
    btnPlayPause.innerHTML = '<i class="fa-solid fa-play"></i>';
  }
});

video.addEventListener('timeupdate', () => {
  if (trimEnd > 0 && video.currentTime >= trimEnd) {
    video.pause();
    video.currentTime = trimStart;
    btnPlayPause.innerHTML = '<i class="fa-solid fa-play"></i>';
  }
  if (video.duration) {
    seekBar.value = (video.currentTime / video.duration) * 100;
  }
  updateTimeDisplay();
});

seekBar.addEventListener('input', () => {
  if (video.duration) {
    video.currentTime = (seekBar.value / 100) * video.duration;
  }
});

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
function updateTimeDisplay() {
  timeDisplay.textContent = `${formatTime(video.currentTime || 0)} / ${formatTime(video.duration || 0)}`;
}

// --- Filters ---
const filters = ['brightness', 'contrast', 'saturate', 'grayscale', 'blur'];
function applyFilters() {
  const b = document.getElementById('brightness').value;
  const c = document.getElementById('contrast').value;
  const s = document.getElementById('saturate').value;
  const g = document.getElementById('grayscale').value;
  const bl = document.getElementById('blur').value;

  document.getElementById('valBright').textContent = `${b}%`;
  document.getElementById('valContrast').textContent = `${c}%`;
  document.getElementById('valSaturate').textContent = `${s}%`;
  document.getElementById('valGray').textContent = `${g}%`;
  document.getElementById('valBlur').textContent = `${bl}px`;

  video.style.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) grayscale(${g}%) blur(${bl}px)`;
}
filters.forEach(id => document.getElementById(id).addEventListener('input', applyFilters));

document.getElementById('btnResetFilter').addEventListener('click', () => {
  document.getElementById('brightness').value = 100;
  document.getElementById('contrast').value = 100;
  document.getElementById('saturate').value = 100;
  document.getElementById('grayscale').value = 0;
  document.getElementById('blur').value = 0;
  applyFilters();
});

// --- Text Overlay ---
const textOverlay = document.getElementById('textOverlayDisplay');
function updateText() {
  textOverlay.textContent = document.getElementById('overlayText').value;
  textOverlay.style.color = document.getElementById('textColor').value;
  const sz = document.getElementById('textSize').value;
  textOverlay.style.fontSize = `${sz}px`;
  document.getElementById('valFontSize').textContent = `${sz}px`;
}
['overlayText', 'textColor', 'textSize'].forEach(id => document.getElementById(id).addEventListener('input', updateText));

// --- Speed & Audio ---
document.getElementById('playbackRate').addEventListener('input', (e) => {
  video.playbackRate = parseFloat(e.target.value);
  document.getElementById('valSpeed').textContent = `${e.target.value}x`;
});
document.getElementById('volumeControl').addEventListener('input', (e) => {
  video.volume = parseFloat(e.target.value);
  document.getElementById('valVolume').textContent = `${Math.round(e.target.value * 100)}%`;
});
document.getElementById('btnMute').addEventListener('click', () => {
  video.muted = !video.muted;
});

// --- Trim ---
document.getElementById('btnApplyTrim').addEventListener('click', () => {
  trimStart = parseFloat(document.getElementById('trimStart').value) || 0;
  trimEnd = parseFloat(document.getElementById('trimEnd').value) || video.duration;
  video.currentTime = trimStart;
  alert(`Potongan diterapkan: ${trimStart}s sampai ${trimEnd}s`);
});

// --- Export (Simulasi / Info Render) ---
document.getElementById('btnExport').addEventListener('click', () => {
  if (!video.src) return alert('Silakan impor video terlebih dahulu!');
  alert('Semua pengaturan filter, teks, kecepatan, dan trim siap. Untuk ekspor MP4 penuh di browser, Anda dapat menghubungkan library ffmpeg.wasm ke tombol ini.');
});

// --- Admin Modal Logic ---
const adminModal = document.getElementById('adminModal');
document.getElementById('btnAdmin').addEventListener('click', () => adminModal.classList.remove('hidden'));
document.getElementById('closeAdmin').addEventListener('click', () => adminModal.classList.add('hidden'));

let uploadedLogoData = null;
document.getElementById('adminLogoUpload').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { uploadedLogoData = reader.result; };
  reader.readAsDataURL(file);
});

document.getElementById('btnSaveAdmin').addEventListener('click', () => {
  const newName = document.getElementById('adminAppName').value.trim() || 'NRcut';
  const urlLogo = document.getElementById('adminLogoUrl').value.trim();
  const newTheme = document.getElementById('adminThemeColor').value;

  localStorage.setItem('nrcut_name', newName);
  localStorage.setItem('nrcut_theme', newTheme);
  if (uploadedLogoData) {
    localStorage.setItem('nrcut_logo', uploadedLogoData);
    uploadedLogoData = null;
  } else if (urlLogo) {
    localStorage.setItem('nrcut_logo', urlLogo);
  }

  loadBranding();
  adminModal.classList.add('hidden');
});
