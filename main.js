const PLANK_WIDTH = 520;
const PLANK_HALF  = PLANK_WIDTH / 2;
const PLANK_H     = 28;
const STAND_H     = 80;
const MAX_ANGLE   = 30;

const WEIGHTS = [1,2,3,4,5,6,7,8,9,10];
const SIZES   = [30,33,36,39,42,45,48,51,54,57];
const COLORS  = [
  '#ef4444','#3b82f6','#22c55e','#f59e0b',
  '#a855f7','#ec4899','#14b8a6','#f97316','#06b6d4','#84cc16'
];

let angleAnimId = null;
let leftWeight  = 0;
let rightWeight = 0;
let currentAngle  = 0;
let leftTorque    = 0;
let rightTorque   = 0;
let nextWeightVal = null;
let colorCounter  = 0;

const leftWeightEl  = document.getElementById('left-weight');
const rightWeightEl = document.getElementById('right-weight');
const leftTorqueEl  = document.getElementById('left-torque');
const rightTorqueEl = document.getElementById('right-torque');
const angleEl       = document.getElementById('angle-display');
const nextWeightEl  = document.getElementById('next-weight-val');

const stand = document.getElementById('stand');

function pickNextWeight() {
  nextWeightVal = WEIGHTS[Math.floor(Math.random() * WEIGHTS.length)];
  nextWeightEl.textContent = nextWeightVal;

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
  return { weight: w, localX, cssLeft: PLANK_HALF + localX,
           size: SIZES[w-1], color: COLORS[colorIdx], colorIdx };
}

function addBallToPlank(data) {
  const el = document.createElement('div');
  el.className = 'weight-object';
  el.style.cssText = `
    width:${data.size}px; height:${data.size}px;
    left:${data.cssLeft}px; top:${STAND_H - PLANK_H - data.size}px;
    transform:translateX(-50%); background:${data.color};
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
    const eased  = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;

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
const clickZone = document.createElement('div');
clickZone.style.cssText = `
  position:absolute; bottom:0; left:0;
  width:100%; height:28px;
  cursor:pointer; z-index:9; pointer-events:all;
`;
stand.appendChild(clickZone);

clickZone.addEventListener('click', (e) => {
  const data = getLocalClick(e);
  addBallToPlank(data);
  updatePhysics(data);
  animateAngle();
  pickNextWeight();
});

pickNextWeight();