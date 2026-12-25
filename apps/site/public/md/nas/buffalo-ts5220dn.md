# Buffalo TeraStation TS5220DN

- **Canonical URL**: https://naswiki.com/nas/buffalo-ts5220dn/
- **Brand**: Buffalo (`buffalo`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `usb_generic`)
- **Operating System**: Buffalo TeraStation Firmware (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Annapurna Labs Alpine AL-524 (4C/4T, ARMv8 (Cortex-A57))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `vendor_locked`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: Factory Firmware
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Business appliance shipped with certified drives; replacements must use Buffalo OP-HD cartridges.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB DDR4 fixed onboard.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 1GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Native 10GBASE-T plus dual 1GbE; no PCIe slot.
- **Power (Sleep / Idle / Load)**: 22W / 36W / 55W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
2-bay 10GbE business backup appliance powered by Annapurna AL-524; zero media transcoding.

## Sources
- https://www.buffaloamericas.com/products/terastation-5020-desktop
- https://www.buffalo.jp/
