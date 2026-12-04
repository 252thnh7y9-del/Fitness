# Health & Fitness Score Calculator

A single-page calculator that scores body composition, cardio fitness, strength and balance against
published norms for your age and sex. Everything runs in the browser.

Live page: https://252thnh7y9-del.github.io/Fitness/

## Layout

```
src/                 the code you edit
  index.html         page layout and form
  css/style.css      styles
  js/*.js            scripts, loaded in the order index.html lists them
build.mjs            build script
index.html           GENERATED: the page GitHub Pages serves
assets/              GENERATED: minified app.<hash>.js and style.<hash>.css
```

## Editing

1. Edit files in `src/`. You can open `src/index.html` directly in a browser while working.
2. Build:

   ```bash
   npm install
   ```

   ```bash
   npm run build
   ```

3. Commit `src/` together with the regenerated `index.html` and `assets/`.

The build joins and minifies the scripts and the stylesheet, and puts a fingerprint of each file's
contents in its name. A changed file gets a new name, so browsers load it fresh instead of using an
old cached copy, with no force-reload needed.
