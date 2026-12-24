# Building Jago Repeat

Use Windows x64 and Microsoft Edge WebView2 Runtime. Install Node.js for the browser build and the .NET Framework C# compiler for the Windows host.

From this repository, run **Build.ps1** in PowerShell. The wrapper uses the included WebView2 SDK. Edit the files under **Source**, then rebuild; generated HTML is build output.

Keep licence notices with redistributed code and binaries.

## Refresher checks

Run `node --test Source/Tests/focus.test.cjs`. With Playwright and Edge available, run `node Source/Tests/refresher-browser.cjs`. That test also expects the Wobble, Material and World repositories beside this one, with their generated index pages, for real adapter checks. `REPEAT_TEST_OUTPUT` chooses an evidence directory; all browser profiles are isolated.

For Windows, copy `Source/Native-probes/refresher.js` to `probe.js` in a new test directory. Set `JAGO_SUITE_ROOT` to a private test location and launch the built app with `--suite-test` and that directory. Never use a real project profile for testing.

## Canvas authoring checks

With Playwright and Edge available, run node Source/Tests/canvas-authoring.cjs. REPEAT_TEST_OUTPUT selects an isolated evidence folder. Source/Native-probes/canvas-authoring.js extends the existing isolated native probe with grouped duplication, Undo and save/reopen checks.

## Group motion checks

Run node --test Source/Tests/group-motion.test.cjs. With Playwright/Edge available, run Source/Tests/motion-browser.cjs and Source/Tests/export-checks.cjs with node. REPEAT_TEST_OUTPUT chooses an isolated evidence folder. Source/Native-probes/group-motion.js extends the native isolated probe. Media checks exercise actual PNG/GIF/video exports; browser codecs remain environment-dependent.

## Interface

`Source/Web/index.html` is the whole static page and `look.css` is its only stylesheet. Engine modules bind to its ids and do not build their own toolbars. `workspace.js` connects layout and framing behaviour, `palette.js` recolours SVG artwork, and `shell.js` runs tasks, the inspector, dials, Find and menus. Give a new control a place in `index.html`.

With Playwright and Edge available, run `node Source/Tests/workspace-browser.cjs`. `JAGO_SHOTS` names an existing folder for screenshots. `Source/Native-probes/workspace.js` is the Windows equivalent.

## Symmetry, things and plates

`symmetry-engine.js` holds the seventeen wallpaper groups as plain data: the moves that fill one cell, and the smallest patch whose copies cover the plane once. `node --test Source/Tests/symmetry.test.cjs` proves both for every group. `symmetry.js` is the Symmetry layout: a placement there is a copy of one position stored on the artwork (`symX`, `symY`, as fractions of a cell), so dragging any copy goes back through its move. Square and triangular groups decide the tile height. Kaleidoscope clips the artwork to the patch and gives each placement that piece as `img`.

`things.js` draws the objects in Check from their shapes; add one by giving it a name, a pattern size and a `draw`. `plate-engine.js` reads each pixel as one ink or the soft edge between two. Run `node Source/Tests/symmetry-browser.cjs` after changing any of them.

Examples live in `pattern-studies.js`. Add new ones at the end (their place in the list is an identity), then add a matching picture to `study-previews.js` drawn with `rasterTile`, and put the index in the picker's display order.
