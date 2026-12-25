# QNAP TS-464-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-464/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: Yes)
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
- **Policy Notes**: Open SATA and M.2 NVMe storage pool support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: Revision with 2 SO-DIMM slots supports 16GB officially and 32GB (2x16GB) in community reports; verify revision before buying as early 8GB boards had soldered RAM.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x2_half` — 1x PCIe Gen3 x2 slot supports QNAP 10GbE NIC or QM2 M.2 expansion card.
- **Power (Sleep / Idle / Load)**: 15.8W / 24.1W / 40.5W (confidence: `official`)
- **Noise (Idle / Load)**: 21.6 dBA / 25 dBA

## Verified Compatibility Notes
- **2x Crucial 16GB DDR4-3200 SO-DIMM (CT16G4SFRA32A, 32GB total)** (`ram`): official=`unlisted`, community=`verified_working` (QTS 5.1+) — Doubles QNAP's 16GB official limit to 32GB on post-2024 dual-SO-DIMM TS-464 units; some owners also report 64GB working.
- **2x Crucial 32GB DDR4-3200 SO-DIMM (CT32G4SFD832A, 64GB total)** (`ram`): official=`unlisted`, community=`works_with_warning` (QTS 5.1+) — Exceeds Intel N5095 16GB spec sheet but boots and passes memtest in community dual-slot TS-464 builds.
- **QNAP TR-004 4-Bay USB 3.2 Gen 1 DAS Expansion Enclosure** (`expansion_unit`): official=`hcl_verified`, community=`verified_working` (QTS 5.0+) — Generic USB-C/A expansion supporting hardware RAID or QTS storage pool extension without proprietary lock-in.
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`hcl_verified`, community=`verified_working` (QTS 5.0+) — Quiet 5640 RPM CMR drive verified on QNAP official compatibility list.

## Engineering Notes
Includes PCIe Gen3 x2 slot and generic USB-C TR-004 expansion; onboard M.2 slots are PCIe 3.0 x1.

## Sources
- https://www.qnap.com/en/product/ts-464/specs/hardware
- https://www.qnap.com/api/v1/compatibility/index.json
