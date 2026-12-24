"""Local test data only. Refuse to overwrite a release map or artifact."""
import json
import re
import html
from pathlib import Path
from urllib.parse import unquote

hub = next(Path('.').glob('Nursing*html')).read_text()
paths = {'.'}
if Path('resources').exists() or Path('D2L-course-content-index.txt').exists():
    raise SystemExit('Use a fresh test checkout without course materials')
for source in [hub, *(p.read_text() for p in Path('learning-center').rglob('*.html'))]:
    for path in re.findall(r'href="(?:\.\./)*(resources/[^"]+|D2L-course-content-index.txt)"', source):
        paths.add(unquote(html.unescape(path)))
schedule = json.loads(hub.split('id="calendar-schedule">')[1].split('</script>')[0])
paths.update(m['path'] for row in schedule['assignments'] + schedule['realAssignments'] for m in row['materials'])
if Path('convika/Nursing Study Hub.html').exists():
    raise SystemExit('Use a fresh test checkout')
with open('convika/drive-links.json', 'x') as output:
    json.dump({key: f'https://drive.google.com/file/d/fixture-{i}/view'
               for i, key in enumerate(sorted(paths))}, output)
# The lesson checker validates file existence, calendar checks download bytes.
for key in sorted(paths - {'.'}):
    target = Path(key)
    if not target.resolve().is_relative_to(Path.cwd()) or '..' in target.parts:
        raise ValueError('Unexpected fixture path')
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('xb') as output:
        output.write(b'Synthetic test download')
