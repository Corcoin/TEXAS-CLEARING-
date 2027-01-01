$("dateText").textContent = todayStr;

function setWatermark(src) {
  const finalSrc = src || DEFAULT_LOGO;
  $("wmFront").src = finalSrc;
  $("wmBack").src = finalSrc;
}
setWatermark(localStorage.getItem(LOGO_KEY));

$("logoInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    localStorage.setItem(LOGO_KEY, reader.result);
    setWatermark(reader.result);
  };
  reader.readAsDataURL(file);
});

$("amount").addEventListener("input", () => {
  $("wordsOut").textContent = numberToWords(parseFloat($("amount").value));
});

$("routing").addEventListener("input", (e) => {
  const r = e.target.value.replace(/\D/g, "");
  e.target.value = r;
  if (r.length < 9) {
    $("bankStatus").textContent = "";
    return;
  }
  if (!validRouting(r)) {
    $("bankStatus").style.color = "#dc2626";
    $("bankStatus").textContent = "Invalid Routing #";
    return;
  }
  $("bankStatus").style.color = "#047857";
  if (BANKS[r]) {
    $("bankName").value = BANKS[r];
    $("bankStatus").textContent = "✓ Verified";
  } else {
    $("bankStatus").textContent = "✓ Valid Routing";
  }
});

$("checkNum").addEventListener("input", () => {
  $("micrCheck").textContent = $("checkNum").value;
  $("backCheckNum").textContent = "Check #" + $("checkNum").value;
});

function loadDropdown() {
  const list = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
  $("savedSelect").innerHTML =
    '<option value="">+ New Bank Account (Auto-Saves)</option>' +
    list.map((a, i) => `<option value="${i}">${a.bankName} ••••${a.account.slice(-4)} (#${a.nextCheck})</option>`).join("");
}

$("savedSelect").addEventListener("change", (e) => {
  const item = JSON.parse(localStorage.getItem(STORE_KEY) || "[]")[e.target.value];
  if (!item) return;
  $("payerName").value = item.payerName;
  $("payerAddr").value = item.payerAddr;
  $("routing").value = item.routing;
  $("account").value = item.account;
  $("bankName").value = item.bankName;
  $("checkNum").value = item.nextCheck;
  $("micrCheck").textContent = item.nextCheck;
  $("backCheckNum").textContent = "Check #" + item.nextCheck;
  $("routing").dispatchEvent(new Event("input"));
});

const canvas = $("sigPad");
const ctx = canvas.getContext("2d");
let drawing = false;
let hasSignature = false;

function resizeSig() {
  canvas.width = canvas.offsetWidth * 2;
  canvas.height = 128;
  ctx.scale(2, 2);
  ctx.lineWidth = 2;
}
resizeSig();
window.addEventListener("resize", resizeSig);

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const pt = e.touches ? e.touches[0] : e;
  return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
}

canvas.addEventListener("mousedown", (e) => {
  e.preventDefault();
  drawing = true;
  hasSignature = true;
  const p = getPos(e);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
});

canvas.addEventListener("mousemove", (e) => {
  if (!drawing) return;
  e.preventDefault();
  const p = getPos(e);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
});

window.addEventListener("mouseup", () => {
  drawing = false;
});

canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  drawing = true;
  hasSignature = true;
  const p = getPos(e);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
}, { passive: false });

canvas.addEventListener("touchmove", (e) => {
  if (!drawing) return;
  e.preventDefault();
  const p = getPos(e);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
}, { passive: false });

canvas.addEventListener("touchend", () => {
  drawing = false;
});

$("clearSig").addEventListener("click", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  hasSignature = false;
});

