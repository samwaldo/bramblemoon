# Packs the project's skills (.claude/skills/) into .skill files that can be installed in Claude or shared: each is a
# zip of the skill's folder, with copies of the tools it describes added under scripts/ so it also works outside this
# repository. A plain copy of each SKILL.md is written beside it for reading.
# Usage: python3 tools/pack_skills.py <output folder>
import os, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = {   # skill -> the tools it bundles
    'art-to-game-character': ['tools/char_sheet.py', 'tools/shoot_glb.mjs', 'tools/models/shrink_glb.py', 'tools/models/slim_glb.mjs',
                              'tools/models/retouch_glb.py', 'tools/models/meshy_join.mjs', 'tools/models/rebake_glb.py', 'tools/models/reskin_glb.mjs',
                              'tools/models/clean_skin_glb.py', 'tools/models/rig_height.mjs', 'tools/models/hair_mask.py', 'tools/models/arm_weights.mjs'],
    'free-model-kit': ['tools/drive_fetch.py', 'tools/models/obj_kit.mjs', 'tools/shoot_glb.mjs'],
}
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
src = os.path.join(ROOT, '.claude', 'skills')
for name in sorted(os.listdir(src)):
    folder = os.path.join(src, name)
    if not os.path.isfile(os.path.join(folder, 'SKILL.md')): continue
    files = [(os.path.join(d, f), os.path.relpath(os.path.join(d, f), folder)) for d, _, fs in os.walk(folder) for f in fs]
    files += [(os.path.join(ROOT, t), 'scripts/' + os.path.basename(t)) for t in SCRIPTS.get(name, [])]
    with zipfile.ZipFile(os.path.join(out, name + '.skill'), 'w', zipfile.ZIP_DEFLATED) as z:
        for path, rel in sorted(files, key=lambda x: x[1]): z.write(path, f'{name}/{rel}')
    shutil.copy(os.path.join(folder, 'SKILL.md'), os.path.join(out, name + '.SKILL.md'))
    print(f'{name}.skill  {len(files)} files  {os.path.getsize(os.path.join(out, name + ".skill")) // 1024 + 1} KB')
