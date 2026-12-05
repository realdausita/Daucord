#!/usr/bin/env bash
#
# Daucord installer for Linux and macOS.
#
#   curl -fsSL https://raw.githubusercontent.com/realdausita/Daucord/main/install.sh | bash
#
# Builds Daucord from the official source repository on your machine, then
# shows the same menu as the Windows installer:
#   Install / Uninstall / Repair / Status / Migrate settings / Verify / Rollback
#
# The node installer it drives only touches the Discord installation you pick
# below. It never closes or starts Discord; restart Discord yourself when it
# tells you to.
#
# Environment:
#   DAUCORD_HOME   where the source checkout lives (default: ~/.local/share/daucord)

set -uo pipefail

REPO_URL="https://github.com/realdausita/Daucord.git"
BUILD_DIR="${DAUCORD_HOME:-$HOME/.local/share/daucord}"
DISCORD_DIR=""

if [ -t 1 ]; then
    BOLD=$'\033[1m'
    DIM=$'\033[2m'
    ACCENT=$'\033[38;5;141m'
    GREEN=$'\033[38;5;114m'
    RED=$'\033[38;5;203m'
    RESET=$'\033[0m'
else
    BOLD="" DIM="" ACCENT="" GREEN="" RED="" RESET=""
fi

info() { printf '%s==>%s %s\n' "$ACCENT" "$RESET" "$*"; }
ok() { printf '%s  [OK]%s %s\n' "$GREEN" "$RESET" "$*"; }
warn() { printf '%s  [!]%s %s\n' "$RED" "$RESET" "$*" >&2; }
die() { printf '%s  [ERROR]%s %s\n' "$RED" "$RESET" "$*" >&2; exit 1; }

os_name() {
    case "$(uname -s)" in
        Darwin) echo "macOS" ;;
        Linux) echo "Linux" ;;
        *) echo "unknown" ;;
    esac
}

header() {
    printf '\n'
    printf '%s  ╭──────────────────────────────────────────────╮%s\n' "$DIM" "$RESET"
    printf '%s  │  Daucord Installer                         │%s\n' "$BOLD" "$RESET"
    printf '%s  │  %s on %s  ·  %s%s\n' "$DIM" "$RESET" "$(os_name)" "${DISCORD_DIR:-no Discord folder selected}" "$RESET"
    printf '%s  ╰──────────────────────────────────────────────╯%s\n' "$DIM" "$RESET"
    printf '\n'
}

ensure_checkout() {
    if [ -d "$BUILD_DIR/.git" ]; then
        info "Updating Daucord source in $BUILD_DIR"
        git -C "$BUILD_DIR" pull --ff-only || die "git pull failed in $BUILD_DIR"
    elif [ -e "$BUILD_DIR" ]; then
        die "$BUILD_DIR already exists and is not a git checkout. Set DAUCORD_HOME to another path."
    else
        info "Cloning Daucord source into $BUILD_DIR"
        mkdir -p "$(dirname "$BUILD_DIR")"
        git clone --depth 1 "$REPO_URL" "$BUILD_DIR" || die "git clone failed"
    fi
}

ensure_build() {
    command -v git >/dev/null 2>&1 || die "git is required but was not found in PATH."
    command -v node >/dev/null 2>&1 || die "Node.js 18 or newer is required but was not found in PATH."

    if ! command -v pnpm >/dev/null 2>&1; then
        info "Enabling pnpm through corepack"
        corepack enable >/dev/null 2>&1 || die "corepack enable failed; install pnpm manually."
    fi

    info "Installing dependencies and building (this only happens on first run and after updates)"
    (cd "$BUILD_DIR" && pnpm install --frozen-lockfile && pnpm build) || die "Build failed."
    ok "Build ready: $BUILD_DIR/dist/patcher.js"
}

