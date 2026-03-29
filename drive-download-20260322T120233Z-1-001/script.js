// --- ระบบจัดการเสียงเพลง ---
const bgMusic = document.getElementById('bgMusic');
const musicToggle = document.getElementById('musicToggle');

musicToggle.onclick = () => {
    if (bgMusic.paused) {
        bgMusic.play().catch(e => console.log("Autoplay blocked"));
        musicToggle.innerText = '🔊';
    } else {
        bgMusic.pause();
        musicToggle.innerText = '🔇';
    }
};

// --- ข้อมูลเดิมของโปรเจกต์ ---
const moodData = {
    'สุข': { color: '#f7d048' },
    'กังวล': { color: '#72db83' },
    'เศร้า': { color: '#55acfd' },
    'โกรธ': { color: '#ef4c4c' },
};

const flowerField = document.querySelector('.flower-field');
const canvas = document.getElementById('paintCanvas');
const ctx = canvas.getContext('2d');
const STORAGE_KEY = 'my_mood_garden_v5';

let painting = false;
let isEraser = false;
let selectedMood = null;
let currentEntry = null;

const occupiedSlots = new Set();
const gridColumns = 10;
const gridRows = 3;
const lastCloudDelayInLane = { 0: 0, 1: 0, 2: 0, 3: 0 }; 

const themeToggle = document.getElementById('themeToggle');
const body = document.body;

if (localStorage.getItem('mood_theme') === 'night') enableNightMode();

themeToggle.onclick = () => {
    if (body.classList.contains('night-mode')) disableNightMode();
    else enableNightMode();
};

function enableNightMode() { body.classList.add('night-mode'); themeToggle.innerText = '🌙'; localStorage.setItem('mood_theme', 'night'); }
function disableNightMode() { body.classList.remove('night-mode'); themeToggle.innerText = '☀️'; localStorage.setItem('mood_theme', 'day'); }

function initSun() {
    const sunContainer = document.getElementById('moodSunContainer');
    if (!sunContainer) return;
    const sparkleCount = 6;
    for (let i = 0; i < sparkleCount; i++) {
        const sparkle = document.createElement('div');
        sparkle.className = 'sparkle';
        const angle = (i / (sparkleCount - 1)) * Math.PI; 
        const radius = 175; 
        const x = 140 + Math.cos(angle + Math.PI) * radius;
        const y = 140 + Math.sin(angle + Math.PI) * radius;
        sparkle.style.left = `${x}px`;
        sparkle.style.top = `${y}px`;
        sparkle.style.animationDelay = `${Math.random() * 4}s`;
        sunContainer.appendChild(sparkle);
    }
}
initSun();

function initCanvas() { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }

function handleStartTransition() {
    const overlay = document.getElementById('transitionOverlay');
    const textGroup = ["กำลังเตรียมดิน...", "หายใจเข้าลึกๆ นะ...", "วันนี้เก่งมากแล้วนะ...", "กำลังเตรียมสีสัน..."];
    document.getElementById('transitionText').innerText = textGroup[Math.floor(Math.random() * textGroup.length)];
    overlay.classList.add('active');
    setTimeout(() => {
        showScreen('journalScreen');
        overlay.style.animation = 'fadeOut 0.4s ease forwards';
        setTimeout(() => { overlay.classList.remove('active'); overlay.style.animation = ''; }, 400);
    }, 1200);
}

