# Minisforum N5 NAS

- **Canonical URL**: https://naswiki.com/nas/minisforum-n5/
- **Brand**: Minisforum (`minisforum`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA (max 5 bays via `none`)
- **Operating System**: MinisCloud OS / Open (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen 7 255 (8C/16T, x86_64 (Zen 4 Hawk Point))
- **Integrated GPU**: Yes (AMD Radeon 780M (12 CU RDNA 3))
- **Estimated 4K HDR Hardware Streams**: 6 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=true
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open DIY-friendly 5-bay hybrid NAS; supports TrueNAS, Unraid, Proxmox, and Windows.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 96 GB
- **Community Verified Max RAM**: 96 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2 DDR5-5600 SO-DIMM slots (Non-ECC on standard N5); supports up to 96GB (2x48GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `os_and_pool`, clearance 5mm
- Slot 2: PCIe Gen4 x2 (max ~3500 MB/s), usage: `open_pool`, clearance 5mm
- Slot 3: PCIe Gen4 x1 (max ~1750 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — Physical PCIe x16 slot (Gen4 x4 electrical) plus OCuLink port.
- **Power (Sleep / Idle / Load)**: 16W / 36W / 110W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 26 dBA / 36 dBA

## Engineering Notes
5-bay Zen 4 Ryzen 7 255 NAS with 10GbE + 5GbE, 3x M.2/U.2 slots, OCuLink, and slide-out tray.

## Sources
- https://www.minisforum.com/pages/n5-ai-nas
