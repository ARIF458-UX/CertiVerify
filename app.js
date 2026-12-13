import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, ADMIN_UID } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
$("issueDate").value = new Date().toISOString().slice(0,10);

let auth, db, configured = false;
const configLooksReady = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  ADMIN_UID &&
  ADMIN_UID !== "PASTE_ADMIN_USER_UID"
);

if (configLooksReady) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    configured = true;
  } catch (err) { console.error(err); }
}

function openModal() {
  $("adminModal").classList.remove("hidden");
  if (!configured) $("loginMessage").textContent = "Setup incomplete: add your Firebase config and Admin UID in firebase-config.js.";
}
function closeModal() { $("adminModal").classList.add("hidden"); }
$("openAdmin").addEventListener("click", openModal);
$("heroAdmin").addEventListener("click", openModal);
$("closeAdmin").addEventListener("click", closeModal);
$("closeAdminBackdrop").addEventListener("click", closeModal);

function setMessage(id, msg, isError=false) {
  const el = $(id); el.textContent = msg; el.classList.toggle("error", isError);
}
function isAdmin(user) { return !!user && !!ADMIN_UID && user.uid === ADMIN_UID; }

if (configured) {
  onAuthStateChanged(auth, user => {
    const allowed = isAdmin(user);
    $("loginForm").classList.toggle("hidden", allowed);
    $("adminPanel").classList.toggle("hidden", !allowed);
    $("authHint").textContent = allowed ? "Signed in as the authorised administrator." : "Sign in with the administrator account.";
    if (user && !allowed) setMessage("loginMessage", "This account is not authorised as the CertiVerify administrator.", true);
    else if (!user) setMessage("loginMessage", "");
  });
}

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!configured) return setMessage("loginMessage", "Complete Firebase setup first.", true);
  setMessage("loginMessage", "Signing in…");
  try {
    const cred = await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    if (!isAdmin(cred.user)) {
      await signOut(auth);
      throw new Error("This account is not the authorised administrator. Check ADMIN_UID.");
    }
    setMessage("loginMessage", "Login successful.");
  } catch (err) { setMessage("loginMessage", err.message, true); }
});
$("logoutBtn").addEventListener("click", async () => { if (auth) await signOut(auth); });

function makeId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6); crypto.getRandomValues(bytes);
  return "CV-" + new Date().getFullYear() + "-" + [...bytes].map(b => chars[b % chars.length]).join("");
}
function verifyUrl(id) {
  const url = new URL(window.location.href);
  url.hash = "verify";
  url.search = "";
  url.searchParams.set("id", id);
  return url.toString();
}
function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}

