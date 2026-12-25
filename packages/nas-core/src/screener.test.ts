import { describe, expect, it } from "vitest";
import { getCpu, getNas, TEST_CPUS, TEST_M2_SLOTS, TEST_NAS_MODELS } from "./__fixtures__/seed-fixtures.js";
import { evaluateDriveLock, evaluateM2Slots, gradeTranscode, runNasScreener } from "./index.js";

describe("transcode-grader", () => {
  it("marks AMD V1500B and R1600 as danger for >=1 4K hardware stream and safe for Direct Play (0 streams)", () => {
    const v1500b = getCpu("amd-ryzen-v1500b");
    const r1600 = getCpu("amd-ryzen-r1600");

    const v1500bFail = gradeTranscode(v1500b, { required4kStreams: 1, requiresImmichAi: true });
    expect(v1500bFail.status).toBe("danger");
    expect(v1500bFail.hasIgpu).toBe(false);
    expect(v1500bFail.immichAccel).toBe("cpu_only");
    expect(v1500bFail.immichAccelStatus).toBe("caution");
    expect(v1500bFail.plexPassNote.toLowerCase()).toContain("plex pass");
    expect(v1500bFail.jellyfinNote.toLowerCase()).toContain("free");

    const r1600Fail = gradeTranscode(r1600, { required4kStreams: 2 });
    expect(r1600Fail.status).toBe("danger");

    const directPlay = gradeTranscode(v1500b, { required4kStreams: 0 });
    expect(directPlay.status).toBe("safe");
  });

  it("grades Intel N100, Pentium Gold 8505, and Core i5-1235U across stream thresholds, AV1, and subtitle burn-in", () => {
    const n100 = getCpu("intel-n100");
    const g8505 = getCpu("intel-pentium-gold-8505");
    const i5 = getCpu("intel-core-i5-1235u");
    const j4125 = getCpu("intel-celeron-j4125");

    const n100Ok = gradeTranscode(n100, { required4kStreams: 4, requiresAv1Decode: true, requiresImmichAi: true });
    expect(n100Ok.status).toBe("safe");
    expect(n100Ok.immichAccelStatus).toBe("safe");
    expect(n100Ok.immichNote).toContain("OpenVINO");

    const n100BurnIn = gradeTranscode(n100, { required4kStreams: 2, requiresSubtitleBurnIn: true });
    expect(n100BurnIn.status).toBe("caution");
    expect(n100BurnIn.warnings.some((w) => w.includes("subtitle"))).toBe(true);

    const n100Over = gradeTranscode(n100, { required4kStreams: 6 });
    expect(n100Over.status).toBe("danger");

    const g8505Six = gradeTranscode(g8505, { required4kStreams: 6, requiresAv1Decode: true });
    expect(g8505Six.status).toBe("safe");

    const i5Ten = gradeTranscode(i5, { required4kStreams: 10, requiresAv1Decode: true });
    expect(i5Ten.status).toBe("safe");

    // J4125 lacks AV1 decode -> caution when AV1 is required
    const j4125Av1 = gradeTranscode(j4125, { required4kStreams: 1, requiresAv1Decode: true });
    expect(j4125Av1.status).toBe("caution");
    expect(j4125Av1.av1DecodeSupported).toBe(false);
  });
});

describe("drive-lock-eval", () => {
  it("evaluates DS925+ under DSM 7.3+ with separated SATA safe (version badge) and M.2 caution/danger", () => {
    const ds925 = getNas("synology-ds925-plus");

    // User requires open SATA only -> SATA safe (DSM 7.3+), M.2 caution with 007revad script URL
    const openSataResult = evaluateDriveLock(ds925, TEST_M2_SLOTS, {
      freedomPolicy: "require_open_sata",
      allowCommunityScript: false,
    });
    expect(openSataResult.sata.status).toBe("safe");
    expect(openSataResult.sata.versionBadge).toBe("DSM 7.3+");
    expect(openSataResult.m2.status).toBe("caution");
    expect(openSataResult.m2.scriptUrl).toContain("007revad");
    expect(openSataResult.overallStatus).toBe("caution");

    // User rejects M.2 lock and refuses scripts -> SATA still safe, M.2 danger
    const strictM2Result = evaluateDriveLock(ds925, TEST_M2_SLOTS, {
      freedomPolicy: "require_open_m2_no_script",
      allowCommunityScript: false,
    });
    expect(strictM2Result.sata.status).toBe("safe");
    expect(strictM2Result.m2.status).toBe("danger");
    expect(strictM2Result.overallStatus).toBe("danger");

    // Strict no-script policy MUST stay danger even when allowCommunityScript is true (P1-11 fix)
    const scriptAttemptOnStrictPolicy = evaluateDriveLock(ds925, TEST_M2_SLOTS, {
      freedomPolicy: "require_open_m2_no_script",
      allowCommunityScript: true,
    });
    expect(scriptAttemptOnStrictPolicy.m2.status).toBe("danger");
    expect(scriptAttemptOnStrictPolicy.overallStatus).toBe("danger");
  });

  it("detects asymmetric M.2 PCIe lanes on UGREEN DXP4800 Plus and PCIe 3.0 x1 cap on F4-424 Pro", () => {
    const dxp4800M2 = evaluateM2Slots("ugreen-dxp4800-plus", TEST_M2_SLOTS);
    expect(dxp4800M2.slotCount).toBe(2);
    expect(dxp4800M2.isAsymmetric).toBe(true);
    expect(dxp4800M2.hasPcie3x1Bottleneck).toBe(false);
    expect(dxp4800M2.minEffectiveMbps).toBe(1700);
    expect(dxp4800M2.maxEffectiveMbps).toBe(7000);
    expect(dxp4800M2.status).toBe("caution");
    expect(dxp4800M2.warnings[0]).toContain("Asymmetric");

    const f424M2 = evaluateM2Slots("terramaster-f4-424-pro", TEST_M2_SLOTS);
    expect(f424M2.isAsymmetric).toBe(false);
    expect(f424M2.hasPcie3x1Bottleneck).toBe(true);
    expect(f424M2.status).toBe("caution");
    expect(f424M2.warnings[0]).toContain("PCIe 3.0 x1");
  });
});

