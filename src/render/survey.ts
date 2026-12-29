import type { Survey } from '../story/director';

export function floorPlan() {
  const paper = document.createElement('canvas');
  paper.width = 920;
  paper.height = 635;
  drawSurvey(paper.getContext('2d')!, 'lift');
  return paper;
}

export function drawSurvey(g: CanvasRenderingContext2D, choice: Survey) {
  const ink = '#1b4a77', red = '#b13825', paper = '#f9e7ba';
  g.fillStyle = paper; g.fillRect(0, 0, 920, 635);
  g.strokeStyle = '#dfd4b3'; g.lineWidth = 2;
  for (let i = 0; i < 920; i += 31) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 635); g.moveTo(0, i); g.lineTo(920, i); g.stroke();
  }
  g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(16, 16, 888, 602);
  g.fillStyle = ink; g.font = 'bold 55px Georgia, serif'; g.fillText('6 PLOVER STREET', 53, 88);
  g.font = 'bold 32px Overpass, sans-serif'; g.fillText('LOT 6A', 726, 82);
  g.fillRect(16, 111, 888, 5);
  if (choice === 'write') {
    g.save();
    g.translate(65, 305); g.rotate(-0.08);
    g.font = 'bold italic 85px Georgia, serif'; g.fillText('SHE’S', 0, 0);
    g.fillText('WITH US', 74, 108);
    g.restore();
  } else {
    g.lineWidth = 10;
    g.strokeRect(72, 158, 774, 306); g.strokeRect(72, 158, 235, 168);
    g.strokeRect(470, 158, 198, 185);
    for (let x = 489; x < 629; x += 17) g.fillRect(x, 158, 3, 186);
    g.fillStyle = paper; g.fillRect(225, 319, 68, 14); g.fillRect(607, 336, 53, 14);
    g.strokeStyle = red; g.lineWidth = 6;
    g.beginPath(); g.moveTo(299, 156); g.lineTo(853, 153); g.lineTo(848, 463); g.lineTo(476, 470); g.stroke();
    g.fillStyle = ink; g.font = 'bold 37px Overpass, sans-serif'; g.fillText('KITCHEN', 106, 252);
    if (choice === 'lift') {
      g.beginPath(); g.ellipse(632, 347, 77, 53, -0.29, 0, Math.PI * 2.12); g.stroke();
    }
  }
  g.fillStyle = red; g.fillRect(18, 503, 883, 113);
  g.fillStyle = '#ffedc7'; g.textAlign = 'center'; g.font = 'bold 46px Overpass, sans-serif';
  g.fillText('COMPULSORY PURCHASE', 460, 554);
  g.font = 'bold 36px Overpass, sans-serif'; g.fillText('Property required for construction of First Station', 460, 598, 849);
}
