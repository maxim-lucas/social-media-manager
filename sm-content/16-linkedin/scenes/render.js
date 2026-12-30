// Renders the LinkedIn cover at 4x (4512x764; LinkedIn shows it at 1128x191).
//   node sm-content/16-linkedin/scenes/render.js      (needs Google Chrome; CHROME=<path> to override)
const { execFileSync } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const chrome = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const out = path.join(__dirname, "../ready-to-upload/PriceBack_LinkedIn_cover_EN_4512x764.png");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "li-cover-"));
execFileSync(chrome, ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars",
  "--allow-file-access-from-files", "--force-device-scale-factor=4", "--window-size=1128,191",
  "--virtual-time-budget=3000", `--screenshot=${out}`, pathToFileURL(path.join(__dirname, "cover.html")).href + "#en"],
  { stdio: "ignore", timeout: 60000 });
console.log(out);
