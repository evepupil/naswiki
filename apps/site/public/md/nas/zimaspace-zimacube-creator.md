# ZimaSpace ZimaCube Creator Pack

- **Canonical URL**: https://naswiki.com/nas/zimaspace-zimacube-creator/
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
- **Policy Notes**: Fully open hardware bundled with NVIDIA RTX 2000 Ada/Pro discrete GPU.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 64 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: Ships maxed out at 64GB DDR5-4800 (2x32GB) + 1TB OS NVMe.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — Pre-populated with low-profile NVIDIA RTX 2000 GPU for AI/CUDA workloads.
- **Power (Sleep / Idle / Load)**: 24W / 48W / 155W (confidence: `official`)
- **Noise (Idle / Load)**: 28 dBA / 37 dBA

## Engineering Notes
Turnkey local AI & media NAS bundling 64GB DDR5, 1TB OS SSD, and RTX 2000 GPU.

## Sources
- https://www.zimaspace.com/products/cube-personal-cloud
