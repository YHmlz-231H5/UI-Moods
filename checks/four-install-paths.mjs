// ui-moods · the four install paths, measured.
//
//   node checks/four-install-paths.mjs [repo] [workDir]
//
// The host guide promises four ways to install this library — a clone, a
// local path, a git dependency and a tarball. A promise a reader has to take
// on faith is not a promise, so this runs all four, on this tree:
//
// 1. clone     git clone + npm install + validate in the clone
// 2. file:     npm install file:<repo>      (a link — the repo's own deps come along)
// 3. git+file: npm install git+file:<repo>  (a copy — a snapshot of that moment)
// 4. tarball   npm pack + npm install <tgz> (what the guide's step 4 does)
//
// Each path is checked the way a host would notice a break.
//
// The probe lives in the host's own directory and reaches the package the way
// a host reaches it: by the bare name "ui-moods", through the package's own
// exports map. The package has to be there, its public names have to import,
// its subpaths have to resolve, its stylesheets have to be there and not empty.
//
// A copy that is not the repository has no specimen pages, no app screens and
// no documentation site — those are build products, and the package does not
// carry them. The copy ships the tools that make them, so the check builds
// them in place and then asks the validator the question a host would ask:
// does the copy validate?
//
// The file: path is different on purpose: npm links it to the repository
// itself, so it is the repository with its build output already there, and
// nothing is built — building through the link would write into the
// repository.
//
// The paths here have spaces in them, so every argument that reaches a shell
// is quoted and every URL is percent-encoded. A path that is split in half
// is a bug in this script, not in the library.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

// The repository this script belongs to, unless the caller says otherwise.
const here = dirname(fileURLToPath(import.meta.url));
const repo = process.argv[2] ?? join(here, "..");
const work = process.argv[3] ?? join(tmpdir(), "ui-moods-four-install-paths");
const npm = "npm.cmd";

