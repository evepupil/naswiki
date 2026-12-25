# TerraMaster F4-423

- **Canonical URL**: https://naswiki.com/nas/terramaster-f4-423/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: TOS 5 / TOS 6 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5095 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (16 EU))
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
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots (ships with 4GB, max 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 13W / 24W / 35.2W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Popular budget 4-bay Unraid/TrueNAS box with dual DDR4 slots, dual 2.5GbE, and N5095/N5105 QuickSync.

## Sources
- https://www.terra-master.com/global/products/homesoho-nas/f4-423.html
