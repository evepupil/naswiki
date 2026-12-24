import type { ConfidenceTier, CpuProfile, HdrToneMappingTier, ImmichAccelMode } from "@homenas/catalog";
import type { TrafficLightStatus } from "../common.js";

export type MediaServerChoice = "plex" | "jellyfin" | "both" | "none";

export interface TranscodeRequirement {
  readonly required4kStreams: number;
  readonly requiresSubtitleBurnIn?: boolean;
  readonly requiresAv1Decode?: boolean;
  readonly requiresHdrToneMapping?: boolean;
  readonly mediaServer?: MediaServerChoice;
  readonly requiresImmichAi?: boolean;
}

export interface TranscodeGradeResult {
  readonly status: TrafficLightStatus;
  readonly cpuId: string;
  readonly cpuName: string;
  readonly hasIgpu: boolean;
  readonly igpuName: string | null;
  readonly est4kStreams: number;
  readonly required4kStreams: number;
  readonly hdrToneMappingTier: HdrToneMappingTier;
  readonly hevc10BitSupported: boolean;
  readonly av1DecodeSupported: boolean;
  readonly av1EncodeSupported: boolean;
  readonly reasons: readonly string[];
  readonly warnings: readonly string[];
  readonly plexPassNote: string;
  readonly jellyfinNote: string;
  readonly immichAccel: ImmichAccelMode;
  readonly immichAccelStatus: TrafficLightStatus;
  readonly immichNote: string;
  readonly confidence: ConfidenceTier;
  readonly sourceUrl: string;
  readonly verifiedDate: string;
}

function buildImmichSummary(
  cpu: CpuProfile,
  requiresImmichAi: boolean,
): { readonly status: TrafficLightStatus; readonly note: string } {
  switch (cpu.immich_accel) {
    case "openvino_igpu":
      return {
        status: "safe",
        note: `Immich facial recognition and CLIP search support Intel OpenVINO iGPU acceleration (${cpu.igpu_name ?? "integrated GPU"}).`,
      };
    case "cuda":
      return {
        status: "safe",
        note: "Immich machine learning supports NVIDIA CUDA hardware acceleration.",
      };
    case "cpu_only":
      return {
        status: requiresImmichAi ? "caution" : "safe",
        note: requiresImmichAi
          ? "Immich runs on CPU-only inference without OpenVINO iGPU or CUDA acceleration; large photo library indexing will take noticeably longer."
          : "Immich inference runs on CPU only (no OpenVINO iGPU or CUDA acceleration).",
      };
  }
}

function buildMediaServerNotes(
  cpu: CpuProfile,
  mediaServer: MediaServerChoice,
): {
  readonly plexPassNote: string;
  readonly jellyfinNote: string;
} {
  const plexBase = cpu.has_igpu
    ? "Plex requires a paid Plex Pass subscription to unlock hardware-accelerated 4K HDR transcoding."
    : "Plex hardware transcoding is unavailable on this CPU (no iGPU) even with a paid Plex Pass; Direct Play works without transcoding.";

  const jellyfinBase = cpu.has_igpu
    ? "Jellyfin enables hardware-accelerated 4K HDR transcoding free of charge via QuickSync/VA-API."
    : "Jellyfin is free, yet this CPU lacks an iGPU so real-time 4K HDR transcoding falls back to software CPU rendering and stalls.";

  if (mediaServer === "none") {
    return {
      plexPassNote: `${plexBase} (No media transcoding server selected.)`,
      jellyfinNote: `${jellyfinBase} (No media transcoding server selected.)`,
    };
  }
  return {
    plexPassNote: plexBase,
    jellyfinNote: jellyfinBase,
  };
}

/**
 * Evaluates a CPU's 4K HDR hardware transcoding, AV1 decode, subtitle burn-in,
 * and Immich ML acceleration readiness against user workload requirements.
 */
