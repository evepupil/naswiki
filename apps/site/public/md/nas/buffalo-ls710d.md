# Buffalo LinkStation LS710D

- **Canonical URL**: https://naswiki.com/nas/buffalo-ls710d/
- **Brand**: Buffalo (`buffalo`)
- **Status / Year**: current (2020)
- **Form Factor / Bays**: compact — 1x 3.5"/2.5" SATA (max 1 bays via `usb_generic`)
- **Operating System**: Buffalo LinkStation Firmware (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Realtek RTD1619 (6C/6T, ARMv8.2 (Cortex-A55))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `vendor_locked`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: Factory Firmware
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Sold pre-populated with sealed drive; not designed for diskless user-supplied HDD swaps.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 2 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2GB DDR4 soldered onboard; non-upgradable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No expansion slot.
- **Power (Sleep / Idle / Load)**: 5W / 11W / 24W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Single-bay consumer Japan-market benchmark with 2.5GbE; ARM SoC with zero Plex/Jellyfin hardware transcoding.

## Sources
- https://www.buffaloamericas.com/products/linkstation-710
- https://www.buffalo.jp/
