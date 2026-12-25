# ASUSTOR Nimbustor 2 Gen2 AS5402T

- **Canonical URL**: https://naswiki.com/nas/asustor-nimbustor-2-gen2-as5402t/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 14 bays via `usb_generic`)
- **Operating System**: ADM 4.3 / 5.0 (Third-party OS bootable: Yes)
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
- **Policy Notes**: Fully open SATA and 4x M.2 NVMe pools; TrueNAS/Unraid bootable.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4-2933 SO-DIMM slots; 16GB official max, 32GB (2x16GB) widely verified in community.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe card slot.
- **Power (Sleep / Idle / Load)**: 11.2W / 19W / 28.5W (confidence: `official`)
- **Noise (Idle / Load)**: 18.6 dBA / 23 dBA

## Engineering Notes
Rare 2-bay NAS packing 4x M.2 NVMe PCIe 3.0 x1 slots and dual 2.5GbE.

## Sources
- https://www.asustor.com/en/product?p_id=82
