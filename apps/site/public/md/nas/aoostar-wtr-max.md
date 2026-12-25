# Aoostar WTR Max 11-Bay Hybrid NAS (Ryzen 7 PRO 8845HS)

- **Canonical URL**: https://naswiki.com/nas/aoostar-wtr-max/
- **Brand**: Aoostar (`aoostar`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `pcie_external`)
- **Operating System**: Barebone (TrueNAS / Unraid / Proxmox) (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen 7 PRO 8845HS (8C/16T, x86_64 (Zen 4 Hawk Point))
- **Integrated GPU**: Yes (AMD Radeon 780M (RDNA 3))
- **Estimated 4K HDR Hardware Streams**: 6 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=true
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open hardware with ECC DDR5 support tailored for TrueNAS SCALE and ZFS power users.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 128 GB
- **Community Verified Max RAM**: 128 GB
- **ECC Support**: Yes (confidence: `teardown_verified`)
- **RAM Notes**: 2x DDR5-5600 SO-DIMM slots supporting both Non-ECC and ECC modules up to 128GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x2 (max ~3500 MB/s), usage: `os_and_pool`, clearance 4mm
- Slot 2: PCIe Gen4 x2 (max ~3500 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen4 x2 (max ~3500 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen4 x1 (max ~1800 MB/s), usage: `open_pool`, clearance 4mm
- Slot 5: PCIe Gen4 x1 (max ~1800 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Dedicated OCuLink (PCIe 4.0 x4) port plus 2x 10GbE SFP+ (Intel 82599) and 2x 2.5GbE (Intel i226-V).
- **Power (Sleep / Idle / Load)**: 16W / 28W / 95W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
6x 3.5" SATA + 5x M.2 NVMe hybrid NAS with asymmetric M.2 wiring: 3x PCIe 4.0 x2 + 2x PCIe 4.0 x1 (OCuLink keeps dedicated PCIe 4.0 x4).

## Sources
- https://aoostar.com/products/aoostar-wtr-max-11-bay-nas-amd-r7-pro-8845hs
- https://www.starryhope.com/
