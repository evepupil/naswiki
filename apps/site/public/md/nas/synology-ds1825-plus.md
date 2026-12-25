# Synology DiskStation DS1825+

- **Canonical URL**: https://naswiki.com/nas/synology-ds1825-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 18 bays via `usbc_proprietary_dx525`)
- **Operating System**: DSM 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.3+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: DSM 7.3 (2025-10-08) reopened SATA bays; M.2 NVMe storage pools and caches remain HCL-locked.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB (2x32GB ECC) verified in community.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x8_half` — Standard half-height PCIe Gen3 x8 slot (x4 electrical) supporting 10GbE/25GbE NICs or Synology M2D/E10M20 cards.
- **Power (Sleep / Idle / Load)**: 18.34W / 42W / 60.1W (confidence: `official`)
- **Noise (Idle / Load)**: 23.8 dBA / 27 dBA

## Verified Compatibility Notes
- **Third-party M.2 NVMe SSD (non-Synology SNV3410/3510)** (`nvme`): official=`unsupported`, community=`works_with_script` (DSM 7.3+) — Still HCL-locked on DSM 7.3+; community script restores pool and cache support.
- **2x Timetec 32GB DDR4-2666 ECC SO-DIMM (64GB total)** (`ram`): official=`unlisted`, community=`works_with_warning` (DSM 7.3+) — Doubles official 32GB cap to 64GB ECC; DSM shows dismissible non-Synology RAM notification.

## Engineering Notes
8-bay flagship Plus unit with standard PCIe Gen3 x8 (x4 electrical) slot vs DS1525+'s proprietary Mini 10GbE slot.

## Sources
- https://www.synology.cn/zh-cn/products/DS1825+
- https://www.synology.com/en-global/releaseNote/DSM
