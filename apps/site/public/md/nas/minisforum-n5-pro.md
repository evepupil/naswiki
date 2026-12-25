# Minisforum N5 Pro NAS

- **Canonical URL**: https://naswiki.com/nas/minisforum-n5-pro/
- **Brand**: Minisforum (`minisforum`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA (max 5 bays via `none`)
- **Operating System**: MinisCloud OS / Open (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen AI 9 HX PRO 370 (12C/24T, x86_64 (Zen 5 / Zen 5c))
- **Integrated GPU**: Yes (AMD Radeon 890M (16 CU RDNA 3.5))
- **Estimated 4K HDR Hardware Streams**: 8 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=true
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open hardware with DDR5 ECC support for TrueNAS ZFS / Unraid / Proxmox.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 96 GB
- **Community Verified Max RAM**: 96 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 2 DDR5-5600 ECC SO-DIMM slots supporting up to 96GB ECC.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x2 (max ~3500 MB/s), usage: `os_and_pool`, clearance 5mm
- Slot 2: PCIe Gen4 x1 (max ~1750 MB/s), usage: `open_pool`, clearance 5mm
- Slot 3: PCIe Gen4 x1 (max ~1750 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — Physical PCIe x16 slot (Gen4 x4 electrical) plus OCuLink port.
- **Power (Sleep / Idle / Load)**: 18W / 39W / 125W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 27 dBA / 37.5 dBA

## Engineering Notes
ECC-capable 12-core Zen 5 PRO AI NAS with 50 TOPS NPU, 10GbE + 5GbE, and 3x M.2/U.2 NVMe slots.

## Sources
- https://store.minisforum.com/products/minisforum-n5-pro-ai-nas
