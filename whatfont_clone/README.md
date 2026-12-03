# WhatFont Clone

Hover any text to see which font is actually rendered. Click to pin a panel with the font stack, size, line-height, weight, style, letter-spacing and color. Click any value to copy it. Press `Esc` (or click the top bar) to exit.

## Option 1: Bookmarklet (no install, works even if extensions are blocked)
1. Open `bookmarklet.html` in Chrome.
2. Drag the blue **WhatFont** button to your bookmarks bar (`Ctrl+Shift+B` shows the bar).
3. Click the bookmark on any page. Click it again to turn it off.

Note: a few sites with a strict Content-Security-Policy block bookmarklets.

## Option 2: Unpacked extension (if Developer mode is allowed)
1. Go to `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `extension/` folder.
3. Click the toolbar icon or press `Alt+Shift+F`.

## Editing
Change `src/whatfont.js`, then run `node build.js`. That regenerates `extension/whatfont.js`, the icons and `bookmarklet.html`.

## How the font is detected
`font-family` is a fallback list, so the script goes through it in order. It picks the first family that is either a loaded web font (`document.fonts`) or an installed font. An installed font is detected when canvas text width differs from the generic fallbacks. In the panel, fonts that were skipped are struck through and the rendered one is in bold.
