# WhatAsset

Hover any block on a page to find the images, videos and files under the cursor, even when they're hidden behind overlays, covered by other elements, or on layers that ignore the mouse. Click to list them with **Copy URL** and **Open**.

## What it finds
| Badge | What it is |
|---|---|
| IMG | `<img>`, with the largest `srcset` / `<picture>` version when there is one |
| BG | CSS background images, including `::before` / `::after` |
| VIDEO / AUDIO | the media file URL. Streamed `blob:` videos (YouTube, Netflix…) have no direct file. |
| POSTER | a video's poster image |
| FRAME | iframes, embeds and objects |
| SVG | inline SVG icons: **Copy code** or **Open** |
| CANVAS | the canvas exported as PNG, when the site allows it |
| FILE | a link to a file (PDF, ZIP, Office docs…) or a `download` link |

## How it sees through layers
It combines what the mouse actually hits with a scan of every element on the page whose area contains the cursor. The scan includes click-through layers and content inside web components.

## Bookmarklet (works even if extensions are blocked)
1. Open `bookmarklet.html` in Chrome.
2. Drag the **WhatAsset** button to your bookmarks bar.
3. Click it on any page. Hover to see the assets, click to list them, and press `Esc` to exit.

`bookmarklet.html` also has demo blocks with hidden assets to try it on.

Bookmarklets can't run on Chrome's own pages (New Tab, `chrome://`).

## Extension (only if your org allows Developer mode)
Go to `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `extension/`. Then use the toolbar icon or press `Alt+Shift+A`.

## Editing
Change `src/whatasset.js`, then run `node build.js`. Delete the old bookmark and drag the button onto the bar again, because a bookmarklet keeps its own copy of the code.
