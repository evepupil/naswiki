# QNAP TS-435XeU-4G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-435xeu/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: rackmount_1u — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Marvell OCTEON TX2 CN9130 (4C/4T, ARMv8 (Cortex-A72))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 1x DDR4 SO-DIMM slot (supports ECC on QTS 5.0.1+ up to 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe slot; dual 10GbE SFP+ and dual 2.5GbE built in.
- **Power (Sleep / Idle / Load)**: 17.37W / 24W / 30.88W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Short-depth 1U rackmount ARM NAS with dual 10GbE SFP+ and ECC support; zero hardware video transcoding.

## Sources
- https://www.qnap.com/en/product/ts-435xeu/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-435XeU.json
