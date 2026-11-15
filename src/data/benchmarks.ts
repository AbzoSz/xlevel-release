// Manufacturer specs and third-party performance figures for /compare.
// Every value was read from the page named in its `source` on 2026-10-24 and is copied as published; nothing is estimated.
// Specs: the board partner's page where one was found, otherwise the chip maker's reference figure (see each cell's note).
// Performance: Tom's Hardware's 2026 hierarchies only, so every figure comes from one test suite. They test the chip at
// reference settings, so a factory-overclocked board can run slightly faster. Products the suite doesn't list have no figures.

export type Source = { name: string; url: string; published: string; accessed: string };
export type SpecCell = { value: number | string; display: string; source: string; note?: string };
export type PerfCell = { value: number; shownAs: string; source: string };

export const sources: Record<string, Source> = {
  "th-gpu": {
    "name": "Tom's Hardware - GPU Benchmarks Hierarchy 2026 (page 1)",
    "url": "https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html",
    "published": "datePublished 2025-04-17T16:14:08+00:00; dateModified 2026-06-24T21:35:42+00:00",
    "accessed": "2026-10-24"
  },
  "th-cpu": {
    "name": "Tom's Hardware - CPU Benchmarks and Hierarchy 2026 (page 1)",
    "url": "https://www.tomshardware.com/reviews/cpu-hierarchy,4312.html",
    "published": "datePublished 2023-11-18T13:25:13+00:00; dateModified 2026-10-05T18:58:59+00:00 (byline: 'Last updated 5 October 2026')",
    "accessed": "2026-10-24"
  },
  "nvidia-rtx5050": {
    "name": "NVIDIA - GeForce RTX 5050 Graphics Cards (specs)",
    "url": "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5050/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "nvidia-rtx5060-family": {
    "name": "NVIDIA - GeForce RTX 5060 Family Graphics Cards (specs)",
    "url": "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5060-family/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "nvidia-rtx3050": {
    "name": "NVIDIA - GeForce RTX 3050 Graphics Cards (specs)",
    "url": "https://www.nvidia.com/en-us/geforce/graphics-cards/30-series/rtx-3050/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "nvidia-compare": {
    "name": "NVIDIA - Compare GeForce Graphics Cards ('Compare 20 Series Specs' table)",
    "url": "https://www.nvidia.com/en-us/geforce/graphics-cards/compare/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "amd-rx9060xt": {
    "name": "AMD - AMD Radeon RX 9060 XT (16GB) product page",
    "url": "https://www.amd.com/en/products/graphics/desktops/radeon/9000-series/amd-radeon-rx-9060xt.html",
    "published": "og:updated_time 2026-05-31T05:44:56-0500",
    "accessed": "2026-10-24"
  },
  "amd-5600x": {
    "name": "AMD - AMD Ryzen 5 5600X product page",
    "url": "https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-5-5600x.html",
    "published": "og:updated_time 2024-04-22T02:38:13-0500",
    "accessed": "2026-10-24"
  },
  "amd-9600x": {
    "name": "AMD - AMD Ryzen 5 9600X product page",
    "url": "https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-5-9600x.html",
    "published": "og:updated_time 2025-02-24T06:34:26-0600",
    "accessed": "2026-10-24"
  },
  "amd-5800x": {
    "name": "AMD - AMD Ryzen 7 5800X product page",
    "url": "https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-7-5800x.html",
    "published": "og:updated_time 2024-04-22T02:37:49-0500",
    "accessed": "2026-10-24"
  },
  "amd-7600": {
    "name": "AMD - AMD Ryzen 5 7600 product page",
    "url": "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html",
    "published": "og:updated_time 2024-05-03T10:32:58-0500",
    "accessed": "2026-10-24"
  },
  "amd-7800x3d": {
    "name": "AMD - AMD Ryzen 7 7800X3D product page",
    "url": "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html",
    "published": "og:updated_time 2026-05-31T05:28:32-0500",
    "accessed": "2026-10-24"
  },
  "amd-4500": {
    "name": "AMD - AMD Ryzen 5 4500 Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-4000-series/amd-ryzen-5-4500.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "amd-4100": {
    "name": "AMD - AMD Ryzen 3 4100 Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-4000-series/amd-ryzen-3-4100.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "amd-5700x": {
    "name": "AMD - AMD Ryzen 7 5700X Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-5000-series/amd-ryzen-7-5700x.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "amd-5500": {
    "name": "AMD - AMD Ryzen 5 5500 Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-5000-series/amd-ryzen-5-5500.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "amd-3100": {
    "name": "AMD - AMD Ryzen 3 3100 Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-3000-series/amd-ryzen-3-3100.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "amd-2200g": {
    "name": "AMD - AMD Ryzen 3 2200G Drivers and Downloads page (includes full specifications)",
    "url": "https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-2000-series/amd-ryzen-3-2200g.html",
    "published": "og:updated_time 2026-06-10T12:23:31-0500",
    "accessed": "2026-10-24"
  },
  "intel-14900k": {
    "name": "Intel - Intel Core i9 processor 14900K (36M Cache, up to 6.00 GHz) Product Specifications",
    "url": "https://www.intel.com/content/www/us/en/products/sku/236773/intel-core-i9-processor-14900k-36m-cache-up-to-6-00-ghz/specifications.html",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "intel-14400f": {
    "name": "Intel - Intel Core i5 processor 14400F (20M Cache, up to 4.70 GHz) Product Specifications",
    "url": "https://www.intel.com/content/www/us/en/products/sku/236777/intel-core-i5-processor-14400f-20m-cache-up-to-4-70-ghz/specifications.html",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "intel-245kf": {
    "name": "Intel - Intel Core Ultra 5 Processor 245KF (24M Cache, up to 5.20 GHz) Product Specifications",
    "url": "https://www.intel.com/content/www/us/en/products/sku/241066/intel-core-ultra-5-processor-245kf-24m-cache-up-to-5-20-ghz/specifications.html",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-dual-rtx5050-o8g": {
    "name": "ASUS - Dual GeForce RTX 5050 8GB GDDR6 OC Edition Tech Specs (DUAL-RTX5050-O8G)",
    "url": "https://www.asus.com/us/motherboards-components/graphics-cards/dual/dual-rtx5050-o8g/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-prime-rtx5050-o8g": {
    "name": "ASUS - Prime GeForce RTX 5050 8GB GDDR6 OC Edition Tech Specs (PRIME-RTX5050-O8G)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5050-o8g/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-prime-rtx5060-o8g": {
    "name": "ASUS - PRIME GeForce RTX 5060 8GB GDDR7 OC Edition Tech Specs (PRIME-RTX5060-O8G)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5060-o8g/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-dual-rtx5060-o8g-white": {
    "name": "ASUS - Dual GeForce RTX 5060 White OC Edition 8GB GDDR7 Tech Specs (DUAL-RTX5060-O8G-WHITE)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060-o8g-white/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-dual-rtx5060ti-o8g": {
    "name": "ASUS - Dual GeForce RTX 5060 Ti 8GB GDDR7 OC Edition Tech Specs (DUAL-RTX5060TI-O8G)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060ti-o8g/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  },
  "asus-prime-rx9060xt-o16g": {
    "name": "ASUS - Prime Radeon RX 9060 XT 16GB GDDR6 OC Edition Tech Specs (PRIME-RX9060XT-O16G)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rx9060xt-o16g/techspec/",
    "published": "not shown on page",
    "accessed": "2026-10-24"
  }
};

/** Manufacturer specs per product slug, keyed by the row keys in src/lib/compare-rows.ts. */
export const specs: Record<string, Record<string, SpecCell>> = {
  "asus-dual-geforce-rtx-5050-8gb-gddr6-oc": {
    "shaders": {
      "value": 2560,
      "display": "2,560",
      "source": "asus-dual-rtx5050-o8g"
    },
    "boost": {
      "value": 2647,
      "display": "2,647 MHz",
      "source": "asus-dual-rtx5050-o8g",
      "note": "Board default mode"
    },
    "vram": {
      "value": 8,
      "display": "8 GB",
      "source": "asus-dual-rtx5050-o8g"
    },
    "memtype": {
      "value": "GDDR6",
      "display": "GDDR6",
      "source": "asus-dual-rtx5050-o8g"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-dual-rtx5050-o8g"
    },
    "power": {
      "value": 130,
      "display": "130 W",
      "source": "nvidia-rtx5050"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-dual-rtx5050-o8g"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-dual-rtx5050-o8g"
    }
  },
  "asus-prime-geforce-rtx-5050-oc-8gb-gddr6": {
    "shaders": {
      "value": 2560,
      "display": "2,560",
      "source": "asus-prime-rtx5050-o8g"
    },
    "boost": {
      "value": 2677,
      "display": "2,677 MHz",
      "source": "asus-prime-rtx5050-o8g",
      "note": "Board default mode"
    },
    "vram": {
      "value": 8,
      "display": "8 GB",
      "source": "asus-prime-rtx5050-o8g"
    },
    "memtype": {
      "value": "GDDR6",
      "display": "GDDR6",
      "source": "asus-prime-rtx5050-o8g"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-prime-rtx5050-o8g"
    },
    "power": {
      "value": 130,
      "display": "130 W",
      "source": "nvidia-rtx5050"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-prime-rtx5050-o8g"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-prime-rtx5050-o8g"
    }
  },
  "asus-geforce-rtx-5060-prime-8gb-gddr7-oc": {
    "shaders": {
      "value": 3840,
      "display": "3,840",
      "source": "asus-prime-rtx5060-o8g"
    },
    "boost": {
      "value": 2565,
      "display": "2,565 MHz",
      "source": "asus-prime-rtx5060-o8g",
      "note": "Board default mode"
    },
    "vram": {
      "value": 8,
      "display": "8 GB",
      "source": "asus-prime-rtx5060-o8g"
    },
    "memtype": {
      "value": "GDDR7",
      "display": "GDDR7",
      "source": "asus-prime-rtx5060-o8g"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-prime-rtx5060-o8g"
    },
    "power": {
      "value": 145,
      "display": "145 W",
      "source": "nvidia-rtx5060-family"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-prime-rtx5060-o8g"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-prime-rtx5060-o8g"
    }
  },
  "asus-dual-geforce-rtx-5060-white-oc-8gb-gddr7": {
    "shaders": {
      "value": 3840,
      "display": "3,840",
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "boost": {
      "value": 2535,
      "display": "2,535 MHz",
      "source": "asus-dual-rtx5060-o8g-white",
      "note": "Board default mode"
    },
    "vram": {
      "value": 8,
      "display": "8 GB",
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "memtype": {
      "value": "GDDR7",
      "display": "GDDR7",
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "power": {
      "value": 145,
      "display": "145 W",
      "source": "nvidia-rtx5060-family"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-dual-rtx5060-o8g-white"
    }
  },
  "asus-dual-geforce-rtx-5060-ti-8gb-gddr7-oc": {
    "shaders": {
      "value": 4608,
      "display": "4,608",
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "boost": {
      "value": 2602,
      "display": "2,602 MHz",
      "source": "asus-dual-rtx5060ti-o8g",
      "note": "Board default mode"
    },
    "vram": {
      "value": 8,
      "display": "8 GB",
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "memtype": {
      "value": "GDDR7",
      "display": "GDDR7",
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "power": {
      "value": 180,
      "display": "180 W",
      "source": "nvidia-rtx5060-family",
      "note": "One figure for the 8 GB and 16 GB models"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-dual-rtx5060ti-o8g"
    }
  },
  "asus-radeon-rx-9060-xt-prime-16gb-oc": {
    "shaders": {
      "value": 2048,
      "display": "2,048",
      "source": "asus-prime-rx9060xt-o16g"
    },
    "boost": {
      "value": 3310,
      "display": "3,310 MHz",
      "source": "asus-prime-rx9060xt-o16g",
      "note": "Board default mode"
    },
    "vram": {
      "value": 16,
      "display": "16 GB",
      "source": "asus-prime-rx9060xt-o16g"
    },
    "memtype": {
      "value": "GDDR6",
      "display": "GDDR6",
      "source": "asus-prime-rx9060xt-o16g"
    },
    "bus": {
      "value": 128,
      "display": "128-bit",
      "source": "asus-prime-rx9060xt-o16g"
    },
    "power": {
      "value": 160,
      "display": "160 W",
      "source": "amd-rx9060xt"
    },
    "psu": {
      "value": 550,
      "display": "550 W",
      "source": "asus-prime-rx9060xt-o16g"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "asus-prime-rx9060xt-o16g"
    }
  },
  "gigabyte-geforce-rtx-3050-windforce-oc-6g": {
    "shaders": {
      "value": 2304,
      "display": "2,304",
      "source": "nvidia-rtx3050"
    },
    "boost": {
      "value": 1470,
      "display": "1,470 MHz",
      "source": "nvidia-rtx3050",
      "note": "Chip maker reference"
    },
    "vram": {
      "value": 6,
      "display": "6 GB",
      "source": "nvidia-rtx3050"
    },
    "memtype": {
      "value": "GDDR6",
      "display": "GDDR6",
      "source": "nvidia-rtx3050"
    },
    "bus": {
      "value": 96,
      "display": "96-bit",
      "source": "nvidia-rtx3050"
    },
    "power": {
      "value": 70,
      "display": "70 W",
      "source": "nvidia-rtx3050"
    },
    "psu": {
      "value": 300,
      "display": "300 W",
      "source": "nvidia-rtx3050"
    },
    "pcie": {
      "value": "PCIe 4.0",
      "display": "PCIe 4.0",
      "source": "nvidia-rtx3050"
    }
  },
  "pny-geforce-rtx-2060-xlr8-oc-6gb-gddr6": {
    "shaders": {
      "value": 1920,
      "display": "1,920",
      "source": "nvidia-compare",
      "note": "6 GB variant"
    },
    "boost": {
      "value": 1680,
      "display": "1,680 MHz",
      "source": "nvidia-compare",
      "note": "Chip maker reference"
    },
    "vram": {
      "value": 6,
      "display": "6 GB",
      "source": "nvidia-compare"
    },
    "memtype": {
      "value": "GDDR6",
      "display": "GDDR6",
      "source": "nvidia-compare"
    },
    "bus": {
      "value": 192,
      "display": "192-bit",
      "source": "nvidia-compare"
    },
    "power": {
      "value": 160,
      "display": "160 W",
      "source": "nvidia-compare",
      "note": "6 GB model"
    },
    "psu": {
      "value": 500,
      "display": "500 W",
      "source": "nvidia-compare"
    },
    "pcie": {
      "value": "PCIe 3.0",
      "display": "PCIe 3.0",
      "source": "nvidia-compare"
    }
  },
  "amd-ryzen-5-5600x": {
    "cores": {
      "value": 6,
      "display": "6",
      "source": "amd-5600x"
    },
    "threads": {
      "value": 12,
      "display": "12",
      "source": "amd-5600x"
    },
    "base": {
      "value": 3.7,
      "display": "3.7 GHz",
      "source": "amd-5600x"
    },
    "boost": {
      "value": 4.6,
      "display": "4.6 GHz",
      "source": "amd-5600x"
    },
    "cache": {
      "value": 32.0,
      "display": "32 MB",
      "source": "amd-5600x"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-5600x"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-5600x"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-5600x"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-5600x"
    },
    "pcie": {
      "value": "PCIe 4.0",
      "display": "PCIe 4.0",
      "source": "amd-5600x"
    }
  },
  "amd-ryzen-5-4500": {
    "cores": {
      "value": 6,
      "display": "6",
      "source": "amd-4500"
    },
    "threads": {
      "value": 12,
      "display": "12",
      "source": "amd-4500"
    },
    "base": {
      "value": 3.6,
      "display": "3.6 GHz",
      "source": "amd-4500"
    },
    "boost": {
      "value": 4.1,
      "display": "4.1 GHz",
      "source": "amd-4500"
    },
    "cache": {
      "value": 8.0,
      "display": "8 MB",
      "source": "amd-4500"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-4500"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-4500"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-4500"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-4500"
    },
    "pcie": {
      "value": "PCIe 3.0",
      "display": "PCIe 3.0",
      "source": "amd-4500"
    }
  },
  "amd-ryzen-5-9600x": {
    "cores": {
      "value": 6,
      "display": "6",
      "source": "amd-9600x"
    },
    "threads": {
      "value": 12,
      "display": "12",
      "source": "amd-9600x"
    },
    "base": {
      "value": 3.9,
      "display": "3.9 GHz",
      "source": "amd-9600x"
    },
    "boost": {
      "value": 5.4,
      "display": "5.4 GHz",
      "source": "amd-9600x"
    },
    "cache": {
      "value": 32.0,
      "display": "32 MB",
      "source": "amd-9600x"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-9600x"
    },
    "socket": {
      "value": "AM5",
      "display": "AM5",
      "source": "amd-9600x"
    },
    "igpu": {
      "value": "AMD Radeon Graphics",
      "display": "AMD Radeon Graphics",
      "source": "amd-9600x"
    },
    "memory": {
      "value": "DDR5",
      "display": "DDR5",
      "source": "amd-9600x"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "amd-9600x"
    }
  },
  "amd-ryzen-7-5800x": {
    "cores": {
      "value": 8,
      "display": "8",
      "source": "amd-5800x"
    },
    "threads": {
      "value": 16,
      "display": "16",
      "source": "amd-5800x"
    },
    "base": {
      "value": 3.8,
      "display": "3.8 GHz",
      "source": "amd-5800x"
    },
    "boost": {
      "value": 4.7,
      "display": "4.7 GHz",
      "source": "amd-5800x"
    },
    "cache": {
      "value": 32.0,
      "display": "32 MB",
      "source": "amd-5800x"
    },
    "tdp": {
      "value": 105,
      "display": "105 W",
      "source": "amd-5800x"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-5800x"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-5800x"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-5800x"
    },
    "pcie": {
      "value": "PCIe 4.0",
      "display": "PCIe 4.0",
      "source": "amd-5800x"
    }
  },
  "amd-ryzen-3-3100": {
    "cores": {
      "value": 4,
      "display": "4",
      "source": "amd-3100"
    },
    "threads": {
      "value": 8,
      "display": "8",
      "source": "amd-3100"
    },
    "base": {
      "value": 3.6,
      "display": "3.6 GHz",
      "source": "amd-3100"
    },
    "boost": {
      "value": 3.9,
      "display": "3.9 GHz",
      "source": "amd-3100"
    },
    "cache": {
      "value": 16.0,
      "display": "16 MB",
      "source": "amd-3100"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-3100"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-3100"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-3100"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-3100"
    },
    "pcie": {
      "value": "PCIe 4.0",
      "display": "PCIe 4.0",
      "source": "amd-3100"
    }
  },
  "amd-ryzen-3-2200g": {
    "cores": {
      "value": 4,
      "display": "4",
      "source": "amd-2200g"
    },
    "threads": {
      "value": 4,
      "display": "4",
      "source": "amd-2200g"
    },
    "base": {
      "value": 3.5,
      "display": "3.5 GHz",
      "source": "amd-2200g"
    },
    "boost": {
      "value": 3.7,
      "display": "3.7 GHz",
      "source": "amd-2200g"
    },
    "cache": {
      "value": 4.0,
      "display": "4 MB",
      "source": "amd-2200g"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-2200g"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-2200g"
    },
    "igpu": {
      "value": "Radeon Vega 8 Graphics",
      "display": "Radeon Vega 8 Graphics",
      "source": "amd-2200g"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-2200g"
    },
    "pcie": {
      "value": "PCIe 3.0 x8",
      "display": "PCIe 3.0 x8",
      "source": "amd-2200g"
    }
  },
  "amd-ryzen-3-4100": {
    "cores": {
      "value": 4,
      "display": "4",
      "source": "amd-4100"
    },
    "threads": {
      "value": 8,
      "display": "8",
      "source": "amd-4100"
    },
    "base": {
      "value": 3.8,
      "display": "3.8 GHz",
      "source": "amd-4100"
    },
    "boost": {
      "value": 4.0,
      "display": "4 GHz",
      "source": "amd-4100"
    },
    "cache": {
      "value": 4.0,
      "display": "4 MB",
      "source": "amd-4100"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-4100"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-4100"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-4100"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-4100"
    },
    "pcie": {
      "value": "PCIe 3.0",
      "display": "PCIe 3.0",
      "source": "amd-4100"
    }
  },
  "amd-ryzen-7-5700x": {
    "cores": {
      "value": 8,
      "display": "8",
      "source": "amd-5700x"
    },
    "threads": {
      "value": 16,
      "display": "16",
      "source": "amd-5700x"
    },
    "base": {
      "value": 3.4,
      "display": "3.4 GHz",
      "source": "amd-5700x"
    },
    "boost": {
      "value": 4.6,
      "display": "4.6 GHz",
      "source": "amd-5700x"
    },
    "cache": {
      "value": 32.0,
      "display": "32 MB",
      "source": "amd-5700x"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-5700x"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-5700x"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-5700x"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-5700x"
    },
    "pcie": {
      "value": "PCIe 4.0",
      "display": "PCIe 4.0",
      "source": "amd-5700x"
    }
  },
  "amd-ryzen-5-5500": {
    "cores": {
      "value": 6,
      "display": "6",
      "source": "amd-5500"
    },
    "threads": {
      "value": 12,
      "display": "12",
      "source": "amd-5500"
    },
    "base": {
      "value": 3.6,
      "display": "3.6 GHz",
      "source": "amd-5500"
    },
    "boost": {
      "value": 4.2,
      "display": "4.2 GHz",
      "source": "amd-5500"
    },
    "cache": {
      "value": 16.0,
      "display": "16 MB",
      "source": "amd-5500"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-5500"
    },
    "socket": {
      "value": "AM4",
      "display": "AM4",
      "source": "amd-5500"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "amd-5500"
    },
    "memory": {
      "value": "DDR4",
      "display": "DDR4",
      "source": "amd-5500"
    },
    "pcie": {
      "value": "PCIe 3.0",
      "display": "PCIe 3.0",
      "source": "amd-5500"
    }
  },
  "amd-ryzen-5-7600": {
    "cores": {
      "value": 6,
      "display": "6",
      "source": "amd-7600"
    },
    "threads": {
      "value": 12,
      "display": "12",
      "source": "amd-7600"
    },
    "base": {
      "value": 3.8,
      "display": "3.8 GHz",
      "source": "amd-7600"
    },
    "boost": {
      "value": 5.1,
      "display": "5.1 GHz",
      "source": "amd-7600"
    },
    "cache": {
      "value": 32.0,
      "display": "32 MB",
      "source": "amd-7600"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "amd-7600"
    },
    "socket": {
      "value": "AM5",
      "display": "AM5",
      "source": "amd-7600"
    },
    "igpu": {
      "value": "AMD Radeon Graphics",
      "display": "AMD Radeon Graphics",
      "source": "amd-7600"
    },
    "memory": {
      "value": "DDR5",
      "display": "DDR5",
      "source": "amd-7600"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "amd-7600"
    }
  },
  "amd-ryzen-7-7800x3d": {
    "cores": {
      "value": 8,
      "display": "8",
      "source": "amd-7800x3d"
    },
    "threads": {
      "value": 16,
      "display": "16",
      "source": "amd-7800x3d"
    },
    "base": {
      "value": 4.2,
      "display": "4.2 GHz",
      "source": "amd-7800x3d"
    },
    "boost": {
      "value": 5.0,
      "display": "5 GHz",
      "source": "amd-7800x3d"
    },
    "cache": {
      "value": 96.0,
      "display": "96 MB",
      "source": "amd-7800x3d"
    },
    "tdp": {
      "value": 120,
      "display": "120 W",
      "source": "amd-7800x3d"
    },
    "socket": {
      "value": "AM5",
      "display": "AM5",
      "source": "amd-7800x3d"
    },
    "igpu": {
      "value": "AMD Radeon Graphics",
      "display": "AMD Radeon Graphics",
      "source": "amd-7800x3d"
    },
    "memory": {
      "value": "DDR5",
      "display": "DDR5",
      "source": "amd-7800x3d"
    },
    "pcie": {
      "value": "PCIe 5.0",
      "display": "PCIe 5.0",
      "source": "amd-7800x3d"
    }
  },
  "intel-core-ultra-5-245kf": {
    "cores": {
      "value": 14,
      "display": "14 (6P + 8E)",
      "source": "intel-245kf"
    },
    "threads": {
      "value": 14,
      "display": "14",
      "source": "intel-245kf"
    },
    "base": {
      "value": 4.2,
      "display": "4.2 GHz",
      "source": "intel-245kf",
      "note": "P-core base"
    },
    "boost": {
      "value": 5.2,
      "display": "5.2 GHz",
      "source": "intel-245kf"
    },
    "cache": {
      "value": 24.0,
      "display": "24 MB",
      "source": "intel-245kf",
      "note": "Intel Smart Cache"
    },
    "tdp": {
      "value": 125,
      "display": "125 W",
      "source": "intel-245kf",
      "note": "Processor Base Power"
    },
    "maxpower": {
      "value": 159,
      "display": "159 W",
      "source": "intel-245kf"
    },
    "socket": {
      "value": "LGA 1851",
      "display": "LGA 1851",
      "source": "intel-245kf"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "intel-245kf"
    },
    "memory": {
      "value": "DDR5",
      "display": "DDR5",
      "source": "intel-245kf"
    },
    "pcie": {
      "value": "PCIe 5.0 / 4.0",
      "display": "PCIe 5.0 / 4.0",
      "source": "intel-245kf"
    }
  },
  "intel-core-i9-14900k": {
    "cores": {
      "value": 24,
      "display": "24 (8P + 16E)",
      "source": "intel-14900k"
    },
    "threads": {
      "value": 32,
      "display": "32",
      "source": "intel-14900k"
    },
    "base": {
      "value": 3.2,
      "display": "3.2 GHz",
      "source": "intel-14900k",
      "note": "P-core base"
    },
    "boost": {
      "value": 6.0,
      "display": "6 GHz",
      "source": "intel-14900k"
    },
    "cache": {
      "value": 36.0,
      "display": "36 MB",
      "source": "intel-14900k",
      "note": "Intel Smart Cache"
    },
    "tdp": {
      "value": 125,
      "display": "125 W",
      "source": "intel-14900k",
      "note": "Processor Base Power"
    },
    "maxpower": {
      "value": 253,
      "display": "253 W",
      "source": "intel-14900k"
    },
    "socket": {
      "value": "LGA 1700",
      "display": "LGA 1700",
      "source": "intel-14900k"
    },
    "igpu": {
      "value": "Intel UHD Graphics 770",
      "display": "Intel UHD Graphics 770",
      "source": "intel-14900k"
    },
    "memory": {
      "value": "DDR5 / DDR4",
      "display": "DDR5 / DDR4",
      "source": "intel-14900k"
    },
    "pcie": {
      "value": "PCIe 5.0 / 4.0",
      "display": "PCIe 5.0 / 4.0",
      "source": "intel-14900k"
    }
  },
  "intel-core-i5-14400f": {
    "cores": {
      "value": 10,
      "display": "10 (6P + 4E)",
      "source": "intel-14400f"
    },
    "threads": {
      "value": 16,
      "display": "16",
      "source": "intel-14400f"
    },
    "base": {
      "value": 2.5,
      "display": "2.5 GHz",
      "source": "intel-14400f",
      "note": "P-core base"
    },
    "boost": {
      "value": 4.7,
      "display": "4.7 GHz",
      "source": "intel-14400f"
    },
    "cache": {
      "value": 20.0,
      "display": "20 MB",
      "source": "intel-14400f",
      "note": "Intel Smart Cache"
    },
    "tdp": {
      "value": 65,
      "display": "65 W",
      "source": "intel-14400f",
      "note": "Processor Base Power"
    },
    "maxpower": {
      "value": 148,
      "display": "148 W",
      "source": "intel-14400f"
    },
    "socket": {
      "value": "LGA 1700",
      "display": "LGA 1700",
      "source": "intel-14400f"
    },
    "igpu": {
      "value": "None",
      "display": "None",
      "source": "intel-14400f"
    },
    "memory": {
      "value": "DDR5 / DDR4",
      "display": "DDR5 / DDR4",
      "source": "intel-14400f"
    },
    "pcie": {
      "value": "PCIe 5.0 / 4.0",
      "display": "PCIe 5.0 / 4.0",
      "source": "intel-14400f"
    }
  }
};

/**
 * Published performance per product slug.
 * GPUs: average fps per resolution (raster-* and rt-*), and index = % of an RTX 5090 at 1440p Ultra raster.
 * CPUs: Tom's Hardware relative scores in %, gaming (1080p), single and multi (threaded apps).
 */
export const performance: Record<string, Record<string, PerfCell>> = {
  "asus-dual-geforce-rtx-5050-8gb-gddr6-oc": {
    "raster-1080": {
      "value": 69.3,
      "shownAs": "34.0% (69.3)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 45.2,
      "shownAs": "27.1% (45.2)",
      "source": "th-gpu"
    },
    "index": {
      "value": 27.1,
      "shownAs": "27.1% (45.2)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 17.0,
      "shownAs": "15.4% (17.0)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 31.2,
      "shownAs": "24.9% (31.2)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 18.7,
      "shownAs": "18.5% (18.7)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 6.2,
      "shownAs": "9.6% (6.2)",
      "source": "th-gpu"
    }
  },
  "asus-prime-geforce-rtx-5050-oc-8gb-gddr6": {
    "raster-1080": {
      "value": 69.3,
      "shownAs": "34.0% (69.3)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 45.2,
      "shownAs": "27.1% (45.2)",
      "source": "th-gpu"
    },
    "index": {
      "value": 27.1,
      "shownAs": "27.1% (45.2)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 17.0,
      "shownAs": "15.4% (17.0)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 31.2,
      "shownAs": "24.9% (31.2)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 18.7,
      "shownAs": "18.5% (18.7)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 6.2,
      "shownAs": "9.6% (6.2)",
      "source": "th-gpu"
    }
  },
  "asus-geforce-rtx-5060-prime-8gb-gddr7-oc": {
    "raster-1080": {
      "value": 88.5,
      "shownAs": "43.4% (88.5)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 59.8,
      "shownAs": "35.8% (59.8)",
      "source": "th-gpu"
    },
    "index": {
      "value": 35.8,
      "shownAs": "35.8% (59.8)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 21.8,
      "shownAs": "19.6% (21.8)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 40.9,
      "shownAs": "32.6% (40.9)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 24.6,
      "shownAs": "24.4% (24.6)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 6.8,
      "shownAs": "10.7% (6.8)",
      "source": "th-gpu"
    }
  },
  "asus-dual-geforce-rtx-5060-white-oc-8gb-gddr7": {
    "raster-1080": {
      "value": 88.5,
      "shownAs": "43.4% (88.5)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 59.8,
      "shownAs": "35.8% (59.8)",
      "source": "th-gpu"
    },
    "index": {
      "value": 35.8,
      "shownAs": "35.8% (59.8)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 21.8,
      "shownAs": "19.6% (21.8)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 40.9,
      "shownAs": "32.6% (40.9)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 24.6,
      "shownAs": "24.4% (24.6)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 6.8,
      "shownAs": "10.7% (6.8)",
      "source": "th-gpu"
    }
  },
  "asus-dual-geforce-rtx-5060-ti-8gb-gddr7-oc": {
    "raster-1080": {
      "value": 100.4,
      "shownAs": "49.3% (100.4)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 68.6,
      "shownAs": "41.0% (68.6)",
      "source": "th-gpu"
    },
    "index": {
      "value": 41.0,
      "shownAs": "41.0% (68.6)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 28.1,
      "shownAs": "25.4% (28.1)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 46.0,
      "shownAs": "36.6% (46.0)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 26.6,
      "shownAs": "26.3% (26.6)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 7.2,
      "shownAs": "11.3% (7.2)",
      "source": "th-gpu"
    }
  },
  "asus-radeon-rx-9060-xt-prime-16gb-oc": {
    "raster-1080": {
      "value": 98.3,
      "shownAs": "48.2% (98.3)",
      "source": "th-gpu"
    },
    "raster-1440": {
      "value": 67.3,
      "shownAs": "40.2% (67.3)",
      "source": "th-gpu"
    },
    "index": {
      "value": 40.2,
      "shownAs": "40.2% (67.3)",
      "source": "th-gpu"
    },
    "raster-4k": {
      "value": 35.2,
      "shownAs": "31.7% (35.2)",
      "source": "th-gpu"
    },
    "rt-1080": {
      "value": 45.3,
      "shownAs": "36.0% (45.3)",
      "source": "th-gpu"
    },
    "rt-1440": {
      "value": 31.0,
      "shownAs": "30.8% (31.0)",
      "source": "th-gpu"
    },
    "rt-4k": {
      "value": 14.9,
      "shownAs": "23.3% (14.9)",
      "source": "th-gpu"
    }
  },
  "amd-ryzen-5-9600x": {
    "gaming": {
      "value": 72.6,
      "shownAs": "72.6%",
      "source": "th-cpu"
    },
    "single": {
      "value": 89.0,
      "shownAs": "89% / 88.9%",
      "source": "th-cpu"
    },
    "multi": {
      "value": 38.2,
      "shownAs": "38.2% / 40.1%",
      "source": "th-cpu"
    }
  },
  "amd-ryzen-7-5700x": {
    "single": {
      "value": 67.0,
      "shownAs": "67%",
      "source": "th-cpu"
    },
    "multi": {
      "value": 29.5,
      "shownAs": "29.5%",
      "source": "th-cpu"
    }
  },
  "amd-ryzen-5-5500": {
    "single": {
      "value": 60.0,
      "shownAs": "60%",
      "source": "th-cpu"
    },
    "multi": {
      "value": 21.9,
      "shownAs": "21.9%",
      "source": "th-cpu"
    }
  },
  "amd-ryzen-7-7800x3d": {
    "gaming": {
      "value": 85.6,
      "shownAs": "85.6%",
      "source": "th-cpu"
    },
    "single": {
      "value": 77.3,
      "shownAs": "77.3%",
      "source": "th-cpu"
    },
    "multi": {
      "value": 42.8,
      "shownAs": "42.8%",
      "source": "th-cpu"
    }
  },
  "intel-core-i9-14900k": {
    "gaming": {
      "value": 78.2,
      "shownAs": "78.2%",
      "source": "th-cpu"
    },
    "single": {
      "value": 95.4,
      "shownAs": "95.4%",
      "source": "th-cpu"
    },
    "multi": {
      "value": 80.7,
      "shownAs": "80.7%",
      "source": "th-cpu"
    }
  }
};
