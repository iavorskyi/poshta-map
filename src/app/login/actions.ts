"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  clearSessionCookie,
  setSessionCookie,
  signSession,
  verifyPassword,
} from "@/lib/auth";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import {
  LOGIN_CODE_MAX_ATTEMPTS,
  LOGIN_CODE_MAX_PER_HOUR,
  LOGIN_CODE_RESEND_COOLDOWN_MS,
  LOGIN_CODE_TTL_MS,
  generateLoginCode,
  hashLoginCode,
  isValidEmail,
  loginCodeMatches,
  normalizeEmail,
} from "@/lib/loginCode";

function safeNextPath(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");

  if (!username || !password) {
    return { error: "Введіть логін і пароль" };
  }

  const postman = await prisma.postman.findUnique({
    where: { username },
    select: { id: true, passwordHash: true },
  });

  if (!postman || !postman.passwordHash) {
    return { error: "Невірний логін або пароль" };
  }

  const ok = await verifyPassword(password, postman.passwordHash);
  if (!ok) {
    return { error: "Невірний логін або пароль" };
  }

  const token = await signSession({ postmanId: postman.id });
  await setSessionCookie(token);

  redirect(safeNextPath(next));
}

// Однакова відповідь незалежно від того, чи є така пошта в системі,
// щоб форма не підказувала, які адреси зареєстровані.
const CODE_SENT_MESSAGE =
  "Якщо ця пошта прив'язана до акаунта, ми надіслали на неї код. Він дійсний 10 хвилин.";

export async function requestEmailCode(
  formData: FormData
): Promise<{ ok: true; message: string } | { error: string }> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email || !isValidEmail(email)) {
    return { error: "Введіть коректну пошту" };
  }
  if (!isEmailConfigured()) {
    return { error: "Вхід через пошту ще не налаштований. Увійдіть паролем." };
  }

  // Тільки існуючі користувачі: новий акаунт цим шляхом не створюється.
  const postman = await prisma.postman.findFirst({
    where: { email },
    select: { id: true },
  });
  if (!postman) return { ok: true, message: CODE_SENT_MESSAGE };

  const now = Date.now();
  const recent = await prisma.loginCode.findMany({
    where: {
      postmanId: postman.id,
      createdAt: { gt: new Date(now - 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (
    recent.length >= LOGIN_CODE_MAX_PER_HOUR ||
    (recent[0] &&
      now - recent[0].createdAt.getTime() < LOGIN_CODE_RESEND_COOLDOWN_MS)
  ) {
    // Ліміт: не шлемо новий лист, але відповідаємо так само.
    return { ok: true, message: CODE_SENT_MESSAGE };
  }

  // Діє лише останній код.
  await prisma.loginCode.updateMany({
    where: { postmanId: postman.id, usedAt: null },
    data: { usedAt: new Date(now) },
  });

  const code = generateLoginCode();
  const created = await prisma.loginCode.create({
    data: {
      postmanId: postman.id,
      codeHash: hashLoginCode(postman.id, code),
      expiresAt: new Date(now + LOGIN_CODE_TTL_MS),
    },
    select: { id: true },
  });

  try {
    await sendEmail({
      to: email,
      subject: `Код для входу в Поштар: ${code}`,
      text:
        `Ваш код для входу в Поштар: ${code}\n\n` +
        `Код дійсний 10 хвилин і спрацює один раз.\n` +
        `Якщо ви не намагалися увійти, просто проігноруйте цей лист.`,
      html:
        `<p>Ваш код для входу в Поштар:</p>` +
        `<p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>` +
        `<p>Код дійсний 10 хвилин і спрацює один раз.</p>` +
        `<p>Якщо ви не намагалися увійти, просто проігноруйте цей лист.</p>`,
    });
  } catch (e) {
    console.error("Failed to send login code email", e);
    await prisma.loginCode.delete({ where: { id: created.id } });
    return { error: "Не вдалося надіслати лист. Спробуйте пізніше або увійдіть паролем." };
  }

  return { ok: true, message: CODE_SENT_MESSAGE };
}

const BAD_CODE_MESSAGE = "Невірний або прострочений код";

export async function verifyEmailCode(formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const code = String(formData.get("code") ?? "").replace(/\s+/g, "");
  const next = String(formData.get("next") ?? "/");

  if (!email || !/^\d{6}$/.test(code)) {
    return { error: "Введіть пошту і 6-значний код" };
  }

  const postman = await prisma.postman.findFirst({
    where: { email },
    select: { id: true },
  });
  if (!postman) return { error: BAD_CODE_MESSAGE };

  const now = new Date();
  const loginCode = await prisma.loginCode.findFirst({
    where: { postmanId: postman.id, usedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  if (!loginCode) return { error: BAD_CODE_MESSAGE };

  if (!loginCodeMatches(postman.id, code, loginCode.codeHash)) {
    const attempts = loginCode.attempts + 1;
    await prisma.loginCode.update({
      where: { id: loginCode.id },
      data: {
        attempts,
        // Після ліміту спроб код згорає — треба запросити новий.
        usedAt: attempts >= LOGIN_CODE_MAX_ATTEMPTS ? now : undefined,
      },
    });
    if (attempts >= LOGIN_CODE_MAX_ATTEMPTS) {
      return { error: "Забагато невдалих спроб. Запросіть новий код." };
    }
    return { error: BAD_CODE_MESSAGE };
  }

  // Атомарно позначаємо код використаним, щоб він спрацював лише раз.
  const consumed = await prisma.loginCode.updateMany({
    where: { id: loginCode.id, usedAt: null },
    data: { usedAt: now },
  });
  if (consumed.count !== 1) return { error: BAD_CODE_MESSAGE };

  const token = await signSession({ postmanId: postman.id });
  await setSessionCookie(token);
  redirect(safeNextPath(next));
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}
