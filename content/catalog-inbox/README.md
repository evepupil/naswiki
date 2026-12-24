# Catalog Inbox Layout (`content/catalog-inbox/`)

This directory holds reviewable JSON data batches validated by `pnpm wiki check` and atomically ingested into local SQLite (`workspace-data/homenas.db`) via `pnpm wiki ingest`.

## Directory Allocation (Conflict-Free Parallel Ingestion)

| Subdirectory | Owner / Purpose                                                                                              | `source_track`             |
| :----------- | :----------------------------------------------------------------------------------------------------------- | :------------------------- |
| `seed/`      | M0 foundational brands, CPUs, pitfall NAS benchmarks, M.2 slots, reference parts, presets, policy timeline   | `seed`                     |
| `tier1/`     | M4 automated API/JSON scrapers (QNAP API, TerraMaster/Aoostar Shopify, TrueNAS WP API, Buffalo, synology.cn) | `tier1_api`                |
| `tier2/`     | M4 polite HTML scrapers (ASUSTOR, Ubiquiti UNAS, ugnas.com, Beelink, Minisforum, ZimaSpace, LincPlus)        | `tier2_html`               |
| `parts/`     | M4 curated HDD/RAM/UPS batches, WD My Cloud, ZSpace, teardown RAM slots, community compatibility reports     | `parts` or `tier3_curated` |

## File Contract (`CatalogInboxFileSchema`)

Every `.json` file inside `{seed,tier1,tier2,parts}/` must match:

```json
{
  "schema_version": 1,
  "batch_id": "unique-batch-name",
  "source_track": "seed | tier1_api | tier2_html | tier3_curated | parts",
  "brands": [],
  "cpu_profiles": [],
  "nas_models": [],
  "nas_m2_slots": [],
  "compatibility_reports": [],
  "ref_hdds": [],
  "ref_ram_modules": [],
  "ref_ups_tiers": [],
  "calc_presets": [],
  "policy_timeline": []
}
```

Any omitted collection array defaults to `[]`. Every entity `id` must be unique across all files in the inbox, and all foreign keys (`brand_id`, `cpu_id`, `nas_id`, `hdd_id`, `ram_id`, `ups_id`) are verified across the merged inbox before ingestion.
