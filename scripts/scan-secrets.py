"""Heuristic offline scan; not a substitute for a full secret scanner or manual review."""
from pathlib import Path
from io import BytesIO
import re, zipfile, sys
root=Path(__file__).resolve().parents[1]
patterns={
 'private key': rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----',
 'github credential': rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})',
 'supabase secret': rb'sb_secret_[A-Za-z0-9_-]{20,}',
 'jwt-like credential': rb'eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}',
 'AWS access key': rb'(?:AKIA|ASIA)[A-Z0-9]{16}',
 'OpenAI secret': rb'sk-(?:proj-)?[A-Za-z0-9_-]{35,}',
}
# Exclude this file because its literals define the scanner itself, and generated build dirs.
findings=[]; scanned=0
def scan(name, b):
 global scanned
 if name.endswith('.zip'):
  with zipfile.ZipFile(BytesIO(b)) as z:
   for i in z.infolist():
    if not i.is_dir(): scan(name+'!'+i.filename,z.read(i))
  return
 if Path(name).suffix.lower() in {'.png','.jpg','.jpeg','.webp','.pdf','.mp4','.gif','.woff','.woff2'}: return
 scanned+=1
 if Path(name).name.startswith('.env') and Path(name).name!='.env.example': findings.append((name,'environment file'))
 for kind, pattern in patterns.items():
  if re.search(pattern,b): findings.append((name,kind))
for p in root.rglob('*'):
 if not p.is_file(): continue
 rel=p.relative_to(root); parts=rel.parts
 if '.git' in parts or 'node_modules' in parts or parts[:2] in [('app','build'),('app','dist')] or rel.as_posix()=='scripts/scan-secrets.py': continue
 scan(rel.as_posix(),p.read_bytes())
print(f'Scanned {scanned} text/non-image entries including nested ZIPs; {len(findings)} pattern matches.')
for name,kind in findings: print(f'REVIEW: {name}: {kind}')
sys.exit(bool(findings))
