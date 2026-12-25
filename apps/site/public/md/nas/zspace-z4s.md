# ZSpace (极空间) Z4S

- **Canonical URL**: https://naswiki.com/nas/zspace-z4s/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: discontinued (2022)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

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
- **Policy Notes**: Open SATA and M.2 NVMe pools under consumer ZOS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 20 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 4GB soldered (on standard revision) plus 1 DDR4 SO-DIMM slot; succeeded by Z4Pro.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 9.8W / 22.5W / 39.5W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 23 dBA / 27.5 dBA

## Engineering Notes
Classic discontinued 4-bay Celeron N5105/N6005 ZSpace flagship replaced by Z4Pro.

## Sources
- https://www.zspace.cn/z4s
