import { describe, expect, it } from "vitest";
import { cleanRetailerDisplayName, formatTranscodeEngineBadge, shortenRetailerDisplayName } from "./compare-pure";

describe("dynamic-compare pure helpers", () => {
  it("labels Intel, AMD VCN, Rockchip RKMPP, and no-iGPU CPUs accurately without mislabeling QuickSync", () => {
    const intel = formatTranscodeEngineBadge(
      {
        has_igpu: true,
        vendor: "Intel",
        igpu_name: "Intel UHD Graphics (24 EU)",
        name: "Intel Processor N100",
        est_4k_streams: 3,
      },
      "zh",
    );
    expect(intel.engine).toBe("quicksync");
    expect(intel.label).toBe("~3× 4K QuickSync");

    const amdApu = formatTranscodeEngineBadge(
      {
        has_igpu: true,
        vendor: "AMD",
        igpu_name: "AMD Radeon 780M",
        name: "AMD Ryzen 7 PRO 8845HS",
        est_4k_streams: 4,
      },
      "zh",
    );
    expect(amdApu.engine).toBe("vcn");
    expect(amdApu.label).toBe("~4× 4K VCN");
    expect(amdApu.label).not.toContain("QuickSync");

    const rockchip = formatTranscodeEngineBadge(
      {
        has_igpu: true,
        vendor: "Rockchip",
        igpu_name: "Mali-G610 / RKMPP",
        name: "Rockchip RK3588",
        est_4k_streams: 2,
      },
      "zh",
    );
    expect(rockchip.engine).toBe("rkmpp");
    expect(rockchip.label).toBe("~2× 4K RKMPP");
    expect(rockchip.label).not.toContain("QuickSync");

    const noIgpuZh = formatTranscodeEngineBadge(
      {
        has_igpu: false,
        vendor: "AMD",
        igpu_name: null,
        name: "AMD Ryzen Embedded R1600",
        est_4k_streams: 0,
      },
      "zh",
    );
    expect(noIgpuZh.engine).toBe("none");
    expect(noIgpuZh.label).toBe("无硬解");

    const noIgpuEn = formatTranscodeEngineBadge(
      {
        has_igpu: false,
        vendor: "AMD",
        igpu_name: null,
        name: "AMD Ryzen Embedded V1500B",
        est_4k_streams: 0,
      },
      "en",
    );
    expect(noIgpuEn.engine).toBe("none");
    expect(noIgpuEn.label).toBe("No HW transcode");
  });

  it("strips affiliate network parentheticals from retailer display names", () => {
    expect(cleanRetailerDisplayName("UGREEN NAS Official Store (Awin / Impact)")).toBe("UGREEN NAS Official Store");
    expect(cleanRetailerDisplayName("Western Digital Official Store (CJ Affiliate)")).toBe(
      "Western Digital Official Store",
    );
    expect(cleanRetailerDisplayName("TerraMaster Direct Store (GoAffPro)")).toBe("TerraMaster Direct Store");
    expect(shortenRetailerDisplayName("UGREEN NAS Official Store (Awin / Impact)")).toBe("UGREEN Store");
    expect(shortenRetailerDisplayName("Western Digital Official Store (CJ Affiliate)")).toBe("Western Digital Store");
    expect(shortenRetailerDisplayName("Amazon.de")).toBe("Amazon.de");
  });
});
