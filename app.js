const video = document.getElementById('videoPreview');
const bgmPlayer = document.getElementById('bgmPlayer');
const videoContainer = document.getElementById('videoContainer');
const emptyState = document.getElementById('emptyState');
const seekBar = document.getElementById('seekBar');
const timeDisplay = document.getElementById('timeDisplay');
const btnPlayPause = document.getElementById('btnPlayPause');

let currentVideoFile = null;
let currentBgmFile = null;
let trimStart = 0;
let trimEnd = 0;
let ffmpegInstance = null;

// Transform state
let isFlipped = false;
let rotationDeg = 0;
let scaleVal = 1;

// --- Load Saved Admin Branding ---
function loadBranding() {
  const name = localStorage.getItem('nrcut_name') || 'NRcut';
  const logo = localStorage.getItem('nrcut_logo') || 'https://via.placeholder.com/36/00d4ff/000000?text=NR';
  const theme = localStorage.getItem('nrcut_theme') || '#00d4ff';

  document.getElementById('appName').textContent = name;
  document.title = `${name} - Pro Video Editor`;
  document.getElementById('appLogo').src = logo;
  document.getElementById('watermarkDisplay').src = logo;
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

// --- Upload BGM Audio ---
document.getElementById('bgmUpload').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  currentBgmFile = file;
  bgmPlayer.src = URL.createObjectURL(file);
  bgmPlayer.volume = parseFloat(document.getElementById('bgmVolume').value);
  document.getElementById('bgmName').textContent = file.name;
});
document.getElementById('bgmVolume').addEventListener('input', (e) => {
  bgmPlayer.volume = parseFloat(e.target.value);
  document.getElementById('valBgmVol').textContent = `${Math.round(e.target.value * 100)}%`;
});

// --- Playback & Sync BGM ---
function togglePlayPause() {
  if (!video.src) return;
  if (video.paused) {
    if (video.currentTime < trimStart || video.currentTime >= trimEnd) {
      video.currentTime = trimStart;
    }
    video.play();
    if (bgmPlayer.src) {
      bgmPlayer.currentTime = video.currentTime % (bgmPlayer.duration || 1);
      bgmPlayer.play();
    }
    btnPlayPause.innerHTML = '<i class="fa-solid fa-pause"></i>';
  } else {
    video.pause();
    bgmPlayer.pause();
    btnPlayPause.innerHTML = '<i class="fa-solid fa-play"></i>';
  }
}
btnPlayPause.addEventListener('click', togglePlayPause);

video.addEventListener('timeupdate', () => {
  if (trimEnd > 0 && video.currentTime >= trimEnd) {
    video.pause();
    bgmPlayer.pause();
    video.currentTime = trimStart;
    btnPlayPause.innerHTML = '<i class="fa-solid fa-play"></i>';
  }
  if (video.duration) seekBar.value = (video.currentTime / video.duration) * 100;
  updateTimeDisplay();
});

seekBar.addEventListener('input', () => {
  if (video.duration) {
    video.currentTime = (seekBar.value / 100) * video.duration;
    if (bgmPlayer.src) bgmPlayer.currentTime = video.currentTime % (bgmPlayer.duration || 1);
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

// --- Keyboard Shortcuts ---
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlayPause(); }
  if (e.code === 'ArrowRight' && video.src) video.currentTime = Math.min(video.duration, video.currentTime + 2);
  if (e.code === 'ArrowLeft' && video.src) video.currentTime = Math.max(0, video.currentTime - 2);
  if (e.code === 'KeyM' && video.src) video.muted = !video.muted;
});

// --- Filter Presets & Manual ---
const presets = {
  normal:    { b: 100, c: 100, s: 100, g: 0,   sp: 0,  bl: 0 },
  cinematic: { b: 95,  c: 120, s: 85,  g: 0,   sp: 15, bl: 0 },
  vintage:   { b: 105, c: 90,  s: 70,  g: 10,  sp: 55, bl: 0 },
  cyberpunk: { b: 105, c: 135, s: 165, g: 0,   sp: 0,  bl: 0 },
  noir:      { b: 95,  c: 140, s: 0,   g: 100, sp: 0,  bl: 0 },
  sunset:    { b: 108, c: 110, s: 135, g: 0,   sp: 35, bl: 0 },
};

document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const p = presets[btn.dataset.preset];
    document.getElementById('brightness').value = p.b;
    document.getElementById('contrast').value = p.c;
    document.getElementById('saturate').value = p.s;
    document.getElementById('grayscale').value = p.g;
    document.getElementById('sepia').value = p.sp;
    document.getElementById('blur').value = p.bl;
    applyFilters();
  });
});

