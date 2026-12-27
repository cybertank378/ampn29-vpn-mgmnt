import { describe, expect, it } from "vitest";
import {
  buildIosMobileConfig,
  buildVpnClientConfigJson,
  buildWindowsPowerShellScript,
  escapeXml,
  sanitizePowerShellString,
} from "@/modules/vpn-accounts/domain/builders/VpnConfigBuilder";
import {
  readPublicCaCertificate,
  validatePublicCertificatePem,
} from "@/modules/vpn-accounts/infrastructure/config/readPublicCaCert";

describe("VpnConfigBuilder & readPublicCaCert", () => {
  it("menghasilkan konfigurasi JSON aman untuk Android/Flutter tanpa field password", () => {
    // Arrange
    const params = {
      username: "20260001",
      groupName: "siswa_vpn",
      serverHost: "vpn.smpn29jkt.sch.id",
      remoteId: "vpn.smpn29jkt.sch.id",
    };

    // Act
    const json = buildVpnClientConfigJson(params);

    // Assert
    expect(json).toEqual({
      username: "20260001",
      groupName: "siswa_vpn",
      serverHost: "vpn.smpn29jkt.sch.id",
      remoteId: "vpn.smpn29jkt.sch.id",
      protocol: "IKEv2",
      authMethod: "EAP-MSCHAPv2",
      ports: { ike: 500, natT: 4500 },
      caCertUrl: "/api/vpn-config/ca-cert",
      requiresCaCert: true,
    });
    expect(JSON.stringify(json)).not.toContain("password");
    expect(JSON.stringify(json)).not.toContain("ntPassword");
  });

  it("menghasilkan profil Apple .mobileconfig valid tanpa password dan menyertakan payload CA bila ada", () => {
    // Arrange
    const params = {
      username: "20260001",
      serverHost: "vpn.smpn29jkt.sch.id",
      remoteId: "vpn.smpn29jkt.sch.id",
      caCertDerBase64: "MIIBTESTCERTBASE64==",
      profileUuid: "11111111-1111-1111-1111-111111111111",
      vpnPayloadUuid: "22222222-2222-2222-2222-222222222222",
      caPayloadUuid: "33333333-3333-3333-3333-333333333333",
    };

    // Act
    const xml = buildIosMobileConfig(params);

    // Assert
    expect(xml).toContain("<string>None</string>");
    expect(xml).toContain("<key>ExtendedAuthEnabled</key>");
    expect(xml).toContain("<string>20260001</string>");
    expect(xml).toContain("<string>vpn.smpn29jkt.sch.id</string>");
    expect(xml).toContain("<string>com.apple.security.root</string>");
    expect(xml).toContain("<data>MIIBTESTCERTBASE64==</data>");
    expect(xml).not.toContain("AuthPassword");
  });

  it("menghasilkan skrip PowerShell .ps1 aman dan menyaring karakter injection", () => {
    // Arrange
    const maliciousHost = "vpn.smpn29jkt.sch.id'; Invoke-Expression calc; #";
    const maliciousUser = "20260001\r\nWrite-Host evil";

    // Act
    const script = buildWindowsPowerShellScript({
      username: maliciousUser,
      serverHost: maliciousHost,
      remoteId: "vpn.smpn29jkt.sch.id",
    });

    // Assert
    expect(script).toContain(
      "Add-VpnConnection -Name $vpnName -ServerAddress $serverAddress -TunnelType Ikev2 -AuthenticationMethod Eap -EncryptionLevel Required",
    );
    expect(script).not.toContain("Invoke-Expression");
    expect(script).not.toContain("Write-Host evil");
    expect(script).not.toContain("passwordHash");
    expect(sanitizePowerShellString("a';whoami\n")).toBe("awhoami");
    expect(escapeXml("<script>&\"'</script>")).toBe(
      "&lt;script&gt;&amp;&quot;&apos;&lt;/script&gt;",
    );
  });

  it("menolak file sertifikat yang berisi PRIVATE KEY atau path tidak aman", async () => {
    // Arrange
    const privateKeyPem =
      "-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----";
    const publicCertPem =
      "-----BEGIN CERTIFICATE-----\nPUBLIC\n-----END CERTIFICATE-----";

    // Act
    const rejectPrivate = validatePublicCertificatePem(privateKeyPem);
    const acceptPublic = validatePublicCertificatePem(publicCertPem);
    const rejectKeyExt = await readPublicCaCertificate(
      "pem",
      "/etc/ssl/private/server.key",
    );
    const rejectMissing = await readPublicCaCertificate("pem", "");

    // Assert
    expect(rejectPrivate).toBe(false);
    expect(acceptPublic).toBe(true);
    expect(rejectKeyExt.isErr).toBe(true);
    if (rejectKeyExt.isErr) {
      expect(rejectKeyExt.error.statusCode).toBe(422);
    }
    expect(rejectMissing.isErr).toBe(true);
    if (rejectMissing.isErr) {
      expect(rejectMissing.error.statusCode).toBe(404);
    }
  });
});
