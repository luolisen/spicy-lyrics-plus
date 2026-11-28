#!/usr/bin/env python3
"""Build a deterministic release archive from explicit project paths."""

import argparse
import gzip
import hashlib
import json
import pathlib
import tarfile
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
FILES = (
    ".gitignore",
    "README.md",
    "README.zh-CN.md",
    "README.zh-TW.md",
    "CHANGELOG.md",
    "SECURITY.md",
    "THIRD_PARTY_NOTICES.md",
    "LICENSE",
    "LICENSE-SCOPE.md",
    "fallback.test.mjs",
    "i18n.test.mjs",
    "upstream.test.mjs",
    "release-hardening.test.mjs",
    "manage.sh",
    "package.json",
    "package-lock.json",
    "spicy-lyrics-cn-fallback.mjs",
    "dist/spicy-lyrics-cn-fallback.mjs",
    "dist/cn-lyrics-helper.mjs",
)
TREES = {
    ".github/ISSUE_TEMPLATE": {".yml"},
    "assets/brand": {".png", ".svg"},
    "docs": {".md"},
    "scripts": {".mjs", ".py", ".sh"},
    "src": {".mjs", ".css", ".json"},
    "vendor": {".mjs", ".txt"},
}
EXECUTABLES = {"manage.sh", "scripts/macos.sh"}


def members():
    paths = [ROOT / name for name in FILES]
    for directory, suffixes in TREES.items():
        paths.extend(
            path for path in (ROOT / directory).rglob("*")
            if path.is_file() and path.suffix in suffixes
            and all(not part.startswith(".") for part in path.relative_to(ROOT / directory).parts)
        )
    for path in sorted(paths):
        if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(ROOT):
            raise ValueError(f"Expected a regular project file: {path.relative_to(ROOT)}")
        yield path


def main():
    version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=pathlib.Path,
                        default=ROOT / "dist" / f"spicy-lyrics-plus-{version}.tar.gz")
    output = parser.parse_args().output
    if not output.name.endswith(".tar.gz"):
        parser.error("--output must have a .tar.gz extension")
    paths = list(members())
    output.parent.mkdir(parents=True, exist_ok=True)
    stream = tempfile.NamedTemporaryFile(dir=output.parent, prefix=".plus-release-", delete=False)
    temporary = pathlib.Path(stream.name)
    try:
        with stream:
            with gzip.GzipFile(filename="", mode="wb", fileobj=stream, mtime=0) as compressed:
                with tarfile.open(fileobj=compressed, mode="w|", format=tarfile.USTAR_FORMAT) as archive:
                    for path in paths:
                        relative = path.relative_to(ROOT).as_posix()
                        info = tarfile.TarInfo(f"spicy-lyrics-plus-{version}/{relative}")
                        info.size = path.stat().st_size
                        info.mode = 0o755 if relative in EXECUTABLES else 0o644
                        with path.open("rb") as source:
                            archive.addfile(info, source)
        temporary.chmod(0o644)
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    with output.open("rb") as stream:
        digest = hashlib.sha256()
        for chunk in iter(lambda: stream.read(128 * 1024), b""):
            digest.update(chunk)
        print(f"{digest.hexdigest()}  {output.name}")


if __name__ == "__main__":
    main()
