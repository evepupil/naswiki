# QNAP TVS-h674-i5-32G

- **Canonical URL**: https://naswiki.com/nas/qnap-tvs-h674/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 18 bays via `usb_generic`)
- **Operating System**: QuTS hero h5.2 / QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-12400 (6C/12T, x86_64 (Alder Lake-S))
- **Integrated GPU**: Yes (Intel UHD Graphics 730)
- **Estimated 4K HDR Hardware Streams**: 6 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots (64GB max). ECC sticks boot in non-ECC mode due to chipset limit.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen4_x8_half` — Slot 1: PCIe Gen4 x16, Slot 2: PCIe Gen4 x4 (up to 185x111.15mm).
- **Power (Sleep / Idle / Load)**: 39.91W / 56W / 79.36W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Verified Compatibility Notes
- **DDR4 ECC SO-DIMM (runs in non-ECC mode)** (`ram`): official=`unsupported`, community=`works_with_warning` (QuTS hero h5.0+) — TVS-h674 chipset lacks ECC enablement; ECC SO-DIMMs boot in standard non-ECC mode without error correction.
- **WD Red SN700 / Samsung 990 PRO PCIe NVMe SSD** (`nvme`): official=`supported`, community=`verified_working` (QuTS hero h5.0+) — Takes full advantage of TVS-h674 dual PCIe Gen 4 x4 M.2 slots for ZFS system pool and SLOG/L2ARC.

## Engineering Notes
Flagship 6-bay ZFS workstation NAS with socketed i5-12400 (UHD 730 AV1 decode) and dual PCIe Gen4 x4 M.2 slots.

## Sources
- https://www.qnap.com/en/product/tvs-h674/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TVS-h674.json
