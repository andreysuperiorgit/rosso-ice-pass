"""Pack the game and its assets into a single playable HTML file."""
from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPTS = ("drive", "demo", "world", "car", "cockpit", "bank", "audio", "replay", "run")
TEXTURES = ("dash.jpg", "driver.jpg", "ice.jpg", "forest.jpg", "trees.png")


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def encode(name):
    return b64encode((ROOT / name).read_bytes()).decode("ascii")


def build():
    code = [
        f"import * as T from 'data:text/javascript;base64,{encode('three.module.js')}';",
        "const assets={};",
    ]
    for name in TEXTURES:
        key = Path(name).stem
        fmt = "png" if name.endswith(".png") else "jpeg"
        code.append(f"assets.{key}=new Image;assets.{key}.src='data:image/{fmt};base64,{encode(name)}';")
    code.append("await Promise.all(Object.values(assets).map(i=>i.complete?0:new Promise((res,rej)=>{i.onload=res;i.onerror=rej})));")
    code.extend(read(name + ".js") for name in SCRIPTS)
    page = read("layout.html").replace("/*license*/", read("THREE-LICENSE.txt"))
    (ROOT / "index.html").write_text(page.replace("/*code*/", "\n".join(code)), encoding="utf-8")


if __name__ == "__main__":
    build()
