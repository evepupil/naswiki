# QNAP TS-855X-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-855x/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA + 2x 2.5" (max 24 bays via `usb_generic`)
- **Operating System**: QTS 5.2 / QuTS hero h5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Atom C5125 (8C/8T, x86_64 (Snow Ridge))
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
- **Stock RAM**: 8 GB (DDR4_ECC, UDIMM)
- **Physical Slots**: 4 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 128 GB
- **Community Verified Max RAM**: 128 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 4x DDR4 UDIMM slots supporting ECC or non-ECC memory up to 128GB (4x32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3500 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen3 x4 (max ~3500 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 2x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — 2x PCIe Gen3 x4 slots (Slot 1 up to 260x111.15mm; Slot 2 up to 150x68.9mm).
- **Power (Sleep / Idle / Load)**: 52W / 68W / 86.96W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
8-core Atom C5125 hybrid tower (6x 3.5" + 2x 2.5") with 128GB ECC support, 10GbE, and dual PCIe Gen3 x4 M.2 slots; no iGPU.

## Sources
- https://www.qnap.com/en/product/ts-855x/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-855X.json
