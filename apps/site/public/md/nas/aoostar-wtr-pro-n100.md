# Aoostar WTR Pro 4-Bay NAS (Intel N100)

- **Canonical URL**: https://naswiki.com/nas/aoostar-wtr-pro-n100/
- **Brand**: Aoostar (`aoostar`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: Barebone (TrueNAS / Unraid / Windows / Proxmox) (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N100 (4C/4T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open DIY NAS hardware; community favorite for low-wattage Unraid and TrueNAS SCALE builds.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Single DDR4-3200 SO-DIMM slot (sold barebone or with 16GB/32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `os_and_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Dual Intel i226-V 2.5GbE built in; no PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 7W / 15W / 36W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Unlike the Ryzen 5825U WTR Pro (2x M.2), the Intel N100 variant has only 1x M.2 2280 NVMe slot (plus a Wi-Fi M.2 2230 slot).

## Sources
- https://aoostar.com/products/aoostar-wtr-pro-4-bay-intel-n100-nas-mini-pc
- https://manuals.plus/
