"""Local settings persistence for Druckzentrum (no external deps)."""

from __future__ import annotations

import json
import os

_XDG = os.environ.get("XDG_CONFIG_HOME") or os.path.expanduser("~/.config")
CONFIG_DIR = os.path.join(_XDG, "druckzentrum")
CONFIG_FILE = os.path.join(CONFIG_DIR, "settings.json")

DEFAULTS = {
    "duplex": False,      # print new jobs two-sided by default
    "saveInk": False,     # draft / ink-saver mode
    "notify": True,       # show notice when a job finishes
    "theme": "light",     # light | dark
    "language": "en",     # en | de
    "accent": "#2f6fbf",
}


def load() -> dict:
    data = dict(DEFAULTS)
    try:
        with open(CONFIG_FILE, encoding="utf-8") as fh:
            saved = json.load(fh)
        if isinstance(saved, dict):
            data.update({k: saved[k] for k in DEFAULTS if k in saved})
    except (OSError, ValueError):
        pass
    return data


def save(patch: dict) -> dict:
    data = load()
    for key in DEFAULTS:
        if key in patch:
            data[key] = patch[key]
    os.makedirs(CONFIG_DIR, exist_ok=True)
    tmp = CONFIG_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2)
    os.replace(tmp, CONFIG_FILE)
    return data
