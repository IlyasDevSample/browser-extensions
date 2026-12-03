# WhatColor

A color picker for any web page, made as a companion to the WhatFont clone.

- **Pick a color**: opens Chrome's eyedropper (with a magnifier) to sample any pixel on screen. The HEX is copied to the clipboard automatically.
- **Pick from the page instead**: a backup for spots where the eyedropper shows wrong colors. That can happen on Windows with display scaling. Hover anything to see its color, then click to pick it. It reads colors from the page itself:
  - text: the text color
  - images: the actual pixel
  - videos: the current frame
  - everything else: the background color, blended with any see-through highlights on top

  Some sites block reading their images; the tooltip says so when that happens.
- **Values**: shows HEX, RGB and HSL, plus contrast against white and black. Click any value to copy it.
- **History**: keeps your last 16 picks. Chrome stores them separately for each site.
- **Page colors**: scans the page for the text, background, border and SVG colors it uses, most-used first.
- Drag the panel by its header. Press `Esc` or click × to close.

## Bookmarklet (works even if extensions are blocked)
1. Open `bookmarklet.html` in Chrome.
2. Drag the **WhatColor** button to your bookmarks bar.
3. Click it on any page.

Bookmarklets can't run on Chrome's own pages (New Tab, `chrome://`).

## Extension (only if your org allows Developer mode)
Go to `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `extension/`. Then use the toolbar icon or press `Alt+Shift+C`.

## Editing
Change `src/whatcolor.js`, then run `node build.js`. Delete the old bookmark and drag the button onto the bar again, because a bookmarklet keeps its own copy of the code.
