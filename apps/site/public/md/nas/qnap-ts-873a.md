# QNAP TS-873A-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-873a/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2021)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 24 bays via `usb_generic`)
- **Operating System**: QTS 5.2 / QuTS hero h5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe storage pool support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots supporting ECC or non-ECC memory up to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — 2x PCIe Gen3 x4 slots (up to 200x131.15mm).
- **Power (Sleep / Idle / Load)**: 25.67W / 39W / 54.07W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
8-bay ECC ZFS (QuTS hero) value champion with dual PCIe Gen3 x4 expansion slots.

## Sources
- https://www.qnap.com/en/product/ts-873a/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-873A.json
