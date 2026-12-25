# TerraMaster T9-450

- **Canonical URL**: https://naswiki.com/nas/terramaster-t9-450/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 9x 3.5"/2.5" SATA (max 9 bays via `usb_generic`)
- **Operating System**: TOS 5 / TOS 6 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Atom C3558 (4C/4T, x86_64 (Denverton))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots (ships with 8GB, max 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Dual 10GbE SFP+ and dual 2.5GbE built in; no PCIe slot.
- **Power (Sleep / Idle / Load)**: 30W / 52W / 73W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
9-bay SMB tower with Atom C3558R (mapped to C3558 profile), dual 10GbE SFP+, and dual 2.5GbE; zero iGPU transcoding.

## Sources
- https://www.terra-master.com/global/products/smallmedium-businesses-nas/t9-450.html
