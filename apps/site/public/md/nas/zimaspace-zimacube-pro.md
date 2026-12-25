# ZimaSpace ZimaCube Pro

- **Canonical URL**: https://naswiki.com/nas/zimaspace-zimacube-pro/
- **Brand**: ZimaSpace (`zimaspace`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `none`)
- **Operating System**: ZimaOS (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-1235U (10C/12T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel Iris Xe Graphics (80 EU))
- **Estimated 4K HDR Hardware Streams**: 10 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open hardware supporting ZimaOS, TrueNAS SCALE, and Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots; 16GB stock, expandable to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — 1x PCIe Gen4 x4 slot available for GPU or NIC.
- **Power (Sleep / Idle / Load)**: 18W / 36W / 90W (confidence: `official`)
- **Noise (Idle / Load)**: 26 dBA / 34 dBA

## Engineering Notes
Adds Core i5-1235U, 10GbE AQC113, dual Thunderbolt 4, and higher-bandwidth 4x M.2 '7th bay' cartridge.

## Sources
- https://www.zimaspace.com/products/cube-personal-cloud
