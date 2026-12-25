# QNAP TS-473A-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-473a/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2021)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: QTS 5.2 / QuTS hero h5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe storage pool support; supports QuTS hero ZFS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots supporting ECC or non-ECC memory up to 64GB (2x32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — 2x PCIe Gen3 x4 slots (up to 200x68.9mm) for 10GbE NIC, QM2 NVMe card, or GPU.
- **Power (Sleep / Idle / Load)**: 19.58W / 24.5W / 29.79W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Verified Compatibility Notes
- **Kingston Server Premier 16GB DDR4-2666 ECC SO-DIMM (KSM26SED8/16HD)** (`ram`): official=`unlisted`, community=`verified_working` (QTS 5.0+ / QuTS hero h5.0+) — Confirmed ECC error-correction mode active in dmidecode on TS-473A/673A/873A.
- **QNAP QM2-2P10G1TB Dual M.2 PCIe 3.0 + 10GbE Expansion Card** (`nic`): official=`hcl_verified`, community=`verified_working` (QTS 5.0+) — Recommended upgrade to bypass TS-473A's PCIe 3.0 x1 onboard M.2 bottleneck and add native 10GbE.
- **2x Timetec 32GB DDR4-2666 ECC SO-DIMM (64GB kit)** (`ram`): official=`unlisted`, community=`verified_working` (QuTS hero h5.0+) — Popular third-party 64GB ECC upgrade for running ZFS/QuTS hero on AMD V1500B at a fraction of QNAP OEM memory cost.

## Engineering Notes
ECC-capable ZFS (QuTS hero) tower with dual PCIe Gen3 x4 slots; headless V1500B lacks iGPU and onboard M.2 slots are PCIe 3.0 x1.

## Sources
- https://www.qnap.com/en/product/ts-473a/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-473A.json
