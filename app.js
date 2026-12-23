const video = document.getElementById('videoPreview');
const emptyState = document.getElementById('emptyState');
const seekBar = document.getElementById('seekBar');
const timeDisplay = document.getElementById('timeDisplay');
const btnPlayPause = document.getElementById('btnPlayPause');

let currentVideoFile = null;
let trimStart = 0;
let trimEnd = 0;
let ffmpegInstance = null;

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
  currentVideoFile = file;
  video.src = URL.createObjectURL(file);
  video.style.display = 'block';
  emptyState.style.display = 'none';
  video.onloadedmetadata = () => {
    trimStart = 0;
    trimEnd = video.duration;
    document.getElementById('trimStart').value = 0;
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

// --- FFmpeg.wasm Render & Download MP4 ---
async function initFFmpeg(statusEl, progressEl) {
  if (ffmpegInstance) return ffmpegInstance;
  const { FFmpeg } = FFmpegWASM;
  const { toBlobURL } = FFmpegUtil;

  const ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }) => {
    const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
    progressEl.style.width = `${pct}%`;
    statusEl.textContent = `Merender video... ${pct}%`;
  });

  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

document.getElementById('btnExport').addEventListener('click', async () => {
  if (!currentVideoFile) return alert('Silakan impor video terlebih dahulu!');

  const renderModal = document.getElementById('renderModal');
  const statusEl = document.getElementById('renderStatus');
  const progressEl = document.getElementById('renderProgressFill');
  renderModal.classList.remove('hidden');
  progressEl.style.width = '5%';
  statusEl.textContent = 'Memuat mesin FFmpeg (pertama kali butuh beberapa detik)...';

  try {
    const ffmpeg = await initFFmpeg(statusEl, progressEl);
    const { fetchFile } = FFmpegUtil;

    await ffmpeg.writeFile('input.mp4', await fetchFile(currentVideoFile));

    // Kumpulkan Filter Video (vf)
    const vfList = [];
    const b = (parseFloat(document.getElementById('brightness').value) - 100) / 100; // -1 to 1
    const c = parseFloat(document.getElementById('contrast').value) / 100; // 0 to 2
    const s = parseFloat(document.getElementById('saturate').value) / 100; // 0 to 2
    const g = parseFloat(document.getElementById('grayscale').value);
    const bl = parseFloat(document.getElementById('blur').value);
    const speed = parseFloat(document.getElementById('playbackRate').value) || 1.0;

    if (b !== 0 || c !== 1 || s !== 1) {
      vfList.push(`eq=brightness=${b.toFixed(2)}:contrast=${c.toFixed(2)}:saturation=${s.toFixed(2)}`);
    }
    if (g > 0) {
      vfList.push(`hue=s=${(1 - g / 100).toFixed(2)}`);
    }
    if (bl > 0) {
      vfList.push(`boxblur=${Math.round(bl)}:1`);
    }
    if (speed !== 1.0) {
      vfList.push(`setpts=${(1 / speed).toFixed(3)}*PTS`);
    }

    // Kumpulkan Filter Audio (af)
    const afList = [];
    const vol = video.muted ? 0 : parseFloat(document.getElementById('volumeControl').value);
    if (speed !== 1.0) {
      afList.push(`atempo=${speed.toFixed(2)}`);
    }
    if (vol !== 1) {
      afList.push(`volume=${vol.toFixed(2)}`);
    }

    // Susun argumen FFmpeg
    const args = [];
    if (trimStart > 0) args.push('-ss', String(trimStart));
    args.push('-i', 'input.mp4');
    if (trimEnd > trimStart && trimEnd < video.duration) {
      args.push('-t', String((trimEnd - trimStart).toFixed(2)));
    }
    if (vfList.length > 0) args.push('-vf', vfList.join(','));
    if (afList.length > 0) args.push('-af', afList.join(','));

    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', 'output.mp4');

    statusEl.textContent = 'Memulai proses render MP4...';
    await ffmpeg.exec(args);

    const data = await ffmpeg.readFile('output.mp4');
    const blob = new Blob([data.buffer], { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${localStorage.getItem('nrcut_name') || 'NRcut'}-export.mp4`;
    a.click();

    statusEl.textContent = 'Selesai! File MP4 berhasil diunduh.';
    progressEl.style.width = '100%';
    setTimeout(() => renderModal.classList.add('hidden'), 1200);
  } catch (err) {
    console.error(err);
    alert('Gagal merender video: ' + err.message);
    renderModal.classList.add('hidden');
  }
});

// --- Sistem Login Password Admin ---
const loginModal = document.getElementById('loginModal');
const adminModal = document.getElementById('adminModal');
const loginError = document.getElementById('loginError');
const getAdminPass = () => localStorage.getItem('nrcut_admin_pass') || 'admin123';

document.getElementById('btnAdmin').addEventListener('click', () => {
  if (sessionStorage.getItem('nrcut_admin_auth') === 'true') {
    adminModal.classList.remove('hidden');
  } else {
    document.getElementById('adminLoginPass').value = '';
    loginError.classList.add('hidden');
    loginModal.classList.remove('hidden');
  }
});

document.getElementById('closeLogin').addEventListener('click', () => loginModal.classList.add('hidden'));
document.getElementById('closeAdmin').addEventListener('click', () => adminModal.classList.add('hidden'));

document.getElementById('btnLoginSubmit').addEventListener('click', () => {
  const inputPass = document.getElementById('adminLoginPass').value;
  if (inputPass === getAdminPass()) {
    sessionStorage.setItem('nrcut_admin_auth', 'true');
    loginModal.classList.add('hidden');
    adminModal.classList.remove('hidden');
  } else {
    loginError.classList.remove('hidden');
  }
});

document.getElementById('btnLogoutAdmin').addEventListener('click', () => {
  sessionStorage.removeItem('nrcut_admin_auth');
  adminModal.classList.add('hidden');
});

// --- Simpan Pengaturan Admin ---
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
  const newPass = document.getElementById('adminNewPass').value.trim();

  localStorage.setItem('nrcut_name', newName);
  localStorage.setItem('nrcut_theme', newTheme);
  if (uploadedLogoData) {
    localStorage.setItem('nrcut_logo', uploadedLogoData);
    uploadedLogoData = null;
  } else if (urlLogo) {
    localStorage.setItem('nrcut_logo', urlLogo);
  }
  if (newPass) {
    localStorage.setItem('nrcut_admin_pass', newPass);
    document.getElementById('adminNewPass').value = '';
  }

  loadBranding();
  adminModal.classList.add('hidden');
  alert('Pengaturan Admin berhasil disimpan!');
});
