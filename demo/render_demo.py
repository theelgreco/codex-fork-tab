#!/usr/bin/env python3

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


WIDTH, HEIGHT = 1200, 675
FPS = 12
DURATION = 11.0
ROOT = Path(__file__).resolve().parent
FRAMES = ROOT / "frames"

BG = "#090b10"
WINDOW = "#11141c"
PANEL = "#0c0f15"
BORDER = "#282d39"
TEXT = "#e8eaf0"
MUTED = "#8d93a3"
ACCENT = "#65d7a5"
PURPLE = "#b59cff"
BLUE = "#72b7ff"
YELLOW = "#f3c969"

FONT_REGULAR = "/Library/Fonts/SF-Pro-Text-Medium.otf"
FONT_BOLD = "/Library/Fonts/SF-Pro-Display-Bold.otf"
FONT_MONO = "/System/Library/Fonts/SFNSMono.ttf"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


TITLE = font(FONT_BOLD, 27)
UI = font(FONT_REGULAR, 19)
UI_SMALL = font(FONT_REGULAR, 16)
MONO = font(FONT_MONO, 21)
MONO_SMALL = font(FONT_MONO, 17)
TAG = font(FONT_BOLD, 17)
HERO = font(FONT_BOLD, 31)


def ease(value: float) -> float:
    value = max(0.0, min(1.0, value))
    return 1 - (1 - value) ** 3


def fade(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, fill: str, typeface, alpha: float) -> None:
    rgb = tuple(int(fill[i : i + 2], 16) for i in (1, 3, 5))
    draw.text(xy, text, font=typeface, fill=(*rgb, int(255 * max(0, min(1, alpha)))))


def rounded(draw: ImageDraw.ImageDraw, box, radius: int, fill: str, outline: str | None = None, width: int = 1) -> None:
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def terminal_line(draw, x, y, prefix, text, prefix_color=ACCENT, text_color=TEXT, typeface=MONO):
    draw.text((x, y), prefix, font=typeface, fill=prefix_color)
    prefix_width = draw.textlength(prefix, font=typeface)
    draw.text((x + prefix_width, y), text, font=typeface, fill=text_color)


