
const PLANK_WIDTH = 520;
const PLANK_HALF  = PLANK_WIDTH / 2;
const PLANK_H     = 28;
const STAND_H     = 80;
const MAX_ANGLE   = 30;
const STATE_KEY   = 'seesaw_state_v3';

const WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SIZES   = [30, 33, 36, 39, 42, 45, 48, 51, 54, 57]; // 1kg→30px … 10kg→57px
const COLORS  = [
  '#ef4444', '#3b82f6', '#22c55e', '#f59e0b',
  '#a855f7', '#ec4899', '#14b8a6', '#f97316',
  '#06b6d4', '#84cc16',
];


let currentAngle  = 0;
let angleAnimId   = null;
let nextWeightVal = null;
let leftWeight    = 0;
let rightWeight   = 0;
let leftTorque    = 0;
let rightTorque   = 0;
let placedWeights = [];
let colorCounter  = 0;


const stand         = document.getElementById('stand');
const flyLayer      = document.getElementById('fly-layer');
const scene         = document.getElementById('scene');
const leftWeightEl  = document.getElementById('left-weight');
const rightWeightEl = document.getElementById('right-weight');
const leftTorqueEl  = document.getElementById('left-torque');
const rightTorqueEl = document.getElementById('right-torque');
const angleEl       = document.getElementById('angle-display');
const nextWeightEl  = document.getElementById('next-weight-val');
const resetBtn      = document.getElementById('reset-btn');


function createScale() {
  const container = document.getElementById('plank-scale');
  const center    = PLANK_HALF;
  const step      = 40;

  for (let i = -240; i <= 240; i += step) {
    if (i === 0) continue;

    const tick = document.createElement('div');
    tick.className = 'scale-tick';
    tick.style.left = `${center + i}px`;
    container.appendChild(tick);

    // Label every 80px
    if (i % 80 === 0) {
      const label = document.createElement('div');
      label.className = 'scale-label';
      label.textContent = Math.abs(i);
      label.style.left = `${center + i}px`;
      container.appendChild(label);
    }
  }
}


function init() {
  createScale();
  loadState();

  if (nextWeightVal === null) pickNextWeight();

  document.getElementById('plank-scale').addEventListener('click', onStandClick);
  resetBtn.addEventListener('click', onReset);
}


function pickNextWeight() {
  nextWeightVal = WEIGHTS[Math.floor(Math.random() * WEIGHTS.length)];
  nextWeightEl.textContent = nextWeightVal;
}


function onStandClick(e) {
  const data = getLocalClick(e);

  spawnFlyingBall(data, () => {
    addBallToPlank(data);
    updatePhysics(data);
    placedWeights.push({ weight: data.weight, signedDist: data.localX, colorIdx: data.colorIdx });
    saveState();
    animateAngle();
    pickNextWeight();
    saveState();
  });
}



function getLocalClick(e) {
  const rect = stand.getBoundingClientRect();
  const cx   = rect.left + rect.width  / 2;
  const cy   = rect.top  + rect.height / 2;
  const dx   = e.clientX - cx;
  const dy   = e.clientY - cy;

  const rad    = (currentAngle * Math.PI) / 180;
  const localX = dx * Math.cos(rad) + dy * Math.sin(rad);

  const w        = nextWeightVal;
  const colorIdx = colorCounter % COLORS.length;
  colorCounter++;

  return {
    weight: w,
    localX,
    cssLeft:  PLANK_HALF + localX,
    size:     SIZES[w - 1],
    color:    COLORS[colorIdx],
    colorIdx,
  };
}


function spawnFlyingBall(data, onLand) {
  const sceneRect = scene.getBoundingClientRect();
  const standRect = stand.getBoundingClientRect();

  const rad  = (currentAngle * Math.PI) / 180;
  const relX = data.cssLeft - PLANK_HALF;
  const relY = STAND_H / 2 - PLANK_H / 2;

  const pageX = (standRect.left + standRect.right) / 2
                + relX * Math.cos(rad) - relY * Math.sin(rad);
  const pageY = (standRect.top  + standRect.bottom) / 2
                + relX * Math.sin(rad) + relY * Math.cos(rad);

  const landX  = pageX - sceneRect.left;
  const landY  = pageY - sceneRect.top - PLANK_H / 2 - data.size;
  const startY = -data.size - 10;

  const ball = document.createElement('div');
  ball.className = 'fly-ball';
  ball.style.cssText = `
    width:  ${data.size}px;
    height: ${data.size}px;
    left:   ${landX}px;
    top:    ${startY}px;
    background: ${data.color};
    transform: translateX(-50%);
  `;
  ball.textContent = data.weight + 'kg';
  flyLayer.appendChild(ball);

  const distance  = landY - startY;
  const duration  = 320 + data.weight * 15;
  const startTime = performance.now();

  function fall(now) {
    const t         = Math.min(1, (now - startTime) / duration);
    const eased     = t * t; // ease-in
    ball.style.top  = (startY + distance * eased) + 'px';

    if (t < 1) {
      requestAnimationFrame(fall);
    } else {
      ball.remove();
      onLand();
    }
  }
  requestAnimationFrame(fall);
}


