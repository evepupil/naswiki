# ASUSTOR Flashstor 12 Pro FS6712X

- **Canonical URL**: https://naswiki.com/nas/asustor-flashstor-12-pro-fs6712x/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `usb_generic`)
- **Operating System**: ADM 4.3 / 5.0 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5105 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 3 (tier: `quicksync_hdr`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open 12x M.2 NVMe slots; TrueNAS/Unraid bootable.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4-2933 SO-DIMM slots; 16GB official max, 32GB community verified.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 3: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 4: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 5: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 6: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 7: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 8: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 9: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 10: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 11: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 12: PCIe Gen3 x1 (max ~850 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot; built-in 10GbE AQC113.
- **Power (Sleep / Idle / Load)**: 7.8W / 15.5W / 32W (confidence: `official`)
- **Noise (Idle / Load)**: 18.7 dBA / 25 dBA

## Verified Compatibility Notes
- **12x M.2 2280 Gen3 NVMe SSDs (ASM2806/ASM2812 switched)** (`nvme`): official=`supported`, community=`verified_working` (ADM 4.3+) — Teardown confirms 12 slots share N5105's limited PCIe lanes via ASM2806/ASM2812 switches; budget Gen3 drives recommended over expensive Gen4/Gen5.

## Engineering Notes
12-bay M.2 all-flash NAS with 10GbE; N5105's 8 total PCIe lanes are multiplexed across 12 slots via ASM2806/ASM2812 PCIe switches.

## Sources
- https://www.asustor.com/en/product?p_id=80
- https://www.servethehome.com/
