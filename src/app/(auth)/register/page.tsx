import Link from "next/link";
import type { Metadata } from "next";
import { AuthLayout } from "@/components/layout/auth-layout";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun BTopup baru.",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      title="Buat akun baru"
      subtitle="Cuma butuh kurang dari 1 menit. Tidak ada formulir panjang."
      footer={
        <p className="text-muted-foreground">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Masuk
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
