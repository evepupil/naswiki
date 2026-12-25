# Aoostar WTR Pro 4-Bay NAS (AMD Ryzen 7 5825U)

- **Canonical URL**: https://naswiki.com/nas/aoostar-wtr-pro-5825u/
- **Brand**: Aoostar (`aoostar`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: Barebone (TrueNAS / Unraid / Windows / Proxmox) (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen 7 5825U (8C/16T, x86_64 (Zen 3 Barcelo))
- **Integrated GPU**: Yes (AMD Radeon Graphics (8 CU Vega))
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `software_only`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open x86 hardware widely deployed with TrueNAS SCALE, Unraid, and Proxmox VE.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Dual-channel 2x DDR4-3200 SO-DIMM slots supporting up to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3500 MB/s), usage: `os_and_pool`, clearance 5mm
- Slot 2: PCIe Gen3 x4 (max ~3500 MB/s), usage: `os_and_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Dual Intel i226-V 2.5GbE built in; no PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 8.5W / 17.5W / 52W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Verified Compatibility Notes
- **2x Crucial 32GB DDR4-3200 SO-DIMM (CT32G4SFD832A, 64GB total)** (`ram`): official=`supported`, community=`verified_working` (TrueNAS 24.04+ / Unraid 6.12+) — Dual-channel 64GB DDR4 runs stably for ZFS ARC and Proxmox VMs.
- **4x 7200 RPM Enterprise HDDs (e.g. WD Red Pro 16TB)** (`hdd`): official=`supported`, community=`works_with_warning` (TrueNAS 24.04+ / Unraid 6.12+) — Simultaneous spin-up or heavy ZFS resilver + maxed Ryzen 5825U load approaches the 120W external brick ceiling; avoid raising TDP above 25W.

## Engineering Notes
8C/16T Zen 3 powerhouse with 2x M.2 2280 PCIe 3.0 x4 slots; note 120W PSU headroom when running 4x 7200 RPM enterprise HDDs under full rebuild + CPU load.

## Sources
- https://aoostar.com/products/aoostar-wtr-pro-amd-ryzen-7-5825u-4-bay-nas-mini-pc
- https://www.starryhope.com/
