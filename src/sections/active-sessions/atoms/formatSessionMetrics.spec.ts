import { describe, expect, it } from "vitest";
import {
  formatBytesReadable,
  formatDurationCompact,
} from "@/sections/active-sessions/atoms/formatSessionMetrics";

describe("formatSessionMetrics", () => {
  it("positive: memformat durasi detik menjadi HH:MM:SS dengan leading zero", () => {
    // Arrange
    const seconds = 3665;

    // Act
    const formatted = formatDurationCompact(seconds);

    // Assert
    expect(formatted).toBe("01:01:05");
  });

  it("negative: menangani durasi negatif menjadi 00:00:00", () => {
    // Arrange
    const negative = -120;

    // Act
    const formatted = formatDurationCompact(negative);

    // Assert
    expect(formatted).toBe("00:00:00");
  });

  it("positive: memformat byte menjadi satuan terbaca (B, KB, MB, GB)", () => {
    // Arrange & Act & Assert
    expect(formatBytesReadable("512")).toBe("512 B");
    expect(formatBytesReadable("2048")).toBe("2.0 KB");
    expect(formatBytesReadable(String(5 * 1024 * 1024))).toBe("5.0 MB");
  });

  it("negative: mengembalikan '0 B' untuk nilai kosong, nol, atau non-numerik", () => {
    // Arrange
    const invalidInputs = ["", "0", "-50", "NaN", "bukan-angka"];

    // Act
    const outputs = invalidInputs.map((input) => formatBytesReadable(input));

    // Assert
    expect(outputs).toEqual(["0 B", "0 B", "0 B", "0 B", "0 B"]);
  });
});
