#!/usr/bin/env node
/**
 * Encrypts a private dossier JSON file into WebCrypto-compatible AES-256-GCM ciphertext.
 * Usage: node studio/encrypt_vault.mjs <input.local.json> <output.enc.json> <passphrase>
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [inputPath, outputPath, passphrase] = process.argv.slice(2);
if (!inputPath || !outputPath || !passphrase) {
  console.error("Usage: node encrypt_vault.mjs <input.json> <output.enc.json> <passphrase>");
  process.exit(1);
}

const plaintext = fs.readFileSync(inputPath, "utf8");
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const iterations = 150000;
const key = crypto.pbkdf2Sync(passphrase, salt, iterations, 32, "sha256");

const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
const authTag = cipher.getAuthTag();
// WebCrypto AES-GCM expects ciphertext || authTag concatenated in a single buffer.
const combined = Buffer.concat([encrypted, authTag]);

const vault = {
  version: 1,
  kdf: "PBKDF2-SHA256",
  iterations,
  cipher: "AES-256-GCM",
  salt_b64: salt.toString("base64"),
  iv_b64: iv.toString("base64"),
  ciphertext_b64: combined.toString("base64"),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(vault, null, 2), "utf8");
console.log(`Encrypted vault written -> ${outputPath} (${combined.length} ciphertext bytes)`);
