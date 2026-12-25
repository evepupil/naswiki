# TerraMaster F4-424 Pro

- **Canonical URL**: https://naswiki.com/nas/terramaster-f4-424-pro/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: TOS 6 (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-N305 (8C/8T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (32 EU))
- **Estimated 4K HDR Hardware Streams**: 5 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe pools; internal USB boot drive allows TrueNAS/Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR5, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Teardown verified single DDR5 SO-DIMM slot (pre-populated with 1x32GB); multiple third-party reviews erroneously claim 2 slots.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No internal PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 11.2W / 22.8W / 39.5W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 21 dBA / 25.5 dBA

## Verified Compatibility Notes
- **Crucial 32GB DDR5-4800 SO-DIMM (CT32G48C40S5)** (`ram`): official=`supported`, community=`verified_working` (TOS 6) — F4-424 Pro ships with 1x32GB in its sole DDR5 slot; cannot add a second stick.

## Engineering Notes
8-core i3-N305 with 32GB stock RAM; teardown confirms 1 DDR5 slot and PCIe 3.0 x1 M.2 lanes.

## Sources
- https://www.terra-master.com/global/products/homesoho-nas/f4-424-pro.html
- https://shop.terra-master.com/products.json?limit=250
