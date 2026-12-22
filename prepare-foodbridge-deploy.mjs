import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const sites = [
  ["ngo_site", "foodbridge_ngo"],
  ["transport_site", "foodbridge_transport"],
  ["website_agentified", "foodbridge"]
];

const replacements = {
  "http://127.0.0.1:8080":
    "https://foodbridge-coordinator-demo.pages.dev",

  "http://localhost:8081":
    "https://foodbridge-ngo-demo.pages.dev",

  "http://[::1]:8082":
    "https://foodbridge-transport-demo.pages.dev"
};

const output = "foodbridge-deploy";

if (fs.existsSync(output)) {
  throw new Error("Deployment folder already exists.");
}

fs.mkdirSync(output);

for (const [folder, network] of sites) {
  const dest = path.join(output, folder);

  fs.cpSync(folder, dest, {
    recursive: true,
    filter: source =>
      !["tests", ".git", "node_modules", ".env"]
        .includes(path.basename(source))
  });

  const files = [
    "app.js",
    "index.html",
    "agent-manifest.json",
    `${network}.hocon`,
    "bridge/bridge-actions.js"
  ];

  for (const name of files) {
    const file = path.join(dest, name);

    if (!fs.existsSync(file)) continue;

    let content = fs.readFileSync(file, "utf8");

    for (const [oldUrl, newUrl] of
      Object.entries(replacements)) {
      content = content.replaceAll(oldUrl, newUrl);
    }

    fs.writeFileSync(file, content);
  }

  const publicFiles = [
    "/agent-manifest.json",
    `/${network}.network.json`,
    "/links.json",
    "/agent-mcp.json",
    "/.well-known/nsdeploy.json",
    "/.well-known/nsdeploy-agent.json",
    "/bridge/agent-manifest.json"
  ];

  const headers = publicFiles
    .map(file => `${file}\n  Access-Control-Allow-Origin: *`)
    .join("\n\n")
    + "\n\n/runtime/sandbox-worker.js\n"
    + "  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n";

  fs.writeFileSync(path.join(dest, "_headers"), headers);

  const args = [
    "agentic-web/skills/agentify-website/scripts/build_network.mjs",
    path.join(dest, `${network}.hocon`),
    "--manifest",
    path.join(dest, "agent-manifest.json")
  ];

  execFileSync(process.execPath, args, {
    stdio: "inherit"
  });

  execFileSync(process.execPath, [...args, "--check"], {
    stdio: "inherit"
  });
}

console.log("\nSUCCESS: All 3 deployment bundles built and checked.");