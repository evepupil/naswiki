# Synology DiskStation DS1823xs+

- **Canonical URL**: https://naswiki.com/nas/synology-ds1823xs-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 18 bays via `esata_dx517`)
- **Operating System**: DSM 7.2 / 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1780B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `hcl_required_pool`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.2+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_HDD_db)
- **Policy Notes**: xs+ line enforces HCL-verified SATA and M.2 drives even after DSM 7.3 Plus-series reversal.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB (2x32GB ECC) community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3100 MB/s), usage: `hcl_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x4 (max ~3100 MB/s), usage: `hcl_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 3x 1GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen3_x8_half` — PCIe Gen3 x8 slot (x4 electrical) supporting 25GbE NICs (E25G30-F2).
- **Power (Sleep / Idle / Load)**: 27.5W / 55W / 75.8W (confidence: `official`)
- **Noise (Idle / Load)**: 23.6 dBA / 28.5 dBA

## Engineering Notes
Enterprise desktop 8-bay with built-in 10GbE and OOB management; remains HCL-locked under DSM 7.3.

## Sources
- https://www.synology.cn/zh-cn/products/DS1823xs+
