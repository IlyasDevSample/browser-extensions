# WhatFill

Fill web forms with your own details. Choose the **France** or **Morocco** profile, then **Fill all**, or pick one field or form.

## Set up
1. Open `bookmarklet.html` in Chrome and type your details.
2. Drag the **WhatFill** button to your bookmarks bar.
3. Click it on any page with a form. Check the result before you send: it never submits anything.

Changed your details? Delete the old bookmark and drag the button again, because a bookmarklet keeps its own copy. Use **Backup to file** if your browser clears site data.

## Panel
| Control | What it does |
|---|---|
| France / Morocco | Which phone and address to use. Guessed from the site. |
| Fill all | Fills every empty field it recognises. Green = filled, amber = not recognised or did not fit. |
| Pick field / form | Click a field to fill (and replace) it, or an empty spot inside a form to fill that form. |
| Undo | Puts the previous values back. |
| Overwrite existing values | Off by default. |
| Test content | Off by default. Also fills fields that aren't about you with sample French text (or the site's own "Ex. : …" example), picks the first option of unanswered radio groups and lists, and attaches a generated 1200 × 630 test image. |
| My details | Click to copy, for fields it can't fill. |

It understands French, English and basic Arabic labels. For anything else, add keywords and a value under **Anything else** on the setup page.

## Never filled
Passwords, card and bank fields, verification codes, captchas, search boxes, checkboxes, read-only fields, and hidden or tiny fields (traps).

With **Test content** on, consent and newsletter radios, checkboxes and non-image uploads are still left alone. Some sites upload an image as soon as it is chosen, and Undo can't take that back.

## Privacy
- Your details are **plain text inside the bookmark**, and in this browser's storage for the setup page. Chrome Sync copies bookmarks to the signed-in account.
- Nothing is sent anywhere. But the bookmarklet runs inside the page, so a malicious page could read your details when you run it, even before you fill. Only use it on sites you trust.
- A backup file is also plain text.

## Limits
- Frames from another site (many payment or sign-up widgets) can't be reached.
- Custom dropdowns that aren't a real `<select>` aren't filled. Copy from the list instead.
- Custom radio buttons and drop zones without a real input behind them aren't filled.
- Bookmarklets can't run on Chrome's own pages (New Tab, `chrome://`).

There is no extension version, to avoid a second copy of your details.

## Editing
Change `src/whatfill.js`, run `node build.js`, and drag the button again. `test.html` has tricky fields and dummy data.
