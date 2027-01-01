const MY_BIZ = "Your Business Name LLC";
const MY_EMAIL = "your-email@example.com";
const FEE_AMOUNT = 1.50;
const STORE_KEY = "cr_saved_accounts";
const LOGO_KEY = "cr_saved_logo";

const DEFAULT_LOGO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://w3.org' viewBox='0 0 100 100'>" +
      "<path fill='#1e3a5f' d='M50 5L12 22v26c0 24 16 45 38 50 22-5 38-26 38-50V22L50 5zm-6 62L28 51l6-6 10 10 22-22 6 6-28 28z'/>" +
    "</svg>"
  );

const BANKS = {
  "111000614": "JPMorgan Chase Bank, N.A.",
  "021000021": "JPMorgan Chase Bank, N.A.",
  "111000025": "Bank of America, N.A.",
  "026009593": "Bank of America, N.A.",
  "111900659": "Wells Fargo Bank, N.A.",
  "121000248": "Wells Fargo Bank, N.A.",
  "114000093": "Frost Bank",
  "314074269": "University Federal Credit Union",
  "111900057": "Truist Bank",
  "021000089": "Citibank, N.A."
};

const $ = (id) => document.getElementById(id);
const todayStr = new Date().toLocaleDateString("en-US");

function validRouting(r) {
  if (!/^\d{9}$/.test(r)) return false;
  const d = r.split("").map(Number);
  return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
}

function numberToWords(n) {
  if (!n || n <= 0) return "Zero and 00/100";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const convert = (x) => {
    if (x < 20) return ones[x];
    if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? " " + ones[x % 10] : "");
    if (x < 1000) return ones[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + convert(x % 100) : "");
    return convert(Math.floor(x / 1000)) + " Thousand" + (x % 1000 ? " " + convert(x % 1000) : "");
  };
  const whole = Math.floor(n);
  const cents = Math.round((n - whole) * 100).toString().padStart(2, "0");
  return `${whole ? convert(whole) : "Zero"} and ${cents}/100`;
}

function buildCheckImage(d, sigCanvas) {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 820;
  const g = c.getContext("2d");

  g.fillStyle = "#f1f7fd";
  g.fillRect(20, 20, 860, 370);
  g.strokeStyle = "#1e3a5f";
  g.lineWidth = 3;
  g.strokeRect(20, 20, 860, 370);

  g.fillStyle = "#0f172a";
  g.font = "bold 18px sans-serif";
  g.fillText(d.payerName.toUpperCase(), 40, 55);
  g.fillText(d.bankName, 360, 55);
  g.fillText("#" + d.checkNum, 790, 55);

  g.font = "14px sans-serif";
  g.fillText(d.payerAddr, 40, 76);
  g.fillText("Date: " + todayStr, 740, 76);

  g.font = "bold 20px sans-serif";
  g.fillText("PAY TO: " + d.payeeName, 40, 145);
  g.strokeRect(690, 115, 170, 42);
  g.fillText("$" + d.amount.toFixed(2), 705, 143);

  g.font = "italic 15px sans-serif";
  g.fillText(numberToWords(d.amount) + " DOLLARS", 40, 195);

  g.font = "14px sans-serif";
  g.fillText("MEMO: " + d.memo, 40, 295);
  g.drawImage(sigCanvas, 520, 235, 320, 65);
  g.beginPath();
  g.moveTo(520, 302);
  g.lineTo(855, 302);
  g.stroke();

  g.fillStyle = "#fff";
  g.fillRect(22, 322, 856, 66);
  g.fillStyle = "#000";
  g.font = "bold 21px monospace";
  g.fillText(`⑆${d.routing}⑆  ${d.account}⑈  ${d.checkNum}`, 180, 362);

  g.fillStyle = "#f8fafc";
  g.fillRect(20, 420, 860, 370);
  g.strokeRect(20, 420, 860, 370);
  g.fillStyle = "#0f172a";
  g.font = "bold 14px sans-serif";
  g.fillText("ENDORSE HERE (MOBILE DEPOSIT)", 560, 460);
  g.beginPath();
  g.moveTo(560, 515);
  g.lineTo(850, 515);
  g.moveTo(560, 570);
  g.lineTo(850, 570);
  g.stroke();

  return c;
}
