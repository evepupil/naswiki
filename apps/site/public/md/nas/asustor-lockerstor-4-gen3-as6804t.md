# ASUSTOR Lockerstor 4 Gen3 AS6804T

- **Canonical URL**: https://naswiki.com/nas/asustor-lockerstor-4-gen3-as6804t/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: ADM 5.0 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V3C14 (4C/8T, x86_64 (Zen 3, 6nm))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and 4x M.2 PCIe 4.0 x4 NVMe pools.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: Ships with 1x16GB DDR5-4800 ECC SO-DIMM; 2 slots expandable to 64GB ECC.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm
- Slot 3: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm
- Slot 4: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45), 2x 5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Quad native NICs (2x 10GbE + 2x 5GbE) built in; no add-in PCIe slot.
- **Power (Sleep / Idle / Load)**: 24W / 39.5W / 66W (confidence: `official`)
- **Noise (Idle / Load)**: 23 dBA / 28.5 dBA

## Verified Compatibility Notes
- **2x 32GB DDR5-4800 ECC SO-DIMM (64GB total)** (`ram`): official=`supported`, community=`verified_working` (ADM 5.0+) — Official ECC memory ceiling on AMD Ryzen V3C14 Lockerstor Gen3 series.

## Engineering Notes
Monster networking & flash NAS: AMD Zen 3 V3C14 (no iGPU), DDR5 ECC, 4x PCIe 4.0 x4 M.2, 2x 10GbE + 2x 5GbE + 2x USB4.

## Sources
- https://www.asustor.com/en/product?p_id=88
