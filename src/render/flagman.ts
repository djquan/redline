/** Two exposures of the same print. The hook takes the man and leaves the train behind. */
export function flagmanPrint(empty: boolean) {
  const paper = document.createElement('canvas');
  paper.width = 960; paper.height = 670;
  const g = paper.getContext('2d')!;
  g.fillStyle = '#ffefcf'; g.fillRect(0, 0, 960, 670);
  g.save(); g.beginPath(); g.rect(25, 25, 910, 548); g.clip();
  const wash = g.createLinearGradient(0, 0, 0, 550);
  wash.addColorStop(0, '#274463'); wash.addColorStop(0.54, '#c7e1dc'); wash.addColorStop(1, '#527394');
  g.fillStyle = wash; g.fillRect(0, 0, 960, 600);
  const ink = '#172d46', light = '#fff8d5';
  const fill = (d: string, color = ink) => { g.fillStyle = color; g.fill(new Path2D(d)); };
  const disc = (x: number, y: number, radius: number, color: string) => {
    g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fillStyle = color; g.fill();
  };
  fill('M0 188L166 85L312 189L496 144L655 251L870 103L960 137V470H0Z', '#6789a0');
  for (let i = 0; i < 36; i++) {
    const x = i * 28, y = 212 + (i * 47) % 107;
    fill(`M${x} ${y} l-60 168 h120Z`, '#34566f');
  }
  fill('M0 400L960 370V600H0Z', '#28405a');
  for (let i = 1; i < 9; i++) {
    const r = i * i * 3;
    g.fillStyle = '#16293d'; g.fillRect(560 - r * 2.5, 395 + r, 203 + r * 3, i * 2);
  }
  fill('M608 380L628 380L301 597H210Z M720 380L733 380L810 597H762Z', '#96c4d5');
  fill('M560 391V162Q560 101 615 93H725Q773 93 788 123L960 223V363L781 393Z');
  fill('M574 158H647V252H574Z M689 158H765V252H689Z M801 162L960 246V280L801 242Z', '#7897aa');
  fill('M555 348H780V367H555Z M798 340L960 319V332L798 356Z','#557890');
  for (const x of [603, 737]) {
    const halo = g.createRadialGradient(x, 307, 17, x, 307, 170);
    halo.addColorStop(0, '#fffbdede'); halo.addColorStop(1, '#fffbdc00');
    g.fillStyle = halo; g.fillRect(x - 170,137,340,340); disc(x,307,18,light);
  }
  if (!empty) inkFlagman(g);
  g.fillStyle = '#fffad61c';
  for (let i = 0; i < 2000; i++) g.fillRect((i * 293) % 949, (i * i * 37) % 571, 2, 3);
  g.restore();
  g.textAlign = 'center'; g.fillStyle = ink; g.font = 'italic bold 55px Georgia, serif';
  g.fillText('Low Fell   ·   Last train', 480, 638);
  return paper;
}

export function inkFlagman(g: CanvasRenderingContext2D) {
  const ink = '#172d46';
  const fill = (d: string, color = ink) => { g.fillStyle = color; g.fill(new Path2D(d)); };
  const disc = (x: number, y: number, radius: number, color: string) => {
    g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fillStyle = color; g.fill();
  };
  // Salt faces the headlamps. Two empty fingers of his glove fold down.
  disc(261, 247, 76, ink);
  fill('M67 598L93 415Q97 368 210 334L201 289H308L309 329L366 350L432 250L502 279L441 448Q430 479 381 470L372 598Z');
  fill('M181 351L191 311L330 301L335 348Z M417 269L432 235L513 265L496 298Z','#395777');
  fill('M443 249L448 194L415 144Q416 122 434 134L463 165L482 72Q495 56 505 76L495 151L529 62Q541 47 552 69L528 164Q576 174 553 212L493 269Z');
  fill('M512 169Q541 171 558 192L551 201L513 182Z M501 194L543 213L532 223L499 205Z','#456786');
  fill('M442 264L361 384L433 253Z M181 235Q182 155 269 169L293 182Q213 164 181 235Z', '#83a9ba');
}
