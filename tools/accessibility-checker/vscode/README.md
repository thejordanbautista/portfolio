# Accessibility Checker for HTML

Find low contrast, missing labels, broken table headers and invalid ARIA states as you edit HTML. The same 30 checks run in [the browser](https://jordanbautistalazo.com/accessibility-checker/) and [on the command line](https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker).

Open an HTML file and start typing. Hover over a warning or press F8 to visit the next one. Open **Quick Fix** to review a suggested color, correct column scope or restore natural tab order. For supported elements you can type your own visible field label, accessible name, image description or frame title. Choose empty alt text only for purely decorative images.

Try `<p style="background:white;color:#777">Friday</p>`. The suggested foreground meets the normal-text threshold for that inline pair. The [contrast guide](https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker#how-contrast-works) explains supported colors, font assumptions and limits.

Run **Accessibility Checker: Check Current HTML File** to check immediately. Auto mode treats a leading doctype, html, head or body tag as a page, after whitespace and comments. Other files are fragments. Set `htmlAccessibility.mode` to `page` or `fragment` to override this. Set `htmlAccessibility.ignore` to an array of rule IDs to skip.

Checks run locally on open HTML documents up to 512 KiB. The editor shows the first 200 findings. It does not render markup, run scripts, collect telemetry or upload code. Check styles, interactions, keyboard access and screen reader behavior in the running app.