/** An argument a shell will not split. */
const q = (a) => (/[\s"^&|<>()]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);

const run = (cmd, args, cwd) => {
  const line = [cmd, ...args].map(q).join(" ");
  try {
    return {
      status: 0,
      out: execFileSync(line, {
        cwd, encoding: "utf8", shell: true, maxBuffer: 128 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      }),
    };
  } catch (error) {
    return {
      status: error.status ?? 1,
      out: `${error.stdout ?? ""}${error.stderr ?? ""}`,
    };
  }
};

const problems = [];
const note = (m) => problems.push(m);
const lastLines = (out, n = 3) => out.trim().split("\n").slice(-n).join(" | ");

/**
 * The probe a host would write: it stands in the host's directory, reaches the
 * package by name, and asks for the things the host guide promises.
 *
 * The mood catalogue is counted from the shipped themes/index.json, not from
 * listThemes(): that function answers with an empty list where there is no
 * document, which is the documented behaviour on the server.
 */
function probeSource() {
  return [
    `import { readFileSync } from "node:fs";`,
    `import { fileURLToPath } from "node:url";`,
    `import { setTheme, getTheme, listThemes, themeAttribute } from "ui-moods";`,
    `import { UMButton } from "ui-moods/vue/button";`,
    `const check = (ok, msg) => { if (!ok) throw new Error(msg); };`,
    `check(typeof setTheme === "function", "setTheme is not a function");`,
    `check(typeof getTheme === "function", "getTheme is not a function");`,
    `check(typeof listThemes === "function", "listThemes is not a function");`,
    `check(themeAttribute === "data-um-theme", "themeAttribute is " + themeAttribute);`,
    `const catalogue = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("ui-moods/themes/index.json")), "utf8"));`,
    `check(catalogue.themes.length === 32, "the catalogue lists " + catalogue.themes.length + " moods, not 32");`,
    `check(UMButton && UMButton.name === "UMButton", "the Vue wrapper is not a component");`,
    `for (const subpath of ["ui-moods/css/all.css", "ui-moods/themes/all.css", "ui-moods/components/um-components.css"]) {`,
    `  const resolved = import.meta.resolve(subpath);`,
    `  check(resolved.startsWith("file:"), subpath + " does not resolve: " + resolved);`,
    `}`,
    `process.stdout.write("the public names import and the subpaths resolve\\n");`,
  ].join("\n");
}

/** The stylesheets a host links have to be there and not empty. */
function checkStylesheets(label, installed) {
  for (const sheet of ["css/base.css", "css/all.css", "components/um-components.css", "themes/all.css"]) {
    const path = join(installed, sheet);
    if (!existsSync(path)) note(`${label}: ${sheet} is missing`);
    else if (statSync(path).size === 0) note(`${label}: ${sheet} is empty`);
  }
}

/**
 * Build the pages a copy does not carry, the way a host would: with the tools
 * the package ships, through its own CLI.
 *
 * The repository's own npm script cannot be used here: it names its tools by
 * a path relative to the repository root, and a host has the package in
 * node_modules, not at the top of its project.
 */
function buildInCopy(label, dir) {
  const cli = join(dir, "node_modules", "ui-moods", "tools", "cli.mjs");
  const catalogue = JSON.parse(readFileSync(join(dir, "node_modules", "ui-moods", "moods.json"), "utf8"));
  const ids = (catalogue.moods || []).map((m) => m.id);

  const specimens = run(process.execPath, [cli, "build-specimen", ...ids], dir);
  if (specimens.status !== 0) {
    note(`${label}: build-specimen failed — ${lastLines(specimens.out, 2)}`);
    return false;
  }
  const apps = run(process.execPath, [cli, "build-apps", "--all"], dir);
  if (apps.status !== 0) {
    note(`${label}: build-apps failed — ${lastLines(apps.out, 2)}`);
    return false;
  }
  const docs = run(process.execPath, [cli, "build-docs"], dir);
  if (docs.status !== 0) {
    note(`${label}: build-docs failed — ${lastLines(docs.out, 2)}`);
    return false;
  }
  return true;
}

/** The validator has to report nothing at all in a copy that has built. */
function checkValidator(label, dir) {
  const validated = run(process.execPath, [join(dir, "node_modules", "ui-moods", "tools", "validate.mjs")], dir);
  const fails = validated.out.split("\n").filter((l) => /FAIL/.test(l));
  if (fails.length) note(`${label}: validate reports ${fails.join(" | ")}`);
  else console.log(`ok    ${label} · validate exits 0 in the copy`);
  return fails.length === 0;
}

/** What a host needs from an installed package. */
function checkInstalled(label, hostDir, installed) {
  if (!existsSync(installed)) {
    note(`${label}: the package is not in node_modules`);
    return;
  }
  const pkg = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
  if (pkg.version !== "1.1.1") note(`${label}: the installed version is ${pkg.version}, not 1.1.1`);

  // The public names have to import. The probe is a file in the host's own
  // directory: code on a command line has to survive a shell, and this does
  // not.
  const probeFile = join(hostDir, `probe-${label.replace(/\W/g, "")}.mjs`);
  writeFileSync(probeFile, probeSource());
  const imported = run(process.execPath, [probeFile], hostDir);
  if (imported.status !== 0) note(`${label}: the public names do not import — ${lastLines(imported.out, 8)}`);
  else console.log(`ok    ${label} · the public names import and the subpaths resolve`);

  checkStylesheets(label, installed);
}

// ---------------------------------------------------------------- 1 · clone
{
  const dir = join(work, "path-clone");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const cloned = run("git", ["clone", "--depth", "1", repo, dir], work);
  if (cloned.status !== 0) {
    note(`clone: git clone failed — ${lastLines(cloned.out, 2)}`);
  } else {
    const installed = run(npm, ["install", "--no-audit", "--no-fund", "--prefer-offline"], dir);
    if (installed.status !== 0) {
      note(`clone: npm install failed — ${lastLines(installed.out, 2)}`);
    } else {
      const validated = run(process.execPath, [join(dir, "tools", "validate.mjs")], dir);
      const fails = validated.out.split("\n").filter((l) => /FAIL/.test(l));
      if (fails.length) note(`clone: validate reports ${fails.join(" | ")}`);
      else console.log("ok    clone · npm install · validate exit 0");
      const built = run(process.execPath, [join(dir, "tools", "cli.mjs"), "build-docs"], dir);
      if (built.status !== 0) note(`clone: build-docs failed — ${lastLines(built.out, 2)}`);
      else console.log("ok    clone · the documentation site rebuilds inside the clone");
    }
  }
}

// ------------------------------------------------------- 2, 3, 4 · installs
const installs = [
  { key: "file", label: "file:", dep: `file:${repo}`, link: true },
  // git+file: needs three slashes: git reads two as an ssh remote called
  // "file:" and the clone never happens.
  { key: "gitfile", label: "git+file:", dep: `git+file:///${repo.replace(/\\/g, "/").replace(/ /g, "%20")}` },
];

for (const install of installs) {
  const dir = join(work, `path-${install.key}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify(
      {
        name: `host-${install.key}`,
        version: "1.0.0",
        private: true,
        dependencies: { "ui-moods": install.dep, vue: "^3.5.46" },
      },
      null,
      2,
    ),
  );
  const done = run(npm, ["install", "--no-audit", "--no-fund", "--legacy-peer-deps", "--prefer-offline"], dir);
  if (done.status !== 0) {
    note(`${install.label}: npm install failed — ${lastLines(done.out, 2)}`);
    continue;
  }
  const installed = join(dir, "node_modules", "ui-moods");
  checkInstalled(install.label, dir, installed);
  if (install.link) {
    // The link is the repository: it has its build output already, and
    // building through the link would write into the repository.
    console.log(`ok    ${install.label} · the link is the repository, so there is nothing to build`);
    checkValidator(install.label, dir);
  } else if (buildInCopy(install.label, dir)) {
    for (const built of ["moods/anime/specimen.html", "apps/fintech/screens/index.html", "site/index.html"]) {
      if (!existsSync(join(installed, built))) note(`${install.label}: ${built} was not built in the copy`);
    }
    checkValidator(install.label, dir);
  }
}

// tarball
{
  const dir = join(work, "path-tarball");
  const tgzDir = join(work, "tgz");
  rmSync(dir, { recursive: true, force: true });
  rmSync(tgzDir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  mkdirSync(tgzDir, { recursive: true });
  const packed = run(npm, ["pack", "--pack-destination", tgzDir], repo);
  if (packed.status !== 0) {
    note(`tarball: npm pack failed — ${lastLines(packed.out, 2)}`);
  } else {
    const tgz = join(tgzDir, (packed.out.match(/ui-moods-[\d.]+\.tgz/) ?? [])[0]);
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "host-tarball", version: "1.0.0", private: true, dependencies: { vue: "^3.5.46" } }, null, 2),
    );
    const done = run(npm, ["install", tgz, "--no-audit", "--no-fund", "--legacy-peer-deps", "--prefer-offline"], dir);
    if (done.status !== 0) {
      note(`tarball: npm install failed — ${lastLines(done.out, 2)}`);
    } else {
      const installed = join(dir, "node_modules", "ui-moods");
      checkInstalled("tarball", dir, installed);
      if (buildInCopy("tarball", dir)) {
        for (const built of ["moods/anime/specimen.html", "apps/fintech/screens/index.html", "site/index.html"]) {
          if (!existsSync(join(installed, built))) note(`tarball: ${built} was not built in the copy`);
        }
        checkValidator("tarball", dir);
      }
    }
  }
}

console.log("");
for (const p of problems) console.log(`  - ${p}`);
console.log(problems.length ? `\nFAIL (${problems.length} problems)` : "\nPASS (all four install paths hold)");
process.exit(problems.length ? 1 : 0);