function applyFilters() {
  const b = document.getElementById('brightness').value;
  const c = document.getElementById('contrast').value;
  const s = document.getElementById('saturate').value;
  const g = document.getElementById('grayscale').value;
  const sp = document.getElementById('sepia').value;
  const bl = document.getElementById('blur').value;

  document.getElementById('valBright').textContent = `${b}%`;
  document.getElementById('valContrast').textContent = `${c}%`;
  document.getElementById('valSaturate').textContent = `${s}%`;
  document.getElementById('valGray').textContent = `${g}%`;
  document.getElementById('valSepia').textContent = `${sp}%`;
  document.getElementById('valBlur').textContent = `${bl}px`;

  video.style.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) grayscale(${g}%) sepia(${sp}%) blur(${bl}px)`;
}
['brightness', 'contrast', 'saturate', 'grayscale', 'sepia', 'blur'].forEach(id =>
  document.getElementById(id).addEventListener('input', applyFilters)
);

document.getElementById('toggleVignette').addEventListener('change', (e) => {
  document.getElementById('vignetteLayer').classList.toggle('hidden', !e.target.checked);
});

document.getElementById('btnResetFilter').addEventListener('click', () => {
  document.querySelector('[data-preset="normal"]').click();
  document.getElementById('toggleVignette').checked = false;
  document.getElementById('vignetteLayer').classList.add('hidden');
});

// --- Canvas Ratio & Transform ---
document.querySelectorAll('.ratio-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    videoContainer.style.aspectRatio = btn.dataset.ratio;
  });
});

function updateTransform() {
  const sx = isFlipped ? -scaleVal : scaleVal;
  video.style.transform = `scale(${sx}, ${scaleVal}) rotate(${rotationDeg}deg)`;
}
document.getElementById('videoScale').addEventListener('input', (e) => {
  scaleVal = parseFloat(e.target.value) / 100;
  document.getElementById('valScale').textContent = `${e.target.value}%`;
  updateTransform();
});
document.getElementById('btnFlipH').addEventListener('click', () => { isFlipped = !isFlipped; updateTransform(); });
document.getElementById('btnRotate').addEventListener('click', () => { rotationDeg = (rotationDeg + 90) % 360; updateTransform(); });

document.getElementById('fadeIn').addEventListener('input', (e) => document.getElementById('valFadeIn').textContent = `${e.target.value}s`);
document.getElementById('fadeOut').addEventListener('input', (e) => document.getElementById('valFadeOut').textContent = `${e.target.value}s`);

// --- Text Overlay & Watermark ---
const textOverlay = document.getElementById('textOverlayDisplay');
function updateText() {
  textOverlay.textContent = document.getElementById('overlayText').value;
  textOverlay.style.color = document.getElementById('textColor').value;
  const sz = document.getElementById('textSize').value;
  textOverlay.style.fontSize = `${sz}px`;
  document.getElementById('valFontSize').textContent = `${sz}px`;
  textOverlay.className = `pos-${document.getElementById('textPosition').value}`;
}
['overlayText', 'textColor', 'textSize', 'textPosition'].forEach(id =>
  document.getElementById(id).addEventListener('input', updateText)
);

document.getElementById('toggleWatermark').addEventListener('change', (e) => {
  document.getElementById('watermarkDisplay').classList.toggle('hidden', !e.target.checked);
});

// --- Speed & Audio ---
document.getElementById('playbackRate').addEventListener('input', (e) => {
  video.playbackRate = parseFloat(e.target.value);
  document.getElementById('valSpeed').textContent = `${e.target.value}x`;
});
document.getElementById('volumeControl').addEventListener('input', (e) => {
  video.volume = parseFloat(e.target.value);
  document.getElementById('valVolume').textContent = `${Math.round(e.target.value * 100)}%`;
});
document.getElementById('btnMute').addEventListener('click', () => { video.muted = !video.muted; });

// --- Trim ---
document.getElementById('btnSetStart').addEventListener('click', () => {
  document.getElementById('trimStart').value = (video.currentTime || 0).toFixed(1);
});
document.getElementById('btnSetEnd').addEventListener('click', () => {
  document.getElementById('trimEnd').value = (video.currentTime || video.duration || 0).toFixed(1);
});
document.getElementById('btnApplyTrim').addEventListener('click', () => {
  trimStart = parseFloat(document.getElementById('trimStart').value) || 0;
  trimEnd = parseFloat(document.getElementById('trimEnd').value) || video.duration;
  video.currentTime = trimStart;
  alert(`Potongan diterapkan: ${trimStart}s sampai ${trimEnd}s`);
});

// --- Snapshot PNG ---
document.getElementById('btnSnapshot').addEventListener('click', () => {
  if (!video.src) return alert('Impor video terlebih dahulu!');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.filter = video.style.filter || 'none';
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `NRcut-snapshot-${Date.now()}.png`;
  a.click();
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
  statusEl.textContent = 'Memuat mesin FFmpeg...';

  try {
    const ffmpeg = await initFFmpeg(statusEl, progressEl);
    const { fetchFile } = FFmpegUtil;

    await ffmpeg.writeFile('input.mp4', await fetchFile(currentVideoFile));
    if (currentBgmFile) {
      await ffmpeg.writeFile('bgm.mp3', await fetchFile(currentBgmFile));
    }

    const duration = Math.max(0.5, (trimEnd > trimStart ? trimEnd : video.duration) - trimStart);
    const vfList = [];
    const b = (parseFloat(document.getElementById('brightness').value) - 100) / 100;
    const c = parseFloat(document.getElementById('contrast').value) / 100;
    const s = parseFloat(document.getElementById('saturate').value) / 100;
    const g = parseFloat(document.getElementById('grayscale').value);
    const sp = parseFloat(document.getElementById('sepia').value);
    const bl = parseFloat(document.getElementById('blur').value);
    const speed = parseFloat(document.getElementById('playbackRate').value) || 1.0;
    const fadeIn = parseFloat(document.getElementById('fadeIn').value) || 0;
    const fadeOut = parseFloat(document.getElementById('fadeOut').value) || 0;

    if (b !== 0 || c !== 1 || s !== 1) vfList.push(`eq=brightness=${b.toFixed(2)}:contrast=${c.toFixed(2)}:saturation=${s.toFixed(2)}`);
    if (g > 0) vfList.push(`hue=s=${(1 - g / 100).toFixed(2)}`);
    if (sp > 0) vfList.push(`colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131`);
    if (bl > 0) vfList.push(`boxblur=${Math.round(bl)}:1`);
    if (document.getElementById('toggleVignette').checked) vfList.push(`vignette=PI/4`);
    if (isFlipped) vfList.push(`hflip`);
    if (rotationDeg === 90) vfList.push(`transpose=1`);
    else if (rotationDeg === 180) vfList.push(`transpose=1,transpose=1`);
    else if (rotationDeg === 270) vfList.push(`transpose=2`);
    if (fadeIn > 0) vfList.push(`fade=t=in:st=0:d=${fadeIn}`);
    if (fadeOut > 0) vfList.push(`fade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(2)}:d=${fadeOut}`);
    if (speed !== 1.0) vfList.push(`setpts=${(1 / speed).toFixed(3)}*PTS`);

    const afList = [];
    const vol = video.muted ? 0 : parseFloat(document.getElementById('volumeControl').value);
    if (speed !== 1.0) afList.push(`atempo=${speed.toFixed(2)}`);
    if (vol !== 1) afList.push(`volume=${vol.toFixed(2)}`);
    if (fadeIn > 0) afList.push(`afade=t=in:st=0:d=${fadeIn}`);
    if (fadeOut > 0) afList.push(`afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(2)}:d=${fadeOut}`);

    const args = [];
    if (trimStart > 0) args.push('-ss', String(trimStart));
    args.push('-i', 'input.mp4');
    if (currentBgmFile) args.push('-stream_loop', '-1', '-i', 'bgm.mp3');
    if (trimEnd > trimStart && trimEnd < video.duration) args.push('-t', String(duration.toFixed(2)));
    if (vfList.length > 0) args.push('-vf', vfList.join(','));

    if (currentBgmFile) {
      const bgmVol = parseFloat(document.getElementById('bgmVolume').value);
      args.push('-filter_complex', `[0:a]volume=${vol.toFixed(2)}[a0];[1:a]volume=${bgmVol.toFixed(2)}[a1];[a0][a1]amix=inputs=2:duration=first[aout]`, '-map', '0:v', '-map', '[aout]');
    } else if (afList.length > 0) {
      args.push('-af', afList.join(','));
    }

    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest', 'output.mp4');

    statusEl.textContent = 'Memulai proses render MP4...';
    await ffmpeg.exec(args);

    const data = await ffmpeg.readFile('output.mp4');
    const url = URL.createObjectURL(new Blob([data.buffer], { type: 'video/mp4' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${localStorage.getItem('nrcut_name') || 'NRcut'}-pro-export.mp4`;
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
  if (document.getElementById('adminLoginPass').value === getAdminPass()) {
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
  if (uploadedLogoData) { localStorage.setItem('nrcut_logo', uploadedLogoData); uploadedLogoData = null; }
  else if (urlLogo) { localStorage.setItem('nrcut_logo', urlLogo); }
  if (newPass) { localStorage.setItem('nrcut_admin_pass', newPass); document.getElementById('adminNewPass').value = ''; }

  loadBranding();
  adminModal.classList.add('hidden');
  alert('Pengaturan Admin berhasil disimpan!');
});
