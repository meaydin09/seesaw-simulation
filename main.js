const PLANK_WIDTH = 520;
const PLANK_HALF  = PLANK_WIDTH / 2;
const PLANK_H     = 28;
const STAND_H     = 80;
const MAX_ANGLE   = 30;

let currentAngle = 0;
let leftTorque   = 0;
let rightTorque  = 0;

const stand = document.getElementById('stand');

function calcTargetAngle() {
  return Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, (rightTorque - leftTorque) / 10));
}

function getLocalClick(e) {
  const rect = stand.getBoundingClientRect();
  const cx   = rect.left + rect.width  / 2;
  const cy   = rect.top  + rect.height / 2;
  const dx   = e.clientX - cx;
  const dy   = e.clientY - cy;

  const rad    = (currentAngle * Math.PI) / 180;
  const localX = dx * Math.cos(rad) + dy * Math.sin(rad);

  return { localX, cssLeft: PLANK_HALF + localX };
}

// Geçici tıklama testi
const clickZone = document.createElement('div');
clickZone.style.cssText = `
  position:absolute; bottom:0; left:0;
  width:100%; height:28px;
  cursor:pointer; z-index:9; pointer-events:all;
`;
stand.appendChild(clickZone);

clickZone.addEventListener('click', (e) => {
  const data = getLocalClick(e);
  console.log('localX:', data.localX.toFixed(1));
});