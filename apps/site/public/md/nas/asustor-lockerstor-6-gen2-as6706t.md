# ASUSTOR Lockerstor 6 Gen2 AS6706T

- **Canonical URL**: https://naswiki.com/nas/asustor-lockerstor-6-gen2-as6706t/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 18 bays via `usb_generic`)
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
- **Policy Notes**: Fully open SATA and 4x M.2 NVMe pools.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4-2933 SO-DIMM slots; 16GB official max, 32GB community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — Internal PCIe Gen3 x4 riser slot shared with M.2 module (swappable for AS-T10G3 10GbE card).
- **Power (Sleep / Idle / Load)**: 17.5W / 32W / 47.4W (confidence: `official`)
- **Noise (Idle / Load)**: 21.6 dBA / 26 dBA

## Engineering Notes
6-bay metal NAS with 4x M.2 PCIe 3.0 x1 slots and QuickSync N5105.

## Sources
- https://www.asustor.com/en/product?p_id=78
