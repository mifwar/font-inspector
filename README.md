# Font Inspector

A tiny Chrome (MV3) extension for inspecting typography on any page: hover text to see its font, size, line height, tracking, colour and **text decoration** (the bit Fonts Ninja misses).

## vs Fonts Ninja

On an underlined link, Fonts Ninja (top tooltip) shows no decoration. Font Inspector (bottom, pinned) reports `underline #7DDCA8` and highlights the exact text.

![Font Inspector vs Fonts Ninja on an underlined link](docs/comparison.png)

## Features

- Hover text → font family + weight/style, full `font-family` stack, size, line height (px + ratio), letter spacing, colour (any CSS colour → hex), `text-transform`, and underline/line-through style, thickness, colour and offset.
- Highlights the hovered text's line boxes.
- Click to pin the tooltip; click the font name or hex to copy, or **Copy CSS** for the whole block.
- Page clicks are swallowed while inspecting, so links don't navigate.
- `ON` badge, on-page pill and custom cursor while active.

## Install

1. `chrome://extensions` → enable **Developer mode**.
2. **Load unpacked** → pick this folder.

## Use

Click the toolbar icon or press <kbd>Alt+Shift+F</kbd>. <kbd>Esc</kbd> unpins, then exits.

## Limits

- Shows the first family in the stack, not necessarily the one actually rendering.
- Light-DOM text only (no shadow roots, `<input>`, `<textarea>`).
- Copy uses the Clipboard API, so it needs an HTTPS page.
