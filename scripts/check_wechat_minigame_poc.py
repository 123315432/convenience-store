from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
MINIGAME_ROOT = ROOT / "minigame"
PLATFORMS = ("wechat", "douyin", "qq")
REQUIRED_FILES = ("game.js", "game.json", "project.config.json")
DOM_BOM_RE = re.compile(r"\b(document|window|HTMLElement|navigator|Howl)\b")
ENTRY_PATH = ROOT / "src" / "minigame" / "convenience-poc.ts"
ADAPTER_PATH = ROOT / "src" / "minigame" / "mini-adapter.ts"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def strip_string_literals(source: str) -> str:
    result: list[str] = []
    index = 0
    quote: str | None = None
    while index < len(source):
        char = source[index]
        if quote:
            if char == "\\":
                index += 2
                continue
            if char == quote:
                quote = None
            index += 1
            continue
        if char in ("'", '"', "`"):
            quote = char
            index += 1
            continue
        result.append(char)
        index += 1
    return "".join(result)


def check_platform(platform: str) -> list[str]:
    poc = MINIGAME_ROOT / platform
    failed: list[str] = []

    for name in REQUIRED_FILES:
        if not (poc / name).exists():
            failed.append(f"{platform}: missing {name}")

    if failed:
        return failed

    game_json = read_json(poc / "game.json")
    project_config = read_json(poc / "project.config.json")
    game_js = (poc / "game.js").read_text(encoding="utf-8")
    entry_ts = ENTRY_PATH.read_text(encoding="utf-8")
    adapter_ts = ADAPTER_PATH.read_text(encoding="utf-8")
    code_without_strings = strip_string_literals(game_js)

    checks = {
        "compileType=game": project_config.get("compileType") == "game",
        "miniprogramRoot=./": project_config.get("miniprogramRoot") == "./",
        "portrait orientation": game_json.get("deviceOrientation") == "portrait",
        "hidden status bar": game_json.get("showStatusBar") is False,
        "networkTimeout": isinstance(game_json.get("networkTimeout"), dict),
        "platform selector": "runtime.wx" in game_js and "runtime.tt" in game_js and "runtime.qq" in game_js,
        "uses platformApi.createCanvas": "platformApi.createCanvas()" in game_js,
        "uses system info": "getSystemInfoSync" in game_js,
        "uses storage": "getStorageSync" in game_js and "setStorageSync" in game_js and "removeStorageSync" in game_js,
        "uses touch input": "onTouchStart" in game_js and "onTouchEnd" in game_js,
        "uses lifecycle": "onShow" in game_js and "onHide" in game_js,
        "uses core reducer": "reduceGame" in game_js and "createInitialState" in game_js,
        "uses core scenario": "SCENARIOS" in game_js and "night1_store" in game_js,
        "uses core storage": "loadGameState" in game_js and "saveGameState" in game_js and "clearGameState" in game_js,
        "entry imports only core": "../engine/reducer" in entry_ts and "../engine/state" in entry_ts and "../data/scenarios/index" in entry_ts and "../utils/storage" in entry_ts and "./mini-adapter" in entry_ts and "../ui/" not in entry_ts and "../audio/" not in entry_ts,
        "uses shared adapter": all(token in adapter_ts for token in ("resolveMiniGameApi", "createCanvasViewport", "bindTouchButtons", "resolveMiniGameStorage", "hitButton")),
        "no DOM/BOM globals": not DOM_BOM_RE.search(code_without_strings),
    }

    return [f"{platform}: {name}" for name, ok in checks.items() if not ok]


def main() -> int:
    failed = [item for platform in PLATFORMS for item in check_platform(platform)]
    if failed:
        raise SystemExit("failed checks: " + ", ".join(failed))
    print("Mini-game PoC OK: wechat, douyin, qq")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
