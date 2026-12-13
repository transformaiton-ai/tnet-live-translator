#!/usr/bin/env bash
# TNet Live Translator installer for macOS and Linux. A free tool from Transformaiton.net.
#
# What it does, and nothing else:
#   1. Asks GitHub for the newest release of transformaiton-ai/tnet-live-translator.
#   2. macOS: downloads the .pkg for your Mac (Apple silicon or Intel) and installs it into /Applications
#      (macOS asks for your password: the package also installs the virtual microphone that lets other apps,
#      like Zoom, hear the translation). Then puts a link on your Desktop and opens the app.
#      Linux: installs the .deb with apt where apt exists (asks for your password), otherwise puts the
#      AppImage in ~/.transformaiton/apps/tnet-live-translator with a menu entry and a Desktop launcher.
# No API key, no account, no tracking: nothing about you or your computer is sent anywhere.
#
#   Install or update:  bash install.sh
#   Remove:             bash install.sh --uninstall
#   Without git:        curl -fsSL https://raw.githubusercontent.com/transformaiton-ai/tnet-live-translator/main/install.sh | bash
set -euo pipefail

REPO="transformaiton-ai/tnet-live-translator"
NAME="TNet Live Translator"
ID="tnet-live-translator"
HELP="https://www.transformaiton.net/tools/tnet-live-translator"

UNINSTALL=0
NOLAUNCH=0
for a in "$@"; do
  case "$a" in
    --uninstall) UNINSTALL=1 ;;
    --no-launch) NOLAUNCH=1 ;;
  esac
done

BASE="$HOME/.transformaiton"
TMP="$BASE/tmp"
APPDIR="$BASE/apps/$ID"
mkdir -p "$TMP"
die() { printf 'Error: %s\n' "$*" >&2; exit 1; }
say() { printf '%s\n' "$*"; }
fetch() { curl -fL --retry 3 --silent --show-error -o "$2" "$1"; }
desktop_dir() {
  if command -v xdg-user-dir >/dev/null 2>&1; then xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop"; else echo "$HOME/Desktop"; fi
}

OS="$(uname -s)"
ARCH="$(uname -m)"

# --- remove ------------------------------------------------------------------------------------------------------
if [ "$UNINSTALL" = 1 ]; then
  if [ "$OS" = "Darwin" ]; then
    rm -f "$HOME/Desktop/$NAME"
    if [ -d "/Applications/$NAME.app" ]; then
      say "Removing /Applications/$NAME.app (macOS may ask for your password)..."
      rm -rf "/Applications/$NAME.app" 2>/dev/null || sudo rm -rf "/Applications/$NAME.app"
    fi
    say "Removed. The virtual microphone driver stays in /Library/Audio/Plug-Ins/HAL/SokujiVirtualAudio.driver; delete it there if no other app uses it."
  else
    if command -v dpkg >/dev/null 2>&1 && dpkg -s "$ID" >/dev/null 2>&1; then sudo apt-get remove -y "$ID"; fi
    rm -rf "$APPDIR"
    rm -f "$HOME/.local/share/applications/$ID.desktop" "$(desktop_dir)/$ID.desktop"
    say "Removed."
  fi
  exit 0
fi

# --- the newest release ------------------------------------------------------------------------------------------
say "Looking up the newest $NAME release..."
JSON="$TMP/$ID-release.json"
fetch "https://api.github.com/repos/$REPO/releases/latest" "$JSON" || die "Could not reach GitHub. Check your internet connection and try again."
asset() { grep -o '"browser_download_url": *"[^"]*"' "$JSON" | sed 's/.*"\(https[^"]*\)"/\1/' | grep -E -e "$1" | head -n 1; }
VERSION="$(grep -o '"tag_name": *"[^"]*"' "$JSON" | head -n 1 | sed 's/.*"v\{0,1\}\([^"]*\)"/\1/')"
[ -n "$VERSION" ] || die "GitHub did not list a release yet. See $HELP"

