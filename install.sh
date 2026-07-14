#!/usr/bin/env bash
# Druckzentrum – Linux installer.
# Checks dependencies (CUPS, SANE, Python 3), installs missing packages via the
# detected package manager and sets up a launcher + optional autostart.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BLUE='\033[1;34m'; GREEN='\033[1;32m'; YELLOW='\033[1;33m'; RED='\033[1;31m'; NC='\033[0m'
say(){ echo -e "${BLUE}==>${NC} $*"; }
ok(){ echo -e "${GREEN}  ✓${NC} $*"; }
warn(){ echo -e "${YELLOW}  !${NC} $*"; }
err(){ echo -e "${RED}  ✗${NC} $*"; }

# ---- detect package manager -----------------------------------------------
detect_pm(){
  for pm in pacman apt-get dnf zypper; do
    command -v "$pm" >/dev/null 2>&1 && { echo "$pm"; return; }
  done
  echo ""
}
PM="$(detect_pm)"

pm_install(){  # $@ = packages
  [ "$#" -eq 0 ] && return 0
  case "$PM" in
    pacman)  sudo pacman -S --needed --noconfirm "$@" ;;
    apt-get) sudo apt-get update && sudo apt-get install -y "$@" ;;
    dnf)     sudo dnf install -y "$@" ;;
    zypper)  sudo zypper install -y "$@" ;;
    *)       return 1 ;;
  esac
}

# package names per distro
pkg_cups(){ case "$PM" in apt-get) echo "cups cups-client";; *) echo "cups";; esac; }
pkg_sane(){ case "$PM" in apt-get) echo "sane-utils";; pacman) echo "sane";; dnf) echo "sane-backends";; zypper) echo "sane-backends";; *) echo "sane";; esac; }
pkg_pdf(){ echo "img2pdf"; }

say "Druckzentrum installer"
echo "  Directory: $DIR"
[ -n "$PM" ] && ok "Package manager: $PM" || warn "No known package manager found – install packages manually if needed."

# ---- Python 3 -------------------------------------------------------------
if command -v python3 >/dev/null 2>&1; then ok "Python 3 found ($(python3 --version 2>&1))"
else err "Python 3 is missing – please install it."; fi

# ---- check dependencies ---------------------------------------------------
declare -a TO_INSTALL=()
need(){ # $1 = command, $2..= packages
  local cmd="$1"; shift
  if command -v "$cmd" >/dev/null 2>&1; then ok "$cmd found"; else warn "$cmd missing"; TO_INSTALL+=("$@"); fi
}
need lp $(pkg_cups)
need lpadmin $(pkg_cups)
need ipptool $(pkg_cups)
need scanimage $(pkg_sane)
command -v img2pdf >/dev/null 2>&1 && ok "img2pdf found (PDF scans)" || { warn "img2pdf missing (only needed for PDF scans)"; TO_INSTALL+=("$(pkg_pdf)"); }

# de-duplicate
if [ "${#TO_INSTALL[@]}" -gt 0 ]; then
  mapfile -t UNIQ < <(printf '%s\n' "${TO_INSTALL[@]}" | tr ' ' '\n' | awk 'NF' | sort -u)
  say "To install: ${UNIQ[*]}"
  if [ -n "$PM" ]; then
    read -rp "Install now? [Y/n] " a; a="${a:-Y}"
    if [[ "$a" =~ ^[Yy]$ ]]; then pm_install "${UNIQ[@]}" && ok "Packages installed" || err "Installation failed"; fi
  fi
else
  ok "All dependencies present."
fi

# ---- CUPS service ---------------------------------------------------------
if command -v systemctl >/dev/null 2>&1; then
  if systemctl is-active --quiet cups; then ok "CUPS service is running."
  else say "Starting/enabling CUPS service…"; sudo systemctl enable --now cups && ok "CUPS enabled." || warn "Could not start CUPS."; fi
fi
# Add current user to the print-admin group (to manage printers)
for grp in lp sys lpadmin; do
  if getent group "$grp" >/dev/null 2>&1 && ! id -nG "$USER" | tr ' ' '\n' | grep -qx "$grp"; then
    say "Adding user '$USER' to group '$grp' (for printer management)…"
    sudo usermod -aG "$grp" "$USER" && ok "Added to '$grp' (re-login required)." || true
    break
  fi
done

# ---- launcher (~/.local/bin/druckzentrum) ---------------------------------
BIN="$HOME/.local/bin"; mkdir -p "$BIN"
cat > "$BIN/druckzentrum" <<EOF
#!/usr/bin/env bash
exec "$DIR/run.sh" "\$@"
EOF
chmod +x "$BIN/druckzentrum" "$DIR/run.sh"
ok "Launcher installed: $BIN/druckzentrum"
case ":$PATH:" in *":$BIN:"*) : ;; *) warn "$BIN is not in PATH – add to ~/.bashrc: export PATH=\"\$HOME/.local/bin:\$PATH\"";; esac

# ---- desktop entry --------------------------------------------------------
APPS="$HOME/.local/share/applications"; mkdir -p "$APPS"
cat > "$APPS/druckzentrum.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Druckzentrum
Comment=CUPS print center
Exec=$DIR/run.sh
Icon=printer
Terminal=false
Categories=Utility;System;Printing;
EOF
ok "Desktop entry installed."

# ---- optional: systemd user service ---------------------------------------
if command -v systemctl >/dev/null 2>&1; then
  read -rp "Start automatically on login (systemd --user)? [y/N] " a || true
  if [[ "${a:-N}" =~ ^[Yy]$ ]]; then
    UNIT_DIR="$HOME/.config/systemd/user"; mkdir -p "$UNIT_DIR"
    sed "s|@DIR@|$DIR|g" "$DIR/druckzentrum.service" > "$UNIT_DIR/druckzentrum.service"
    systemctl --user daemon-reload
    systemctl --user enable --now druckzentrum.service && ok "Autostart enabled (port 8091)." || warn "Autostart setup failed."
  fi
fi

echo
ok "Done. Start with:  ${GREEN}druckzentrum${NC}   (or ${GREEN}$DIR/run.sh${NC})"
echo "   Then open:  http://127.0.0.1:8091"
