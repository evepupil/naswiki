export const SCHEMA_V1_SQL = `
  CREATE TABLE IF NOT EXISTS schema_metadata (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    schema_version INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- 1. brands
  CREATE TABLE IF NOT EXISTS brands (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    country_code TEXT NOT NULL CHECK (length(country_code) = 2),
    default_os TEXT NOT NULL CHECK (length(trim(default_os)) > 0),
    scrape_tier TEXT NOT NULL CHECK (scrape_tier IN ('tier1_api', 'tier2_html', 'tier3_curated')),
    official_url TEXT NOT NULL CHECK (official_url LIKE 'https://%'),
    compat_api_url TEXT CHECK (compat_api_url IS NULL OR compat_api_url LIKE 'https://%'),
    affiliate_program TEXT NOT NULL DEFAULT 'retailer_only',
    notes TEXT,
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10)
  );

  -- 2. cpu_profiles
  CREATE TABLE IF NOT EXISTS cpu_profiles (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    vendor TEXT NOT NULL,
    architecture TEXT NOT NULL,
    cores INTEGER NOT NULL CHECK (cores >= 1),
    threads INTEGER NOT NULL CHECK (threads >= cores),
    base_clock_ghz REAL,
    boost_clock_ghz REAL,
    tdp_w REAL,
    has_igpu INTEGER NOT NULL CHECK (has_igpu IN (0, 1)),
    igpu_name TEXT,
    codec_h264 INTEGER NOT NULL CHECK (codec_h264 IN (0, 1)),
    codec_hevc_10bit INTEGER NOT NULL CHECK (codec_hevc_10bit IN (0, 1)),
    codec_av1_decode INTEGER NOT NULL CHECK (codec_av1_decode IN (0, 1)),
    codec_av1_encode INTEGER NOT NULL CHECK (codec_av1_encode IN (0, 1)),
    hdr_tone_mapping_tier TEXT NOT NULL CHECK (
      hdr_tone_mapping_tier IN ('none', 'software_only', 'quicksync_basic', 'quicksync_hdr', 'quicksync_hdr_av1', 'high_perf')
    ),
    est_4k_streams INTEGER NOT NULL CHECK (est_4k_streams >= 0),
    immich_accel TEXT NOT NULL CHECK (immich_accel IN ('cpu_only', 'openvino_igpu', 'cuda')),
    ecc_supported INTEGER NOT NULL CHECK (ecc_supported IN (0, 1)),
    passmark_score INTEGER,
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT,
    CHECK (has_igpu = 1 OR (igpu_name IS NULL AND est_4k_streams = 0))
  );

  -- 3. nas_models
  CREATE TABLE IF NOT EXISTS nas_models (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    brand_id TEXT NOT NULL REFERENCES brands(id) ON UPDATE CASCADE,
    model_name TEXT NOT NULL CHECK (length(trim(model_name)) > 0),
    full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
    series TEXT,
    device_class TEXT NOT NULL DEFAULT 'nas' CHECK (device_class IN ('nas')),
    form_factor TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('current', 'discontinued', 'upcoming')),
    release_year INTEGER NOT NULL CHECK (release_year BETWEEN 2015 AND 2035),
    predecessor_id TEXT REFERENCES nas_models(id) ON DELETE SET NULL,
    cpu_id TEXT NOT NULL REFERENCES cpu_profiles(id) ON UPDATE CASCADE,
    os_name TEXT NOT NULL,
    supports_third_party_os INTEGER NOT NULL CHECK (supports_third_party_os IN (0, 1)),
    bays_35_sata INTEGER NOT NULL CHECK (bays_35_sata >= 0),
    bays_25_dedicated INTEGER NOT NULL DEFAULT 0 CHECK (bays_25_dedicated >= 0),
    max_bays_with_expansion INTEGER NOT NULL CHECK (max_bays_with_expansion >= bays_35_sata + bays_25_dedicated),
    expansion_port_protocol TEXT NOT NULL CHECK (
      expansion_port_protocol IN ('none', 'esata_dx517', 'usbc_proprietary_dx525', 'usb_generic', 'sas_sff', 'pcie_external')
    ),
    expansion_unit_models_json TEXT NOT NULL DEFAULT '[]',
    sata_drive_lock_policy TEXT NOT NULL CHECK (
      sata_drive_lock_policy IN ('open', 'warn_only', 'hcl_required_pool', 'vendor_locked')
    ),
    m2_drive_lock_policy TEXT NOT NULL CHECK (
      m2_drive_lock_policy IN ('open', 'warn_only', 'hcl_required_pool', 'cache_only_hcl', 'vendor_locked', 'not_applicable')
    ),
    drive_lock_min_os_ver TEXT,
    drive_lock_script_workaround INTEGER NOT NULL DEFAULT 0 CHECK (drive_lock_script_workaround IN (0, 1)),
    drive_lock_script_url TEXT CHECK (drive_lock_script_url IS NULL OR drive_lock_script_url LIKE 'https://%'),
    drive_lock_notes TEXT,
    ram_stock_gb REAL NOT NULL CHECK (ram_stock_gb > 0),
    ram_type TEXT NOT NULL,
    ram_form_factor TEXT NOT NULL,
    ram_slots_total INTEGER NOT NULL CHECK (ram_slots_total >= 0),
    ram_soldered_gb REAL NOT NULL CHECK (ram_soldered_gb >= 0),
    ram_official_max_gb REAL NOT NULL CHECK (ram_official_max_gb >= ram_stock_gb),
    ram_community_max_gb REAL CHECK (ram_community_max_gb IS NULL OR ram_community_max_gb >= ram_official_max_gb),
    ram_ecc_supported INTEGER NOT NULL CHECK (ram_ecc_supported IN (0, 1)),
    ram_confidence TEXT NOT NULL CHECK (ram_confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    ram_notes TEXT,
    lan_ports_json TEXT NOT NULL,
    max_native_lan_gbps REAL NOT NULL CHECK (max_native_lan_gbps > 0),
    pcie_expansion_slot TEXT NOT NULL,
    pcie_expansion_notes TEXT,
    usb_ports_summary TEXT,
    hdmi_port TEXT,
    power_sleep_w REAL,
    power_idle_w REAL,
    power_load_w REAL,
    power_psu_w REAL,
    power_confidence TEXT NOT NULL CHECK (power_confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    power_missing_reason TEXT CHECK (power_missing_reason IS NULL OR power_missing_reason IN ('undisclosed', 'conflicting', 'not_applicable')),
    noise_idle_dba REAL,
    noise_load_dba REAL,
    noise_missing_reason TEXT CHECK (noise_missing_reason IS NULL OR noise_missing_reason IN ('undisclosed', 'conflicting', 'not_applicable')),
    dimensions_mm_json TEXT,
    weight_kg REAL,
    msrp_usd REAL,
    msrp_eur REAL,
    msrp_jpy REAL,
    official_product_url TEXT NOT NULL CHECK (official_product_url LIKE 'https://%'),
    image_url TEXT CHECK (image_url IS NULL OR image_url LIKE 'https://%'),
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_urls_json TEXT NOT NULL,
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT,
    CHECK (
      (sata_drive_lock_policy = 'open' AND (m2_drive_lock_policy = 'open' OR m2_drive_lock_policy = 'not_applicable'))
      OR (drive_lock_min_os_ver IS NOT NULL AND length(trim(drive_lock_min_os_ver)) > 0)
    )
  );

  CREATE INDEX IF NOT EXISTS idx_nas_models_brand_id ON nas_models(brand_id);
  CREATE INDEX IF NOT EXISTS idx_nas_models_cpu_id ON nas_models(cpu_id);
  CREATE INDEX IF NOT EXISTS idx_nas_models_status ON nas_models(status);

  -- 4. nas_m2_slots
  CREATE TABLE IF NOT EXISTS nas_m2_slots (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    nas_id TEXT NOT NULL REFERENCES nas_models(id) ON DELETE CASCADE,
    slot_index INTEGER NOT NULL CHECK (slot_index >= 1),
    form_factors_json TEXT NOT NULL,
    interface_type TEXT NOT NULL CHECK (interface_type IN ('nvme_pcie', 'sata_m2', 'nvme_or_sata')),
    pcie_gen INTEGER CHECK (pcie_gen IS NULL OR pcie_gen IN (2, 3, 4, 5)),
    pcie_lanes INTEGER CHECK (pcie_lanes IS NULL OR pcie_lanes IN (1, 2, 4)),
    effective_max_mbps INTEGER NOT NULL CHECK (effective_max_mbps > 0),
    allowed_usage TEXT NOT NULL CHECK (allowed_usage IN ('cache_only', 'hcl_pool', 'open_pool', 'os_and_pool')),
    heatsink_clearance_mm REAL,
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT,
    UNIQUE (nas_id, slot_index)
  );

  CREATE INDEX IF NOT EXISTS idx_nas_m2_slots_nas_id ON nas_m2_slots(nas_id);

  -- 5. compatibility_reports
  CREATE TABLE IF NOT EXISTS compatibility_reports (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    nas_id TEXT NOT NULL REFERENCES nas_models(id) ON DELETE CASCADE,
    part_category TEXT NOT NULL CHECK (part_category IN ('hdd', 'nvme', 'ram', 'ups', 'expansion_unit', 'nic')),
    part_ref_id TEXT,
    part_label TEXT NOT NULL CHECK (length(trim(part_label)) > 0),
    official_status TEXT NOT NULL CHECK (official_status IN ('hcl_verified', 'supported', 'unsupported', 'unlisted')),
    community_status TEXT NOT NULL CHECK (
      community_status IN ('verified_working', 'works_with_warning', 'works_with_script', 'incompatible', 'unknown')
    ),
    min_os_ver TEXT,
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_compatibility_reports_nas_id ON compatibility_reports(nas_id);
  CREATE INDEX IF NOT EXISTS idx_compatibility_reports_category ON compatibility_reports(part_category);

  -- 6. ref_hdds
  CREATE TABLE IF NOT EXISTS ref_hdds (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    brand TEXT NOT NULL,
    series TEXT NOT NULL,
    model_code TEXT NOT NULL,
    capacity_tb REAL NOT NULL CHECK (capacity_tb > 0),
    form_factor TEXT NOT NULL CHECK (form_factor IN ('3.5_sata', '2.5_sata')),
    recording_tech TEXT NOT NULL CHECK (recording_tech IN ('CMR', 'SMR')),
    rpm INTEGER NOT NULL CHECK (rpm > 0),
    cache_mb INTEGER NOT NULL CHECK (cache_mb > 0),
    has_tler_erc INTEGER NOT NULL CHECK (has_tler_erc IN (0, 1)),
    raid_safe INTEGER NOT NULL CHECK (raid_safe IN (0, 1)),
    workload_rating_tb_yr INTEGER,
    warranty_years INTEGER NOT NULL CHECK (warranty_years >= 1),
    power_idle_w REAL NOT NULL CHECK (power_idle_w >= 0),
    power_load_w REAL NOT NULL CHECK (power_load_w >= power_idle_w),
    noise_idle_dba REAL,
    noise_seek_dba REAL,
    msrp_usd REAL NOT NULL CHECK (msrp_usd > 0),
    msrp_eur REAL,
    msrp_jpy REAL,
    recommended_cmr_replacement_id TEXT REFERENCES ref_hdds(id) ON DELETE SET NULL,
    affiliate_brand_key TEXT,
    official_url TEXT NOT NULL CHECK (official_url LIKE 'https://%'),
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT,
    CHECK (NOT (recording_tech = 'SMR' AND raid_safe = 1))
  );

  CREATE INDEX IF NOT EXISTS idx_ref_hdds_recording_tech ON ref_hdds(recording_tech);

  -- 7. ref_ram_modules
  CREATE TABLE IF NOT EXISTS ref_ram_modules (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    brand TEXT NOT NULL,
    part_number TEXT NOT NULL,
    capacity_gb INTEGER NOT NULL CHECK (capacity_gb > 0),
    ddr_gen TEXT NOT NULL CHECK (ddr_gen IN ('DDR3', 'DDR4', 'DDR5')),
    speed_mts INTEGER NOT NULL CHECK (speed_mts > 0),
    ecc INTEGER NOT NULL CHECK (ecc IN (0, 1)),
    form_factor TEXT NOT NULL CHECK (form_factor IN ('SO-DIMM', 'UDIMM')),
    voltage_v REAL NOT NULL CHECK (voltage_v > 0),
    is_vendor_original INTEGER NOT NULL CHECK (is_vendor_original IN (0, 1)),
    msrp_usd REAL NOT NULL CHECK (msrp_usd > 0),
    msrp_eur REAL,
    msrp_jpy REAL,
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT
  );

  -- 8. ref_ups_tiers
  CREATE TABLE IF NOT EXISTS ref_ups_tiers (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    tier_label TEXT NOT NULL,
    representative_model TEXT NOT NULL,
    brand TEXT NOT NULL,
    va_rating INTEGER NOT NULL CHECK (va_rating > 0),
    watt_rating INTEGER NOT NULL CHECK (watt_rating > 0 AND watt_rating <= va_rating),
    battery_wh REAL NOT NULL CHECK (battery_wh > 0),
    usable_efficiency REAL NOT NULL CHECK (usable_efficiency >= 0.5 AND usable_efficiency <= 0.95),
    waveform TEXT NOT NULL CHECK (waveform IN ('simulated_sine', 'pure_sine')),
    has_usb_hid_nut INTEGER NOT NULL CHECK (has_usb_hid_nut IN (0, 1)),
    msrp_usd REAL NOT NULL CHECK (msrp_usd > 0),
    msrp_eur REAL,
    msrp_jpy REAL,
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10),
    notes TEXT
  );

  -- 9. calc_presets
  CREATE TABLE IF NOT EXISTS calc_presets (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    title_en TEXT NOT NULL,
    description_en TEXT NOT NULL,
    region TEXT NOT NULL CHECK (region IN ('US', 'DE', 'EU', 'UK', 'JP')),
    scenario_a_nas_id TEXT NOT NULL REFERENCES nas_models(id) ON UPDATE CASCADE,
    scenario_a_hdd_id TEXT NOT NULL REFERENCES ref_hdds(id) ON UPDATE CASCADE,
    scenario_a_json TEXT NOT NULL,
    scenario_b_nas_id TEXT NOT NULL REFERENCES nas_models(id) ON UPDATE CASCADE,
    scenario_b_hdd_id TEXT NOT NULL REFERENCES ref_hdds(id) ON UPDATE CASCADE,
    scenario_b_json TEXT NOT NULL,
    electricity_rate_override REAL,
    daily_active_hours REAL NOT NULL,
    daily_idle_hours REAL NOT NULL,
    daily_sleep_hours REAL NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10)
  );

  -- 10. policy_timeline
  CREATE TABLE IF NOT EXISTS policy_timeline (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    brand_id TEXT NOT NULL REFERENCES brands(id) ON UPDATE CASCADE,
    event_date TEXT NOT NULL CHECK (length(event_date) = 10),
    os_version TEXT,
    affected_models_json TEXT NOT NULL,
    policy_area TEXT NOT NULL CHECK (
      policy_area IN ('sata_drive_lock', 'm2_nvme_lock', 'ram_warning', 'expansion_lock', 'software_deprecation', 'hardware_change')
    ),
    severity TEXT NOT NULL CHECK (severity IN ('restrictive', 'partial_reversal', 'open', 'info')),
    title_en TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    confidence TEXT NOT NULL CHECK (confidence IN ('official', 'teardown_verified', 'community_consensus', 'unverified')),
    verified_date TEXT NOT NULL CHECK (length(verified_date) = 10)
  );

  CREATE INDEX IF NOT EXISTS idx_policy_timeline_brand_date ON policy_timeline(brand_id, event_date);

  -- Auxiliary local-only table: SHA-256 deduplicated original media assets
  CREATE TABLE IF NOT EXISTS media_assets (
    sha256 TEXT PRIMARY KEY CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('brand', 'nas_model', 'ref_hdd', 'ref_ram', 'ref_ups')),
    entity_id TEXT NOT NULL CHECK (length(trim(entity_id)) > 0),
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
    width INTEGER NOT NULL CHECK (width > 0),
    height INTEGER NOT NULL CHECK (height > 0),
    bytes BLOB NOT NULL,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_media_assets_entity ON media_assets(entity_type, entity_id);

  -- Auxiliary local-only table: ingestion source audit snapshots
  CREATE TABLE IF NOT EXISTS ingestion_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id TEXT NOT NULL CHECK (length(trim(batch_id)) > 0),
    source_track TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_sha256 TEXT NOT NULL CHECK (length(file_sha256) = 64 AND file_sha256 NOT GLOB '*[^0-9a-f]*'),
    record_counts_json TEXT NOT NULL,
    ingested_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_ingestion_sources_batch ON ingestion_sources(batch_id);
`;