# --- macOS ---------------------------------------------------------------------------------------------------------
if [ "$OS" = "Darwin" ]; then
  case "$ARCH" in arm64) PAT='-arm64\.pkg$' ;; *) PAT='-x64\.pkg$' ;; esac
  URL="$(asset "$PAT")"
  [ -n "$URL" ] || die "This release has no installer for your Mac yet. See $HELP"
  PKG="$TMP/$ID-$VERSION.pkg"
  say "Downloading $NAME $VERSION for your Mac..."
  fetch "$URL" "$PKG"
  say "Installing (macOS asks for your password: this also installs the virtual microphone)..."
  if ! sudo installer -pkg "$PKG" -target /; then
    say ""
    say "The install needs your password, which only you can type. Open the Terminal app and run:"
    say "  sudo installer -pkg \"$PKG\" -target /"
    exit 1
  fi
  ln -sfn "/Applications/$NAME.app" "$HOME/Desktop/$NAME" 2>/dev/null || true
  rm -f "$PKG"
  say ""
  say "$NAME $VERSION is installed in /Applications, with a link on your Desktop."
  say "The first time it opens, macOS may say it is from an unidentified developer:"
  say "open System Settings > Privacy & Security and click Open Anyway. Help: $HELP"
  [ "$NOLAUNCH" = 1 ] || open -a "/Applications/$NAME.app" || true
  exit 0
fi

# --- Linux ---------------------------------------------------------------------------------------------------------
[ "$OS" = "Linux" ] || die "This installer is for macOS and Linux. On Windows use install.ps1."
case "$ARCH" in x86_64|amd64) ;; *) die "Only 64-bit Intel/AMD Linux is supported for now (this computer is $ARCH)." ;; esac

if command -v apt-get >/dev/null 2>&1 && command -v sudo >/dev/null 2>&1; then
  URL="$(asset '_amd64\.deb$')"
  if [ -n "$URL" ]; then
    DEB="$TMP/${ID}_${VERSION}_amd64.deb"
    say "Downloading $NAME $VERSION..."
    fetch "$URL" "$DEB"
    say "Installing with apt (asks for your password)..."
    if sudo apt-get install -y "$DEB"; then
      rm -f "$DEB"
      DESK="$(desktop_dir)"
      if [ -d "$DESK" ] && [ -f "/usr/share/applications/$ID.desktop" ]; then
        cp "/usr/share/applications/$ID.desktop" "$DESK/$ID.desktop" && chmod +x "$DESK/$ID.desktop" || true
      fi
      say "$NAME $VERSION is installed. Help: $HELP"
      [ "$NOLAUNCH" = 1 ] || (nohup "$ID" >/dev/null 2>&1 &) || true
      exit 0
    fi
    say "apt could not install the package; using the AppImage instead."
  fi
fi

URL="$(asset 'x86_64\.AppImage$')"
[ -n "$URL" ] || die "This release has no Linux download yet. See $HELP"
mkdir -p "$APPDIR"
say "Downloading $NAME $VERSION (AppImage)..."
fetch "$URL" "$APPDIR/$ID.AppImage.part"
mv "$APPDIR/$ID.AppImage.part" "$APPDIR/$ID.AppImage"
chmod +x "$APPDIR/$ID.AppImage"
fetch "https://raw.githubusercontent.com/$REPO/main/assets/icon.png" "$APPDIR/icon.png" || true
ENTRY="[Desktop Entry]
Type=Application
Name=$NAME
Comment=Live speech translation with ALO, from Transformaiton.net
Exec=\"$APPDIR/$ID.AppImage\" %U
Icon=$APPDIR/icon.png
Categories=AudioVideo;Utility;
Terminal=false"
mkdir -p "$HOME/.local/share/applications"
printf '%s\n' "$ENTRY" > "$HOME/.local/share/applications/$ID.desktop"
DESK="$(desktop_dir)"
if [ -d "$DESK" ]; then printf '%s\n' "$ENTRY" > "$DESK/$ID.desktop"; chmod +x "$DESK/$ID.desktop"; fi
say "$NAME $VERSION is installed in $APPDIR, with a menu entry and a Desktop launcher."
say "If it does not open, install FUSE 2 (Ubuntu: sudo apt install libfuse2t64) and PulseAudio tools (sudo apt install pulseaudio-utils)."
say "Help: $HELP"
[ "$NOLAUNCH" = 1 ] || (nohup "$APPDIR/$ID.AppImage" >/dev/null 2>&1 &) || true
