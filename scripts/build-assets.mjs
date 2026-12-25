// Fetches the pinned CC0 KayKit packs and bakes the subset the game uses into public/models.
// Characters share one rig, so their clips are written once to anims.glb and stripped from each body.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, resample } from '@gltf-transform/functions';

const PACKS = {
  adventurers: ['KayKit-Character-Pack-Adventures-1.0', '672074b73ba276876a19e8816ecdc5241817ab47'],
  skeletons: ['KayKit-Character-Pack-Skeletons-1.0', '15b62b9bad122f72926c10fb14d622c73819fa54'],
  city: ['KayKit-City-Builder-Bits-1.0', '63976910ca04d16f0fc531b9c614244be8128713'],
  dungeon: ['KayKit-Dungeon-Remastered-1.0', 'b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07'],
  furniture: ['KayKit-Furniture-Bits-1.0', '96d5930a8dbdb363409bbc2d3341718b00e17c9c'],
  halloween: ['KayKit-Halloween-Bits-1.0', '6dc69bf6b2fa766a985754f35ec6a0324090e6c6'],
};

const CLIPS = [
  '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Chop',
  '2H_Melee_Attack_Slice', '2H_Melee_Idle', '2H_Ranged_Shoot', 'Block', 'Blocking', 'Block_Hit', 'Cheer', 'Death_A',
  'Dodge_Backward', 'Dualwield_Melee_Attack_Slice', 'Hit_A', 'Idle', 'Interact', 'Lie_Idle', 'Lie_StandUp', 'PickUp',
  'Running_A', 'Sit_Chair_Idle', 'Spellcast_Raise', 'Spellcast_Shoot', 'Spellcasting', 'Throw', 'Unarmed_Idle',
  'Unarmed_Melee_Attack_Punch_A', 'Use_Item', 'Walking_A',
];

const PROPS = {
  dungeon: [
    'wall', 'wall_corner', 'wall_doorway', 'wall_half', 'wall_broken', 'wall_cracked', 'wall_archedwindow_open', 'wall_shelves', 'wall_arched',
    'floor_tile_large', 'floor_tile_large_rocks', 'floor_tile_small_broken_A', 'floor_wood_large', 'floor_wood_large_dark', 'floor_dirt_large',
    'floor_dirt_large_rocky', 'pillar', 'pillar_decorated', 'column', 'barrel_large', 'barrel_small_stack', 'box_stacked', 'box_large', 'crates_stacked',
    'table_long', 'table_long_decorated_A', 'table_medium_decorated_A', 'table_small_decorated_A', 'chair', 'stool', 'torch_mounted', 'torch_lit',
    'banner_red', 'banner_blue', 'banner_green', 'banner_patternA_red', 'chest', 'chest_gold', 'shelves', 'shelf_large', 'keg_decorated', 'keg', 'bed_decorated',
    'rubble_large', 'rubble_half', 'barrier', 'barrier_half', 'candle_triple', 'candle_lit', 'coin_stack_large', 'sword_shield', 'stairs_wide', 'trunk_large_A',
  ],
  city: [
    ...'ABDEFGH'.split('').map((l) => `building_${l}_withoutBase`),
    'car_sedan', 'car_taxi', 'car_police', 'car_hatchback', 'car_stationwagon', 'streetlight', 'trafficlight_A', 'bench', 'bush', 'dumpster', 'firehydrant',
    'trash_A', 'trash_B', 'box_A', 'watertower',
  ],
  furniture: ['armchair', 'rug_rectangle_A', 'rug_oval_A', 'lamp_standing', 'shelf_B_large_decorated'],
  halloween: [
    'arch', 'arch_gate', 'bench', 'bone_A', 'coffin', 'coffin_decorated', 'crypt', 'fence', 'fence_broken', 'fence_pillar', 'grave_A', 'grave_A_destroyed', 'grave_B',
    'gravestone', 'gravemarker_A', 'lantern_standing', 'path_A', 'path_B', 'pillar', 'post_lantern', 'post_skull', 'ribcage', 'shrine_candles', 'skull_candle',
    'tree_dead_large', 'tree_dead_medium', 'tree_pine_orange_large', 'tree_pine_orange_medium', 'tree_pine_yellow_large', 'tree_pine_yellow_medium',
  ],
  adventurers: ['arrow', 'axe_1handed', 'axe_2handed', 'crossbow_2handed', 'dagger', 'shield_badge', 'shield_round', 'shield_square', 'staff', 'sword_1handed', 'sword_2handed', 'wand', 'quiver'],
};

