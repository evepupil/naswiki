# ZSpace (极空间) Z4Pro 标准版 8G

- **Canonical URL**: https://naswiki.com/nas/zspace-z4pro-8g/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N97 (4C/4T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU, 1.2 GHz))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe pools; ZOS software ecosystem focused on ease of use (official OS lock).

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: Single DDR5 SO-DIMM slot; official max 16GB, community verified 32GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 9.5W / 22W / 39W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 23 dBA / 27.5 dBA

## Engineering Notes
Mainstream 4-bay Intel N97 consumer NAS with DDR5, dual 2.5GbE, and dual M.2 slots.

## Sources
- https://www.zspace.cn/z4pro
