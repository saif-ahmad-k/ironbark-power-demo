const ACCOUNT_ID = "8720c27b1f788c90f05c3ebb672ec53c";
const FROM_EMAIL = "inquiry@genrexglobal.com";
const COMPANY_INBOX = "genrexglobalengineering@gmail.com";
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = {
  "application/pdf": true,
  "image/jpeg": true,
  "image/png": true,
  "application/msword": true,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": true,
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function clean(value, max) {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max || 500);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function sendEmail(env, message) {
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + ACCOUNT_ID + "/email/sending/send",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.EMAIL_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    }
  );
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok && result.success, status: response.status, result };
}

async function verifyTurnstile(env, token, ip) {
  if (!token) return false;
  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET || "");
  body.set("response", token);
  if (ip) body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  const result = await response.json().catch(() => ({}));
  return Boolean(result.success);
}

async function handleEnquiry(request, env) {
  if (!env.EMAIL_TOKEN || !env.TURNSTILE_SECRET) {
    return json({ success: false, message: "The enquiry service is not configured." }, 500);
  }

  const form = await request.formData();
  if (clean(form.get("company_website"))) {
    return json({ success: true, confirmation: false });
  }

  const name = clean(form.get("name"), 120);
  const phone = clean(form.get("phone"), 40);
  const email = clean(form.get("email"), 160);
  const service = clean(form.get("need") || form.get("service"), 80);
  const business = clean(form.get("business"), 160);
  const location = clean(form.get("location"), 160);
  const timing = clean(form.get("timing"), 80);
  const details = String(form.get("details") || "").trim().slice(0, 4000);
  const privacy = form.get("privacy");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const phoneDigits = phone.replace(/\D/g, "");
  const phoneOk = phoneDigits.length >= 8 && phoneDigits.length <= 15;

  if (!name || !phoneOk || !emailOk || !service || !privacy) {
    return json({ success: false, message: "Please complete the required fields before sending." }, 400);
  }

  const turnstileOk = await verifyTurnstile(
    env,
    clean(form.get("cf-turnstile-response"), 4000),
    request.headers.get("CF-Connecting-IP")
  );
  if (!turnstileOk) {
    return json({ success: false, message: "Please complete the spam check and try again." }, 400);
  }

  const attachments = [];
  const file = form.get("attachment");
  if (file && typeof file === "object" && file.size) {
    if (file.size > MAX_FILE_BYTES) {
      return json({ success: false, message: "Please attach a file smaller than 8 MB." }, 400);
    }
    const type = file.type || "application/octet-stream";
    if (!ALLOWED_TYPES[type]) {
      return json({ success: false, message: "Please attach a PDF, Word, JPG, or PNG file." }, 400);
    }
    attachments.push({
      content: toBase64(await file.arrayBuffer()),
      filename: clean(file.name, 120) || "project-file",
      type,
      disposition: "attachment",
    });
  }

  const lines = [
    "Name: " + name,
    "Phone: " + phone,
    "Email: " + email,
    "Service: " + service,
    "Business or site: " + (business || "-"),
    "Location: " + (location || "-"),
    "Timing: " + (timing || "-"),
    "Details: " + (details || "-"),
    "File: " + (attachments[0] ? attachments[0].filename : "None"),
  ];

  const company = await sendEmail(env, {
    to: COMPANY_INBOX,
    from: { address: FROM_EMAIL, name: "Genrex quote form" },
    reply_to: email,
    subject: "Quote request: " + service,
    text: lines.join("\n"),
    html:
      "<p>A quote request was sent from genrexglobal.com.</p><pre>" +
      escapeHtml(lines.join("\n")) +
      "</pre>",
    attachments,
  });

  if (!company.ok) {
    return json({ success: false, message: "The enquiry could not be sent." }, 502);
  }

  const confirmation = await sendEmail(env, {
    to: email,
    from: { address: FROM_EMAIL, name: "Genrex Global Engineering" },
    reply_to: FROM_EMAIL,
    subject: "We received your Genrex quote request",
    text:
      "Thanks for contacting Genrex Global Engineering. We have received your quote request for " +
      service +
      " and will reply using the details you sent.\n\nPhone: 0413 147 647\nEmail: inquiry@genrexglobal.com",
    html:
      "<p>Thanks for contacting Genrex Global Engineering.</p><p>We have received your quote request for <strong>" +
      escapeHtml(service) +
      "</strong> and will reply using the details you sent.</p><p>Phone: 0413 147 647<br>Email: inquiry@genrexglobal.com</p>",
  });

  return json({ success: true, confirmation: Boolean(confirmation.ok) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/enquiry") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204 });
      }
      if (request.method !== "POST") {
        return json({ success: false, message: "Method not allowed." }, 405);
      }
      try {
        return await handleEnquiry(request, env);
      } catch (error) {
        return json({ success: false, message: "The enquiry could not be sent." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
