# UGREEN NASync DXP2800

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp2800/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N100 (4C/4T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and M.2 NVMe pools; bootable with TrueNAS SCALE, Unraid, or Proxmox.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: Single DDR5-4800 SO-DIMM slot under bottom cover; officially rated 16GB, community widely verifies 32GB (1x32GB Crucial DDR5).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No internal PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 5.8W / 15.2W / 26.5W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 21 dBA / 25 dBA

## Verified Compatibility Notes
- **Crucial 32GB DDR5-4800 SO-DIMM (CT32G48C40S5)** (`ram`): official=`unlisted`, community=`verified_working` (UGOS Pro 1.0+) — Doubles official 16GB RAM cap on single-slot N100 DXP2800 to 32GB under UGOS Pro and TrueNAS SCALE.

## Engineering Notes
Low-wattage 2-bay N100 NAS with dual M.2 PCIe 3.0 slots and aluminum chassis.

## Sources
- https://nas.ugreen.com/products/ugreen-nasync-dxp2800-nas-storage
- https://www.ugnas.com/products-detail/id-41.html