// --- แก้ไข: ปรับระดับเมฆให้ต่ำกว่าข้อความ ---
function addDrawingToSky(entry) {
    const skyContainer = document.getElementById('skyDrawingContainer');
    if (!skyContainer) return;
    const cloudFrame = document.createElement('div');
    cloudFrame.className = 'sky-cloud-frame';
    const moodColor = moodData[entry.mood] ? moodData[entry.mood].color : '#ffffff';
    cloudFrame.style.borderBottom = `5px solid ${moodColor}`;
    
    // ปรับ Lanes ให้ต่ำลงมา (จากเดิม 30-50 เป็น 55-70)
    const lanes = [55, 60, 65, 70]; 
    const currentCount = skyContainer.childElementCount;
    const laneIndex = currentCount % lanes.length;
    const selectedLane = lanes[laneIndex];
    
    let randomDelay;
    if (currentCount < lanes.length) {
        randomDelay = (Math.random() * -60); 
    } else {
        randomDelay = lastCloudDelayInLane[laneIndex] + 25 + (Math.random() * 10);
    }
    lastCloudDelayInLane[laneIndex] = randomDelay;
    
    cloudFrame.style.top = `${selectedLane}%`;
    cloudFrame.style.animationDelay = `${randomDelay}s`;
    cloudFrame.innerHTML = `<img src="${entry.canvasImg}" class="sky-drawing-img">`;
    cloudFrame.onclick = (e) => { e.stopPropagation(); openViewModal(entry); };
    skyContainer.appendChild(cloudFrame);
}

function addFlowerToField(entry) {
    const availableSlots = [];
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridColumns; c++) {
            if (!occupiedSlots.has(`${r}-${c}`)) availableSlots.push({r, c});
        }
    }
    if (availableSlots.length === 0) {
        occupiedSlots.clear();
        for (let r = 0; r < gridRows; r++) {
            for (let c = 0; c < gridColumns; c++) availableSlots.push({r, c});
        }
    }
    const slot = availableSlots[Math.floor(Math.random() * availableSlots.length)];
    occupiedSlots.add(`${slot.r}-${slot.c}`);
    const container = document.createElement('div');
    container.innerHTML = `<svg width="45" height="45" viewBox="0 0 100 100" class="flower-with-leaves-svg">
        <path d="M 50 50 Q 10 60 10 90 Q 40 95 50 50" fill="#4a8f4e" />
        <path d="M 50 50 Q 90 60 90 90 Q 60 95 50 50" fill="#3e7a42" />
        <circle cx="50" cy="50" r="12" fill="#fff" />
        <circle cx="50" cy="25" r="20" fill="${moodData[entry.mood].color}" />
        <circle cx="75" cy="50" r="20" fill="${moodData[entry.mood].color}" />
        <circle cx="50" cy="75" r="20" fill="${moodData[entry.mood].color}" />
        <circle cx="25" cy="50" r="20" fill="${moodData[entry.mood].color}" />
    </svg>`;
    const flower = container.firstElementChild; 
    const xBase = (slot.c * (100 / gridColumns));
    const x = xBase + (100 / gridColumns / 2) + ((Math.random() * 4) - 2);
    const y = 72 + (slot.r * 6) + (15 * (4 * Math.pow((x/100) - 0.5, 2)));
    flower.style.left = `${x}%`;
    flower.style.top = `${y}%`;
    const randomScale = 0.8 + Math.random() * 0.4;
    flower.style.transform = `translate(-50%, -50%) scale(${randomScale})`;
    flower.onclick = (e) => { e.stopPropagation(); openViewModal(entry); };
    flowerField.appendChild(flower);
}

function resizeCanvas() {
    const wrapper = document.querySelector('.canvas-wrapper');
    if (wrapper && wrapper.clientWidth > 0) {
        canvas.width = wrapper.clientWidth;
        canvas.height = wrapper.clientHeight;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        initCanvas();
    }
}

function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
}
function startDrawing(e) { painting = true; const pos = getPointerPos(e); ctx.beginPath(); ctx.moveTo(pos.x, pos.y); }
function draw(e) {
    if (!painting) return;
    if (e.touches) e.preventDefault();
    const pos = getPointerPos(e);
    ctx.lineWidth = document.getElementById('lineWidthPicker').value;
    ctx.strokeStyle = isEraser ? '#FFFFFF' : document.getElementById('colorPicker').value;
    ctx.lineTo(pos.x, pos.y); ctx.stroke();
}

canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
window.addEventListener('mouseup', () => painting = false);
canvas.addEventListener('touchstart', startDrawing, { passive: false });
canvas.addEventListener('touchmove', draw, { passive: false });
canvas.addEventListener('touchend', () => painting = false);

document.getElementById('btnPen').onclick = () => { isEraser = false; updateTools(); };
document.getElementById('btnEraser').onclick = () => { isEraser = true; updateTools(); };
document.getElementById('btnClearCanvas').onclick = () => initCanvas();

function updateTools() {
    document.getElementById('btnPen').classList.toggle('active', !isEraser);
    document.getElementById('btnEraser').classList.toggle('active', isEraser);
}

document.querySelectorAll('.mood-option').forEach(opt => {
    opt.onclick = () => {
        document.querySelectorAll('.mood-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active'); selectedMood = opt.dataset.mood;
    };
});

document.getElementById('saveBtn').onclick = () => {
    if (!selectedMood) return alert("เลือกความรู้สึกก่อนนะ");
    const entry = {
        mood: selectedMood,
        diary: document.getElementById('diaryText').value,
        canvasImg: canvas.toDataURL("image/png"),
        date: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })
    };
    let entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    entries.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    addFlowerToField(entry); 
    addDrawingToSky(entry); 
    showScreen('homeScreen');
    initCanvas();
    document.getElementById('diaryText').value = '';
    selectedMood = null;
    document.querySelectorAll('.mood-option').forEach(o => o.classList.remove('active'));
};

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if(id === 'journalScreen') setTimeout(resizeCanvas, 100);
}

document.getElementById('backBtn').onclick = () => showScreen('homeScreen');
document.getElementById('startJournalBtn').onclick = handleStartTransition;

document.getElementById('clearGardenBtn').onclick = () => {
    if(confirm("ล้างสวนดอกไม้?")) { 
        localStorage.removeItem(STORAGE_KEY); 
        flowerField.innerHTML = ''; 
        document.getElementById('skyDrawingContainer').innerHTML = ''; 
        occupiedSlots.clear();
        for (let key in lastCloudDelayInLane) lastCloudDelayInLane[key] = 0;
    }
};

function openViewModal(entry) {
    currentEntry = entry;
    document.getElementById('modalDate').innerText = entry.date;
    document.getElementById('modalCanvasImg').src = entry.canvasImg;
    document.getElementById('modalMoodText').innerText = entry.mood;
    document.getElementById('modalDiaryText').innerText = entry.diary || "(ไม่มีข้อความ)";
    document.getElementById('viewEntryModal').classList.add('active');
}

document.querySelector('.close-modal').onclick = () => document.getElementById('viewEntryModal').classList.remove('active');

document.getElementById('downloadCardBtn').onclick = () => {
    if (!currentEntry) return;
    const cardCanvas = document.createElement('canvas');
    const cctx = cardCanvas.getContext('2d');
    cardCanvas.width = 600; cardCanvas.height = 800;
    cctx.fillStyle = "#ffffff"; cctx.fillRect(0, 0, 600, 800);
    cctx.strokeStyle = moodData[currentEntry.mood].color;
    cctx.lineWidth = 20; cctx.strokeRect(10, 10, 580, 780);
    const img = new Image();
    img.onload = () => {
        cctx.drawImage(img, 50, 50, 500, 400);
        cctx.fillStyle = "#333"; cctx.font = "bold 40px Mitr"; cctx.textAlign = "center";
        cctx.fillText(`ความรู้สึก: ${currentEntry.mood}`, 300, 520);
        cctx.font = "24px Mali"; cctx.fillText(currentEntry.diary, 300, 580);
        const link = document.createElement('a');
        link.download = `MoodGarden.png`;
        link.href = cardCanvas.toDataURL(); link.click();
    };
    img.src = currentEntry.canvasImg;
};

window.addEventListener('resize', resizeCanvas);
const savedEntries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
savedEntries.forEach(entry => { addFlowerToField(entry); addDrawingToSky(entry); });