const src = '.assets-src';
const models = 'public/models';
const io = new NodeIO();

function cached(dir, commit) {
  if (!existsSync(join(dir, '.git'))) return false;
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    return git('rev-parse', 'HEAD') === commit && !git('status', '--porcelain', '--untracked-files=all');
  } catch {
    return false;
  }
}

function fetchPack([repo, commit]) {
  const original = join(src, repo);
  if (cached(original, commit)) return original;
  // Keep older checkouts, interrupted downloads and local edits out of the build.
  const dir = join(src, repo + '-' + commit);
  if (cached(dir, commit)) return dir;
  mkdirSync(src, { recursive: true });
  const staging = mkdtempSync(join(src, 'fetch-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', staging, ...args], { stdio: 'inherit' });
    git('init', '-q');
    git('fetch', '-q', '--depth', '1', `https://github.com/KayKit-Game-Assets/${repo}.git`, commit);
    git('checkout', '-q', '--detach', commit);
    if (!cached(staging, commit)) throw new Error(`Cannot verify ${repo} at ${commit}`);
    if (existsSync(dir)) throw new Error(`Unexpected files in ${dir}. Move it aside before rebuilding.`);
    renameSync(staging, dir);
    return dir;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function index(dir) {
  const files = new Map();
  for (const rel of readdirSync(dir, { recursive: true })) {
    const path = join(dir, rel);
    if (!/\.(glb|gltf)$/.test(rel) || !rel.includes('gltf/') || !statSync(path).isFile()) continue;
    files.set(basename(rel).replace(/(\.gltf)?\.glb$|\.gltf$/, ''), path);
  }
  return files;
}

function dropAnimation(animation) {
  for (const part of [...animation.listChannels(), ...animation.listSamplers()]) part.dispose();
  animation.dispose();
}

async function bake(out) {
  const packs = Object.fromEntries(Object.entries(PACKS).map(([k, v]) => [k, index(fetchPack(v))]));

  for (const [pack, names] of Object.entries(PROPS)) {
    mkdirSync(join(out, pack), { recursive: true });
    for (const name of names) {
      const path = packs[pack].get(name);
      if (!path) throw new Error(`${pack}/${name} is missing from the pack`);
      const doc = await io.read(path);
      await doc.transform(dedup(), prune());
      for (const b of doc.getRoot().listBuffers().slice(1)) b.dispose();
      await io.write(join(out, pack, `${name}.glb`), doc);
    }
  }

  mkdirSync(join(out, 'bodies'), { recursive: true });
  const BODIES = { adventurers: ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded'], skeletons: ['Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Mage', 'Skeleton_Rogue'] };
  for (const [pack, names] of Object.entries(BODIES))
    for (const name of names) {
      const doc = await io.read(packs[pack].get(name));
      for (const a of doc.getRoot().listAnimations()) dropAnimation(a);
      await doc.transform(dedup(), prune({ keepLeaves: true }));
      await io.write(join(out, 'bodies', `${name}.glb`), doc);
    }

  const rig = await io.read(packs.adventurers.get('Knight'));
  for (const a of rig.getRoot().listAnimations()) if (!CLIPS.includes(a.getName())) dropAnimation(a);
  const kept = rig.getRoot().listAnimations().map((a) => a.getName());
  for (const c of CLIPS) if (!kept.includes(c)) throw new Error(`clip ${c} is missing`);
  for (const n of rig.getRoot().listNodes()) { n.setMesh(null); n.setSkin(null); }
  for (const m of rig.getRoot().listMeshes()) m.dispose();
  for (const s of rig.getRoot().listSkins()) s.dispose();
  await rig.transform(resample(), dedup(), prune({ keepLeaves: true }));
  await io.write(join(out, 'anims.glb'), rig);
}

mkdirSync('public', { recursive: true });
const staging = mkdtempSync('public/.models-');
const next = join(staging, 'next'), previous = join(staging, 'previous');
try {
  await bake(next);
  if (existsSync(models)) renameSync(models, previous);
  try {
    renameSync(next, models);
  } catch (error) {
    if (existsSync(previous)) renameSync(previous, models);
    throw error;
  }
  rmSync(previous, { recursive: true, force: true });
} finally {
  // Preserve the backup if the filesystem also prevented rollback.
  if (!existsSync(previous)) rmSync(staging, { recursive: true, force: true });
}
