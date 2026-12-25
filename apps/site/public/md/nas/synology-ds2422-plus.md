# Synology DiskStation DS2422+

- **Canonical URL**: https://naswiki.com/nas/synology-ds2422-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2021)
- **Form Factor / Bays**: desktop — 12x 3.5"/2.5" SATA (max 24 bays via `pcie_external`)
- **Operating System**: DSM 7.2 / 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `hcl_required_pool`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: DSM 7.2+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_HDD_db)
- **Policy Notes**: Enforces Synology HCL drives for SATA pools by default; no onboard M.2 slots (requires E10M20-T1/M2D20 PCIe card).

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 4x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `pcie_gen3_x8_half` — PCIe Gen3 x8 slot (x4 electrical) supporting E10M20-T1 combo card or 10GbE/25GbE NIC.
- **Power (Sleep / Idle / Load)**: 24.48W / 62W / 85.73W (confidence: `official`)
- **Noise (Idle / Load)**: 23.3 dBA / 29 dBA

## Engineering Notes
12-bay desktop tower with no onboard M.2 slots; first major Plus tower to enforce SATA HCL validation.

## Sources
- https://www.synology.cn/zh-cn/products/DS2422+
