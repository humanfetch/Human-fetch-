from pathlib import Path
import hashlib, re
root = Path(__file__).resolve().parents[1]
expected = ['20261127214328_hf_001_schema.sql','20261127214354_hf_002_seed.sql','20261127214359_hf_003_api.sql','20261127214404_hf_004_release_lock.sql','20261127214449_hf_005_fk_indexes_and_rls_initplan.sql','20261127214552_hf_006_rls_uid_initplan.sql']
actual = sorted(p.name for p in (root/'supabase/migrations').glob('*.sql'))
assert actual == expected, (actual, expected)
for line in (root/'supabase/migrations.sha256').read_text().splitlines():
    digest, rel = line.split(maxsplit=1)
    assert hashlib.sha256((root/rel).read_bytes()).hexdigest() == digest, rel
for name in expected[:4]:
    assert (root/'supabase/migrations'/name).read_bytes() == (root/'sql'/name.split('_hf_',1)[1]).read_bytes(), name
assert len((root/'supabase/migrations.sha256').read_text().splitlines()) == 6
print('PASS: six migration filenames, byte checksums and four retained source copies verified')
print('This is source integrity only; live database results are in docs/validation/08.02B.md.')
