#!/usr/bin/env python3
"""Build deterministic standalone and optional-helper archives from explicit paths."""

import argparse
import gzip
import hashlib
import json
import shutil
from pathlib import Path
import tarfile
import tempfile


ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
EXE = {"manage.sh", "scripts/macos.sh", "scripts/helper-macos.sh"}
HELPER = {
    "LICENSE", "LICENSE-SCOPE.md", "THIRD_PARTY_NOTICES.md", "package.json", "package-lock.json",
    "dist/cn-lyrics-helper.mjs", "docs/HELPER.md", "scripts/helper-macos.sh",
}
MAIN = HELPER | {
    ".gitattributes", ".gitignore", "README.md", "README.zh-CN.md", "README.zh-TW.md", "CHANGELOG.md", "SECURITY.md",
    "manage.sh", "manifest.json", "builds/spicy-lyrics-plus.mjs",
}
TREES = {
    ".github/ISSUE_TEMPLATE": {".yml"},
    "assets/brand": {".png", ".svg"},
    "assets/media": {".png"},
    "docs": {".md"},
    "engine": {".ts", ".tsx", ".css", ".scss", ".json", ".mjs"},
    "scripts": {".mjs", ".py", ".sh"},
    "src": {".mjs", ".json"},
    "vendor": {".mjs", ".txt"},
}
HELPER_SOURCES = {
    "src/helper.mjs", "src/helper-contract.mjs", "src/core.mjs",
    "src/credit-markers.mjs", "src/edition-markers.mjs", "src/transliteration.mjs",
}


def paths(kind):
    result = set(MAIN if kind == "standalone" else HELPER | HELPER_SOURCES)
    for directory in (TREES if kind == "standalone" else ("vendor",)):
        for path in (ROOT / directory).rglob("*"):
            relative = path.relative_to(ROOT)
            if path.is_file() and path.suffix in TREES[directory] and not any(
                part.startswith(".") for part in relative.parts if part != ".github"
            ):
                result.add(relative.as_posix())
    if kind == "standalone":
        result.update(path.name for path in ROOT.glob("*.test.mjs"))
    for name in sorted(result):
        path = ROOT / name
        if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(ROOT):
            raise ValueError(f"Expected a regular project file: {name}")
        yield name, path


def package(kind, folder):
    base = f"spicy-lyrics-plus-{VERSION}" + ("-helper" if kind == "helper" else "")
    output = folder / (base + ".tar.gz")
    output.parent.mkdir(parents=True, exist_ok=True)
    handle = tempfile.NamedTemporaryFile(dir=output.parent, prefix=".plus-release-", delete=False)
    temporary = Path(handle.name)
    try:
        with handle, gzip.GzipFile(filename="", mode="wb", fileobj=handle, mtime=0) as compressed:
            with tarfile.open(fileobj=compressed, mode="w|", format=tarfile.USTAR_FORMAT) as archive:
                for name, path in paths(kind):
                    info = tarfile.TarInfo(f"{base}/{name}")
                    info.size = path.stat().st_size
                    info.mode = 0o755 if name in EXE else 0o644
                    with path.open("rb") as source:
                        archive.addfile(info, source)
        temporary.chmod(0o644)
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    return output


def checksum(output):
    with output.open("rb") as source:
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(128 * 1024), b""):
            digest.update(chunk)
    return f"{digest.hexdigest()}  {output.name}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=ROOT / "dist")
    folder = parser.parse_args().output_dir
    artifacts = [package(kind, folder) for kind in ("standalone", "helper")]
    module = folder / "spicy-lyrics-plus.mjs"
    shutil.copyfile(ROOT / "builds" / module.name, module)
    artifacts.append(module)
    checksums = "\n".join(map(checksum, artifacts)) + "\n"
    (folder / "SHA256SUMS").write_text(checksums, encoding="utf-8")
    print(checksums, end="")


if __name__ == "__main__":
    main()
