import { Activity, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export interface SplitAuthLayoutProps {
  readonly children: ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: KeyRound,
    title: "Akses Berbasis NIS",
    description: "Setiap akun siswa terhubung langsung ke view FreeRADIUS.",
  },
  {
    icon: Activity,
    title: "Pantau Sesi Real-Time",
    description: "Awasi kapasitas pool 10.10.0.0/22 dan tutup sesi macet.",
  },
  {
    icon: LockKeyhole,
    title: "Keamanan Berlapis",
    description: "Argon2id, NT-Password, cookie HttpOnly, dan proteksi CSRF.",
  },
] as const;

export function SplitAuthLayout({ children }: SplitAuthLayoutProps) {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-[#F8FAFC] lg:grid-cols-12">
      <aside className="bg-auth-grid relative hidden flex-col justify-between overflow-hidden bg-[#0F172A] p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-400/30 bg-[#0F766E] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              SMPN 29 Jakarta
            </p>
            <p className="text-xs text-slate-400">Sistem Manajemen VPN Siswa</p>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-white">
              Kendali akses VPN ujian dalam satu panel terpadu.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              Kelola aktivasi akun NIS, jadwal jendela login, serta log
              autentikasi FreeRADIUS secara cepat tanpa restart server.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-teal-300">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{title}</p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-slate-800 pt-6 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck
              className="h-3.5 w-3.5 text-teal-400"
              aria-hidden="true"
            />
            Manajemen Akses IKEv2
          </span>
          <span className="font-mono text-slate-300 tabular-nums">
            vpn.smpn29jkt.sch.id
          </span>
        </div>
      </aside>

      <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              SMPN 29 Jakarta
            </p>
            <p className="text-xs text-slate-500">Manajemen VPN Siswa</p>
          </div>
        </div>

        <div className="w-full max-w-[440px] rounded-2xl border border-slate-200/90 bg-white p-7 shadow-lg shadow-slate-200/60 sm:p-9">
          {children}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Hanya untuk administrator terdaftar SMP Negeri 29 Jakarta.
        </p>
      </section>
    </main>
  );
}
