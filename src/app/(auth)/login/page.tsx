import Link from "next/link";
import type { Metadata } from "next";
import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun BTopup Anda untuk mulai topup.",
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Masuk ke akun"
      subtitle="Selamat datang kembali. Lanjutkan transaksi Anda."
      footer={
        <p className="text-muted-foreground">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Daftar di sini
          </Link>
        </p>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
