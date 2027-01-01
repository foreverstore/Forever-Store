const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
const ADMIN_EMAIL = "needsyouw@gmail.com";
const profileRef = (uid) => db.doc(`artifacts/forever-store-xyz/public/data/profiles/${uid}`);
const productRef = (id) => db.doc(`artifacts/forever-store-xyz/public/data/products/${id}`);
const secretRef = (id) => db.doc(`artifacts/forever-store-xyz/private/productSecrets/${id}`);
const orderCol = (uid) => db.collection(`artifacts/forever-store-xyz/users/${uid}/orders`);
const topupRef = (id) => db.doc(`artifacts/forever-store-xyz/public/data/topups/${id}`);

function requireUser(request) {
  if (!request.auth || request.auth.token.firebase?.sign_in_provider === "anonymous") {
    throw new HttpsError("unauthenticated", "سجّل الدخول أولاً.");
  }
  return request.auth.uid;
}
function requireAdmin(request) {
  const uid = requireUser(request);
  if (!request.auth.token.email_verified || String(request.auth.token.email || "").toLowerCase() !== ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "ليس لديك صلاحية الإدارة.");
  }
  return uid;
}
function amount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1 || n > 10000 || Math.round(n * 100) !== n * 100) {
    throw new HttpsError("invalid-argument", "المبلغ غير صالح.");
  }
  return n;
}

exports.ensureProfile = onCall(async (request) => {
  const uid = requireUser(request);
  const email = String(request.auth.token.email || "").toLowerCase();
  const phone = String(request.data?.phone || "").slice(0, 40);
  const ref = profileRef(uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) tx.create(ref, { uid, email, phone, balance: 0, createdAt: FieldValue.serverTimestamp() });
    else if (snap.data().email !== email) tx.update(ref, { email });
  });
  return { success: true };
});

exports.createTopupRequest = onCall(async (request) => {
  const uid = requireUser(request);
  const value = amount(request.data?.amount);
  const proof = String(request.data?.proofUrl || "").trim();
  if (!proof || proof.length > 1500 || !/^https:\/\//i.test(proof)) {
    throw new HttpsError("invalid-argument", "أرفق رابط إثبات التحويل الصحيح.");
  }
  const profile = await profileRef(uid).get();
  if (!profile.exists) throw new HttpsError("failed-precondition", "ملف الحساب غير موجود.");
  const ref = db.collection("artifacts/forever-store-xyz/public/data/topups").doc();
  await ref.create({
    uid, email: request.auth.token.email, amount: value, proofUrl: proof,
    status: "pending", createdAt: FieldValue.serverTimestamp()
  });
  return { requestId: ref.id, status: "pending" };
});

exports.reviewTopup = onCall(async (request) => {
  requireAdmin(request);
  const id = String(request.data?.requestId || "");
  const decision = request.data?.decision;
  if (!id || !["approve", "reject"].includes(decision)) {
    throw new HttpsError("invalid-argument", "طلب أو قرار غير صالح.");
  }
  const ref = topupRef(id);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().status !== "pending") {
      throw new HttpsError("failed-precondition", "تمت معالجة الطلب مسبقاً أو أنه غير موجود.");
    }
    const data = snap.data();
    if (decision === "approve") {
      const pRef = profileRef(data.uid);
      const pSnap = await tx.get(pRef);
      if (!pSnap.exists) throw new HttpsError("not-found", "ملف العميل غير موجود.");
      const current = Number(pSnap.data().balance || 0);
      tx.update(pRef, { balance: Number((current + data.amount).toFixed(2)) });
    }
    tx.update(ref, {
      status: decision === "approve" ? "approved" : "rejected",
      reviewedBy: request.auth.uid, reviewedAt: FieldValue.serverTimestamp()
    });
  });
  return { success: true };
});