$("certificateForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!configured || !isAdmin(auth.currentUser)) return setMessage("createMessage", "Administrator sign-in required.", true);
  const id = makeId();
  const data = {
    id,
    recipient: $("recipient").value.trim(),
    course: $("course").value.trim(),
    issuer: $("issuer").value.trim(),
    issueDate: $("issueDate").value,
    signatory: $("signatory").value.trim(),
    details: $("details").value.trim(),
    status: "valid",
    createdAt: serverTimestamp()
  };
  setMessage("createMessage", "Publishing certificate…");
  try {
    await setDoc(doc(db, "certificates", id), data);
    const link = verifyUrl(id);
    
$("createdCertificate").innerHTML = `
<strong>Certificate published</strong>
<p>ID: <b>${escapeHtml(id)}</b></p>
<p>Verification link: <a href="${escapeHtml(link)}" target="_blank" rel="noopener">${escapeHtml(link)}</a></p>

<button class="btn primary" id="copyLink" type="button">Copy verification link</button>
<button class="btn ghost" id="printCertificate" type="button">Print certificate</button>

<div id="printArea" class="certificate luxury-certificate">
  <div class="luxury-frame">
    <div class="luxury-corner top-left">✦</div>
    <div class="luxury-corner top-right">✦</div>
    <div class="luxury-corner bottom-left">✦</div>
    <div class="luxury-corner bottom-right">✦</div>

    <div class="luxury-brand">CV</div>
    <div class="luxury-brand-name">CERTIVERIFY</div>
    <div class="luxury-line"></div>

    <div class="luxury-kicker">CERTIFICATE OF ACHIEVEMENT</div>
    <h2>${escapeHtml(data.course)}</h2>
    <p class="luxury-present">This certificate is proudly presented to</p>
    <div class="recipient">${escapeHtml(data.recipient)}</div>

    <p class="luxury-description">In recognition of achievement, dedication and successful completion.</p>
    ${data.details ? `<p class="luxury-details">${escapeHtml(data.details)}</p>` : ""}
    <p class="luxury-issuer">${escapeHtml(data.issuer)}</p>

    <div class="luxury-bottom">
      <div class="luxury-sign">
        <div class="luxury-signature">${escapeHtml(data.signatory || data.issuer)}</div>
        <div class="luxury-sign-line"></div>
        <span>AUTHORISED SIGNATORY</span>
      </div>

      <div class="luxury-qr-block">
        <div id="qrCode" class="cert-qr"></div>
        <span>SCAN TO VERIFY</span>
      </div>

      <div class="luxury-date">
        <div class="luxury-date-value">${escapeHtml(data.issueDate)}</div>
        <div class="luxury-sign-line"></div>
        <span>DATE OF ISSUE</span>
      </div>
    </div>

    <div class="luxury-id">VERIFICATION ID: ${escapeHtml(id)}</div>
    <div class="luxury-footer">DIGITALLY VERIFIABLE • OFFICIAL RECORD</div>
  </div>
</div>`;

$("createdCertificate").classList.remove("hidden");

if (window.QRCode) {
  new QRCode($("qrCode"), {
    text: link,
    width: 110,
    height: 110,
    correctLevel: QRCode.CorrectLevel.M
  });
}

$("copyLink").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(link);
    $("copyLink").textContent = "Copied";
  } catch {
    setMessage("createMessage", "Copy failed. Select and copy the verification link above.", true);
  }
});

