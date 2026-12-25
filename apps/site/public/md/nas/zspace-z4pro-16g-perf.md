# ZSpace (极空间) Z4Pro 性能版 16G

- **Canonical URL**: https://naswiki.com/nas/zspace-z4pro-16g-perf/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-N305 (8C/8T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (32 EU))
- **Estimated 4K HDR Hardware Streams**: 5 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe pools under consumer ZOS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Single DDR5 SO-DIMM slot; upgradable up to 32GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 11W / 24.5W / 45W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 23.5 dBA / 28.5 dBA

## Engineering Notes
8-core i3-N305 performance edition with 32 EU QuickSync, Docker, and VM support in ZOS.

## Sources
- https://www.zspace.cn/z4pro
