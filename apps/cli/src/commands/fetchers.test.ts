import { describe, expect, it } from "vitest";
import { extractSitemapUrls, parsePoliteHtmlSpecPage } from "./html-fetch.js";
import { parseQnapCompatibilityIndex, parseQnapHardwareSpecHtml } from "./qnap-fetch.js";
import { parseShopifyProductsJson } from "./shopify-fetch.js";
import { parseTrueNasWpProducts } from "./wp-fetch.js";

describe("@homenas/cli L3 fetcher parsers", () => {
  it("parses QNAP compatibility/index.json and excludes non-NAS switch/router items", () => {
    const sampleQnapJson = {
      data: [
        { id: 101, model_name: "TS-464", slug: "ts-464", bays: 4, series: "TS-x64", category: "NAS" },
        { id: 102, model_name: "TVS-h674", bays: 6, series: "TVS-hx74", category: "NAS" },
        { id: 999, model_name: "QSW-M408-4C", slug: "qsw-m408-4c", category: "Managed Switch" },
      ],
    };

    const models = parseQnapCompatibilityIndex(sampleQnapJson);
    expect(models).toHaveLength(2);
    expect(models[0]?.slug).toBe("ts-464");
    expect(models[0]?.bayCount).toBe(4);
    expect(models[0]?.specsUrl).toBe("https://www.qnap.com/en/product/ts-464/specs/hardware");
    expect(models[1]?.slug).toBe("tvs-h674");
    expect(models[1]?.bayCount).toBe(6);
  });

  it("parses QNAP hardware spec HTML <tr> rows cleanly", () => {
    const sampleHtml = `
      <table>
        <tr><th>CPU</th><td>Intel&reg; Celeron&reg; N5095 4-core/4-thread processor</td></tr>
        <tr><th>System Memory</th><td>8 GB SO-DIMM DDR4 (1 x 8 GB)</td></tr>
        <tr><th>Maximum Memory</th><td>16 GB (2 x 8 GB)</td></tr>
        <tr><th>Memory Slot</th><td>2 x SO-DIMM DDR4</td></tr>
        <tr><th>Drive Bay</th><td>4 x 3.5-inch SATA 6Gb/s</td></tr>
        <tr><th>M.2 Slot</th><td>2 x M.2 2280 PCIe Gen3 x1 slots</td></tr>
        <tr><th>2.5 Gigabit Ethernet Port</th><td>2 (2.5G/1G/100M)</td></tr>
        <tr><th>PCIe Slot</th><td>1 x PCIe Gen3 x2</td></tr>
        <tr><th>Power Consumption: Operating Mode, Typical</th><td>40.536 W</td></tr>
        <tr><th>Sound Level</th><td>21.6 db(A)</td></tr>
      </table>
    `;

    const parsed = parseQnapHardwareSpecHtml(sampleHtml, "TS-464");
    expect(parsed.slug).toBe("ts-464");
    expect(parsed.cpu).toContain("N5095");
    expect(parsed.m2Slots).toContain("PCIe Gen3 x1");
    expect(parsed.memorySlots).toBe("2 x SO-DIMM DDR4");
    expect(parsed.pcieSlots).toBe("1 x PCIe Gen3 x2");
    expect(parsed.soundLevel).toContain("21.6");
  });

  it("parses Shopify /products.json for TerraMaster & Aoostar and filters non-NAS accessories", () => {
    const sampleShopify = {
      products: [
        {
          handle: "terramaster-f4-424-pro",
          title: "TerraMaster F4-424 Pro 4-Bay NAS",
          vendor: "TerraMaster",
          product_type: "NAS",
          tags: ["4-bay", "i3-N305", "NAS"],
          body_html: "<p>High-performance 4-bay Network Attached Storage with DDR5</p>",
          variants: [{ id: 1, title: "32GB RAM", sku: "F4-424-PRO", price: "699.99", available: true }],
          images: [{ src: "https://cdn.shopify.com/f4-424-pro.png" }],
        },
        {
          handle: "hdd-screw-pack",
          title: "Replacement Drive Caddy Screw Pack",
          vendor: "TerraMaster",
          product_type: "Accessory",
          tags: "accessory, screws",
          body_html: "<p>Mounting screws</p>",
          variants: [{ id: 2, title: "Default", sku: "SCR-1", price: "9.99", available: true }],
          images: [],
        },
      ],
    };

    const parsed = parseShopifyProductsJson(sampleShopify, { brandId: "terramaster", nasOnly: true });
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.handle).toBe("terramaster-f4-424-pro");
    expect(parsed[0]?.inferredBays).toBe(4);
    expect(parsed[0]?.minPriceUsd).toBe(699.99);
    expect(parsed[0]?.productUrl).toBe("https://shop.terra-master.com/products/terramaster-f4-424-pro");
  });

  it("parses TrueNAS WordPress REST API /wp-json/wp/v2/product payloads", () => {
    const sampleWp = [
      {
        id: 42,
        slug: "truenas-mini-x-plus",
        link: "https://www.truenas.com/truenas-mini/",
        modified_gmt: "2026-11-01T00:00:00",
        title: { rendered: "TrueNAS Mini X+ &#8211; 5-Bay ZFS NAS" },
        excerpt: { rendered: "<p>Quiet 5-bay home lab appliance with 32GB ECC memory.</p>" },
        content: { rendered: "<p>Dual 10GbE networking and native OpenZFS.</p>" },
      },
    ];

    const products = parseTrueNasWpProducts(sampleWp);
    expect(products).toHaveLength(1);
    expect(products[0]?.isMiniSeries).toBe(true);
    expect(products[0]?.mentionsEcc).toBe(true);
    expect(products[0]?.inferredBays).toBe(5);
  });

  it("extracts JSON-LD, HTML spec tables, and sitemap URLs in polite html-fetch parser", () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>UNAS Pro - Ubiquiti Store</title>
          <script type="application/ld+json">
            {"@context":"https://schema.org","@type":"Product","name":"Ubiquiti UNAS Pro","offers":{"@type":"Offer","price":"499.00","priceCurrency":"USD"}}
          </script>
        </head>
        <body>
          <table>
            <tr><th>Drive Bays</th><td>7 x 3.5"/2.5" HDD/SSD</td></tr>
            <tr><th>Networking</th><td>1x 10G SFP+, 1x GbE RJ45</td></tr>
          </table>
          <dl><dt>Max Power</dt><dd>160W</dd></dl>
        </body>
      </html>
    `;

    const parsed = parsePoliteHtmlSpecPage(sampleHtml, {
      source: "unas",
      url: "https://store.ui.com/us/en/products/unas-pro",
    });
    expect(parsed.productNameFromJsonLd).toBe("Ubiquiti UNAS Pro");
    expect(parsed.priceFromJsonLd).toBe(499);
    expect(parsed.currencyFromJsonLd).toBe("USD");
    expect(parsed.specs["Drive Bays"]).toBe('7 x 3.5"/2.5" HDD/SSD');
    expect(parsed.specs["Max Power"]).toBe("160W");

    const sitemapXml = `
      <urlset>
        <url><loc>https://www.synology.cn/zh-cn/products/DS925+</loc></url>
        <url><loc>https://www.synology.cn/zh-cn/company/news</loc></url>
      </urlset>
    `;
    const urls = extractSitemapUrls(sitemapXml, /\/zh-cn\/products\/DS/i);
    expect(urls).toEqual(["https://www.synology.cn/zh-cn/products/DS925+"]);
  });
});
