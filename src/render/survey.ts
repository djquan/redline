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
    g.strokeRect(72, 158, 774, 306);
    g.strokeRect(72, 158, 245, 168);
    g.fillStyle = paper; g.fillRect(225, 319, 68, 14);
    g.fillStyle = ink; g.font = 'bold 41px Overpass, sans-serif'; g.fillText('KITCHEN', 104, 271);
    // Two rings on the stove and a sink against the back wall.
    g.lineWidth = 4;
    g.strokeRect(83, 164, 78, 44);
    for (const x of [103, 140]) {
      g.beginPath(); g.arc(x, 186, 11, 0, Math.PI * 2); g.stroke();
    }
    g.strokeRect(190, 164, 89, 40);
    g.strokeRect(200, 171, 49, 25);
    if (choice === 'lift') {
      g.lineWidth = 9;
      g.strokeRect(510, 158, 240, 185);
      for (let x = 533; x < 696; x += 23) g.fillRect(x, 158, 4, 186);
      g.fillStyle = paper; g.fillRect(659, 336, 78, 14);
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(659, 343); g.lineTo(659, 420); g.arc(659, 343, 77, Math.PI / 2, 0, true); g.stroke();
      // This is the wall the player can brace when the street starts to move.
      g.strokeStyle = red; g.lineWidth = 14; g.lineCap = 'round';
      g.beginPath(); g.moveTo(319, 151); g.lineTo(315, 333); g.stroke();
      g.lineWidth = 7;
      for (const y of [192, 235, 278]) {
        g.beginPath(); g.moveTo(293, y + 18); g.lineTo(341, y - 14); g.stroke();
      }
      g.beginPath(); g.ellipse(693, 373, 95, 57, -0.24, 0, Math.PI * 2.13); g.stroke();
    }
  }
  g.fillStyle = red; g.fillRect(18, 503, 883, 113);
  g.fillStyle = '#ffedc7'; g.textAlign = 'center'; g.font = 'bold 47px Overpass, sans-serif';
  g.fillText('COMPULSORY PURCHASE', 460, 554);
  g.font = 'bold 42px Georgia, serif'; g.fillText('Site of First Station', 460, 601);
}
