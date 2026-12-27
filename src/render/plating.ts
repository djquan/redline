import type { Recipe } from '../story/recipes';
import { swatch } from './wardrobe';

type Food = ReturnType<typeof swatch>;
const skin = '#c16b2f', gold = '#ffbf50', crumb = '#ffe3aa', brown = '#763415', green = '#7da937';
const three = [[-0.145, -0.1], [0.145, -0.1], [0, 0.145]] as const;

function leaf({ oval }: Food, x: number, z: number, y: number) {
  for (const d of [-1, 1]) oval(green, 0.047, 0.014, 0.024, x + d * 0.031, y, z).rotation.y = d * 0.52;
}

/** One batch per dish. The same food comes off the fire and travels to the gate or the train. */
const dishes: Record<Recipe['id'], (food: Food) => void> = {
  bread({ oval }) {
    for (let i = 0; i < 3; i++) {
      const x = i * 0.055 - 0.06, y = 0.032 + i * 0.064;
      oval(skin, 0.29, 0.063, 0.24, x, y, 0);
      oval(gold, 0.26, 0.046, 0.22, x, y + 0.026, 0);
    }
    for (const z of [-0.12, 0, 0.12]) oval(brown, 0.112, 0.008, 0.023, 0.08, 0.232 - Math.abs(z) * 0.094, z);
  },
  dumplings({ oval }) {
    for (const x of [-0.115, 0.115]) oval(crumb, 0.113, 0.089, 0.124, x, 0.034, -0.102);
    oval('#ffca79', 0.223, 0.08, 0.103, 0, 0.04, 0.123);
  },
  stew({ round, oval }) {
    for (const [x, z] of [[-0.17, -0.1], [0.17, -0.05], [-0.06, 0.16]] as const) {
      round('#ff8520', 0.064, 0.065, 0.05, x, 0.02, z);
      oval('#ffd594', 0.07, 0.05, 0.062, -z, 0.01, x);
      oval(green, 0.05, 0.021, 0.043, x * 0.4, 0.03, z * 0.4);
    }
  },
  pies({ round, cord }) {
    for (const [x, z] of three) {
      round(skin, 0.128, 0.094, 0.07, x, 0.034, z);
      round(gold, 0.102, 0.13, 0.037, x, 0.083, z);
      cord(brown, 0.01, [[x + 0.04, 0.103, z - 0.05], [x - 0.033, 0.103, z - 0.044],
        [x + 0.035, 0.103, z + 0.028], [x - 0.033, 0.103, z + 0.051]]);
    }
  },
  trout(food) {
    const { oval, panel, round } = food;
    oval('#4b6561', 0.243, 0.074, 0.12, -0.052, 0.055, 0);
    for (const d of [-1, 1]) oval('#dd653b', 0.093, 0.033, 0.047, 0.215, 0.059, d * 0.041).rotation.y = -d * 0.54;
    for (const x of [-0.08, 0, 0.08]) panel('#ffb57b', 0.024, 0.03, 0.14, x, 0.115, 0).rotation.y = 0.41;
    round(crumb, 0.033, 0.033, 0.02, -0.195, 0.12, 0);
    round('#242122', 0.017, 0.017, 0.02, -0.195, 0.131, 0);
    leaf(food, 0, 0.176, 0.025);
  },
  beans(food) {
    for (const n of [4, 8, 12, 16]) for (let i = 0; i < n; i++) {
      const t = i * 2 * Math.PI / n + n, r = n * 0.016;
      food.oval(i % 3 ? '#a93820' : '#ff9764', 0.044, 0.024, 0.028, r * Math.sin(t), 0.016, r * Math.cos(t)).rotation.y = t;
    }
    leaf(food, 0, 0.015, 0.053);
  },
  eggs(food) {
    const { oval, panel } = food;
    oval('#ffdb64', 0.292, 0.065, 0.201, 0, 0.059, 0);
    oval('#ffab23', 0.25, 0.061, 0.154, 0, 0.102, -0.036);
    for (const x of [-0.12, 0, 0.12]) panel(skin, 0.037, 0.013, 0.103, x, x ? 0.153 : 0.162, -0.047).rotation.y = 0.49;
    leaf(food, 0.01, 0.14, 0.106);
  },
  pears({ oval, panel }) {
    for (const [x, z] of three) {
      oval('#ed9328', 0.116, 0.098, 0.113, x, 0.058, z);
      oval('#ffdb6c', 0.072, 0.091, 0.066, x, 0.123, z);
      panel(brown, 0.021, 0.081, 0.022, x + 0.014, 0.219, z, -0.29);
    }
  },
  potatoes(food) {
    for (const [x, z] of three) {
      food.oval('#8e4629', 0.133, 0.089, 0.11, x, 0.066, z);
      food.oval(crumb, 0.109, 0.051, 0.064, x, 0.122, z);
      food.panel('#ffe05c', 0.069, 0.026, 0.061, x, 0.175, z).rotation.y = 0.54;
    }
  },
  rice({ oval, round }) {
    round('#fff2d6', 0.312, 0.27, 0.023, 0, 0.01, 0);
    for (let i = 0; i < 20; i++) {
      const a = 2.4 * i, r = 0.057 * Math.sqrt(i);
      oval(i % 4 ? '#ffe2ac' : '#994b25', 0.036, 0.012, 0.018, Math.cos(a) * r, 0.025, Math.sin(a) * r).rotation.y = a;
    }
  },
  tarts({ round, oval }) {
    for (const [x, z] of three) {
      round(gold, 0.13, 0.094, 0.09, x, 0.048, z);
      for (const d of [-1, 1]) oval('#ac1133', 0.039, 0.021, 0.069, x + 0.029 * d, 0.098, z).rotation.y = d * -0.48;
    }
  },
  cakes({ round, oval }) {
    for (const [x, z] of three) {
      round(skin, 0.12, 0.117, 0.074, x, 0.051, z);
      oval(gold, 0.118, 0.039, 0.111, x, 0.087, z);
      for (const i of [-1, 0, 1]) oval(brown, 0.011, 0.005, 0.021, x + i * 0.046, 0.125 - Math.abs(i) * 0.005, z);
    }
  },
  cress(food) {
    food.round('#5f842d', 0.317, 0.28, 0.028, 0, 0.014, 0);
    for (const [x, z] of three) {
      food.oval('#f9e4b4', 0.104, 0.01, 0.081, x, 0.027, z);
      leaf(food, x + 0.028, z, 0.044);
    }
  },
  twists({ cord }) {
    for (const z of [-0.142, 0, 0.142]) for (const d of [-1, 1]) {
      cord(d > 0 ? gold : skin, 0.039, Array.from({ length: 12 }, (_, i) => [
        (i - 5.5) * 0.04, 0.071 + d * Math.cos(i * 1.24) * 0.029, z + d * Math.sin(i * 1.24) * 0.027,
      ]));
    }
  },
  apples({ round, panel }) {
    for (const [x, z] of three) {
      round('#bf2438', 0.131, 0.125, 0.055, x, 0.039, z);
      round('#ffe8a2', 0.117, 0.117, 0.007, x, 0.068, z);
      for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5;
        panel(brown, 0.017, 0.008, 0.066, x + Math.sin(a) * 0.032, 0.074, z + Math.cos(a) * 0.032).rotation.y = a;
      }
    }
  },
};

export function portion(id: Recipe['id']) {
  const food = swatch('portion-' + id);
  dishes[id](food);
  return food.finish();
}
