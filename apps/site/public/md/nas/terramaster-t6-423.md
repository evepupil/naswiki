# TerraMaster T6-423

- **Canonical URL**: https://naswiki.com/nas/terramaster-t6-423/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `usb_generic`)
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
- **RAM Notes**: 2x DDR4 SO-DIMM slots (4GB stock, max 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 16W / 28W / 39.2W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Compact 6-bay aluminum SMB tower with N5095/N5105, dual DDR4 slots, and dual 2.5GbE.

## Sources
- https://www.terra-master.com/global/products/smallmedium-businesses-nas/t6-423.html
