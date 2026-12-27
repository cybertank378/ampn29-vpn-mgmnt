import { randomUUID } from "node:crypto";

export type VpnConfigPlatform = "ios" | "windows" | "android" | "flutter";

export interface VpnClientConfigJsonDTO {
  readonly username: string;
  readonly groupName: string;
  readonly serverHost: string;
  readonly remoteId: string;
  readonly protocol: "IKEv2";
  readonly authMethod: "EAP-MSCHAPv2";
  readonly ports: {
    readonly ike: 500;
    readonly natT: 4500;
  };
  readonly caCertUrl: "/api/vpn-config/ca-cert";
  readonly requiresCaCert: true;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Menjaga nilai aman untuk literal single-quoted PowerShell dan menghapus
 * karakter kontrol/baris baru yang dapat memicu command injection.
 */
export function sanitizePowerShellString(value: string): string {
  return value
    .replace(/[\r\n\t\0]/g, "")
    .replace(/[^a-zA-Z0-9._:@-]/g, "")
    .replace(/'/g, "''");
}

export function sanitizeDownloadToken(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  return cleaned.length > 0 ? cleaned : "siswa";
}

export function sanitizeSafeHost(value: string): string {
  return value.replace(/[\r\n\t\0\s]/g, "").replace(/[^a-zA-Z0-9.-]/g, "");
}

export function buildVpnClientConfigJson(params: {
  readonly username: string;
  readonly groupName: string;
  readonly serverHost: string;
  readonly remoteId: string;
}): VpnClientConfigJsonDTO {
  return {
    username: sanitizeDownloadToken(params.username),
    groupName: params.groupName.trim(),
    serverHost: sanitizeSafeHost(params.serverHost),
    remoteId: sanitizeSafeHost(params.remoteId),
    protocol: "IKEv2",
    authMethod: "EAP-MSCHAPv2",
    ports: {
      ike: 500,
      natT: 4500,
    },
    caCertUrl: "/api/vpn-config/ca-cert",
    requiresCaCert: true,
  };
}

export function buildIosMobileConfig(params: {
  readonly username: string;
  readonly serverHost: string;
  readonly remoteId: string;
  readonly caCertDerBase64?: string | null;
  readonly profileUuid?: string;
  readonly vpnPayloadUuid?: string;
  readonly caPayloadUuid?: string;
}): string {
  const safeUsername = escapeXml(sanitizeDownloadToken(params.username));
  const safeServerHost = escapeXml(sanitizeSafeHost(params.serverHost));
  const safeRemoteId = escapeXml(sanitizeSafeHost(params.remoteId));
  const profileUuid = params.profileUuid ?? randomUUID().toUpperCase();
  const vpnPayloadUuid = params.vpnPayloadUuid ?? randomUUID().toUpperCase();
  const caPayloadUuid = params.caPayloadUuid ?? randomUUID().toUpperCase();

  const caPayloadXml = params.caCertDerBase64
    ? `    <dict>
      <key>PayloadCertificateFileName</key>
      <string>smpn29-vpn-ca.crt</string>
      <key>PayloadContent</key>
      <data>${params.caCertDerBase64.replace(/\s+/g, "")}</data>
      <key>PayloadDescription</key>
      <string>Sertifikat Root CA VPN SMP Negeri 29 Jakarta</string>
      <key>PayloadDisplayName</key>
      <string>SMPN 29 VPN Root CA</string>
      <key>PayloadIdentifier</key>
      <string>id.sch.smpn29jkt.vpn.ca.${safeUsername}</string>
      <key>PayloadType</key>
      <string>com.apple.security.root</string>
      <key>PayloadUUID</key>
      <string>${caPayloadUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>`
    : "";

  const caCertRefXml = params.caCertDerBase64
    ? `        <key>ServerCertificateIssuerCommonName</key>
        <string>${safeRemoteId}</string>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
${caPayloadXml}
    <dict>
      <key>IKEv2</key>
      <dict>
        <key>AuthenticationMethod</key>
        <string>None</string>
        <key>ChildSecurityAssociationParameters</key>
        <dict>
          <key>DiffieHellmanGroup</key>
          <integer>14</integer>
          <key>EncryptionAlgorithm</key>
          <string>AES-256</string>
          <key>IntegrityAlgorithm</key>
          <string>SHA2-256</string>
          <key>LifeTimeInMinutes</key>
          <integer>1440</integer>
        </dict>
        <key>DeadPeerDetectionRate</key>
        <string>Medium</string>
        <key>DisableMOBIKE</key>
        <integer>0</integer>
        <key>DisableRedirect</key>
        <integer>0</integer>
        <key>EnableCertificateRevocationCheck</key>
        <integer>0</integer>
        <key>EnablePFS</key>
        <integer>1</integer>
        <key>ExtendedAuthEnabled</key>
        <integer>1</integer>
        <key>AuthName</key>
        <string>${safeUsername}</string>
        <key>IKESecurityAssociationParameters</key>
        <dict>
          <key>DiffieHellmanGroup</key>
          <integer>14</integer>
          <key>EncryptionAlgorithm</key>
          <string>AES-256</string>
          <key>IntegrityAlgorithm</key>
          <string>SHA2-256</string>
          <key>LifeTimeInMinutes</key>
          <integer>1440</integer>
        </dict>
        <key>LocalIdentifier</key>
        <string>${safeUsername}</string>
        <key>RemoteAddress</key>
        <string>${safeServerHost}</string>
        <key>RemoteIdentifier</key>
        <string>${safeRemoteId}</string>
${caCertRefXml}
      </dict>
      <key>IPv4</key>
      <dict>
        <key>OverridePrimary</key>
        <integer>1</integer>
      </dict>
      <key>PayloadDescription</key>
      <string>Profil VPN IKEv2 EAP SMP Negeri 29 Jakarta</string>
      <key>PayloadDisplayName</key>
      <string>SMPN29 VPN</string>
      <key>PayloadIdentifier</key>
      <string>id.sch.smpn29jkt.vpn.ikev2.${safeUsername}</string>
      <key>PayloadType</key>
      <string>com.apple.vpn.managed</string>
      <key>PayloadUUID</key>
      <string>${vpnPayloadUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>UserDefinedName</key>
      <string>SMPN29 VPN</string>
      <key>VPNType</key>
      <string>IKEv2</string>
    </dict>
  </array>
  <key>PayloadDisplayName</key>
  <string>SMPN29 VPN (${safeUsername})</string>
  <key>PayloadIdentifier</key>
  <string>id.sch.smpn29jkt.vpn.profile.${safeUsername}</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${profileUuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}

export function buildWindowsPowerShellScript(params: {
  readonly username: string;
  readonly serverHost: string;
  readonly remoteId: string;
}): string {
  const safeUsername = sanitizePowerShellString(
    params.username.split(/[\r\n';\s]/)[0] ?? "",
  );
  const safeServerHost = sanitizePowerShellString(
    params.serverHost.split(/[\r\n';\s]/)[0] ?? "",
  );
  const safeRemoteId = sanitizePowerShellString(
    params.remoteId.split(/[\r\n';\s]/)[0] ?? "",
  );

  return `# Konfigurasi VPN IKEv2 SMP Negeri 29 Jakarta (Username: ${safeUsername})
# Catatan: Skrip ini TIDAK berisi password. Masukkan password saat pertama kali connect.
$ErrorActionPreference = 'Stop'

$vpnName = 'SMPN29 VPN'
$serverAddress = '${safeServerHost}'
$remoteId = '${safeRemoteId}'

if (Get-VpnConnection -Name $vpnName -ErrorAction SilentlyContinue) {
  Remove-VpnConnection -Name $vpnName -Force
}

Add-VpnConnection -Name $vpnName -ServerAddress $serverAddress -TunnelType Ikev2 -AuthenticationMethod Eap -EncryptionLevel Required -RememberCredential:$false -Force

Write-Host "Koneksi VPN '$vpnName' berhasil dibuat (Server: $serverAddress, Remote ID: $remoteId)." -ForegroundColor Green
Write-Host "Gunakan username '${safeUsername}' dan password VPN siswa saat menghubungkan." -ForegroundColor Cyan
`;
}