exports.purchaseProduct = onCall(async (request) => {
  const uid = requireUser(request);
  const id = String(request.data?.productId || "");
  if (!id || id.length > 150) throw new HttpsError("invalid-argument", "المنتج غير صالح.");
  const pRef = productRef(id);
  const profile = profileRef(uid);
  const order = orderCol(uid).doc();
  const delivery = await db.runTransaction(async (tx) => {
    const [pSnap, uSnap] = await Promise.all([tx.get(pRef), tx.get(profile)]);
    if (!pSnap.exists || !uSnap.exists) throw new HttpsError("not-found", "المنتج أو الحساب غير موجود.");
    const p = pSnap.data();
    const price = amount(p.price);
    if (p.inStock === false) throw new HttpsError("failed-precondition", "المنتج غير متوفر.");
    const balance = Number(uSnap.data().balance || 0);
    if (balance < price) throw new HttpsError("failed-precondition", "رصيدك غير كافٍ.");
    const secretSnap = await tx.get(secretRef(id));
    const secret = String(secretSnap.exists ? secretSnap.data().deliveryInfo || "" : p.deliveryInfo || "");
    if (!secret) throw new HttpsError("failed-precondition", "بيانات التسليم غير متاحة حالياً.");
    tx.update(profile, { balance: Number((balance - price).toFixed(2)) });
    tx.create(order, {
      productId: id, productName: String(p.name || "منتج"), price,
      deliveryInfo: secret, status: "مكتمل - تم التسليم",
      createdAt: FieldValue.serverTimestamp()
    });
    return secret;
  });
  return { orderId: order.id, deliveryInfo: delivery };
});

exports.listTopups = onCall(async (request) => {
  requireAdmin(request);
  const snap = await db.collection("artifacts/forever-store-xyz/public/data/topups").where("status", "==", "pending").limit(100).get();
  return { requests: snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toMillis?.() || null })) };
});

exports.saveProduct = onCall(async (request) => {
  requireAdmin(request);
  const data = request.data || {};
  const id = String(data.id || "").trim();
  const name = String(data.name || "").trim();
  const category = String(data.category || "").trim();
  const description = String(data.description || "").trim();
  const deliveryInfo = String(data.deliveryInfo || "").trim();
  const price = amount(data.price);
  if (!name || !category || !deliveryInfo || name.length > 120 || category.length > 80 || description.length > 500 || deliveryInfo.length > 5000) {
    throw new HttpsError("invalid-argument", "يرجى إدخال بيانات المنتج بشكل صحيح.");
  }
  const ref = id ? productRef(id) : db.collection("artifacts/forever-store-xyz/public/data/products").doc();
  const secret = secretRef(ref.id);
  await db.runTransaction(async (tx) => {
    tx.set(ref, { name, category, description, price, badge: String(data.badge || "").slice(0,50), inStock: data.inStock !== false, deliveryInfo: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(secret, { deliveryInfo, updatedAt: FieldValue.serverTimestamp() });
  });
  return { id: ref.id };
});

exports.migrateProductSecrets = onCall(async (request) => {
  requireAdmin(request);
  const snap = await db.collection("artifacts/forever-store-xyz/public/data/products").get();
  let migrated = 0;
  for (const product of snap.docs) {
    const data = product.data();
    if (!data.deliveryInfo) continue;
    await db.runTransaction(async (tx) => {
      const secret = secretRef(product.id);
      const existing = await tx.get(secret);
      if (!existing.exists) tx.set(secret, { deliveryInfo: String(data.deliveryInfo), updatedAt: FieldValue.serverTimestamp() });
      tx.update(product.ref, { deliveryInfo: FieldValue.delete() });
    });
    migrated++;
  }
  return { migrated };
});

exports.saveStoreSettings = onCall(async (request) => {
  requireAdmin(request);
  const data = request.data || {};
  const categories = Array.isArray(data.categories) ? data.categories.map(x => String(x).trim()).filter(Boolean).slice(0,40) : [];
  const story = String(data.story || "").trim().slice(0,3000);
  const theme = data.theme || {};
  const color = (v, fallback) => /^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v) : fallback;
  await db.doc("artifacts/forever-store-xyz/public/data/settings/main").set({
    categories,
    story,
    theme: { primaryColor: color(theme.primaryColor, "#4f46e5"), accentColor: color(theme.accentColor, "#10b981"), bgColor: color(theme.bgColor, "#0c0f14") },
    updatedAt: FieldValue.serverTimestamp()
  }, { merge: true });
  return { success: true };
});

exports.getProductForAdmin = onCall(async (request) => {
  requireAdmin(request);
  const id = String(request.data?.id || "");
  if (!id) throw new HttpsError("invalid-argument", "معرّف المنتج مطلوب.");
  const [product, secret] = await Promise.all([productRef(id).get(), secretRef(id).get()]);
  if (!product.exists) throw new HttpsError("not-found", "المنتج غير موجود.");
  return { id, ...product.data(), deliveryInfo: secret.exists ? secret.data().deliveryInfo || "" : product.data().deliveryInfo || "" };
});
