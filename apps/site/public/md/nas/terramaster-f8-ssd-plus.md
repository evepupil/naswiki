# TerraMaster F8 SSD Plus (All-Flash)

- **Canonical URL**: https://naswiki.com/nas/terramaster-f8-ssd-plus/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `usb_generic`)
- **Operating System**: TOS 6 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-N305 (8C/8T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (32 EU))
- **Estimated 4K HDR Hardware Streams**: 5 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: All-flash 8x M.2 2280 NVMe enclosure; open compatibility and TrueNAS/Unraid bootable.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR5, SO-DIMM)
- **Physical Slots**: 1 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Single DDR5 SO-DIMM slot (pre-installed 16GB, max 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 5: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 6: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 7: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm
- Slot 8: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Native 10GbE RJ45 built in; no PCIe slot.
- **Power (Sleep / Idle / Load)**: 9W / 17W / 45W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Verified Compatibility Notes
- **Crucial 32GB DDR5-4800 SO-DIMM (CT32G48C40S5)** (`ram`): official=`supported`, community=`verified_working` (TOS 6 / TrueNAS SCALE) — Upgrades stock 16GB to maximum 32GB in its sole DDR5 SO-DIMM slot; recommended for all-flash ZFS workloads.
- **4TB PCIe 3.0 / Value Gen 4 NVMe SSD (e.g. Lexar NM790 / WD SN580)** (`nvme`): official=`supported`, community=`verified_working` (TOS 6) — Each of the 8 M.2 slots is wired to PCIe 3.0 x1 (~900 MB/s max), so cool-running DRAM-less drives avoid wasted bandwidth and heat.

## Engineering Notes
8-core i3-N305 pocket all-flash 8-bay NVMe NAS with 10GbE; each M.2 slot is wired to PCIe 3.0 x1.

## Sources
- https://www.terra-master.com/global/products/homesoho-nas/f8-ssd-plus.html
- https://www.servethehome.com/
