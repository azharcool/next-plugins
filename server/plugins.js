const fs = require("fs-extra");
const path = require("path");
const glob = require("glob");

// prepare the paths we'll be using and start clean
if (fs.existsSync(path.join(__dirname, "tmp"))) {
  fs.rmSync(path.join(__dirname, "tmp"), { recursive: true, force: true });
}
fs.mkdirpSync(path.join(__dirname, "tmp"));

// the top-level folder needs to exist for webpack to scan, even if there are no plugins
fs.mkdirpSync(path.join(__dirname, "tmp", "plugin"));

// For every plugin provided, we need to make a file within the core project that has a direct import for it.
// Avoid string replacements on absolute paths — use path utilities so this works on Windows and POSIX.
const plugins = glob.sync(path.join(__dirname, "..", "plugins", "*"));
plugins.forEach((plugin) => {
  const pluginName = path.basename(plugin);
  const pluginTmpDir = path.join(__dirname, "tmp", "plugin", pluginName);
  fs.mkdirpSync(pluginTmpDir);

  const pluginPages = glob.sync(path.join(plugin, "pages", "*"));
  pluginPages.forEach((page) => {
    const pageName = path.basename(page, path.extname(page));

    // create an import path relative to the tmp file so the generated module can re-export the plugin page
    let importPath = path.relative(pluginTmpDir, page);
    importPath = importPath.replace(/\\/g, "/"); // normalize to forward slashes for imports
    importPath = importPath.replace(/\.(tsx|ts|jsx|js)$/, "");
    if (!importPath.startsWith(".")) importPath = "./" + importPath;

    const content = `export { default } from "${importPath}"
console.info("[Plugin] '${pageName}' from ${pluginName}");`;

    fs.writeFileSync(path.join(pluginTmpDir, `${pageName}`), content);
  });

  // scan components and create import aliases under tmp/import/<pluginName>/<component>
  const pluginComponents = glob.sync(path.join(plugin, "components", "*"));
  if (pluginComponents.length) {
    const pluginImportDir = path.join(__dirname, "tmp", "import", pluginName);
    fs.mkdirpSync(pluginImportDir);
    pluginComponents.forEach((comp) => {
      const compName = path.basename(comp, path.extname(comp));

      let importPath = path.relative(pluginImportDir, comp);
      importPath = importPath.replace(/\\/g, "/");
      importPath = importPath.replace(/\.(tsx|ts|jsx|js)$/, "");
      if (!importPath.startsWith(".")) importPath = "./" + importPath;

      const content = `export { default } from "${importPath}"
console.info("[Plugin Component] '${compName}' from ${pluginName}");`;

      fs.writeFileSync(path.join(pluginImportDir, `${compName}`), content);
    });
  }
});

// generate an import manifest so webpack knows which imports to bundle
const importRoot = path.join(__dirname, "tmp", "import");
if (fs.existsSync(importRoot)) {
  const themes = fs
    .readdirSync(importRoot)
    .filter((d) => fs.statSync(path.join(importRoot, d)).isDirectory());

  const entries = themes
    .filter((t) => fs.existsSync(path.join(importRoot, t, "header")))
    .map((t) => `  "${t}": () => import("./${t}/header")`)
    .join(",\n");

  const manifestContent = `export const manifest = {
${entries}
};
`;

  fs.writeFileSync(path.join(importRoot, "manifest.js"), manifestContent);
}
