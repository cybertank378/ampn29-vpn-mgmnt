export interface VpnGroupSeed {
  readonly name: string;
  readonly description: string;
  readonly defaultMaxSessions: number;
}

export const VPN_GROUP_SEEDS: readonly VpnGroupSeed[] = [
  {
    name: "siswa_vpn",
    description: "Akun VPN siswa SMPN 29 Jakarta (username = NIS)",
    defaultMaxSessions: 1,
  },
];