def draw_frame(index: int) -> Image.Image:
    t = index / FPS
    image = Image.new("RGBA", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(image, "RGBA")

    # Soft background glows.
    draw.ellipse((-220, -260, 480, 440), fill=(91, 63, 190, 32))
    draw.ellipse((820, 360, 1450, 940), fill=(45, 181, 135, 24))

    draw.text((48, 31), "codex-fork-tab", font=TITLE, fill=TEXT)
    rounded(draw, (989, 28, 1152, 65), 18, "#18251f", "#315946")
    draw.text((1013, 36), "OPEN SOURCE", font=TAG, fill=ACCENT)

    # App shell.
    rounded(draw, (48, 88, 1152, 588), 15, WINDOW, BORDER, 2)
    draw.rounded_rectangle((49, 89, 1151, 135), radius=14, fill="#171a23")
    draw.rectangle((49, 119, 1151, 135), fill="#171a23")
    for dot_x, color in [(72, "#ff6159"), (94, "#ffbd2e"), (116, "#28c840")]:
        draw.ellipse((dot_x - 6, 106 - 6, dot_x + 6, 106 + 6), fill=color)

    fork_progress = ease((t - 3.55) / 0.55)
    first_tab_width = int(294 - 30 * fork_progress)
    draw.rectangle((151, 89, 151 + first_tab_width, 135), fill="#222631")
    draw.text((173, 100), "●  Codex · launch-api", font=UI_SMALL, fill=TEXT)
    draw.line((151, 134, 151 + first_tab_width, 134), fill=PURPLE, width=2)

    if fork_progress > 0:
        tab_x = int(470 - 175 * fork_progress)
        tab_alpha = int(255 * fork_progress)
        draw.rectangle((tab_x, 89, tab_x + 286, 135), fill=(24, 39, 33, tab_alpha))
        draw.text((tab_x + 18, 100), "⑂  Codex fork · launch-api", font=UI_SMALL, fill=(*tuple(int(ACCENT[i:i+2], 16) for i in (1,3,5)), tab_alpha))
        if t >= 4.25:
            draw.line((tab_x, 134, tab_x + 286, 134), fill=ACCENT, width=2)

    draw.rectangle((49, 136, 1151, 587), fill=PANEL)

    # Source terminal content.
    x, y = 83, 168
    terminal_line(draw, x, y, "╭─ ", "Codex  ·  gpt-5.6-sol", PURPLE, TEXT, MONO_SMALL)
    terminal_line(draw, x, y + 31, "╰─ ", "~/Projects/launch-api", PURPLE, MUTED, MONO_SMALL)
    draw.text((x, y + 79), "›", font=MONO, fill=BLUE)
    prompt = "Fork this chat into a new terminal tab."
    typed = max(0, min(len(prompt), int((t - 0.55) * 26)))
    draw.text((x + 29, y + 79), prompt[:typed], font=MONO, fill=TEXT)

    if t >= 2.2:
        progress = ease((t - 2.2) / 0.35)
        fade(draw, (x, y + 127), "●", ACCENT, MONO, progress)
        fade(draw, (x + 29, y + 127), "Running codex-fork-tab", TEXT, MONO, progress)
    if t >= 3.12:
        progress = ease((t - 3.12) / 0.35)
        fade(draw, (x, y + 173), "✓", ACCENT, MONO, progress)
        fade(draw, (x + 29, y + 173), "Opened an exact fork in a new terminal tab", TEXT, MONO, progress)

    # Fork terminal takes over the content area after its tab opens.
    fork_content = ease((t - 4.18) / 0.5)
    if fork_content > 0:
        overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay, "RGBA")
        overlay_draw.rectangle((50, 137, 1150, 586), fill=(12, 15, 21, int(255 * fork_content)))
        image = Image.alpha_composite(image, overlay)
        draw = ImageDraw.Draw(image, "RGBA")
        a = fork_content
        fade(draw, (x, y), "╭─ Codex fork", ACCENT, MONO_SMALL, a)
        fade(draw, (x, y + 31), "├─ Forked from  019ff4a0…79d02", MUTED, MONO_SMALL, a)
        fade(draw, (x, y + 62), "╰─ ~/Projects/launch-api", MUTED, MONO_SMALL, a)
        fade(draw, (x, y + 118), "✓", ACCENT, MONO, a)
        fade(draw, (x + 29, y + 118), "Same history loaded", TEXT, MONO, a)
        fade(draw, (x, y + 164), "›", BLUE, MONO, a)
        fork_prompt = "Explore a parallel approach…"
        visible = max(0, min(len(fork_prompt), int((t - 5.0) * 22)))
        fade(draw, (x + 29, y + 164), fork_prompt[:visible], TEXT, MONO, a)

    # Closing message.
    outro = ease((t - 6.45) / 0.55)
    if outro > 0:
        rounded(draw, (282, 470, 918, 555), 18, "#151a22", "#315946", 1)
        draw.ellipse((309, 493, 345, 529), fill="#1d3b30", outline="#3a8064", width=1)
        draw.line((320, 510, 335, 510), fill=ACCENT, width=2)
        draw.line((330, 503, 337, 510, 330, 517), fill=ACCENT, width=2)
        fade(draw, (365, 485), "Fork ready", ACCENT, TITLE, outro)
        fade(draw, (365, 520), "Same context  ·  New direction  ·  Original stays open", TEXT, UI_SMALL, outro)
        fade(draw, (426, 610), "github.com/theelgreco/codex-fork-tab", MUTED, UI_SMALL, outro)

    return image.convert("RGB")


def main() -> None:
    FRAMES.mkdir(parents=True, exist_ok=True)
    for existing_frame in FRAMES.glob("frame-*.png"):
        existing_frame.unlink()
    frame_count = math.ceil(DURATION * FPS)
    for index in range(frame_count):
        draw_frame(index).save(FRAMES / f"frame-{index:04d}.png", optimize=True)
    draw_frame(int(8.5 * FPS)).save(ROOT / "preview.png", optimize=True)
    print(f"Rendered {frame_count} frames to {FRAMES}")


if __name__ == "__main__":
    main()
