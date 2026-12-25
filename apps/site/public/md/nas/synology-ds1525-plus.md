# Synology DiskStation DS1525+

- **Canonical URL**: https://naswiki.com/nas/synology-ds1525-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA (max 15 bays via `usbc_proprietary_dx525`)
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
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB (2x32GB ECC) widely verified in community.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `proprietary_mini_10g` — Proprietary Mini upgrade slot for Synology E10G22-T1-Mini 10GbE module (not a standard PCIe slot).
- **Power (Sleep / Idle / Load)**: 13.63W / 32W / 44.56W (confidence: `official`)
- **Noise (Idle / Load)**: 22.6 dBA / 25 dBA

## Verified Compatibility Notes
- **Synology E10G22-T1-Mini 10GbE Module** (`nic`): official=`hcl_verified`, community=`verified_working` (DSM 7.2.2+) — Only official 10GbE upgrade path for DS1525+ due to proprietary Mini slot (unlike DS1825+ standard PCIe).
- **Seagate IronWolf 8TB CMR (ST8000VN004)** (`hdd`): official=`supported`, community=`verified_working` (DSM 7.3+) — Third-party 3.5-inch SATA HDDs work on DSM 7.3+ desktop Plus units; DSM may display a non-HCL advisory badge.
- **2x Timetec 32GB DDR4-2666 ECC SO-DIMM (64GB total)** (`ram`): official=`unlisted`, community=`works_with_warning` (DSM 7.3+) — 64GB ECC confirmed working; far cheaper than OEM Synology RAM.

## Engineering Notes
Upgrades DS1522+ to quad-core V1500B and dual 2.5GbE; retains proprietary Mini 10GbE slot instead of standard PCIe.

## Sources
- https://www.synology.cn/zh-cn/products/DS1525+
- https://www.synology.com/en-global/releaseNote/DSM