function addBallToPlank(data) {
  const el    = document.createElement('div');
  el.className = 'weight-object';

  const topPx = STAND_H - PLANK_H - data.size;

  el.style.cssText = `
    width:  ${data.size}px;
    height: ${data.size}px;
    left:   ${data.cssLeft}px;
    top:    ${topPx}px;
    transform: translateX(-50%);
    background: ${data.color};
  `;
  el.textContent = data.weight + 'kg';
  stand.appendChild(el);
}


function updatePhysics(data) {
  const torque = data.weight * Math.abs(data.localX);

  if (data.localX < 0) {
    leftWeight += data.weight;
    leftTorque += torque;
    leftWeightEl.textContent = leftWeight + ' kg';
    leftTorqueEl.textContent = Math.round(leftTorque);
  } else {
    rightWeight += data.weight;
    rightTorque += torque;
    rightWeightEl.textContent = rightWeight + ' kg';
    rightTorqueEl.textContent = Math.round(rightTorque);
  }
}


function animateAngle() {
  const targetAngle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, (rightTorque - leftTorque) / 10));
  const startAngle  = currentAngle;
  const duration    = 600;
  const startTime   = performance.now();

  if (angleAnimId) cancelAnimationFrame(angleAnimId);

  function step(now) {
    const t      = Math.min(1, (now - startTime) / duration);
    const eased  = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; // ease-in-out quad

    currentAngle = startAngle + (targetAngle - startAngle) * eased;
    stand.style.transform = `translateX(-50%) rotate(${currentAngle}deg)`;

    const sign = currentAngle > 0 ? '+' : '';
    angleEl.textContent = sign + currentAngle.toFixed(1) + '°';
    angleEl.className = '';
    if (Math.abs(currentAngle) >= 15) angleEl.classList.add('danger');
    else if (Math.abs(currentAngle) >= 5) angleEl.classList.add('warn');

    if (t < 1) angleAnimId = requestAnimationFrame(step);
  }
  angleAnimId = requestAnimationFrame(step);
}

// ─── Reset ────────────────────────────────────────────────────────────────────
function onReset() {
  stand.querySelectorAll('.weight-object').forEach(el => el.remove());
  flyLayer.innerHTML = '';

  leftWeight = rightWeight = 0;
  leftTorque = rightTorque = 0;
  colorCounter  = 0;
  placedWeights = [];

  leftWeightEl.textContent  = '0 kg';
  rightWeightEl.textContent = '0 kg';
  leftTorqueEl.textContent  = '0';
  rightTorqueEl.textContent = '0';

  if (angleAnimId) cancelAnimationFrame(angleAnimId);
  currentAngle = 0;
  stand.style.transform = 'translateX(-50%) rotate(0deg)';
  angleEl.textContent = '0.0°';
  angleEl.className = '';

  localStorage.removeItem(STATE_KEY);
  pickNextWeight();
}


function saveState() {
  const payload = { leftWeight, rightWeight, leftTorque, rightTorque, nextWeightVal, placedWeights, colorCounter };
  try { localStorage.setItem(STATE_KEY, JSON.stringify(payload)); } catch { /* quota exceeded */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (!s || typeof s !== 'object') return;

    leftWeight    = s.leftWeight  || 0;
    rightWeight   = s.rightWeight || 0;
    leftTorque    = s.leftTorque  || 0;
    rightTorque   = s.rightTorque || 0;
    nextWeightVal = s.nextWeightVal ?? null;
    placedWeights = Array.isArray(s.placedWeights) ? s.placedWeights : [];
    colorCounter  = s.colorCounter || 0;


    currentAngle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, (rightTorque - leftTorque) / 10));

    leftWeightEl.textContent  = leftWeight  + ' kg';
    rightWeightEl.textContent = rightWeight + ' kg';
    leftTorqueEl.textContent  = Math.round(leftTorque);
    rightTorqueEl.textContent = Math.round(rightTorque);

    const sign = currentAngle > 0 ? '+' : '';
    angleEl.textContent = sign + currentAngle.toFixed(1) + '°';
    if (Math.abs(currentAngle) >= 15) angleEl.classList.add('danger');
    else if (Math.abs(currentAngle) >= 5) angleEl.classList.add('warn');

    stand.style.transform = `translateX(-50%) rotate(${currentAngle}deg)`;

    if (nextWeightVal !== null) nextWeightEl.textContent = nextWeightVal;

    placedWeights.forEach(item => {
      addBallToPlank({
        weight:  item.weight,
        localX:  item.signedDist,
        cssLeft: PLANK_HALF + item.signedDist,
        size:    SIZES[item.weight - 1],
        color:   COLORS[item.colorIdx % COLORS.length],
      });
    });
  } catch { }
}


init();