export function gradeTranscode(
  cpu: CpuProfile,
  requirement: TranscodeRequirement = { required4kStreams: 1 },
): TranscodeGradeResult {
  const requiredStreams = Math.max(0, Math.floor(requirement.required4kStreams));
  const requiresSubtitleBurnIn = requirement.requiresSubtitleBurnIn ?? false;
  const requiresAv1Decode = requirement.requiresAv1Decode ?? false;
  const requiresHdrToneMapping = requirement.requiresHdrToneMapping ?? requiredStreams > 0;
  const mediaServer = requirement.mediaServer ?? "both";
  const requiresImmichAi = requirement.requiresImmichAi ?? false;

  const reasons: string[] = [];
  const warnings: string[] = [];
  let status: TrafficLightStatus = "safe";

  if (requiredStreams === 0) {
    reasons.push("Direct Play workload selected (0 real-time 4K hardware transcode streams required).");
    if (requiresAv1Decode && !cpu.codec_av1_decode) {
      status = "caution";
      warnings.push(`${cpu.name} lacks hardware AV1 decode; playback relies on client-side AV1 support.`);
    }
  } else if (!cpu.has_igpu) {
    status = "danger";
    reasons.push(
      `${cpu.name} has no integrated GPU (has_igpu=false) and cannot sustain real-time 4K HDR hardware transcoding (${String(requiredStreams)} stream(s) requested).`,
    );
  } else if (cpu.est_4k_streams < requiredStreams) {
    status = "danger";
    reasons.push(
      `${cpu.name} (${cpu.igpu_name ?? "iGPU"}) is estimated for up to ${String(cpu.est_4k_streams)} concurrent 4K hardware stream(s), below the ${String(requiredStreams)} requested.`,
    );
  } else {
    reasons.push(
      `${cpu.name} (${cpu.igpu_name ?? "iGPU"}) supports up to ~${String(cpu.est_4k_streams)} concurrent 4K hardware stream(s), meeting the ${String(requiredStreams)}-stream target.`,
    );

    if (requiresSubtitleBurnIn) {
      status = "caution";
      warnings.push(
        "PGS/ASS image subtitle burn-in adds single-thread CPU and OpenCL overhead, reducing concurrent 4K transcode headroom.",
      );
    }

    if (requiresAv1Decode && !cpu.codec_av1_decode) {
      status = "caution";
      warnings.push(
        `${cpu.name} lacks hardware AV1 decode; AV1 source files fall back to software CPU decoding and may drop frames.`,
      );
    }

    if (requiresHdrToneMapping) {
      if (cpu.hdr_tone_mapping_tier === "none" || cpu.hdr_tone_mapping_tier === "software_only") {
        status = "caution";
        warnings.push(
          `${cpu.name} lacks hardware HDR tone mapping (${cpu.hdr_tone_mapping_tier}); 4K HDR-to-SDR tone mapping strains the CPU.`,
        );
      } else if (cpu.hdr_tone_mapping_tier === "quicksync_basic" && requiredStreams >= 2) {
        status = "caution";
        warnings.push(
          `${cpu.name} uses basic QuickSync HDR tone mapping (${cpu.hdr_tone_mapping_tier}); 2+ simultaneous 4K HDR streams run near capacity.`,
        );
      }
    }
  }

  const immich = buildImmichSummary(cpu, requiresImmichAi);
  if (requiresImmichAi && immich.status === "caution") {
    warnings.push(immich.note);
  }

  const mediaNotes = buildMediaServerNotes(cpu, mediaServer);

  return {
    status,
    cpuId: cpu.id,
    cpuName: cpu.name,
    hasIgpu: cpu.has_igpu,
    igpuName: cpu.igpu_name,
    est4kStreams: cpu.est_4k_streams,
    required4kStreams: requiredStreams,
    hdrToneMappingTier: cpu.hdr_tone_mapping_tier,
    hevc10BitSupported: cpu.codec_hevc_10bit,
    av1DecodeSupported: cpu.codec_av1_decode,
    av1EncodeSupported: cpu.codec_av1_encode,
    reasons,
    warnings,
    plexPassNote: mediaNotes.plexPassNote,
    jellyfinNote: mediaNotes.jellyfinNote,
    immichAccel: cpu.immich_accel,
    immichAccelStatus: immich.status,
    immichNote: immich.note,
    confidence: cpu.confidence,
    sourceUrl: cpu.source_url,
    verifiedDate: cpu.verified_date,
  };
}