candidate_dirs() {
    if [ "$(os_name)" = "macOS" ]; then
        printf '%s\n' \
            "/Applications/Discord.app/Contents/Resources" \
            "/Applications/Discord PTB.app/Contents/Resources" \
            "/Applications/Discord Canary.app/Contents/Resources" \
            "$HOME/Applications/Discord.app/Contents/Resources"
    else
        printf '%s\n' \
            "${XDG_CONFIG_HOME:-$HOME/.config}/discord" \
            "${XDG_CONFIG_HOME:-$HOME/.config}/discordptb" \
            "${XDG_CONFIG_HOME:-$HOME/.config}/discordcanary" \
            "${XDG_CONFIG_HOME:-$HOME/.config}/discorddevelopment" \
            "$HOME/.local/share/flatpak/app/com.discordapp.Discord/current/active/files/discord" \
            "$HOME/.local/share/flatpak/app/com.discordapp.DiscordPTB/current/active/files/discord" \
            "$HOME/.local/share/flatpak/app/com.discordapp.DiscordCanary/current/active/files/discord" \
            "/usr/share/discord" \
            "/usr/share/discord/resources" \
            "/opt/Discord/resources"
    fi
}

is_discord_dir() {
    [ -d "$1" ] && { [ -e "$1/app.asar" ] || ls "$1"/app-*/resources >/dev/null 2>&1; }
}

choose_discord_dir() {
    local found=()
    while IFS= read -r dir; do
        if is_discord_dir "$dir"; then
            found+=("$dir")
        fi
    done < <(candidate_dirs)

    if [ "${#found[@]}" -eq 1 ]; then
        DISCORD_DIR="${found[0]}"
        ok "Found Discord: $DISCORD_DIR"
        return
    fi

    if [ "${#found[@]}" -gt 1 ]; then
        printf '\n%sSelect a Discord installation:%s\n' "$BOLD" "$RESET"
        local i=1
        for dir in "${found[@]}"; do
            printf '  %s) %s%s\n' "$i" "$dir" "$RESET"
            i=$((i + 1))
        done
        printf '  %s) %sEnter a custom path%s\n' "${#found[@]}" "$BOLD" "$RESET"
        printf '%s> %s' "$ACCENT" "$RESET"
        read -r choice
        if [ "$choice" -ge 1 ] && [ "$choice" -le "${#found[@]}" ]; then
            DISCORD_DIR="${found[$((choice - 1))]}"
            return
        fi
    fi

    printf '\nNo Discord installation was detected automatically.\n'
    printf 'Enter the Discord folder (the one containing app-* folders, or the macOS Resources folder): '
    read -r DISCORD_DIR
    [ -n "$DISCORD_DIR" ] || die "No Discord folder given."
    is_discord_dir "$DISCORD_DIR" || warn "That folder does not look like a Discord install; the node installer will complain if it is wrong."
}

run_installer() {
    local cmd="$1"
    info "${cmd}"
    node "$BUILD_DIR/installer/daucord-installer.mjs" "$cmd" --discord-dir "$DISCORD_DIR"
    printf '\nPress Enter to continue...'
    read -r _ || true
}

menu() {
    while true; do
        clear
        header
        printf '  %s1%s  Install Daucord\n' "$GREEN" "$RESET"
        printf '  %s2%s  Uninstall\n' "$RESET" "$RESET"
        printf '  %s3%s  Repair\n' "$RESET" "$RESET"
        printf '  %s4%s  Status\n' "$RESET" "$RESET"
        printf '  %s5%s  Migrate settings\n' "$RESET" "$RESET"
        printf '  %s6%s  Verify\n' "$RESET" "$RESET"
        printf '  %s7%s  Rollback\n' "$RESET" "$RESET"
        printf '  %s0%s  Exit\n' "$DIM" "$RESET"
        printf '\n  %s%s %s' "$ACCENT" "Select an option" "$RESET"
        printf '%s> %s' "$ACCENT" "$RESET"
        read -r choice || break

        case "$choice" in
            1) run_installer install ;;
            2) run_installer uninstall ;;
            3) run_installer repair ;;
            4) run_installer status ;;
            5) run_installer migrate ;;
            6) run_installer verify ;;
            7) run_installer rollback ;;
            0 | q | Q) break ;;
            *) printf '\nUnknown option: %s\n' "$choice"; sleep 1 ;;
        esac
    done
}

main() {
    ensure_checkout
    ensure_build

    # Non-interactive pass-through: ./install.sh status [--discord-dir <path>]
    if [ "$#" -gt 0 ]; then
        set -- "$BUILD_DIR/installer/daucord-installer.mjs" "$@"
        exec node "$@"
    fi

    choose_discord_dir
    menu
}

main "$@"
