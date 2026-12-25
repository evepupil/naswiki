# UGREEN DX4600 Pro

- **Canonical URL**: https://naswiki.com/nas/ugreen-dx4600-pro/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: discontinued (2023)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: UGOS / UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5105 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 3 (tier: `quicksync_hdr`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4-2933 SO-DIMM slots; 16GB official max, 32GB community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No internal PCIe slot.
- **Power (Sleep / Idle / Load)**: 9.5W / 22W / 38W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 23 dBA / 27 dBA

## Engineering Notes
First-generation China-market 4-bay Celeron N5105 predecessor to the NASync DXP4800 line.

## Sources
- https://www.ugnas.com/products-detail/id-29.html
