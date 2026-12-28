from pathlib import Path
import base64
import json
import shutil

root = Path(r"C:\Users\saifa\Projects\aus-generator-hardware-demo")
ready = root / "upload-ready"
if ready.exists():
    shutil.rmtree(ready)
ready.mkdir()

for name in ["index.html", "about.html", "generators.html", "hardware.html", "services.html", "contact.html"]:
    shutil.copy2(root / name, ready / name)
shutil.copytree(root / "css", ready / "css")
shutil.copytree(root / "js", ready / "js")
shutil.copytree(root / "img", ready / "img")
shutil.copytree(root / "logos", ready / "logos")

files = []
mime = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
}
for p in sorted(ready.rglob("*")):
    if p.is_file():
        rel = p.relative_to(ready).as_posix()
        files.append({
            "path": rel,
            "name": p.name,
            "type": mime.get(p.suffix.lower(), "application/octet-stream"),
            "b64": base64.b64encode(p.read_bytes()).decode("ascii"),
        })

js = """(() => {
  const files = %s;
  const input = document.querySelector('input[type=file][webkitdirectory]') || [...document.querySelectorAll('input[type=file]')].find(i => i.accept !== '.zip');
  if (!input) return 'no-input';
  const dt = new DataTransfer();
  for (const item of files) {
    const bin = atob(item.b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], item.name, {type: item.type});
    Object.defineProperty(file, 'webkitRelativePath', {value: 'ironbark-demo/' + item.path});
    dt.items.add(file);
  }
  input.files = dt.files;
  input.dispatchEvent(new Event('change', {bubbles: true}));
  input.dispatchEvent(new Event('input', {bubbles: true}));
  return JSON.stringify({count: input.files.length, names: [...input.files].map(f => f.webkitRelativePath || f.name)});
})()
""" % json.dumps(files)

out = root / "inject-folder.js"
out.write_text(js, encoding="utf-8")
print(len(files), "files", out.stat().st_size)