$("printCertificate").addEventListener("click", () => {
  const content = $("printArea").outerHTML;
  const w = window.open("", "_blank", "width=1200,height=850");

  if (!w) return setMessage("createMessage", "Allow pop-ups to print the certificate.", true);

  w.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>CertiVerify Certificate</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
@page{size:A4 landscape;margin:0}
html,body{margin:0;padding:0;width:297mm;height:210mm;background:#f8f4e9;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
.luxury-certificate{width:297mm;height:210mm;padding:9mm;margin:0;background:#f8f4e9;color:#302719;font-family:"DM Sans",sans-serif;text-align:center}
.luxury-frame{width:100%;height:100%;position:relative;border:2px solid #b18b48;outline:1px solid #d6bd85;outline-offset:-7px;padding:9mm 15mm 6mm;display:flex;flex-direction:column;align-items:center;overflow:hidden;background:radial-gradient(ellipse at center,#fffdf7 0%,#f8f4e9 75%)}
.luxury-corner{position:absolute;color:#b18b48;font-size:25px}
.top-left{top:8px;left:12px}.top-right{top:8px;right:12px}.bottom-left{bottom:8px;left:12px}.bottom-right{bottom:8px;right:12px}
.luxury-brand{width:42px;height:42px;border:1.5px solid #b18b48;color:#9a7438;display:grid;place-items:center;font:600 19px "Playfair Display",serif}
.luxury-brand-name{font-size:9px;font-weight:700;letter-spacing:4px;margin-top:5px;color:#8b6b35}
.luxury-line{width:100px;height:1px;background:#c4a56b;margin:9px auto 12px}
.luxury-kicker{font-size:10px;letter-spacing:5px;font-weight:700;color:#98753c}
.luxury-frame h2{font:600 31px "Playfair Display",serif;color:#493719;margin:9px 0 5px;max-width:90%}
.luxury-present{font:italic 13px "Playfair Display",serif;color:#76684f;margin:5px 0 2px}
.recipient{display:inline-block;max-width:90%;font:600 32px "Playfair Display",serif;color:#98713a;padding:3px 35px 7px;border-bottom:1px solid #c5a66c;margin:4px 0 8px}
.luxury-description{font-size:11px;color:#625844;margin:4px 0}
.luxury-details{font-size:10px;color:#796b55;margin:3px 0}
.luxury-issuer{font:600 13px "Playfair Display",serif;color:#72562d;margin:5px 0 0}
.luxury-bottom{width:100%;display:flex;justify-content:space-between;align-items:flex-end;margin-top:auto;padding:0 5px 4px}
.luxury-sign,.luxury-date{width:30%;text-align:center;color:#5f523d}
.luxury-signature,.luxury-date-value{font:600 12px "Playfair Display",serif;margin-bottom:5px}
.luxury-sign-line{width:100%;height:1px;background:#b99a60;margin-bottom:5px}
.luxury-sign span,.luxury-date span,.luxury-qr-block span{font-size:8px;letter-spacing:1.5px;color:#8b754e}
.luxury-qr-block{display:flex;flex-direction:column;align-items:center;gap:4px}
.cert-qr{display:flex;justify-content:center;align-items:center}
.cert-qr img,.cert-qr canvas{width:76px!important;height:76px!important}
.luxury-id{font-size:8px;letter-spacing:2px;color:#8b754e;margin-top:5px}
.luxury-footer{font-size:7px;letter-spacing:2px;color:#a28a60;margin-top:4px}
@media print{html,body{width:297mm;height:210mm;margin:0!important}.luxury-certificate{break-after:avoid;page-break-after:avoid}}
</style>
</head>
<body>
${content}
<script>
window.onload=()=>setTimeout(()=>window.print(),700);
<\/script>
</body>
</html>`);

  w.document.close();
});

    setMessage("createMessage", "Certificate saved to the verification database.");
    $("certificateForm").reset();
    $("issueDate").value = new Date().toISOString().slice(0,10);
  } catch (err) {
    console.error(err);
    setMessage("createMessage", err.message, true);
  }
});
async function verifyCertificate(id) {
  const result = $("verifyResult");
  result.className = "result";
  result.textContent = "Checking certificate record…";
  if (!configured) { result.classList.add("invalid"); result.textContent = "Verification is not configured yet. The site administrator must finish Firebase setup."; return; }
  try {
    const snap = await getDoc(doc(db, "certificates", id));
    if (!snap.exists() || snap.data().status !== "valid") {
      result.classList.add("invalid");
      result.innerHTML = `<div class="status">✕ NOT VERIFIED</div><h3>No valid record found</h3><p>We could not find an active certificate matching <b>${escapeHtml(id)}</b>. Check the ID and try again.</p>`;
      return;
    }
    const d = snap.data();
    result.classList.add("valid");
    result.innerHTML = `<div class="status">✓ VERIFIED CERTIFICATE</div><h3>${escapeHtml(d.recipient)}</h3><p><b>${escapeHtml(d.course)}</b></p><p>Issued by ${escapeHtml(d.issuer)} on ${escapeHtml(d.issueDate)}.</p><p>Certificate ID: <b>${escapeHtml(d.id)}</b></p><p>This certificate record is present and marked valid in CertiVerify.</p>`;
  } catch (err) {
    console.error(err); result.classList.add("invalid"); result.textContent = "Could not verify right now. Check your connection or Firebase configuration.";
  }
}
$("verifyForm").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("certificateId").value.trim().toUpperCase();
  if (id) verifyCertificate(id);
});
const params = new URLSearchParams(window.location.search);
const incomingId = params.get("id");
if (incomingId) {
  $("certificateId").value = incomingId;
  verifyCertificate(incomingId.toUpperCase());
}
