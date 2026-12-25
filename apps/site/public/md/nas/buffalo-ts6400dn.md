# Buffalo TeraStation TS6400DN

- **Canonical URL**: https://naswiki.com/nas/buffalo-ts6400dn/
- **Brand**: Buffalo (`buffalo`)
- **Status / Year**: current (2019)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: Buffalo TeraStation Firmware (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Atom C3538 (4C/4T, x86_64 (Denverton))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `vendor_locked`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: Factory Firmware
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Sold pre-populated with enterprise HDDs; supports Btrfs snapshots and iSCSI with Buffalo OP-HD replacements.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, UDIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: Ships with 8GB DDR4 ECC memory.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 1GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Native 10GBASE-T plus dual 1GbE; no PCIe slot.
- **Power (Sleep / Idle / Load)**: 30W / 48W / 62W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Enterprise 4-bay ECC NAS with Atom C3538 and native 10GbE; headless server CPU with no iGPU.

## Sources
- https://www.buffaloamericas.com/products/terastation-6000-desktop
- https://www.buffalo.jp/
