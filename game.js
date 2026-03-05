const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const coinBoard = document.getElementById("game-coins");
const speedMeter = document.getElementById("speed-meter");
const walletDisplay = document.getElementById("wallet");
const menu = document.getElementById("menu-overlay");

canvas.width = window.innerWidth > 450 ? 450 : window.innerWidth;
canvas.height = window.innerHeight;

let score = 0, coinsCol = 0, frames = 0, speed = 8, gameActive = false;
let totalCoins = parseInt(localStorage.getItem("totalCoins")) || 0;
let unlockedCars = JSON.parse(localStorage.getItem("unlockedCars")) || [true, false, false, false];
let selectedColor = "#1a73e8", entities = [];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let bgOsc = null;

function playSFX(f, t, d, v) {
    if(!document.getElementById("sfxToggle").checked) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = t;
    osc.frequency.setValueAtTime(f, audioCtx.currentTime);
    g.gain.setValueAtTime(v, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + d);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + d);
}

function startEngineMusic() {
    if(!document.getElementById("musicToggle").checked) return;
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    bgOsc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    
    lfo.frequency.value = 2;
    lfoGain.gain.value = 10;
    lfo.connect(lfoGain);
    lfoGain.connect(bgOsc.frequency);
    
    bgOsc.type = 'sawtooth';
    bgOsc.frequency.value = 60;
    g.gain.value = 0.05;
    
    bgOsc.connect(g); g.connect(audioCtx.destination);
    lfo.start(); bgOsc.start();
}

function drawRealisticCar(x, y, w, h, color, isPlayer) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    
    let grd = ctx.createLinearGradient(x, y, x + w, y);
    grd.addColorStop(0, color);
    grd.addColorStop(0.5, "#fff");
    grd.addColorStop(1, color);
    
    ctx.fillStyle = "#111";
    ctx.fillRect(x - 2, y + 15, 8, 20); ctx.fillRect(x + w - 6, y + 15, 8, 20);
    ctx.fillRect(x - 2, y + h - 35, 8, 20); ctx.fillRect(x + w - 6, y + h - 35, 8, 20);

    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 15);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(x + 8, y + 20, w - 16, 25);
    ctx.fillRect(x + 8, y + h - 30, w - 16, 10);

    ctx.fillStyle = isPlayer ? "#fff" : "#ff0000";
    ctx.fillRect(x + 5, y + 5, 12, 5); ctx.fillRect(x + w - 17, y + 5, 12, 5);
    
    ctx.shadowBlur = 0;
}

const p = { x: canvas.width/2 - 25, y: canvas.height - 200, w: 55, h: 100 };

document.getElementById("startBtn").onclick = () => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    menu.style.display = "none";
    document.getElementById("ui-layer").style.display = "block";
    gameActive = true; entities = []; score = 0; coinsCol = 0;
    startEngineMusic(); loop();
};

function move(d) {
    if(d === 'L' && p.x > 40) p.x -= 60;
    if(d === 'R' && p.x < canvas.width - p.w - 40) p.x += 60;
    playSFX(100, 'sine', 0.1, 0.05);
}

window.onkeydown = e => { if(e.key==="ArrowLeft") move('L'); if(e.key==="ArrowRight") move('R'); };
document.getElementById("leftBtn").ontouchstart = (e) => { e.preventDefault(); move('L'); };
document.getElementById("rightBtn").ontouchstart = (e) => { e.preventDefault(); move('R'); };

function update() {
    frames++;
    speedMeter.innerText = Math.floor(speed * 20 + (frames/10));
    if (frames % 45 === 0) entities.push({ type: 'e', x: Math.random()*(canvas.width-100)+20, y: -120, w: 55, h: 100, color: "#990000" });
    if (frames % 120 === 0) entities.push({ type: 'c', x: Math.random()*(canvas.width-60)+30, y: -50, w: 30, h: 30 });
    
    entities.forEach((e, i) => {
        e.y += speed;
        if (p.x < e.x+e.w && p.x+p.w > e.x && p.y < e.y+e.h && p.y+p.h > e.y) {
            if(e.type === 'e') {
                gameActive = false; totalCoins += coinsCol;
                localStorage.setItem("totalCoins", totalCoins);
                if(bgOsc) bgOsc.stop(); playSFX(50, 'sawtooth', 1, 0.4);
                location.reload();
            } else {
                coinsCol++; coinBoard.innerText = coinsCol;
                playSFX(1200, 'sine', 0.1, 0.1); entities.splice(i, 1);
            }
        }
        if (e.y > canvas.height) entities.splice(i, 1);
    });
}

function draw() {
    let roadGrd = ctx.createLinearGradient(0, 0, canvas.width, 0);
    roadGrd.addColorStop(0, "#111");
    roadGrd.addColorStop(0.5, "#222");
    roadGrd.addColorStop(1, "#111");
    ctx.fillStyle = roadGrd; ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = "#ffd700";
    for (let i = -100; i < canvas.height; i += 100) {
        ctx.fillRect(canvas.width / 2 - 3, i + (frames * speed % 100), 6, 50);
    }
    
    drawRealisticCar(p.x, p.y, p.w, p.h, selectedColor, true);
    entities.forEach(e => {
        if(e.type === 'e') drawRealisticCar(e.x, e.y, e.w, e.h, e.color, false);
        else {
            ctx.fillStyle = "#ffd700"; ctx.shadowBlur = 10; ctx.shadowColor = "#ffd700";
            ctx.beginPath(); ctx.arc(e.x+15, e.y+15, 12, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        }
    });
}

function loop() { if (gameActive) { update(); draw(); requestAnimationFrame(loop); } }
function selectCar(c, i) { if(!unlockedCars[i]) return; selectedColor = c; updateUI(); }
function buyCar(c, i, pr) {
    if(unlockedCars[i]) { selectCar(c, i); return; }
    if(totalCoins >= pr) {
        totalCoins -= pr; unlockedCars[i] = true;
        localStorage.setItem("totalCoins", totalCoins);
        localStorage.setItem("unlockedCars", JSON.stringify(unlockedCars));
        updateUI(); selectCar(c, i);
    }
}
function updateUI() {
    walletDisplay.innerText = "💰 " + totalCoins;
    unlockedCars.forEach((u, i) => { const b = document.getElementById(`car${i}`); if(u && b) b.innerText = ""; });
}
updateUI();