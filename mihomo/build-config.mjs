// JSON is a subset of YAML. Convert a subscription YAML using yq -o=json first.
import { readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const [, , input, output, ...extra] = process.argv;
if (!input || !output || extra.length) throw Error("Usage: node mihomo/build-config.mjs input.json output.yaml");
const base = JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
if (!base || Array.isArray(base) || typeof base !== "object") throw Error("Expected a complete Mihomo subscription object");
if (!(Array.isArray(base.proxies) && base.proxies.length) && !Object.keys(base["proxy-providers"] || {}).length) {
  throw Error("Expected proxies or proxy-providers in the subscription");
}
const script = readFileSync(new URL("./clash-party-override.js", import.meta.url), "utf8");
const main = runInNewContext(script + "\nmain", {});
const config = main(base);
// Native profile for the VPN-always-on, explicit-proxy workflow.
config["mixed-port"] = 7890;
delete config.port;
delete config["socks-port"];
delete config["redir-port"];
delete config["tproxy-port"];
delete config.listeners;
delete config["bind-address"];
for (const key of Object.keys(config)) {
  if (key.startsWith("external-controller") || key.startsWith("external-ui")) delete config[key];
}
config["allow-lan"] = false;
config.tun.enable = false;
writeFileSync(output, JSON.stringify(config, null, 2) + "\n", { flag: "wx", mode: 0o600 });
