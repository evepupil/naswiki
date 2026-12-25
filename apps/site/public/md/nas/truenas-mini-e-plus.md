# iXsystems TrueNAS Mini E+

- **Canonical URL**: https://naswiki.com/nas/truenas-mini-e-plus/
- **Brand**: TrueNAS (iXsystems) (`truenas`)
- **Status / Year**: current (2020)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: TrueNAS CORE / SCALE (OpenZFS) (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Atom C3558 (4C/4T, x86_64 (Denverton))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open OpenZFS appliance with dedicated IPMI out-of-band management and zero drive lock-in.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4_ECC, UDIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: Ships with 16GB or 32GB ECC DDR4 UDIMM across 2 DIMM slots; ECC standard on all TrueNAS Mini units.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 4x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — Includes dedicated 1GbE IPMI port plus internal PCIe slot for optional 10GbE upgrade.
- **Power (Sleep / Idle / Load)**: 22W / 26W / 84W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Entry 4-bay ECC OpenZFS appliance with dedicated IPMI; headless Atom C3558 has zero hardware video transcoding.

## Sources
- https://www.truenas.com/wp-json/wp/v2/product
- https://www.truenas.com/product/freenas-mini-e/
