const PLANK_WIDTH = 520;
const PLANK_HALF  = PLANK_WIDTH / 2;
const MAX_ANGLE   = 30;

let currentAngle = 0;
let leftTorque   = 0;
let rightTorque  = 0;

const stand = document.getElementById('stand');

function calcTargetAngle() {
  return Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, (rightTorque - leftTorque) / 10));
}

function applyAngle(angle) {
  currentAngle = angle;
  stand.style.transform = `translateX(-50%) rotate(${angle}deg)`;
}

// Test: sola 5kg, 100px uzakta koy → sola yatmalı
leftTorque  = 5 * 100;
rightTorque = 0;
applyAngle(calcTargetAngle());