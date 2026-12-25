# NASWiki

Independent 6-language NAS hardware reference, drive-lock finder, 3-year TCO & TiB calculator, and Synology migration workbench.

- **Live site**: [https://naswiki.com](https://naswiki.com)
- **Languages**: English (`/`), Deutsch (`/de/`), 日本語 (`/ja/`), Français (`/fr/`), Español (`/es/`), 中文 (`/zh/`)
- **Open data**: [https://naswiki.com/data/](https://naswiki.com/data/) (`CC-BY-4.0`)
- **AI / LLM index**: [https://naswiki.com/llms.txt](https://naswiki.com/llms.txt)

## Features

- **Hardware Catalog**: Verified specs across major NAS brands, CMR/SMR drives, ECC/non-ECC memory modules, and UPS units.
- **Scenario Screener**: Filter models by bays, LAN speed, 4K hardware transcoding capability, and SATA/M.2 drive-lock policies.
- **3-Year TCO & TiB Calculator**: Compare two complete NAS + drive + RAM + UPS setups with regional electricity rates, usable TiB math, SMR RAID safety warnings, and PNG summary export.
- **Synology Migration Workbench**: Side-by-side comparison for owners moving from legacy Synology models to newer DSM 7.3+ units or open-bay alternatives.

## Local Development

```bash
pnpm install
pnpm wiki export --enforce-media
pnpm check
```

## License

- Source code: MIT
- Open dataset (`/data/`): CC-BY-4.0
