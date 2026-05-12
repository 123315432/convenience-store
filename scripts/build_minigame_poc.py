from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TMP_CONFIG = ROOT / ".mini-vite.config.mjs"
TMP_OUT = ROOT / ".mini-build"
ENTRY = ROOT / "src" / "minigame" / "convenience-poc.ts"
STORAGE_ALIAS = ROOT / "src" / "minigame" / "platform-runtime.ts"
PLATFORMS = ("wechat", "douyin", "qq")

CONFIG = f"""
import {{ defineConfig }} from 'vite'

export default defineConfig({{
  publicDir: false,
  resolve: {{
    alias: {{
      '../platform/runtime': {str(STORAGE_ALIAS).replace(chr(92), '/').__repr__()},
    }},
  }},
  build: {{
    emptyOutDir: true,
    minify: false,
    outDir: {str(TMP_OUT).replace(chr(92), '/').__repr__()},
    lib: {{
      entry: {str(ENTRY).replace(chr(92), '/').__repr__()},
      name: 'ConvenienceStoreMiniGamePoc',
      formats: ['iife'],
      fileName: () => 'game.js',
    }},
  }},
}})
"""


def main() -> int:
    TMP_CONFIG.write_text(CONFIG, encoding="utf-8")
    try:
        subprocess.run(["npx", "vite", "build", "--config", str(TMP_CONFIG)], cwd=ROOT, check=True)
        built = TMP_OUT / "game.js"
        if not built.exists():
            raise SystemExit("mini-game bundle was not generated")
        for platform in PLATFORMS:
            target = ROOT / "minigame" / platform / "game.js"
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(built, target)
    finally:
        if TMP_CONFIG.exists():
            TMP_CONFIG.unlink()
        if TMP_OUT.exists():
            shutil.rmtree(TMP_OUT)
    print("Mini-game core-backed bundle updated: wechat, douyin, qq")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
