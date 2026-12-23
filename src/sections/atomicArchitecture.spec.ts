import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SECTIONS_ROOT = path.resolve(process.cwd(), "src/sections");

function collectTsxFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      files.push(...collectTsxFiles(full));
    } else if (entry.endsWith(".tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("Atomic Design architecture contract (src/sections)", () => {
  const allModules = readdirSync(SECTIONS_ROOT).filter((name) =>
    statSync(path.join(SECTIONS_ROOT, name)).isDirectory(),
  );

  it("positive: setiap modul di src/sections memiliki folder organisms dan molecules", () => {
    // Arrange & Act
    const missingLayers = allModules.filter((mod) => {
      const modEntries = readdirSync(path.join(SECTIONS_ROOT, mod));
      return (
        !modEntries.includes("organisms") || !modEntries.includes("molecules")
      );
    });

    // Assert
    expect(missingLayers).toEqual([]);
  });

  it("negative: tidak ada file pages/*.tsx yang memanggil use*Api, <Modal, atau fetch()", () => {
    // Arrange
    const violations: string[] = [];

    // Act
    for (const mod of allModules) {
      const pagesDir = path.join(SECTIONS_ROOT, mod, "pages");
      for (const file of collectTsxFiles(pagesDir)) {
        const content = readFileSync(file, "utf8");
        if (
          /\buse[A-Z][a-zA-Z]*Api\b/.test(content) ||
          content.includes("<Modal") ||
          /\bfetch\s*\(/.test(content)
        ) {
          violations.push(path.relative(SECTIONS_ROOT, file));
        }
      }
    }

    // Assert
    expect(violations).toEqual([]);
  });

  it("negative: tidak ada file organisms/*.tsx yang memuat <Modal langsung atau fetch()", () => {
    // Arrange
    const violations: string[] = [];

    // Act
    for (const mod of allModules) {
      const orgDir = path.join(SECTIONS_ROOT, mod, "organisms");
      for (const file of collectTsxFiles(orgDir)) {
        const content = readFileSync(file, "utf8");
        if (content.includes("<Modal") || /\bfetch\s*\(/.test(content)) {
          violations.push(path.relative(SECTIONS_ROOT, file));
        }
      }
    }

    // Assert
    expect(violations).toEqual([]);
  });

  it("negative: tidak ada pemanggilan fetch() langsung di seluruh src/sections", () => {
    // Arrange
    const allFiles = collectTsxFiles(SECTIONS_ROOT);

    // Act
    const violatingFiles = allFiles
      .filter((file) => /\bfetch\s*\(/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(SECTIONS_ROOT, file));

    // Assert
    expect(violatingFiles).toEqual([]);
  });
});
