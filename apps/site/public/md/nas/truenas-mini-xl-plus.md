# iXsystems TrueNAS Mini XL+

- **Canonical URL**: https://naswiki.com/nas/truenas-mini-xl-plus/
- **Brand**: TrueNAS (iXsystems) (`truenas`)
- **Status / Year**: current (2020)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA + 1x 2.5" (max 9 bays via `none`)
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
- **Policy Notes**: Fully open OpenZFS storage appliance; 8x 3.5" hot-swap + 1x internal 2.5" SSD bay.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR4_ECC, UDIMM)
- **Physical Slots**: 4 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 4 DDR4 ECC DIMM slots; ships with 32GB or 64GB ECC.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — Dual 10GbE SFP+ (or 10GBASE-T SKU) plus dedicated 1GbE IPMI management port.
- **Power (Sleep / Idle / Load)**: 33W / 39W / 115W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Verified Compatibility Notes
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`hcl_verified`, community=`verified_working` (TrueNAS SCALE 24.04+) — iXsystems ships TrueNAS Mini systems with WD Red Plus/Pro CMR drives; never use SMR drives in OpenZFS pools.

## Engineering Notes
8-bay tower OpenZFS flagship (plus 1x internal 2.5" SSD bay) with ECC memory and dual 10GbE.

## Sources
- https://www.truenas.com/wp-json/wp/v2/product
- https://www.truenas.com/product/freenas-mini-xl/
