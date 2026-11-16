// Joins what Meshy's rigging gives into one game model: the rigged character (mesh, skeleton, rest pose) plus the
// walking and running clips, which Meshy hands over as separate files that each repeat the whole character.
// The clips are moved onto the rigged character's own bones (matched by name) and named Walking and Running, which is
// what the game looks for (see buildMeshyFriend in src/main.js). Everything else in the clip files is dropped.
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/meshy_join.mjs rigged.glb out.glb Walking=walking.glb Running=running.glb
import { NodeIO } from '@gltf-transform/core';
import { mergeDocuments, prune, unpartition } from '@gltf-transform/functions';

const [src, dst, ...clips] = process.argv.slice(2);
if (!src || !dst) { console.error('usage: node meshy_join.mjs rigged.glb out.glb Walking=walking.glb [Running=running.glb]'); process.exit(1); }
const io = new NodeIO();
const doc = await io.read(src);
const root = doc.getRoot();
for (const a of root.listAnimations()) a.dispose();   // the rigged file's own clip is only the rest pose
const own = new Map(root.listNodes().map((n) => [n.getName(), n]));
const ownScenes = new Set(root.listScenes());
for (const spec of clips) {
  const [name, file] = spec.split('=');
  const before = new Set(root.listAnimations());
  mergeDocuments(doc, await io.read(file));
  const added = root.listAnimations().filter((a) => !before.has(a));
  if (added.length !== 1) { console.error(`${file}: expected one clip, found ${added.length}`); process.exit(1); }
  added[0].setName(name);
  for (const ch of added[0].listChannels()) {
    const node = ch.getTargetNode(), mine = node && own.get(node.getName());
    if (!mine) { console.error(`${file}: no bone called ${node && node.getName()} in ${src}`); process.exit(1); }
    ch.setTargetNode(mine);
  }
  // drop the clip file's copy of the character: its scene, its skin and every node that is not one of ours
  for (const s of root.listScenes()) if (!ownScenes.has(s)) s.dispose();
  const mine = new Set(own.values());
  for (const k of root.listSkins()) if (!k.listJoints().every((j) => mine.has(j))) k.dispose();
  for (const n of root.listNodes()) if (!mine.has(n)) n.dispose();
}
await doc.transform(prune(), unpartition());
await io.write(dst, doc);
console.log(dst, 'clips:', root.listAnimations().map((a) => `${a.getName()} (${a.listChannels().length} tracks)`).join(', '), '| meshes:', root.listMeshes().length, '| textures:', root.listTextures().length, '| bones:', root.listSkins()[0].listJoints().length);
