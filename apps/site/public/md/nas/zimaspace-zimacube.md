# ZimaSpace ZimaCube

- **Canonical URL**: https://naswiki.com/nas/zimaspace-zimacube/
- **Brand**: ZimaSpace (`zimaspace`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `none`)
- **Operating System**: ZimaOS (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-1215U (6C/8T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel UHD Graphics (64 EU))
- **Estimated 4K HDR Hardware Streams**: 8 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open hardware; supports ZimaOS, TrueNAS SCALE, Unraid, and Proxmox.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots; expandable to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — 1x PCIe Gen4 x4 expansion slot.
- **Power (Sleep / Idle / Load)**: 15W / 32W / 75W (confidence: `official`)
- **Noise (Idle / Load)**: 25 dBA / 32 dBA

## Engineering Notes
6+4 bay creator NAS (6x SATA + 4x M.2 '7th bay' cartridge sharing ~800 MB/s bandwidth on standard model).

## Sources
- https://www.zimaspace.com/products/cube-personal-cloud
