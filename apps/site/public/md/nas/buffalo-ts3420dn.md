# Buffalo TeraStation TS3420DN

- **Canonical URL**: https://naswiki.com/nas/buffalo-ts3420dn/
- **Brand**: Buffalo (`buffalo`)
- **Status / Year**: current (2019)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: Buffalo TeraStation Firmware (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Annapurna Labs Alpine AL-214 (4C/4T, ARMv7 (Cortex-A15))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `vendor_locked`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: Factory Firmware
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Sold pre-populated with enterprise HDDs; firmware restricts replacements to certified Buffalo OP-HD drives.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 1 GB (DDR3, soldered_only)
- **Physical Slots**: 0 slot(s) (1 GB soldered onboard)
- **Official Max RAM**: 1 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 1GB DDR3 soldered onboard; no RAM expansion.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45), 1x 1GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 18W / 33W / 68W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
4-bay Japanese SMB office benchmark; ARMv7 Annapurna AL-214 without hardware transcoding.

## Sources
- https://www.buffaloamericas.com/products/terastation-3020-desktop
- https://www.buffalo.jp/