describe("screener-engine", () => {
  const catalog = {
    nasModels: TEST_NAS_MODELS,
    cpuProfiles: TEST_CPUS,
    nasM2Slots: TEST_M2_SLOTS,
  };

  it("recommends open QuickSync NAS units and explains why DS925+ was excluded (no iGPU + M.2 lock)", () => {
    const result = runNasScreener(
      {
        required4kStreams: 2,
        requiresImmichAi: true,
        driveFreedom: "require_open_m2_no_script",
        allowDriveLockScript: false,
        minNetwork: "2.5g",
        noisePreset: "living_room",
        minBays: 4,
        maxBays: 6,
      },
      catalog,
    );

    expect(result.top3.length).toBeGreaterThan(0);
    expect(result.recommended.some((m) => m.nas.id === "ugreen-dxp4800-plus")).toBe(true);
    expect(result.recommended.some((m) => m.nas.id === "terramaster-f4-424-pro")).toBe(true);
    expect(result.recommended.some((m) => m.nas.id === "qnap-ts-464")).toBe(true);

    const ds925Exclusion = result.excludedModels.find((e) => e.nas.id === "synology-ds925-plus");
    expect(ds925Exclusion).toBeDefined();
    expect(ds925Exclusion?.redFlags.map((f) => f.dimension)).toEqual(
      expect.arrayContaining(["transcode", "drive_lock"]),
    );
  });

  it("flags TerraMaster F4-424 Pro single-slot 32GB cap when 64GB RAM is requested", () => {
    const result = runNasScreener(
      {
        required4kStreams: 1,
        heavyDockerOrVm: true,
        minRamGb: 64,
        driveFreedom: "require_open_sata",
        minNetwork: "2.5g",
        noisePreset: "unlimited",
      },
      catalog,
    );

    const f424Excluded = result.excludedModels.find((e) => e.nas.id === "terramaster-f4-424-pro");
    expect(f424Excluded).toBeDefined();
    expect(f424Excluded?.redFlags.some((f) => f.dimension === "memory")).toBe(true);
    expect(f424Excluded?.redFlags.find((f) => f.dimension === "memory")?.detail).toContain("1 SO-DIMM slot");

    // DXP4800 Plus has 2 DDR5 slots up to 64GB and passes
    expect(result.recommended.some((m) => m.nas.id === "ugreen-dxp4800-plus")).toBe(true);
  });

  it("enforces bedroom <=21 dBA quietness threshold", () => {
    const result = runNasScreener(
      {
        required4kStreams: 0,
        driveFreedom: "require_open_sata",
        minNetwork: "2.5g",
        noisePreset: "bedroom",
      },
      catalog,
    );

    const f424 = result.recommended.find((m) => m.nas.id === "terramaster-f4-424-pro");
    expect(f424?.cells.noise.status).toBe("safe"); // 21.0 dBA <= 21

    const dxp4800Excluded = result.excludedModels.find((e) => e.nas.id === "ugreen-dxp4800-plus");
    expect(dxp4800Excluded?.redFlags.some((f) => f.dimension === "noise")).toBe(true); // 23.5 dBA > 21 + 2
  });

  it("checks ECC memory, unofficial RAM toggle, and 10G native vs PCIe expansion slot rules", () => {
    // Require ECC + 64GB without allowing unofficial RAM -> DS923+ & DS925+ cap at 32GB official
    const eccStrict = runNasScreener(
      {
        required4kStreams: 0,
        minRamGb: 64,
        requireEccRam: true,
        allowUnofficialRam: false,
        driveFreedom: "allow_vendor_lock",
        minNetwork: "1g",
      },
      catalog,
    );
    expect(eccStrict.recommended).toHaveLength(0);
    const ds925Strict = eccStrict.excludedModels.find((e) => e.nas.id === "synology-ds925-plus");
    expect(ds925Strict?.redFlags.some((f) => f.dimension === "memory")).toBe(true);

    // Require 10G or PCIe expansion: DXP4800 Plus (native 10G -> safe), DS923+ & TS-464 (PCIe -> caution), DS925+ (none -> danger)
    const tenGResult = runNasScreener(
      {
        required4kStreams: 0,
        driveFreedom: "require_open_sata",
        minNetwork: "10g_or_pcie",
      },
      catalog,
    );
    expect(tenGResult.recommended.find((m) => m.nas.id === "ugreen-dxp4800-plus")?.cells.network.status).toBe("safe");
    expect(tenGResult.recommended.find((m) => m.nas.id === "qnap-ts-464")?.cells.network.status).toBe("caution");
    expect(tenGResult.recommended.find((m) => m.nas.id === "synology-ds923-plus")?.cells.network.status).toBe(
      "caution",
    );
    const ds925No10g = tenGResult.excludedModels.find((e) => e.nas.id === "synology-ds925-plus");
    expect(ds925No10g?.redFlags.some((f) => f.dimension === "network")).toBe(true);
  });
});
