# iXsystems TrueNAS Mini R (2U Rackmount)

- **Canonical URL**: https://naswiki.com/nas/truenas-mini-r/
- **Brand**: TrueNAS (iXsystems) (`truenas`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: rackmount_2u — 12x 3.5"/2.5" SATA (max 12 bays via `none`)
- **Operating System**: TrueNAS CORE / SCALE (OpenZFS) (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Atom C3758 (8C/8T, x86_64 (Denverton))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: 12-bay 2U hot-swap OpenZFS appliance with zero vendor drive locks.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR4_ECC, UDIMM)
- **Physical Slots**: 4 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 4 DDR4 ECC DIMM slots; ships in 32GB or 64GB configurations.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — Dual 1/10GBASE-T (or optional dual SFP+ SKU) plus dedicated IPMI with HTML5 KVM.
- **Power (Sleep / Idle / Load)**: 55W / 75W / 170W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
12-bay 2U short-rack OpenZFS appliance with ECC memory, dual 10GbE, and included short rail kit.

## Sources
- https://www.truenas.com/wp-json/wp/v2/product
- https://www.truenas.com/product/truenas-mini-r/
