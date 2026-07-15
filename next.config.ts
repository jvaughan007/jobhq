import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Embed the app in Electron: emit a self-contained server under
  // .next/standalone that Electron's main process can launch.
  output: "standalone",
  // better-sqlite3 is a native module — keep it external so Next traces the
  // real package (with its prebuilt .node binary) into standalone instead of
  // trying to bundle it.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
