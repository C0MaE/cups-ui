# 🖨️ Print Center

A lightweight **print center for Linux**, backed by CUPS — print, manage the
queue, administer printers, scan (SANE), check supplies and adjust settings.
The interface is a faithful implementation of the *"Printing app for Linux"*
design.

It runs as a small local web server and is used in the browser. Light/dark
theme, English/German and a fullscreen desktop layout are built in.

![Print view](docs/screenshot-print.png)

## Highlights

- **Real CUPS** — printers, jobs, status and supply levels come live from CUPS
  (`ipptool` / `lp` / `lpadmin` / `lpstat`).
- **Print** any file (PDF, images, text …) with copies, paper size,
  orientation, color/grayscale and single-/double-sided.
- **Queue** with live progress and pause / resume / cancel.
- **Scan** through SANE (`scanimage`) with PDF/PNG/JPEG output.
- **No Python dependencies** — standard library only. No `pip`, no build step,
  no Node.

<p align="center">
  <img src="docs/screenshot-printers.png" width="49%" alt="Printers">
  <img src="docs/screenshot-scan-dark.png" width="49%" alt="Scan (dark)">
</p>

## Install from GitHub

> Replace `YOUR-USERNAME` with your GitHub username.

```bash
git clone https://github.com/YOUR-USERNAME/druckzentrum.git
cd druckzentrum
./install.sh      # checks/installs CUPS, SANE; sets up a launcher
./run.sh          # starts the server and opens the browser
```

Then open **http://127.0.0.1:8091** in your browser.

No installation needed either — just run it directly:

```bash
python3 backend/server.py          # http://127.0.0.1:8091
```

## Requirements

| Purpose          | Program / package                          |
|------------------|--------------------------------------------|
| Print server     | `cups` (service) + client tools `lp`, `lpadmin`, `lpstat`, `ipptool` |
| Scanning         | `sane` / `sane-utils` (`scanimage`)        |
| PDF scans        | `img2pdf` **or** ImageMagick (`convert`)   |
| Runtime          | Python ≥ 3.9                               |

`install.sh` detects `pacman`, `apt`, `dnf` or `zypper` and installs missing
packages on request.

## Configuration

Via environment variables:

| Variable        | Default            | Meaning                          |
|-----------------|--------------------|----------------------------------|
| `DZ_HOST`       | `127.0.0.1`        | Bind address                     |
| `DZ_PORT`       | `8091`             | Port                             |
| `DZ_CUPS_URI`   | `ipp://localhost/` | Target CUPS server               |
| `DZ_NO_BROWSER` | –                  | set = don't open the browser     |

Settings (theme, language, default options) are stored in
`~/.config/druckzentrum/settings.json`, scans in
`~/.local/share/druckzentrum/scans/`.

## Autostart

`install.sh` offers to set up a `systemd --user` service. Manually:

```bash
mkdir -p ~/.config/systemd/user
sed "s|@DIR@|$PWD|g" druckzentrum.service > ~/.config/systemd/user/druckzentrum.service
systemctl --user enable --now druckzentrum.service
```

## Notes

- **Adding/managing** printers usually requires membership in the `lp`/`sys`
  (or `lpadmin`) group — `install.sh` adds your user. Re-login once afterwards.
- The server binds to `127.0.0.1` (local only) by default. For network access
  set `DZ_HOST=0.0.0.0` — then secure access yourself.
- The UI loads the *Public Sans* and *Material Symbols* fonts from Google
  Fonts; without internet a system font is used.

## Project structure

```
druckzentrum/
├── backend/
│   ├── server.py      # HTTP server + REST API (stdlib only)
│   ├── cups_ipp.py    # CUPS integration via ipptool/lp/lpadmin
│   ├── scan.py        # SANE scanning via scanimage
│   └── config.py      # settings (JSON)
├── web/               # UI (HTML/CSS/JS, no build)
├── docs/              # screenshots
├── install.sh · run.sh · druckzentrum.service
└── README.md
```

## License

MIT — see [LICENSE](LICENSE).
