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
    $("createdCertificate").innerHTML = `<strong>Certificate published</strong><p>ID: <b>${escapeHtml(id)}</b></p><p>Verification link: <a href="${escapeHtml(link)}" target="_blank" rel="noopener">${escapeHtml(link)}</a></p><button class="btn primary" id="copyLink" type="button">Copy verification link</button> <button class="btn ghost" id="printCertificate" type="button">Print certificate</button><div id="printArea" class="certificate"><div class="cert-label">CERTIFICATE OF ACHIEVEMENT</div><h2>${escapeHtml(data.course)}</h2><p>This is proudly presented to</p><div class="recipient">${escapeHtml(data.recipient)}</div><p>In recognition of achievement, dedication and successful completion.<br><b>${escapeHtml(data.issuer)}</b></p>${data.details ? `<p>${escapeHtml(data.details)}</p>` : ""}<div class="cert-meta"><span>DATE: ${escapeHtml(data.issueDate)}</span><span>AUTHORISED BY: ${escapeHtml(data.signatory || data.issuer)}</span></div><div class="cert-id">${escapeHtml(id)}</div><div id="qrCode" class="cert-qr"></div></div>`;
    $("createdCertificate").classList.remove("hidden");
    if (window.QRCode) new QRCode($("qrCode"), { text: link, width: 100, height: 100, correctLevel: QRCode.CorrectLevel.M });
    $("copyLink").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(link); $("copyLink").textContent = "Copied"; }
      catch { setMessage("createMessage", "Copy failed. Select and copy the verification link above.", true); }
    });
    $("printCertificate").addEventListener("click", () => {
      const content = $("printArea").outerHTML;
      const w = window.open("", "_blank", "width=1000,height=750");
      if (!w) return setMessage("createMessage", "Allow pop-ups to print the certificate.", true);
      w.document.write(`<!doctype html><html><head><title>Certificate ${escapeHtml(id)}</title><style>body{margin:20px;font-family:Georgia,serif}.certificate{box-sizing:border-box;background:#f7f1df;color:#282216;padding:50px;max-width:100%;min-height:650px;text-align:center;border:10px double #b8954e;outline:1px solid #b8954e;outline-offset:-19px}.cert-label{letter-spacing:4px;font:700 12px Arial;color:#96743a}.certificate h2{font-size:42px;margin:25px;color:#5c4722}.recipient{font-size:36px;border-bottom:1px solid #b99a60;display:inline-block;padding:8px 35px}.certificate p{font:16px/1.8 Arial;color:#594f3d}.cert-meta{display:flex;justify-content:space-between;margin-top:60px;font:12px Arial}.cert-id{font:11px Arial;letter-spacing:1px;margin-top:30px;color:#76613a}@page{size:landscape;margin:12mm}@media print{body{margin:0}}</style></head><body>${content}<script>window.onload=()=>window.print()<\/script></body></html>`);
      w.document.close();
    });
    setMessage("createMessage", "Certificate saved to the verification database.");
    $("certificateForm").reset(); $("issueDate").value = new Date().toISOString().slice(0,10);
  } catch (err) { console.error(err); setMessage("createMessage", err.message, true); }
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
