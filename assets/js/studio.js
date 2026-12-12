/* Client-side AES-256-GCM vault decryption, JD tailoring, PDF preview, and GitHub Models chat */

(function () {
  let unlockedDossier = null;

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function bytesToB64(bytes) {
    let bin = "";
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin);
  }

  async function deriveAesKey(passphrase, saltBytes, iterations, usages) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(passphrase),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      usages
    );
  }

  async function decryptVault(vaultJson, passphrase) {
    const salt = b64ToBytes(vaultJson.salt_b64);
    const iv = b64ToBytes(vaultJson.iv_b64);
    const cipherBytes = b64ToBytes(vaultJson.ciphertext_b64);
    const key = await deriveAesKey(passphrase, salt, vaultJson.iterations || 150000, ["decrypt"]);
    const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
    return JSON.parse(new TextDecoder().decode(plainBuffer));
  }

  async function encryptVault(dossierObj, passphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const iterations = 150000;
    const key = await deriveAesKey(passphrase, salt, iterations, ["encrypt"]);
    const encoded = new TextEncoder().encode(JSON.stringify(dossierObj, null, 2));
    const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return {
      version: 1,
      kdf: "PBKDF2-SHA256",
      iterations,
      cipher: "AES-GCM",
      salt_b64: bytesToB64(salt),
      iv_b64: bytesToB64(iv),
      ciphertext_b64: bytesToB64(cipherBuffer),
    };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function extractMatchedKeywords(jdText, candidates) {
    const lower = (jdText || "").toLowerCase();
    return candidates.filter((c) => {
      const tokens = c.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 3);
      return tokens.some((t) => lower.includes(t));
    });
  }

  function buildTailoredResume(preset, jdText, extraNotes, includeRefs, aiOverrides = null) {
    const d = unlockedDossier;
    const sheet = document.getElementById("resume-preview");
    sheet.replaceChildren();

    // Header
    const hdr = el("div", "r-header");
    hdr.appendChild(el("h2", "r-name", d.identity.name));
    hdr.appendChild(
      el(
        "div",
        "r-contact",
        `${d.identity.location} | ${d.identity.phone} | ${d.identity.email} | linkedin.com/in/mahamudul-hasan-mhb | github.com/Mahamudul03`
      )
    );
    sheet.appendChild(hdr);

    const presetSummaries = {
      marketing:
        "Statistics honours graduate (CGPA 3.34/4.00) combining quantitative audience analytics, data verification (HIAR Research Assistant), stage presentation delivery (Best Presenter, Cogniverse 1.0), marketing strategy framing, and AI-assisted visual content creation.",
      video:
        "Creative technologist and Statistics graduate specializing in AI video production workflows, narrative hook pacing, personal brand visuals (@theunseenhasan), and resource-efficient Stable Diffusion tooling (VRAM-Optimized GenAI Bridge).",
      data:
        "Analytical Statistics graduate (CGPA 3.34/4.00 across 153 credits) with Research Assistant experience in unsupervised stock-market anomaly detection, spreadsheet verification, regression modeling, LightGBM pipelines, and cross-functional MIS coordination.",
      research:
        "Statistics graduate (B.Sc. Honours CGPA 3.34/4.00, BRUR; English Medium of Instruction) currently continuing Master's coursework, focused on leakage-free multimodal evaluation (lowbit-skin-fusion), anomaly detection (HIAR), and climate-health statistical forecasting.",
      hybrid:
        "Statistics honours graduate (CGPA 3.34/4.00) integrating quantitative modeling, anomaly detection research (HIAR), generative AI media workflows, marketing strategy, and public-speaking leadership (350+ member Research Society BRUR).",
    };

    const summaryText = (aiOverrides && aiOverrides.summary) || presetSummaries[preset] || presetSummaries.hybrid;
    const secSum = el("div", "r-sec");
    secSum.appendChild(el("div", "r-sec-title", preset === "research" ? "Research Profile" : "Professional Summary"));
    const sumP = el("p", "", summaryText);
    sumP.contentEditable = "true";
    secSum.appendChild(sumP);
    if (extraNotes && extraNotes.trim()) {
      const noteP = el("p", "", `Focus Note: ${extraNotes.trim()}`);
      noteP.contentEditable = "true";
      secSum.appendChild(noteP);
    }
    sheet.appendChild(secSum);

    // Core Skills prioritized by preset + JD keywords
    const secSkills = el("div", "r-sec");
    secSkills.appendChild(el("div", "r-sec-title", "Core Competencies"));
    const allSkills = [
      ...(d.skills_bank[preset] || []),
      ...d.skills_bank.marketing,
      ...d.skills_bank.video,
      ...d.skills_bank.data,
      ...d.skills_bank.ops,
    ];
    const uniqueSkills = [...new Set(allSkills)];
    const matched = extractMatchedKeywords(jdText, uniqueSkills);
    const orderedSkills = [...new Set([...matched, ...uniqueSkills])].slice(0, 12);
    const skP = el("p", "", orderedSkills.join(" · "));
    skP.contentEditable = "true";
    secSkills.appendChild(skP);
    sheet.appendChild(secSkills);

    // Experience
    const secExp = el("div", "r-sec");
    secExp.appendChild(el("div", "r-sec-title", "Experience"));
    for (const exp of d.experience) {
      const row = el("div", "r-row");
      row.append(el("span", "", `${exp.role} | ${exp.organization}`), el("span", "", exp.period));
      secExp.appendChild(row);
      const ul = el("ul");
      const bullets = (aiOverrides && aiOverrides.exp_bullets) || exp.bullets;
      bullets.forEach((b) => {
        const li = el("li", "", b);
        li.contentEditable = "true";
        ul.appendChild(li);
      });
      secExp.appendChild(ul);
    }
    sheet.appendChild(secExp);

    // Projects filtered & ordered cleanly
    const secProj = el("div", "r-sec");
    secProj.appendChild(el("div", "r-sec-title", "Selected Projects & Creative Systems"));
    const sortedProjects = [...d.projects].sort((a, b) => {
      const aMatch = a.tags.includes(preset) ? 1 : 0;
      const bMatch = b.tags.includes(preset) ? 1 : 0;
      return bMatch - aMatch;
    });
    for (const proj of sortedProjects) {
      const row = el("div", "r-row");
      row.append(el("span", "", proj.name), el("span", "", proj.repo.replace("https://", "")));
      secProj.appendChild(row);
      const ul = el("ul");
      proj.verified_bullets.forEach((b) => {
        const li = el("li", "", b);
        li.contentEditable = "true";
        ul.appendChild(li);
      });
      secProj.appendChild(ul);
    }
    sheet.appendChild(secProj);

    // Education
    const secEdu = el("div", "r-sec");
    secEdu.appendChild(el("div", "r-sec-title", "Education"));
    const edu = d.education.undergraduate;
    const eRow = el("div", "r-row");
    eRow.append(
      el("span", "", `${edu.degree} | ${edu.institution}`),
      el("span", "", `Exam Year ${edu.degree_year} (Published Jun 2026)`)
    );
    secEdu.appendChild(eRow);
    secEdu.appendChild(
      el(
        "p",
        "",
        `CGPA: ${edu.cgpa} (${edu.credits} Credits) | ${edu.moi_certificate}. Key Coursework: ${edu.top_coursework.slice(0, 6).join(", ")}.`
      )
    );
    secEdu.appendChild(el("p", "", `Master's Program: ${d.education.masters.status}`));
    sheet.appendChild(secEdu);

    // Leadership & Training
    const secLead = el("div", "r-sec");
    secLead.appendChild(el("div", "r-sec-title", "Leadership, Presentations & Training"));
    const leadUl = el("ul");
    for (const item of d.leadership_and_speaking) {
      leadUl.appendChild(el("li", "", `${item.role}, ${item.organization} (${item.period}): ${item.bullet}`));
    }
    leadUl.appendChild(el("li", "", `Certifications: ${d.certifications.slice(0, 4).join("; ")}.`));
    secLead.appendChild(leadUl);
    sheet.appendChild(secLead);

    if (includeRefs) {
      const secRef = el("div", "r-sec");
      secRef.appendChild(el("div", "r-sec-title", "References"));
      for (const ref of d.references) {
        secRef.appendChild(el("p", "", `${ref.name} — ${ref.title} | ${ref.phone} | ${ref.email}`));
      }
      sheet.appendChild(secRef);
    }
  }

  function buildAiPromptText() {
    const preset = document.getElementById("role-preset").value;
    const jd = document.getElementById("jd-input").value.trim();
    const extra = document.getElementById("extra-context").value.trim();
    const userQ = document.getElementById("ai-instruction").value.trim();
    return [
      "You are Mahamudul Hasan's private resume strategist. Stay 100% faithful to the verified dossier JSON below.",
      "STRICT RULES: Never invent metrics, publications, HIAR ML algorithm names, or IELTS scores.",
      `TARGET PRESET: ${preset}`,
      `JOB DESCRIPTION / SCENARIO:\n${jd || "(None pasted — tailor for general " + preset + " role)"}`,
      `EXTRA CONTEXT:\n${extra || "(None)"}`,
      `USER REQUEST:\n${userQ || "Return (1) a crisp 3-line tailored summary and (2) 3 tailored HIAR/project bullets highlighting fit for this role."}`,
      `VERIFIED DOSSIER:\n${JSON.stringify(unlockedDossier)}`,
    ].join("\n\n");
  }

  async function checkBridgeHealth() {
    const statusEl = document.getElementById("bridge-status");
    const urlBase = (document.getElementById("bridge-url")?.value || "http://127.0.0.1:8787").replace(/\/+$/, "");
    try {
      const res = await fetch(`${urlBase}/health`, { method: "GET" });
      const json = await res.json();
      statusEl.textContent = json.ok
        ? `GitHub AI Bridge: Connected (token=${json.has_token ? "ready" : "needs PAT"})`
        : "GitHub AI Bridge: Offline";
    } catch {
      statusEl.textContent = "GitHub AI Bridge: Local proxy offline (Instant PDF + Prompt Copy active)";
    }
  }

  document.getElementById("unlock-btn").addEventListener("click", async () => {
    const pass = document.getElementById("vault-passphrase").value;
    const errEl = document.getElementById("lock-error");
    errEl.textContent = "Decrypting vault...";
    try {
      const vaultJson = await fetch("assets/data/vault.enc.json", { cache: "no-store" }).then((r) => r.json());
      unlockedDossier = await decryptVault(vaultJson, pass);
      document.getElementById("lock-screen").style.display = "none";
      document.getElementById("studio-workspace").classList.add("unlocked");
      document.getElementById("extra-context").value = localStorage.getItem("mh_studio_extra") || "";
      buildTailoredResume("marketing", "", document.getElementById("extra-context").value, false);
      checkBridgeHealth();
    } catch {
      errEl.textContent = "Invalid passphrase or unreadable vault file.";
    }
  });

  document.getElementById("build-instant-btn").addEventListener("click", () => {
    if (!unlockedDossier) return;
    const extra = document.getElementById("extra-context").value;
    localStorage.setItem("mh_studio_extra", extra);
    buildTailoredResume(
      document.getElementById("role-preset").value,
      document.getElementById("jd-input").value,
      extra,
      document.getElementById("include-refs").checked
    );
  });

  document.getElementById("print-pdf-btn").addEventListener("click", () => {
    window.print();
  });

  document.getElementById("copy-prompt-btn").addEventListener("click", async () => {
    if (!unlockedDossier) return;
    const prompt = buildAiPromptText();
    await navigator.clipboard.writeText(prompt);
    document.getElementById("ai-output").textContent =
      "Copied verified prompt + dossier + JD to clipboard. Paste into github.com/marketplace/models or Copilot Chat.";
  });

  document.getElementById("ask-ai-btn").addEventListener("click", async () => {
    if (!unlockedDossier) return;
    const outEl = document.getElementById("ai-output");
    const urlBase = document.getElementById("bridge-url").value.trim().replace(/\/+$/, "");
    const pat = document.getElementById("gh-pat").value.trim();
    const model = document.getElementById("gh-model").value;
    outEl.textContent = `Querying GitHub Models (${model})...`;

    try {
      const headers = { "Content-Type": "application/json" };
      if (pat) headers["X-GitHub-Token"] = pat;
      const res = await fetch(`${urlBase}/api/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "You tailor resumes strictly from verified candidate facts. Return clear ATS-ready prose without hallucinating claims.",
            },
            { role: "user", content: buildAiPromptText() },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        outEl.textContent = `Error: ${data.error || res.status}`;
        return;
      }
      const reply = data.choices?.[0]?.message?.content || JSON.stringify(data, null, 2);
      outEl.textContent = reply;
    } catch {
      outEl.textContent =
        "Local AI bridge not running. Run `python studio/ai_resume_server.py` (uses `gh auth token`) or click 'Copy Prompt for GitHub.com'.";
    }
  });

  document.getElementById("rotate-vault-btn").addEventListener("click", async () => {
    const newPass = document.getElementById("new-passphrase").value.trim();
    if (!unlockedDossier || newPass.length < 8) {
      document.getElementById("ai-output").textContent = "Enter a new passphrase with at least 8 characters.";
      return;
    }
    const newVault = await encryptVault(unlockedDossier, newPass);
    const blob = new Blob([JSON.stringify(newVault, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vault.enc.json";
    a.click();
  });

  document.getElementById("lock-now-btn").addEventListener("click", () => {
    unlockedDossier = null;
    document.getElementById("vault-passphrase").value = "";
    document.getElementById("studio-workspace").classList.remove("unlocked");
    document.getElementById("lock-screen").style.display = "block";
    document.getElementById("lock-error").textContent = "";
  });
})();
