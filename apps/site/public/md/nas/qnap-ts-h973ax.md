# QNAP TS-h973AX-32G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-h973ax/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2020)
- **Form Factor / Bays**: desktop — 5x 3.5"/2.5" SATA + 4x 2.5" (max 21 bays via `usb_generic`)
- **Operating System**: QuTS hero h5.2 / QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and U.2 NVMe support; 2.5" Bays 1-2 accept PCIe Gen3 x4 U.2 NVMe SSDs.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots supporting optional ECC memory up to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe slot; native 10GBASE-T + dual 2.5GbE built in.
- **Power (Sleep / Idle / Load)**: 41.2W / 48W / 55.41W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
9-bay compact hybrid ZFS powerhouse (5x 3.5" + 4x 2.5" incl. 2x U.2 NVMe) with 10GbE; no iGPU.

## Sources
- https://www.qnap.com/en/product/ts-h973ax/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-h973AX.json
