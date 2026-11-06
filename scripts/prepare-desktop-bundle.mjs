/**
 * Copies Backend + optional portable Node into src-tauri/bundle-resources
 * before `npm run tauri:build` (customer desktop installer).
 *
 * Env (optional file `Frontend/desktop.build.env`, see desktop.build.env.example):
 *   NODE_PORTABLE_DIR — folder containing node.exe (required for customer installs)
 *   REQUIRE_NODE_BUNDLE=1 — fail if node.exe was not copied (recommended for release)
 * Shell environment overrides the file.
 */
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.join(__dirname, "..");

function loadDesktopBuildEnv() {
  const configPath = path.join(frontendRoot, "desktop.build.env");
  if (!fs.existsSync(configPath)) {
    return;
  }
  const text = fs.readFileSync(configPath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === "") {
      process.env[key] = value;
    }
  }
  console.log(`Using desktop.build.env → ${configPath}`);
}

loadDesktopBuildEnv();

const backendSrc = path.join(frontendRoot, "..", "Backend");
const bundleRoot = path.join(frontendRoot, "src-tauri", "bundle-resources");
const backendDest = path.join(bundleRoot, "backend");
const nodeRoot = path.join(bundleRoot, "node");
const nodeDest = path.join(nodeRoot, "win-x64");

const SKIP_DIRS = new Set([".git", "node_modules", "uploads", "logs"]);

function shouldSkip(relPath, baseName) {
  const parts = relPath.split(path.sep);
  if (parts.some((p) => SKIP_DIRS.has(p))) return true;
  if (baseName.includes(".tmp")) return true;
  if (/^query_engine.*\.tmp\d+$/i.test(baseName)) return true;
  return false;
}

function copyRecursive(src, dest, base = src) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      const srcChild = path.join(src, name);
      const rel = path.relative(base, srcChild);
      if (shouldSkip(rel, name)) continue;
      copyRecursive(srcChild, path.join(dest, name), base);
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function rmrf(dir) {
  if (!fs.existsSync(dir)) return;
  fs.rmSync(dir, { recursive: true, force: true });
}

function runNpmCi(cwd) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  console.log("Installing backend dependencies in bundle (npm ci --omit=dev)…");
  const result = spawnSync(npm, ["ci", "--omit=dev"], {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error("npm ci failed in bundled backend folder.");
    process.exit(1);
  }
}

function runNpmScript(cwd, script) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  console.log(`Running backend npm run ${script} in bundle…`);
  const result = spawnSync(npm, ["run", script], {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error(`npm run ${script} failed in bundled backend folder.`);
    process.exit(1);
  }
}

if (!fs.existsSync(path.join(backendSrc, "index.js"))) {
  console.error(`Backend not found at ${backendSrc}`);
  process.exit(1);
}

console.log("Preparing desktop bundle…");
rmrf(backendDest);
fs.mkdirSync(bundleRoot, { recursive: true });
copyRecursive(backendSrc, backendDest);
console.log(`Copied Backend sources → ${backendDest}`);

if (!fs.existsSync(path.join(backendDest, "package-lock.json"))) {
  console.error("Backend package-lock.json missing in bundle.");
  process.exit(1);
}
runNpmCi(backendDest);
runNpmScript(backendDest, "generate");
runNpmScript(backendDest, "generate:main");

// Tauri requires bundle-resources/node/ to exist (see tauri.conf.json resources)
fs.mkdirSync(nodeDest, { recursive: true });

let nodeBundled = false;
const nodePortable = process.env.NODE_PORTABLE_DIR;
if (nodePortable && fs.existsSync(path.join(nodePortable, "node.exe"))) {
  fs.copyFileSync(path.join(nodePortable, "node.exe"), path.join(nodeDest, "node.exe"));
  console.log(`Copied node.exe → ${nodeDest}`);
  nodeBundled = true;
} else {
  fs.writeFileSync(
    path.join(nodeDest, "README.txt"),
    "Customer builds need node.exe here.\r\n" +
      "Set NODE_PORTABLE_DIR to a Node.js Windows x64 extract folder before npm run tauri:build.\r\n" +
      "Dev builds can use Node.js installed on PATH.\r\n"
  );
  console.warn(
    "NODE_PORTABLE_DIR not set — node.exe not bundled. Set it for customer installers.\n" +
      "Example: set NODE_PORTABLE_DIR=C:\\Tools\\node-v20-win-x64"
  );
}

if (process.env.REQUIRE_NODE_BUNDLE === "1" && !nodeBundled) {
  console.error("REQUIRE_NODE_BUNDLE=1 but node.exe was not copied.");
  process.exit(1);
}

console.log("Desktop bundle ready. Run: npm run tauri:build");
