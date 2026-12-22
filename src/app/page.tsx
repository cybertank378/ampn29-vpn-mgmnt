import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-16 text-slate-900">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="space-y-4 text-center">
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            Layanan VPN Sekolah Aktif
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manajemen VPN Siswa SMP Negeri 29 Jakarta
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Portal internal untuk pengelolaan akses VPN IKEv2 siswa berbasis
            NIS, pemantauan sesi aktif, serta pemeriksaan log autentikasi
            FreeRADIUS.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              Informasi Koneksi Umum (IKEv2)
            </p>
            <p className="mt-1 font-mono tabular-nums">
              Server: vpn.smpn29jkt.sch.id
            </p>
            <p className="mt-0.5">
              Username siswa: NIS terdaftar. Password diberikan oleh admin.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0F766E] px-5 text-sm font-medium text-white transition hover:bg-[#115E59]"
            >
              Masuk Admin Dashboard
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
