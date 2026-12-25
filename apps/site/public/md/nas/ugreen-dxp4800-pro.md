# UGREEN NASync DXP4800 Pro

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp4800-pro/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-1315U (6C/8T, x86_64 (Raptor Lake-U))
- **Integrated GPU**: Yes (Intel UHD Graphics (64 EU))
- **Estimated 4K HDR Hardware Streams**: 8 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and M.2 NVMe pools; bootable with TrueNAS SCALE or Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 96 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR5 SO-DIMM slots; official max 64GB, community tested up to 96GB (2x48GB non-binary DDR5).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Native 10GbE + 2.5GbE built in; no internal PCIe slot.
- **Power (Sleep / Idle / Load)**: 12.5W / 26W / 52W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 23 dBA / 28 dBA

## Engineering Notes
Upgrades DXP4800 Plus from Pentium 8505 to 6-core Core i3-1315U with dual PCIe 4.0 x4 M.2 slots.

## Sources
- https://www.ugnas.com/products-detail/id-48.html
- https://nas.ugreen.com/products/ugreen-nasync-dxp4800-plus-nas-storage
