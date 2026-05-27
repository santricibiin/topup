import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/schemas/auth.schema";

/**
 * POST /api/auth/register
 *
 * Creates a new user account along with an empty Balance row.
 * All operations are wrapped in a transaction so user creation
 * cannot succeed without an associated balance.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Body tidak valid" },
      { status: 400 },
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Input tidak valid",
      },
      { status: 422 },
    );
  }

  const { name, username, email, phone, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const normalizedUsername = username.toLowerCase();

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { username: normalizedUsername },
          phone ? { phone } : { phone: "__none__" },
        ],
      },
      select: { id: true, email: true, username: true, phone: true },
    });

    if (existing) {
      let message = "Akun sudah terdaftar";
      if (existing.email === normalizedEmail) message = "Email sudah terdaftar";
      else if (existing.username === normalizedUsername)
        message = "Username sudah dipakai";
      else if (phone && existing.phone === phone)
        message = "Nomor HP sudah terdaftar";
      return NextResponse.json({ ok: false, message }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          username: normalizedUsername,
          phone: phone || null,
          password: passwordHash,
        },
      });
      await tx.balance.create({ data: { userId: user.id, amount: 0 } });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[REGISTER]", err);
    return NextResponse.json(
      { ok: false, message: "Gagal membuat akun. Coba lagi." },
      { status: 500 },
    );
  }
}
