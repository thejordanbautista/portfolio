# Accessibility Checker for HTML

Find missing labels, broken ARIA references and unnamed controls without leaving your editor. The same 23 checks run in [the browser](https://jordanbautistalazo.com/accessibility-checker/) and [on the command line](https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker).

Open an HTML file and start typing. Hover over a warning or press F8 to visit the next one. Use **Quick Fix** on a positive tabindex to restore document order or on a missing image alternative only when the image is decorative. Descriptions stay yours to write.

Run **Accessibility Checker: Check Current HTML File** to check immediately. Auto mode treats a leading doctype, html, head or body tag as a page, after whitespace and comments. Other files are fragments. Set `htmlAccessibility.mode` to `page` or `fragment` to override this. Set `htmlAccessibility.ignore` to an array of rule IDs to skip.

Checks run locally on open HTML documents up to 512 KiB. The editor shows the first 200 findings. It does not render markup, run scripts, collect telemetry or upload code. Check styles, interactions, keyboard access and screen reader behavior in the running app.
