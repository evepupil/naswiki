# QNAP TBS-h574TX-i5-16G

- **Canonical URL**: https://naswiki.com/nas/qnap-tbs-h574tx/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `usb_generic`)
- **Operating System**: QuTS hero h5.2 / QTS 5.2 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-1340PE (12C/16T, x86_64 (Raptor Lake-P Embedded))
- **Integrated GPU**: Yes (Intel Iris Xe Graphics (80 EU))
- **Estimated 4K HDR Hardware Streams**: 10 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: All-flash 5x E1.S / M.2 2280 NVMe bays via pre-installed adapters; open NVMe compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 16GB onboard soldered memory (non-expandable).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 4.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 4.5mm
- Slot 3: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 4.5mm
- Slot 4: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 4.5mm
- Slot 5: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 4.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Features 2x Thunderbolt 4 ports for direct Mac/Windows video editing workflows.
- **Power (Sleep / Idle / Load)**: 18W / 26W / 46W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Compact Thunderbolt 4 all-flash NASbook with 5x E1.S / M.2 2280 PCIe Gen3 x2 bays (max 4.5mm heatsink height).

## Sources
- https://www.qnap.com/en/product/tbs-h574tx/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TBS-h574TX.json
