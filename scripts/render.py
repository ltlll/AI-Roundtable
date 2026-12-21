"""Assemble the self-contained HTML consumed by Tauri."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'src'
html = (src / 'index.html').read_text(encoding='utf-8')
html = html.replace('{{attachments.css}}', (src/'attachments.css').read_text())
html = html.replace('{{markdown.css}}', (src/'markdown.css').read_text())
library = (src/'vendor/markdown-it.min.js').read_text()
markdown = 'const createMarkdown=(()=>{const module={exports:{}},exports=module.exports;\n'+library+'\nreturn module.exports})()\n'+(src/'markdown.js').read_text()
for name in ('avatars.png', 'sky.jpg', 'app.js'):
    token = '{{' + name + '}}'
    if html.count(token) != 1:
        raise ValueError(f'Expected one {token} in index.html')
    if name == 'app.js':
        value = (src / name).read_text(encoding='utf-8').replace('/* desktop adapter */', (src / 'desktop.js').read_text(encoding='utf-8'))
        value = value.replace('/* markdown */', markdown).replace('/* attachments */', (src/'attachments.js').read_text())
    else:
        value = base64.b64encode((src / 'assets' / name).read_bytes()).decode('ascii')
    html = html.replace(token, value)
build = root / 'build'
build.mkdir(exist_ok=True)
(build / 'index.html').write_text(html, encoding='utf-8')

web = build / 'web'
web.mkdir(exist_ok=True)
(web / 'index.html').write_text(html, encoding='utf-8')
