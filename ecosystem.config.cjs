const fs = require("node:fs");
const path = require("node:path");

const rootStandaloneServer = path.join(__dirname, "server.js");
const localStandaloneServer = path.join(
    __dirname,
    ".next",
    "standalone",
    "server.js",
);

const scriptPath = fs.existsSync(rootStandaloneServer)
    ? rootStandaloneServer
    : fs.existsSync(localStandaloneServer)
        ? localStandaloneServer
        : path.join(__dirname, "node_modules", "next", "dist", "bin", "next");

const isStandalone =
    scriptPath === rootStandaloneServer || scriptPath === localStandaloneServer;
const instances = Number(process.env.PM2_INSTANCES) || 1;
const port = Number(process.env.PORT) || 3002;

/** @type {import('pm2').StartOptions} */
module.exports = {
    apps: [
        {
            name: "smpn29-vpn-admin",
            cwd: __dirname,
            script: scriptPath,
            args: isStandalone ? undefined : `start -H 0.0.0.0 -p ${port}`,
            instances,
            exec_mode: instances > 1 ? "cluster" : "fork",
            autorestart: true,
            watch: false,
            max_memory_restart: "768M",
            min_uptime: "10s",
            max_restarts: 10,
            kill_timeout: 5000,
            listen_timeout: 10000,
            time: true,
            merge_logs: true,
            out_file: path.join(__dirname, "logs", "pm2-out.log"),
            error_file: path.join(__dirname, "logs", "pm2-error.log"),
            env: {
                NODE_ENV: "production",
                PORT: port,
                HOSTNAME: "0.0.0.0",
                STORAGE_DIR: process.env.STORAGE_DIR || "/app/storage",
            },
            env_production: {
                NODE_ENV: "production",
                PORT: port,
                HOSTNAME: "0.0.0.0",
                STORAGE_DIR: process.env.STORAGE_DIR || "/app/storage",
                APP_URL: process.env.APP_URL || "https://vpn-admin.smpn29jkt.sch.id",
                COOKIE_SECURE: process.env.COOKIE_SECURE || "true",
                VPN_SERVER_HOST: process.env.VPN_SERVER_HOST || "vpn.smpn29jkt.sch.id",
                VPN_DNS_WHITELIST_TARGET_IP:
                    process.env.VPN_DNS_WHITELIST_TARGET_IP || "192.168.100.244",
            },
        },
    ],
};