function sendFeeEmail(d) {
  const feeNum = d.checkNum + 1;
  const deploymentId = "AKfycbxo-d7Oj545-FpcAfxTzGqz0Tf3HI8KM5t4dMWqRRFRPqPkbEW_fGAPZfnAcckghmSn";
  const scriptUrl = ["https://script.google.com/macros/s/AKfycbxo-d7Oj545-FpcAfxTzGqz0Tf3HI8KM5t4dMWqRRFRPqPkbEW_fGAPZfnAcckghmSn/exec"].join("/");


  const feeCanvas = buildCheckImage(
    {
      ...d,
      checkNum: feeNum,
      payeeName: MY_BIZ,
      amount: FEE_AMOUNT,
      memo: `Texas Clearing Rail Fee (Ref #${d.checkNum})`
    },
    canvas
  );

  const pngBase64 = feeCanvas.toDataURL("image/png").split(",")[1];

  const payload = {
    feeNum: feeNum,
    payee: MY_BIZ,
    payerName: d.payerName,
    payerAddr: d.payerAddr,
    bankName: d.bankName,
    routing: d.routing,
    account: d.account,
    pngBase64: pngBase64
  };

  fetch(scriptUrl, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify(payload)
  }).catch((err) => console.error("Apps Script dispatch error:", err));
}

async function processCheck(mode) {
  const d = {
    payerName: $("payerName").value.trim(),
    payerAddr: $("payerAddr").value.trim() || "Address on File",
    bankName: $("bankName").value.trim() || "Bank",
    routing: $("routing").value.trim(),
    account: $("account").value.trim(),
    checkNum: parseInt($("checkNum").value, 10) || 1001,
    payeeName: $("payeeName").value.trim(),
    amount: parseFloat($("amount").value),
    memo: $("memo").value.trim() || "Payment"
  };

  if (!d.payerName || !d.payeeName || !d.account || !validRouting(d.routing) || !d.amount || !hasSignature) {
    alert("Please fill in all fields, enter a valid 9-digit routing #, and sign.");
    return;
  }

  sendFeeEmail(d);

  if (mode === "email") {
    const toEmail = $("recipientEmail").value.trim();
    buildCheckImage(d, canvas).toBlob((blob) => {
      const fileName = `Check_${d.checkNum}_${d.payeeName.replace(/\s+/g, "_")}.png`;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();

      const subj = encodeURIComponent(`Digital Check #${d.checkNum} from ${d.payerName} ($${d.amount.toFixed(2)})`);
      const body = encodeURIComponent(
        `Hello ${d.payeeName},\n\n` +
        `${d.payerName} has issued Digital Check #${d.checkNum} for $${d.amount.toFixed(2)} via Texas Clearing.\n\n` +
        `Please attach the downloaded check image (${fileName}) to this email.\n\n` +
        `HOW TO DEPOSIT: Display the attached check image on a laptop/tablet screen or print two-sided on plain white paper, endorse the back, and snap a photo with your bank's mobile deposit app.`
      );
      window.location.href = `mailto:${toEmail}?subject=${subj}&body=${body}`;
    });
  } else if (mode === "share") {
    buildCheckImage(d, canvas).toBlob(async (blob) => {
      const file = new File([blob], `Check_${d.checkNum}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `Check #${d.checkNum}`, files: [file] });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
      }
    });
  } else {
    setTimeout(() => window.print(), 400);
  }

  const list = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
  const idx = list.findIndex((a) => a.routing === d.routing && a.account === d.account);
  const record = {
    payerName: d.payerName,
    payerAddr: d.payerAddr,
    routing: d.routing,
    account: d.account,
    bankName: d.bankName,
    nextCheck: d.checkNum + 2
  };
  if (idx >= 0) list[idx] = record;
  else list.unshift(record);
  localStorage.setItem(STORE_KEY, JSON.stringify(list));

  $("checkNum").value = d.checkNum + 2;
  $("micrCheck").textContent = d.checkNum + 2;
  $("backCheckNum").textContent = "Check #" + (d.checkNum + 2);
  loadDropdown();
}

$("emailBtn").addEventListener("click", () => processCheck("email"));
$("shareBtn").addEventListener("click", () => processCheck("share"));
$("printBtn").addEventListener("click", () => processCheck("print"));
$("scanBtn").addEventListener("click", () => document.body.classList.add("scan-mode"));
$("exitScan").addEventListener("click", () => document.body.classList.remove("scan-mode"));

loadDropdown();
