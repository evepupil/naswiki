# ASUSTOR Flashstor 6 FS6706T

- **Canonical URL**: https://naswiki.com/nas/asustor-flashstor-6-fs6706t/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `usb_generic`)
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
- **Policy Notes**: Fully open 6x M.2 NVMe slots; TrueNAS/Unraid bootable.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4-2933 SO-DIMM slots; 16GB official max, 32GB community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 5: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 6: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 6.5W / 11.5W / 22.8W (confidence: `official`)
- **Noise (Idle / Load)**: 18.7 dBA / 23 dBA

## Verified Compatibility Notes
- **2x Crucial 16GB DDR4-3200 SO-DIMM (32GB total)** (`ram`): official=`unlisted`, community=`verified_working` (ADM 4.3+) — Doubles official 16GB cap to 32GB (downclocks to DDR4-2933) on N5105 Flashstor/Lockerstor Gen2 units.

## Engineering Notes
Console-style silent 6-bay M.2 NVMe NAS; every slot runs PCIe 3.0 x1.

## Sources
- https://www.asustor.com/en/product?p_id=79
