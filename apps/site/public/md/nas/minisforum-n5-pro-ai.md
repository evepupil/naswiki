# Minisforum N5 Pro AI / N5 MAX AI NAS

- **Canonical URL**: https://naswiki.com/nas/minisforum-n5-pro-ai/
- **Brand**: Minisforum (`minisforum`)
- **Status / Year**: upcoming (2025)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA (max 5 bays via `none`)
- **Operating System**: MinisCloud OS / Open (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen AI Max+ 395 (16C/32T, x86_64 (Zen 5 Strix Halo))
- **Integrated GPU**: Yes (AMD Radeon 8060S (40 CU RDNA 3.5))
- **Estimated 4K HDR Hardware Streams**: 12 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=true
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open AI workstation NAS with 5x SATA + 5x M.2 NVMe slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 128 GB (LPDDR5, soldered_only)
- **Physical Slots**: 0 slot(s) (128 GB soldered onboard)
- **Official Max RAM**: 128 GB
- **Community Verified Max RAM**: 128 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: Unified high-bandwidth LPDDR5x memory for local LLM inference (up to 128GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `os_and_pool`, clearance 5mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm
- Slot 3: PCIe Gen4 x2 (max ~3500 MB/s), usage: `open_pool`, clearance 5mm
- Slot 4: PCIe Gen4 x2 (max ~3500 MB/s), usage: `open_pool`, clearance 5mm
- Slot 5: PCIe Gen4 x1 (max ~1750 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Integrated dual 10GbE and dual USB4 v2.
- **Power (Sleep / Idle / Load)**: 22W / 48W / 185W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Flagship Strix Halo AI Max+ 395 tier (marketed regionally as N5 MAX AI NAS) with 5x SATA + 5x M.2 + dual 10GbE.

## Sources
- https://store.minisforum.com/products/minisforum-n5-pro-ai-nas
- https://www.servethehome.com/
