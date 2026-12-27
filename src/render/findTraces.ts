import * as THREE from 'three';
import { printedFace } from './closeup';
import { swatch } from './wardrobe';

const ink = '#243450', red = '#b22737', cream = '#fff0be';

/** Details only large enough to see when you take the piece out of the pack.
 * Paper is tucked under straps or unfolded alongside the original model. */
export function showTrace(item: THREE.Group, id: string) {
  const { panel, cord, oval, round, finish } = swatch('owner-trace');
  function slip(x: number, y: number, z: number, w: number, h: number, angle: number,
    draw: (g: CanvasRenderingContext2D) => void, yaw = Math.PI) {
    const paper = printedFace(id + '-trace', new THREE.PlaneGeometry(w, h), 480, 320, g => {
      g.fillStyle = cream; g.fillRect(0, 0, 480, 320);
      g.font = 'bold 66px monospace'; g.fillStyle = ink;
      g.lineWidth = 12; g.strokeStyle = ink;
      g.lineJoin = g.lineCap = 'round';
      draw(g);
    });
    paper.material.alphaTest = 0.5;
    paper.position.set(x, y, z);
    paper.rotation.set(0, yaw, angle, 'YXZ');
    item.add(paper);
  }
  switch (id) {
    case 'token':
      for (const x of [0.102, 0.159]) {
        panel('#824726', 0.047, 0.036, 0.014, -x, 0.343 - 1.61 * x * x, -0.059, 0.32);
        panel('#ffe08c', 0.044, 0.009, 0.014, -x, 0.322 - 1.61 * x * x, -0.062, 0.32);
      }
      break;
    case 'whistle':
      cord('#fff9dd', 0.005, [[0.075, 0.177, -0.041], [0.097, 0.173, -0.06], [0.085, 0.197, -0.08],
        [0.119, 0.223, -0.09], [0.179, 0.218, -0.139], [0.182, 0.142, -0.177],
        [0.125, 0.146, -0.177], [0.132, 0.181, -0.179], [0.158, 0.178, -0.18]]);
      break;
    case 'dash':
      slip(-0.067, 0.036, -0.598, 0.54, 0.336, 0.07, g => {
        g.strokeStyle = '#85643b'; g.setLineDash([17, 12]); g.strokeRect(12, 12, 456, 296);
        g.font = 'bold 111px monospace'; g.fillText('6:14', 101, 155);
        g.font = 'italic 50px serif'; g.fillStyle = '#947759'; g.fillText('6:21  6:28  6:35', 61, 250);
      });
      break;
    case 'coat':
      slip(-0.56, -0.25, -0.551, 0.71, 0.407, -0.18, g => {
        g.fillStyle = red; g.fillRect(0, 0, 480, 95);
        g.fillStyle = cream; g.fillText('RETURN', 116, 71);
        g.fillStyle = ink; g.fillText('ONE CHILD', 53, 184);
        g.fillRect(36, 212, 408, 7);
        g.strokeRect(326, 236, 91, 60);
        g.fillStyle = '#442638'; g.beginPath(); g.arc(370, 265, 20, 0, Math.PI * 2); g.fill();
        g.font = 'bold 41px monospace'; g.fillText('BUS 042', 54, 284);
      });
      break;
    case 'maul':
      for (const [x, y, size] of [[-0.132, 0.743, 0.086], [-0.067, 0.721, 0.048], [-0.146, 0.681, 0.03]] as const) {
        panel('#229566', size, size * 0.62, 0.012, x, y, 0.166, x * 4);
      }
      break;
    case 'kit':
      slip(-0.18, -0.108, -0.153, 0.282, 0.195, -0.17, g => {
        g.fillStyle = '#bd5e7f'; g.fillRect(0, 0, 480, 320);
        g.fillStyle = '#ffd5dc'; g.fillRect(12, 12, 456, 288);
        g.fillStyle = '#bc365d';
        g.fill(new Path2D('M173 144 C66 -33 207 -30 225 114 H254 C279 -33 420 -32 307 144 C424 299 64 313 173 144Z'));
        g.fillStyle = '#fff5de';
        for (const x of [207, 274]) g.fillRect(x - 9, 179, 18, 23);
        g.fill(new Path2D('M220 220h40l-20 18Z'));
      });
      break;
    case 'sneer':
      slip(-0.13, -0.014, -0.358, 0.51, 0.315, -0.15, g => {
        g.fillStyle = ink; g.fillRect(0, 0, 480, 320);
        g.fillStyle = '#ffffff'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center';
        g.fillText('PLEASE', 240, 89); g.fillText('MAY I', 240, 183); g.fillText('SIT DOWN', 240, 278);
      });
      break;
    case 'spark':
      slip(0.203, 0.225, 0.088, 0.115, 0.066, 0.085, g => {
        g.stroke(new Path2D('M152 218H325L299 184V120C299 49 177 49 177 120V184ZM215 245Q240 288 268 245M239 59V37'));
      }, Math.PI / 2);
      slip(0.201, 0.091, 0.084, 0.098, 0.059, 0.04, g => {
        g.strokeStyle = '#ac957155'; g.lineWidth = 32;
        g.stroke(new Path2D('M140 191L314 142M184 233L340 177'));
      }, Math.PI / 2);
      break;
    case 'vest':
      slip(0, 0.017, -0.498, 0.24, 0.24, 0.13, g => {
        g.clearRect(0, 0, 480, 320);
        g.fillStyle = '#fffceb'; g.strokeStyle = '#fffceb'; g.lineWidth = 54;
        g.fill(new Path2D('M102 147H377Q369 310 243 306Q109 303 102 147'));
        g.stroke(new Path2D('M129 158L110 84M199 163L189 48M268 162L273 32M340 161L357 59M333 225L431 160'));
      });
      break;
    case 'transfer':
      slip(0, 0, -0.025, 0.36, 0.223, 0, g => {
        g.fillStyle = red; g.fillRect(0, 0, 480, 71);
        g.font = 'bold 43px monospace'; g.fillStyle = cream; g.fillText('GOOD THROUGH', 70, 51);
        g.fillStyle = ink; g.font = 'bold 80px monospace'; g.fillText('JUN', 50, 216);
        g.fillStyle = '#95765692'; g.font = 'italic 146px serif';
        g.fillText('9', 288, 240); g.fillText('7', 279, 226);
        g.strokeStyle = '#fffbdbab'; g.lineWidth = 22; g.stroke(new Path2D('M257 219L386 126M233 166L397 218'));
      });
      break;
    case 'deadman':
      slip(-0.031, 0, -0.089, 0.359, 0.097, 0, g => {
        g.fillStyle = '#833925'; g.fillRect(0, 0, 480, 320);
        g.font = 'bold 117px serif'; g.scale(1, 2);
        g.fillStyle = '#ffe1a8'; g.fillText('J L R T', 4, 119, 281);
        g.fillStyle = '#c48a70'; g.fillText('K', 301, 119);
        g.fillStyle = '#ffe1a8'; g.fillText('K', 392, 119);
      });
      break;
    case 'scratcher':
      slip(-0.057, -0.026, -0.302, 0.361, 0.255, 0.08, g => {
        g.font = 'italic 78px serif'; g.fillText('rent', 42, 92); g.fillText('650', 282, 92);
        g.fillText('× 12', 267, 185);
        g.strokeStyle = red; g.lineWidth = 8;
        g.stroke(new Path2D('M159 223L429 206')); g.fillText('7800', 236, 292);
      });
      break;
    case 'punch':
      for (let i = 0; i < 6; i++) {
        const x = -0.224 - 0.085 * Math.cos(i * 1.1), y = 0.125 - 0.064 * i;
        cord(i % 2 ? '#ffeaae' : '#f79471', 0.009, [[x, y, -0.29], [x + 0.028, y - 0.008, -0.29], [x + 0.046, y + 0.018, -0.29]]);
      }
      break;
    case 'shoulder':
      slip(0, 0.015, -0.116, 0.278, 0.342, -0.03, g => {
        g.strokeStyle = ink; g.lineWidth = 33;
        for (const x of [88, 241, 389]) {
          g.stroke(new Path2D(`M${x} 38v91l-47 85M${x} 124l47 96`));
          g.fillRect(x - 17, 11, 34, 34);
        }
        g.strokeStyle = red; g.lineWidth = 19;
        g.stroke(new Path2D('M26 286Q83 133 154 236T314 230L375 169L459 272M403 256L459 272L450 221'));
      });
      break;
    case 'blindspot':
      cord('#eac78f', 0.009, [[0, -0.112, -0.12], [0.121, -0.119, -0.112], [0.232, -0.188, -0.15]]);
      oval('#ffd52b', 0.098, 0.061, 0.044, 0.25, -0.309, -0.154);
      oval('#ffc920', 0.063, 0.062, 0.049, 0.218, -0.235, -0.152);
      oval(ink, 0.01, 0.01, 0.01, 0.21, -0.226, -0.201);
      panel('#ff7222', 0.065, 0.024, 0.056, 0.152, -0.248, -0.159);
      break;
    case 'overhead':
      for (const z of [-0.009, 0.028]) panel('#ffd184', 0.045, 0.289, 0.024, -0.186, 0.023, z, 0.26);
      round(ink, 0.031, 0.031, 0.058, -0.186, 0.031, 0.009).rotation.z = Math.PI / 2;
      break;
    case 'badge':
      slip(0, -0.018, -0.04, 0.186, 0.198, 0.061, g => {
        g.fillStyle = '#65938f'; g.fillRect(24, 16, 432, 282);
        g.fillStyle = ink; g.fill(new Path2D('M73 298Q109 165 240 189Q380 169 407 298Z'));
        g.fillStyle = '#ffe9bd'; g.fill(new Path2D('M174 219L240 274L306 219Z'));
        g.fillStyle = '#bf744e'; g.fillRect(88, 124, 304, 54); g.fillRect(134, 65, 212, 148);
        g.fillStyle = '#41252a'; g.fill(new Path2D('M118 112V68L156 40H318L361 66V120L302 78L195 110L236 76Z'));
        for (const x of [181, 282]) g.fillRect(x, 131, 18, 22);
        g.lineWidth = 7; g.stroke(new Path2D('M208 176Q240 197 272 176'));
      });
      break;
    case 'lantern':
      slip(-0.15, 0.16, -0.221, 0.355, 0.125, -0.19, g => {
        g.strokeStyle = '#3d3441'; g.lineWidth = 25;
        for (const x of [52, 116, 180, 297, 361, 425]) {
          g.beginPath(); g.moveTo(x, 232); g.lineTo(x + 20, 69); g.stroke();
        }
      });
      break;
    case 'umbrella':
      cord('#975428', 0.017, [[0, 0.571, 0.051], [0.115, 0.533, 0.152], [0.122, 0.346, 0.224]]);
      slip(0.229, 0.354, 0.332, 0.77, 0.436, -0.98, g => {
        g.font = 'bold 113px serif'; g.fillText('MINE', 68, 127);
        g.font = 'italic 59px serif'; g.fillStyle = red; g.fillText('Are you sure?', 61, 245);
      }, 0);
      break;
    case 'exits':
      slip(0, 0, -0.373, 0.448, 0.346, 0, g => {
        g.strokeStyle = ink; g.lineCap = 'square'; g.lineWidth = 22;
        g.stroke(new Path2D('M33 36H439V284H33V216M33 126V36M127 36V117H243M234 284V207M335 36V245'));
        g.strokeStyle = red; g.lineWidth = 16;
        g.stroke(new Path2D('M53 214L168 165L287 176L403 113M354 105L403 113L391 155'));
      });
      break;
  }
  item.add(finish());
}
