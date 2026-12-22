/**
 * Compile `*.module.css` imports into JavaScript for the client bundle.
 *
 * The client ships as one CommonJS file injected as a plain `<script>`, so it
 * cannot link a stylesheet the way a bundled web app can. This plugin turns each
 * CSS module into a JavaScript module that (a) injects its compiled CSS into the
 * document exactly once and (b) default-exports the hashed class-name map, which
 * is what `import css from './X.module.css'` expects.
 *
 * Hashing comes from lightningcss's own CSS Modules implementation, so two
 * components can both call a class `.row` without colliding — the same guarantee
 * the host's own CSS modules rely on.
 *
 * @module scripts/css-modules
 */
import { readFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { transform } from 'lightningcss'

/**
 * Build the esbuild plugin.
 * @param options - `root` anchors the injected ids, `pkg` labels the style tag.
 * @returns an esbuild plugin object.
 */
export function cssModulesPlugin({ root, pkg: _pkg, collectStylesheets }) {
  return {
    name: 'css-modules',
    setup(build) {
      // A CSS module is resolved to a project-relative id and handed to its own
      // namespace, so esbuild's normal CSS pipeline never sees it. The id is
      // relative on purpose: esbuild stamps each plugin-namespace module with a
      // `// <path>` comment, and an absolute one would bake the checkout
      // directory into the committed bundle.
      build.onResolve({ filter: /\.module\.css$/ }, (args) => ({
        path: relative(root, resolve(dirname(args.importer), args.path)).split(sep).join('/'),
        namespace: 'css-module',
      }))

      build.onLoad({ filter: /.*/, namespace: 'css-module' }, (args) => {
        // The id doubles as the hash seed. lightningcss derives `[hash]` from
        // the whole file name it is given, so a machine-specific one would make
        // the committed `lib/client.js` differ per checkout and fail
        // `build.mjs --check` everywhere but the machine that built it.
        // `[content-hash]` comes from the rules instead, which keeps the bundle
        // byte-identical while still separating two files that happen to share
        // a class name.
        const id = args.path
        const compiled = transform({
          filename: id,
          code: readFileSync(join(root, id)),
          minify: true,
          cssModules: { pattern: '[content-hash]_[local]' },
        })
        /** `composes` chains are flattened onto the emitted class name. */
        const classes = {}
        // lightningcss returns the map in hash-table order, which differs between
        // runs. Sorting the keys keeps the bundle byte-identical across builds,
        // which is what `build.mjs --check` (and any review diff) relies on.
        for (const local of Object.keys(compiled.exports).sort()) {
          const value = compiled.exports[local]
          classes[local] = [value.name, ...value.composes].join(' ')
        }
        // Styles are NOT injected at module import time. Official DSH client
        // modules publish compiled CSS through `meta().stylesheets` so the
        // shell's DocumentStyles manager installs, orders, scopes and removes
        // them cleanly. Side-effect <style> tags survive HMR/unload and can
        // stack up across reloads, slowing the settings page and applying
        // stale rules. The build script collects `stylesheets` from a sidecar
        // manifest and emits `meta()` in the envelope.
        if (collectStylesheets !== undefined) {
          collectStylesheets.set(id, compiled.code.toString())
        }
        const contents = [
          `export default ${JSON.stringify(classes)}`,
        ].join('\n')
        // `resolveDir` and `watchFiles` still need the real location; only the
        // generated module's own identity is relative.
        const absolute = join(root, id)
        return { contents, loader: 'js', resolveDir: dirname(absolute), watchFiles: [absolute] }
      })
    },
  }
}

/**
 * Guard against a basename collision making two stylesheets indistinguishable.
 *
 * Ids are relative paths, so this is only a coarse check; it exists because a
 * duplicate id would silently drop the second stylesheet at runtime.
 * @param files - absolute paths of every CSS module in the build.
 * @returns the duplicate ids, empty when all are unique.
 */
export function duplicateIds(files) {
  const names = files.map((file) => basename(file))
  return names.filter((name, index) => names.indexOf(name) !== index)
}
