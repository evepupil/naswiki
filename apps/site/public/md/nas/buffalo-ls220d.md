# Buffalo LinkStation LS220D

- **Canonical URL**: https://naswiki.com/nas/buffalo-ls220d/
- **Brand**: Buffalo (`buffalo`)
- **Status / Year**: discontinued (2015)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `usb_generic`)
- **Operating System**: Buffalo LinkStation Firmware (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Marvell Armada 370 (1C/1T, ARMv7)
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `warn_only`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: Factory Firmware
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Sold pre-populated; firmware bootstrap requires specific partition setup when swapping disks.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 0.25 GB (DDR3, soldered_only)
- **Physical Slots**: 0 slot(s) (0.25 GB soldered onboard)
- **Official Max RAM**: 0.25 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 256MB DDR3 soldered onboard; legacy SMB file-serving only.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No expansion slot.
- **Power (Sleep / Idle / Load)**: 5.5W / 12W / 24W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Classic budget Japan-market 2-bay baseline (256MB RAM, single 1GbE, Armada 370 ARMv7); Direct Play / SMB backup only.

## Sources
- https://www.buffaloamericas.com/products/linkstation-220
- https://www.buffalo.jp/
