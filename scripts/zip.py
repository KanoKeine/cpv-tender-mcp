"""Stable ZIP member order, timestamps and file permissions for both distributions."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

def write(path, files):
    with ZipFile(path, "w") as archive:
        for name in sorted(files):
            info = ZipInfo(name, (2026,12,29,0,0,0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, files[name], compress_type=ZIP_DEFLATED, compresslevel=9)

bundle = Path("dist/cpv-tender-kit.mcpb")
with ZipFile(bundle) as archive:
    data = {name:archive.read(name) for name in archive.namelist() if not name.endswith('/')}
required = {'manifest.json','src/server.mjs','data/cpv.json.gz','LICENSE','THIRD-PARTY.txt','docs/icon.png'}
if not required.issubset(data):
    raise ValueError("The MCPB package lacks required files")
write(bundle, data)
write(Path("dist/cpv-tender-kit-portable.zip"), {
    p.relative_to("dist").as_posix():p.read_bytes()
    for p in Path("dist/cpv-tender-kit").rglob("*") if p.is_file()})
