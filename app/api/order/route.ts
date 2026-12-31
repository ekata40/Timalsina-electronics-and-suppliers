import { google } from "googleapis";
import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { products } from "@/lib/products";

export const runtime = "nodejs";
type Input = { name?: unknown; phone?: unknown; email?: unknown; location?: unknown; productId?: unknown; quantity?: unknown; pricePerPiece?: unknown; totalPrice?: unknown };
type Order = { orderId: string; dateTime: string; name: string; phone: string; email: string; location: string; productName: string; quantity: number; pricePerPiece: number; totalPrice: number; regularPrice?: number; discountPercent?: number; paymentMethod: string; status: string };
const money = (n: number) => `Rs. ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n)}`;
function esc(s: string) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!); }
function frame(title: string, content: string) { const brand = esc(process.env.BRAND_NAME || "Timalsina Electronics"); return `<!doctype html><html><body style="margin:0;background:#f2f4ef;font-family:Arial,sans-serif;color:#17271f"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f4ef;padding:28px 12px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:18px;overflow:hidden"><tr><td style="background:#1c5c43;padding:25px 30px;color:#fff;font-size:15px;font-weight:bold">${brand}</td></tr><tr><td style="padding:30px"><h1 style="font-size:24px;margin:0 0 18px;color:#14251f">${title}</h1>${content}<p style="margin:24px 0 0;color:#68746c;font-size:13px;line-height:1.6">Thank you,<br><strong>${brand}</strong></p></td></tr></table></td></tr></table></body></html>`; }
function productTable(o: Order) { const off = o.discountPercent ? `<span style="margin-left:6px;color:#b33;font-size:11px;font-weight:bold">${o.discountPercent}% OFF</span>` : ""; const old = o.regularPrice ? `<s style="margin-left:6px;color:#879087">${money(o.regularPrice)}</s>` : ""; const oldTotal = o.regularPrice ? `<s style="margin-left:6px;color:#879087;font-size:11px">${money(o.regularPrice * o.quantity)}</s>` : ""; return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;background:#f6f7f3;border-radius:12px;padding:14px"><tr><td style="padding:6px;color:#68746c;font-size:13px">Product</td><td style="padding:6px;text-align:right;font-weight:bold;font-size:13px">${esc(o.productName)}</td></tr><tr><td style="padding:6px;color:#68746c;font-size:13px">Quantity</td><td style="padding:6px;text-align:right;font-size:13px">${o.quantity}</td></tr><tr><td style="padding:6px;color:#68746c;font-size:13px">Price per piece</td><td style="padding:6px;text-align:right;font-size:13px"><strong>${money(o.pricePerPiece)}</strong>${old}${off}</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #e1e5dd;font-weight:bold">Total · ${o.paymentMethod}</td><td style="padding:8px 6px;border-top:1px solid #e1e5dd;text-align:right;font-weight:bold;color:#1c5c43">${money(o.totalPrice)}${oldTotal}${off}</td></tr></table>`; }
async function saveToSheet(o: Order) {
  const { GOOGLE_SHEET_ID: id, GOOGLE_SERVICE_ACCOUNT_EMAIL: email, GOOGLE_PRIVATE_KEY: key, GOOGLE_SHEET_TAB_NAME: tab } = process.env;
  if (!id || !email || !key || !tab) throw new Error("Google Sheets is not configured. Add GOOGLE_SHEET_ID, GOOGLE_SHEET_TAB_NAME, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY.");
  const auth = new google.auth.JWT({ email, key: key.replace(/\\n/g, "\n"), scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
  const sheets = google.sheets({ version: "v4", auth });
  const values = [[o.orderId, o.dateTime, o.name, o.phone, o.email, o.location, o.productName, o.quantity, o.pricePerPiece, o.totalPrice, o.paymentMethod, o.status, ""]];
  await sheets.spreadsheets.values.append({ spreadsheetId: id, range: `'${tab.replace(/'/g, "''")}'!A:M`, valueInputOption: "USER_ENTERED", insertDataOption: "INSERT_ROWS", requestBody: { values } });
}
function getMailer() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) throw new Error("Email is not configured. Add SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.");
  return nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
}
export async function POST(request: Request) {
  let order: Order | undefined;
  try {
    const data = await request.json() as Input;
    const name = typeof data.name === "string" ? data.name.trim() : "", phone = typeof data.phone === "string" ? data.phone.trim() : "", email = typeof data.email === "string" ? data.email.trim() : "", location = typeof data.location === "string" ? data.location.trim() : "", id = typeof data.productId === "string" ? data.productId : "", quantity = Number(data.quantity);
    if (!name || !phone || !email || !location) return NextResponse.json({ error: "Please complete your name, phone, email and exact location." }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    if (!/^\+?[\d\s().-]{7,20}$/.test(phone)) return NextResponse.json({ error: "Please enter a valid phone number." }, { status: 400 });
    const product = products.find(p => p.id === id);
    if (!product) return NextResponse.json({ error: "Please select a valid product." }, { status: 400 });
    if (typeof product.price !== "number" || !Number.isFinite(product.price) || product.price <= 0) return NextResponse.json({ error: "This product’s price has not been confirmed yet. Please contact the store before ordering." }, { status: 409 });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return NextResponse.json({ error: "Quantity must be between 1 and 99." }, { status: 400 });
    const pricePerPiece = product.price, totalPrice = pricePerPiece * quantity;
    if (Number(data.pricePerPiece) !== pricePerPiece || Number(data.totalPrice) !== totalPrice) return NextResponse.json({ error: "The product price changed. Please refresh checkout and try again." }, { status: 400 });
    const regularPrice = product.oldPrice;
    const discountPercent = regularPrice ? Math.round((1 - pricePerPiece / regularPrice) * 100) : undefined;
    order = { orderId: `TE-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`, dateTime: new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" }).format(new Date()) + " NPT", name, phone, email, location, productName: product.name, quantity, pricePerPiece, totalPrice, regularPrice, discountPercent, paymentMethod: "Cash On Delivery", status: "New Order" };
    await saveToSheet(order);
    const mailer = getMailer(), from = process.env.EMAIL_FROM || process.env.SMTP_USER || "", business = process.env.BUSINESS_EMAIL || "timalsinaelectronics969@gmail.com";
    if (!from) throw new Error("Set EMAIL_FROM in the deployment environment.");
    const adminRows = [["Order ID", order.orderId], ["Date & time", order.dateTime], ["Customer", order.name], ["Phone", order.phone], ["Email", order.email], ["Location", order.location]].map(([k, v]) => `<tr><td style="padding:9px 8px;color:#68746c;font-size:13px;border-bottom:1px solid #edf0eb">${k}</td><td style="padding:9px 8px;text-align:right;font-size:13px;border-bottom:1px solid #edf0eb">${esc(v)}</td></tr>`).join("");
    const adminHtml = frame("New order received", `<p style="font-size:14px;color:#68746c">Please review the new order and follow up with the customer.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${adminRows}</table>${productTable(order)}<p style="margin:20px 0 0;padding:15px;background:#edf5e5;border-radius:10px;color:#315a33;font-size:13px;font-weight:bold">Please call the customer soon to confirm this order.</p><p style="font-size:12px;color:#68746c">Order status: <strong style="color:#1c5c43">${order.status}</strong></p>`);
    const customerHtml = frame(`Thanks for your order, ${esc(order.name)}!`, `<p style="font-size:14px;line-height:1.7;color:#68746c">We have received your order successfully. Here are your order details:</p><p style="font-size:13px"><strong>Order ID:</strong> ${order.orderId}</p>${productTable(order)}<p style="margin:20px 0 0;padding:15px;background:#edf5e5;border-radius:10px;color:#315a33;font-size:13px;line-height:1.6">Our sales representative will call you soon to confirm your order.</p><p style="font-size:12px;color:#68746c">Questions? Reply to this email at <a style="color:#1c5c43" href="mailto:${esc(from)}">${esc(from)}</a>.</p>`);
    const outcomes = await Promise.allSettled([mailer.sendMail({ from, to: business, subject: `New Product Order Received - ${order.orderId}`, html: adminHtml }), mailer.sendMail({ from, to: order.email, replyTo: from, subject: `Your Order Has Been Received - ${process.env.BRAND_NAME || "Timalsina Electronics"}`, html: customerHtml })]);
    const failed = outcomes.filter(x => x.status === "rejected");
    if (failed.length) { console.error("Order saved to sheet, email delivery failed", { orderId: order.orderId, issues: failed.map(x => x.status === "rejected" ? String(x.reason) : "") }); return NextResponse.json({ error: `Your order was saved, but we could not send the confirmation emails. Contact the store and quote order ${order.orderId}.`, order: { orderId: order.orderId, productName: order.productName, quantity: order.quantity, totalPrice: order.totalPrice, paymentMethod: order.paymentMethod } }, { status: 502 }); }
    return NextResponse.json({ ok: true, order: { orderId: order.orderId, productName: order.productName, quantity: order.quantity, pricePerPiece: order.pricePerPiece, totalPrice: order.totalPrice, regularPrice: order.regularPrice, regularTotalPrice: order.regularPrice ? order.regularPrice * order.quantity : undefined, discountPercent: order.discountPercent, paymentMethod: order.paymentMethod } });
  } catch (error) { console.error("Order submission failed", order?.orderId, error); return NextResponse.json({ error: error instanceof Error ? error.message : "Order submission failed. Please try again." }, { status: 500 }); }
}
