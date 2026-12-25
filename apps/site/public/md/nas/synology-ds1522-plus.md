# Synology DiskStation DS1522+

- **Canonical URL**: https://naswiki.com/nas/synology-ds1522-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA (max 15 bays via `esata_dx517`)
- **Operating System**: DSM 7.2 / 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded R1600 (2C/4T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.2+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: Open SATA bays; NVMe pools require Synology HCL drives unless unlocked via script.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB (2x32GB ECC) community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 4x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `proprietary_mini_10g` — Supports Synology E10G22-T1-Mini 10GbE module.
- **Power (Sleep / Idle / Load)**: 16.56W / 34W / 52.06W (confidence: `official`)
- **Noise (Idle / Load)**: 22.9 dBA / 25.5 dBA

## Engineering Notes
5-bay ECC NAS with 4x 1GbE + optional Mini 10GbE; succeeded by quad-core DS1525+.

## Sources
- https://www.synology.cn/zh-cn/products/DS1522+
