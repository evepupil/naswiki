# Aoostar WTR Pro 4-Bay NAS (Intel N150)

- **Canonical URL**: https://naswiki.com/nas/aoostar-wtr-pro-n150/
- **Brand**: Aoostar (`aoostar`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: Barebone (TrueNAS / Unraid / Windows / Proxmox) (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N150 (4C/4T, x86_64 (Twin Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU, 1.0 GHz))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open BIOS hardware supporting TrueNAS SCALE, Unraid, and Proxmox out of the box.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Single DDR4-3200 SO-DIMM slot (max 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `os_and_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Dual Intel i226-V 2.5GbE built in; no PCIe slot.
- **Power (Sleep / Idle / Load)**: 7W / 15.2W / 36.5W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Twin Lake N150 refresh of the 4-bay WTR Pro with slightly higher CPU/iGPU clocks and 1x M.2 2280 NVMe slot.

## Sources
- https://aoostar.com/pages/drives-systems
- https://www.techpowerup.com/
