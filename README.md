# Mahamudul Hasan — Personal Website & Private Resume Studio

Editorial personal portfolio inspired by clean magazine geometry and smooth CSS motion choreography, paired with an **AES-256-GCM encrypted Owner Resume Studio** (`studio.html`) backed by GitHub Models.

## Structure

- `index.html`, `assets/css/style.css`, `assets/js/main.js` — Public editorial portfolio tailored for founders and collaborators: Statistics background (without public CGPA/credits), business value propositions, AI video production workflows, personal branding (`@theunseenhasan`), RSBRU leadership & BRAC/University of Dhaka stage gallery, and live public projects (`The Sentinel Project`, `Bangladesh Climate & Health Early Warning`, `vram-optimized-genai-bridge`, `lowbit-skin-fusion`).
- `studio.html`, `assets/js/studio.js`, `assets/data/vault.enc.json` — Private owner resume generator. Visitors without the passphrase see only a locked gate; unlocking decrypts your full dossier client-side via Web Crypto (`PBKDF2-SHA256` + `AES-256-GCM`) and supports 1-page printable PDF generation.
- `studio/ai_resume_server.py` — Zero-dependency local/Codespaces bridge connecting `studio.html` to `https://models.github.ai/inference/chat/completions` (`openai/gpt-4o-mini`, `openai/gpt-4.1`) via `gh auth token` or `GITHUB_TOKEN`.
- `studio/cloudflare_worker.js` — Optional free Cloudflare Worker proxy for remote GitHub Models chat from mobile or another computer.
- `studio/encrypt_vault.mjs` — Node.js helper to re-encrypt an updated `private_dossier.local.json` (strictly `.gitignored`).

## Local Preview & GitHub AI Bridge

```powershell
# Terminal 1: serve static site locally
python -m http.server 8080

# Terminal 2: optional local GitHub Models AI bridge
python studio/ai_resume_server.py
```
