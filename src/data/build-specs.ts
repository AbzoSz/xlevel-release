// Compatibility specs for the PC builder (/build), each read from the manufacturer's own page (or Open Icecat) on the
// date in its source. Nothing is estimated: a part without a figure here makes its check say "Couldn't verify".
// CPU socket and power and GPU board power come from benchmarks.ts (same rule); RAM type and module count, and a
// drive's M.2 or 2.5" form, come from the product's own listing (they are what the product is, e.g. "2x16GB DDR5").

export type BuildSource = { name: string; url: string; accessed: string };
export type BuildCell<T> = { value: T; source: string };

export type BuildSpec = {
  /** motherboard */
  socket?: BuildCell<string>;
  memoryType?: BuildCell<"DDR4" | "DDR5">;
  memorySlots?: BuildCell<number>;
  formFactor?: BuildCell<string>;
  m2Slots?: BuildCell<number>;
  /** graphics card */
  lengthMm?: BuildCell<number>;
  powerConnectors?: BuildCell<string>;
  /** CPU cooler */
  heightMm?: BuildCell<number>;
  sockets?: BuildCell<string[]>;
  /** processor (only where benchmarks.ts has none) */
  tdpW?: BuildCell<number>;
};

export const buildSources: Record<string, BuildSource> = {
  "asus-b850m-max-gaming-wifi-ts": {
    "name": "ASUS - B850M MAX GAMING WIFI (B850M MAX GAMING WIFI - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/others/b850m-max-gaming-wifi/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-a520m-k-ts": {
    "name": "ASUS - PRIME A520M-K (PRIME A520M-K - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-a520m-k/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-a620m-k-ts": {
    "name": "ASUS - PRIME A620M-K (PRIME A620M-K - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-a620m-k/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b550m-k-argb-ts": {
    "name": "ASUS - PRIME B550M-K ARGB (PRIME B550M-K ARGB - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b550m-k-argb/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b650m-a-ii-csm-ts": {
    "name": "ASUS - PRIME B650M-A II-CSM (PRIME B650M-A II-CSM - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b650m-a-ii-csm/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b760-plus-ts": {
    "name": "ASUS - PRIME B760-PLUS (PRIME B760-PLUS - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b760-plus/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b760m-a-d4-csm-ts": {
    "name": "ASUS - PRIME B760M-A D4-CSM (PRIME B760M-A D4-CSM - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b760m-a-d4-csm/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b760m-a-wifi-ts": {
    "name": "ASUS - PRIME B760M-A WIFI (PRIME B760M-A WIFI - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b760m-a-wifi/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-b850m-a-wifi-ts": {
    "name": "ASUS - PRIME B850M-A WIFI (PRIME B850M-A WIFI - Tech Specs｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/prime/prime-b850m-a-wifi/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-rog-strix-z790-e-gaming-wifi-spec": {
    "name": "ASUS - ROG STRIX Z790-E GAMING WIFI (ROG STRIX Z790-E GAMING WIFI | ROG Strix | Gaming Motherboards｜ROG Global)",
    "url": "https://rog.asus.com/motherboards/rog-strix/rog-strix-z790-e-gaming-wifi-model/spec/",
    "accessed": "2026-10-25"
  },
  "asus-tuf-gaming-b450m-pro-ii-overview": {
    "name": "ASUS - TUF GAMING B450M-PRO II (TUF GAMING B450M-PRO II｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b450m-pro-ii/",
    "accessed": "2026-10-25"
  },
  "icecat-asus-tuf-gaming-b450m-pro-ii": {
    "name": "Open Icecat - ASUS TUF GAMING B450M-PRO II AMD B450 Socket AM4 micro ATX (90MB1610-M0EAY0, Icecat ID 86090163)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&GTIN=4718017924665",
    "accessed": "2026-10-25"
  },
  "asus-tuf-gaming-b550-plus-wifi-ii-ts": {
    "name": "ASUS - TUF GAMING B550-PLUS WIFI II (TUF GAMING B550-PLUS WIFI II｜Motherboards｜ASUS Global - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b550-plus-wifi-ii/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-tuf-gaming-b550-plus-wifi-ii-overview": {
    "name": "ASUS - TUF GAMING B550-PLUS WIFI II (TUF GAMING B550-PLUS WIFI II｜Motherboards｜ASUS Global)",
    "url": "https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b550-plus-wifi-ii/",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-a520m-k-v2": {
    "name": "Open Icecat - GIGABYTE A520M K V2 Motherboard (Icecat ID 109251434)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&GTIN=4719331852771",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b550-gaming-x-v2": {
    "name": "Open Icecat - GIGABYTE - B550 GAMING X V2 (GIGABYTE B550 Gaming X V2 Motherboard, Icecat ID 87315949)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B550+GAMING+X+V2",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b550m-k": {
    "name": "Open Icecat - GIGABYTE - B550M K (GIGABYTE B550M K Motherboard, Icecat ID 109117083)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B550M+K",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b760m-ds3h-gen5": {
    "name": "Open Icecat - GIGABYTE - B760M DS3H GEN5 (GIGABYTE B760M DS3H GEN5 Motherboard, Icecat ID 132096036)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B760M+DS3H+GEN5",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b840m-eagle-wifi6": {
    "name": "Open Icecat - GIGABYTE - B840M EAGLE WIFI6 (GIGABYTE B840M EAGLE WIFI6 Motherboard, Icecat ID 130955654)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B840M+EAGLE+WIFI6",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b850-eagle-wifi7-ice": {
    "name": "Open Icecat - GIGABYTE - B850 EAGLE WIFI7 ICE (GIGABYTE B850 EAGLE WIFI7 ICE Motherboard, Icecat ID 130519879)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B850+EAGLE+WIFI7+ICE",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b850-gaming-x-wifi6e": {
    "name": "Open Icecat - GIGABYTE - B850 GAMING X WIFI6E (GIGABYTE B850 GAMING X WIFI6E Motherboard, Icecat ID 124830473)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B850+GAMING+X+WIFI6E",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-b860m-aorus-elite-wifi6e": {
    "name": "Open Icecat - GIGABYTE - B860M A ELITE WIFI6E (GIGABYTE B860M AORUS ELITE WIFI6E Motherboard, Icecat ID 124830484)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=B860M+A+ELITE+WIFI6E",
    "accessed": "2026-10-25"
  },
  "icecat-gigabyte-h610m-k-ddr4": {
    "name": "Open Icecat - GIGABYTE - H610M K DDR4 (GIGABYTE H610M K DDR4 Motherboard, Icecat ID 107739846)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=Gigabyte&ProductCode=H610M+K+DDR4",
    "accessed": "2026-10-25"
  },
  "icecat-msi-b550m-pro-vdh-ddr4": {
    "name": "Open Icecat - MSI - B550M PRO-VDH (MSI B550M PRO-VDH motherboard AMD B550 Socket AM4 micro ATX, Icecat ID 86204226)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=MSI&ProductCode=B550M+PRO-VDH",
    "accessed": "2026-10-25"
  },
  "icecat-msi-mag-a520m-vector-wifi": {
    "name": "Open Icecat - MSI - MAG A520M VECTOR WIFI (MSI MAG A520M VECTOR WIFI motherboard AMD A520 Socket AM4 micro ATX, Icecat ID 81630674)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=MSI&ProductCode=MAG+A520M+VECTOR+WIFI",
    "accessed": "2026-10-25"
  },
  "icecat-msi-pro-b650m-p": {
    "name": "Open Icecat - MSI - PRO B650M-P (MSI PRO B650M-P motherboard AMD B650 Socket AM5 micro ATX, Icecat ID 112868591)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=MSI&ProductCode=PRO+B650M-P",
    "accessed": "2026-10-25"
  },
  "icecat-msi-pro-b760m-p": {
    "name": "Open Icecat - MSI - PRO B760M-P (MSI PRO B760M-P motherboard Intel B760 LGA 1700 micro ATX, Icecat ID 109826979)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=MSI&ProductCode=PRO+B760M-P",
    "accessed": "2026-10-25"
  },
  "icecat-msi-pro-h610m-e-ddr4": {
    "name": "Open Icecat - MSI - PRO H610M-E DDR4 (MSI PRO H610M-E DDR4 motherboard Intel H610 LGA 1700 micro ATX, Icecat ID 101740993)",
    "url": "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en&Brand=MSI&ProductCode=PRO+H610M-E+DDR4",
    "accessed": "2026-10-25"
  },
  "asus-dual-rtx5050-o8g": {
    "name": "ASUS - DUAL-RTX5050-O8G (ASUS Dual GeForce RTX 5050 8GB GDDR6 OC Edition - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5050-o8g/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-rtx5050-o8g": {
    "name": "ASUS - PRIME-RTX5050-O8G (ASUS Prime GeForce RTX 5050 8GB GDDR6 OC Edition - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5050-o8g/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-rtx5060-o8g": {
    "name": "ASUS - PRIME-RTX5060-O8G (ASUS Prime GeForce RTX 5060 OC Edition 8GB GDDR7 - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5060-o8g/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-dual-rtx5060-o8g-white": {
    "name": "ASUS - DUAL-RTX5060-O8G-WHITE (ASUS Dual GeForce RTX 5060 White OC Edition 8GB GDDR7 - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060-o8g-white/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-dual-rtx5060ti-o8g": {
    "name": "ASUS - DUAL-RTX5060TI-O8G (ASUS Dual GeForce RTX 5060 Ti 8GB GDDR7 OC Edition - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060ti-o8g/techspec/",
    "accessed": "2026-10-25"
  },
  "asus-prime-rx9060xt-o16g": {
    "name": "ASUS - PRIME-RX9060XT-O16G (ASUS Prime Radeon RX 9060 XT OC Edition 16GB GDDR6 - Tech Specs)",
    "url": "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rx9060xt-o16g/techspec/",
    "accessed": "2026-10-25"
  },
  "icecat-gv-n3050wf2oc-6gd": {
    "name": "Open Icecat - GIGABYTE GV-N3050WF2OC-6GD (GIGABYTE GeForce RTX 3050 WINDFORCE OC 6G NVIDIA 6 GB GDDR6, Icecat ID 120552264)",
    "url": "https://live.icecat.biz/api?lang=en&shopname=openicecat-live&Brand=Gigabyte&ProductCode=GV-N3050WF2OC-6GD",
    "accessed": "2026-10-25"
  },
  "pny-rtx2060-xlr8-dual": {
    "name": "PNY - VCG20606DFPPB-O (PNY GeForce RTX 2060 6GB XLR8 Gaming Overclocked Edition, Dual Fan)",
    "url": "https://www.pny.com/GeForce-RTX-2060-6GB-XLR8-Gaming-Overclocked",
    "accessed": "2026-10-25"
  },
  "icecat-msi-mag-corefrozr-aa13": {
    "name": "Open Icecat - MSI MAG COREFROZR AA13 (MSI MAG COREFROZR AA13 computer cooling system Processor Air cooler 12 cm Black, Icecat ID 132954094)",
    "url": "https://live.icecat.biz/api?lang=en&shopname=openicecat-live&Brand=MSI&ProductCode=MAG%20COREFROZR%20AA13",
    "accessed": "2026-10-25"
  },
  "amd-specs-zh-cn": {
    "name": "AMD - Ryzen 5 3500X (Processor Specifications, amd.com zh-cn spec database)",
    "url": "https://www.amd.com/zh-cn/products/specifications/processors.html",
    "accessed": "2026-10-25"
  }
};

/**
 * Left unverified on purpose: asus-prime-b760-plus, asus-prime-b760m-a-wifi and msi-pro-b760m-p each have a same-named
 * DDR4 variant and the listing doesn't say which one is stocked, so their memory type is omitted. Also missing:
 * the GIGABYTE RTX 3050's power connectors and the PNY RTX 2060's length (PNY sells a 168 mm and a 235 mm version).
 */
export const buildSpecs: Record<string, BuildSpec> = {
  "asus-b850m-max-gaming-wifi": {
    "socket": {
      "value": "AM5",
      "source": "asus-b850m-max-gaming-wifi-ts"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "asus-b850m-max-gaming-wifi-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-b850m-max-gaming-wifi-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-b850m-max-gaming-wifi-ts"
    },
    "m2Slots": {
      "value": 3,
      "source": "asus-b850m-max-gaming-wifi-ts"
    }
  },
  "asus-prime-a520m-k": {
    "socket": {
      "value": "AM4",
      "source": "asus-prime-a520m-k-ts"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "asus-prime-a520m-k-ts"
    },
    "memorySlots": {
      "value": 2,
      "source": "asus-prime-a520m-k-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-a520m-k-ts"
    },
    "m2Slots": {
      "value": 1,
      "source": "asus-prime-a520m-k-ts"
    }
  },
  "asus-prime-a620m-k": {
    "socket": {
      "value": "AM5",
      "source": "asus-prime-a620m-k-ts"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "asus-prime-a620m-k-ts"
    },
    "memorySlots": {
      "value": 2,
      "source": "asus-prime-a620m-k-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-a620m-k-ts"
    },
    "m2Slots": {
      "value": 1,
      "source": "asus-prime-a620m-k-ts"
    }
  },
  "asus-prime-b550m-k-argb": {
    "socket": {
      "value": "AM4",
      "source": "asus-prime-b550m-k-argb-ts"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "asus-prime-b550m-k-argb-ts"
    },
    "memorySlots": {
      "value": 2,
      "source": "asus-prime-b550m-k-argb-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-b550m-k-argb-ts"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-prime-b550m-k-argb-ts"
    }
  },
  "asus-prime-b650m-a-ii-csm": {
    "socket": {
      "value": "AM5",
      "source": "asus-prime-b650m-a-ii-csm-ts"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "asus-prime-b650m-a-ii-csm-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-prime-b650m-a-ii-csm-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-b650m-a-ii-csm-ts"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-prime-b650m-a-ii-csm-ts"
    }
  },
  "asus-prime-b760-plus": {
    "socket": {
      "value": "LGA1700",
      "source": "asus-prime-b760-plus-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-prime-b760-plus-ts"
    },
    "formFactor": {
      "value": "ATX",
      "source": "asus-prime-b760-plus-ts"
    },
    "m2Slots": {
      "value": 3,
      "source": "asus-prime-b760-plus-ts"
    }
  },
  "asus-prime-b760m-a-d4-csm": {
    "socket": {
      "value": "LGA1700",
      "source": "asus-prime-b760m-a-d4-csm-ts"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "asus-prime-b760m-a-d4-csm-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-prime-b760m-a-d4-csm-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-b760m-a-d4-csm-ts"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-prime-b760m-a-d4-csm-ts"
    }
  },
  "asus-prime-b760m-a-wifi": {
    "socket": {
      "value": "LGA1700",
      "source": "asus-prime-b760m-a-wifi-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-prime-b760m-a-wifi-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-b760m-a-wifi-ts"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-prime-b760m-a-wifi-ts"
    }
  },
  "asus-prime-b850m-a-wifi": {
    "socket": {
      "value": "AM5",
      "source": "asus-prime-b850m-a-wifi-ts"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "asus-prime-b850m-a-wifi-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-prime-b850m-a-wifi-ts"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "asus-prime-b850m-a-wifi-ts"
    },
    "m2Slots": {
      "value": 3,
      "source": "asus-prime-b850m-a-wifi-ts"
    }
  },
  "asus-rog-strix-z790-e-gaming-wifi": {
    "socket": {
      "value": "LGA1700",
      "source": "asus-rog-strix-z790-e-gaming-wifi-spec"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "asus-rog-strix-z790-e-gaming-wifi-spec"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-rog-strix-z790-e-gaming-wifi-spec"
    },
    "formFactor": {
      "value": "ATX",
      "source": "asus-rog-strix-z790-e-gaming-wifi-spec"
    },
    "m2Slots": {
      "value": 5,
      "source": "asus-rog-strix-z790-e-gaming-wifi-spec"
    }
  },
  "asus-tuf-gaming-b450m-pro-ii": {
    "socket": {
      "value": "AM4",
      "source": "asus-tuf-gaming-b450m-pro-ii-overview"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "asus-tuf-gaming-b450m-pro-ii-overview"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-asus-tuf-gaming-b450m-pro-ii"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-asus-tuf-gaming-b450m-pro-ii"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-tuf-gaming-b450m-pro-ii-overview"
    }
  },
  "asus-tuf-gaming-b550-plus-wifi-ii": {
    "socket": {
      "value": "AM4",
      "source": "asus-tuf-gaming-b550-plus-wifi-ii-overview"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "asus-tuf-gaming-b550-plus-wifi-ii-ts"
    },
    "memorySlots": {
      "value": 4,
      "source": "asus-tuf-gaming-b550-plus-wifi-ii-ts"
    },
    "formFactor": {
      "value": "ATX",
      "source": "asus-tuf-gaming-b550-plus-wifi-ii-ts"
    },
    "m2Slots": {
      "value": 2,
      "source": "asus-tuf-gaming-b550-plus-wifi-ii-ts"
    }
  },
  "gigabyte-a520m-k-v2": {
    "socket": {
      "value": "AM4",
      "source": "icecat-gigabyte-a520m-k-v2"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-gigabyte-a520m-k-v2"
    },
    "memorySlots": {
      "value": 2,
      "source": "icecat-gigabyte-a520m-k-v2"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-a520m-k-v2"
    },
    "m2Slots": {
      "value": 1,
      "source": "icecat-gigabyte-a520m-k-v2"
    }
  },
  "gigabyte-b550-gaming-x-v2": {
    "socket": {
      "value": "AM4",
      "source": "icecat-gigabyte-b550-gaming-x-v2"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-gigabyte-b550-gaming-x-v2"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b550-gaming-x-v2"
    },
    "formFactor": {
      "value": "ATX",
      "source": "icecat-gigabyte-b550-gaming-x-v2"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-gigabyte-b550-gaming-x-v2"
    }
  },
  "gigabyte-b550m-k": {
    "socket": {
      "value": "AM4",
      "source": "icecat-gigabyte-b550m-k"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-gigabyte-b550m-k"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b550m-k"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-b550m-k"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-gigabyte-b550m-k"
    }
  },
  "gigabyte-b760m-ds3h-gen5": {
    "socket": {
      "value": "LGA1700",
      "source": "icecat-gigabyte-b760m-ds3h-gen5"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-gigabyte-b760m-ds3h-gen5"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b760m-ds3h-gen5"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-b760m-ds3h-gen5"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-gigabyte-b760m-ds3h-gen5"
    }
  },
  "gigabyte-b840m-eagle-wifi6": {
    "socket": {
      "value": "AM5",
      "source": "icecat-gigabyte-b840m-eagle-wifi6"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-gigabyte-b840m-eagle-wifi6"
    },
    "memorySlots": {
      "value": 2,
      "source": "icecat-gigabyte-b840m-eagle-wifi6"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-b840m-eagle-wifi6"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-gigabyte-b840m-eagle-wifi6"
    }
  },
  "gigabyte-b850-eagle-wifi7-ice": {
    "socket": {
      "value": "AM5",
      "source": "icecat-gigabyte-b850-eagle-wifi7-ice"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-gigabyte-b850-eagle-wifi7-ice"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b850-eagle-wifi7-ice"
    },
    "formFactor": {
      "value": "ATX",
      "source": "icecat-gigabyte-b850-eagle-wifi7-ice"
    },
    "m2Slots": {
      "value": 3,
      "source": "icecat-gigabyte-b850-eagle-wifi7-ice"
    }
  },
  "gigabyte-b850-gaming-x-wifi6e": {
    "socket": {
      "value": "AM5",
      "source": "icecat-gigabyte-b850-gaming-x-wifi6e"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-gigabyte-b850-gaming-x-wifi6e"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b850-gaming-x-wifi6e"
    },
    "formFactor": {
      "value": "ATX",
      "source": "icecat-gigabyte-b850-gaming-x-wifi6e"
    },
    "m2Slots": {
      "value": 3,
      "source": "icecat-gigabyte-b850-gaming-x-wifi6e"
    }
  },
  "gigabyte-b860m-aorus-elite-wifi6e": {
    "socket": {
      "value": "LGA1851",
      "source": "icecat-gigabyte-b860m-aorus-elite-wifi6e"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-gigabyte-b860m-aorus-elite-wifi6e"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-gigabyte-b860m-aorus-elite-wifi6e"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-b860m-aorus-elite-wifi6e"
    },
    "m2Slots": {
      "value": 3,
      "source": "icecat-gigabyte-b860m-aorus-elite-wifi6e"
    }
  },
  "gigabyte-h610m-k-ddr4": {
    "socket": {
      "value": "LGA1700",
      "source": "icecat-gigabyte-h610m-k-ddr4"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-gigabyte-h610m-k-ddr4"
    },
    "memorySlots": {
      "value": 2,
      "source": "icecat-gigabyte-h610m-k-ddr4"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-gigabyte-h610m-k-ddr4"
    },
    "m2Slots": {
      "value": 1,
      "source": "icecat-gigabyte-h610m-k-ddr4"
    }
  },
  "msi-b550m-pro-vdh-ddr4": {
    "socket": {
      "value": "AM4",
      "source": "icecat-msi-b550m-pro-vdh-ddr4"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-msi-b550m-pro-vdh-ddr4"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-msi-b550m-pro-vdh-ddr4"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-msi-b550m-pro-vdh-ddr4"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-msi-b550m-pro-vdh-ddr4"
    }
  },
  "msi-mag-a520m-vector-wifi": {
    "socket": {
      "value": "AM4",
      "source": "icecat-msi-mag-a520m-vector-wifi"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-msi-mag-a520m-vector-wifi"
    },
    "memorySlots": {
      "value": 2,
      "source": "icecat-msi-mag-a520m-vector-wifi"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-msi-mag-a520m-vector-wifi"
    },
    "m2Slots": {
      "value": 1,
      "source": "icecat-msi-mag-a520m-vector-wifi"
    }
  },
  "msi-pro-b650m-p": {
    "socket": {
      "value": "AM5",
      "source": "icecat-msi-pro-b650m-p"
    },
    "memoryType": {
      "value": "DDR5",
      "source": "icecat-msi-pro-b650m-p"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-msi-pro-b650m-p"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-msi-pro-b650m-p"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-msi-pro-b650m-p"
    }
  },
  "msi-pro-b760m-p": {
    "socket": {
      "value": "LGA1700",
      "source": "icecat-msi-pro-b760m-p"
    },
    "memorySlots": {
      "value": 4,
      "source": "icecat-msi-pro-b760m-p"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-msi-pro-b760m-p"
    },
    "m2Slots": {
      "value": 2,
      "source": "icecat-msi-pro-b760m-p"
    }
  },
  "msi-pro-h610m-e-ddr4": {
    "socket": {
      "value": "LGA1700",
      "source": "icecat-msi-pro-h610m-e-ddr4"
    },
    "memoryType": {
      "value": "DDR4",
      "source": "icecat-msi-pro-h610m-e-ddr4"
    },
    "memorySlots": {
      "value": 2,
      "source": "icecat-msi-pro-h610m-e-ddr4"
    },
    "formFactor": {
      "value": "Micro-ATX",
      "source": "icecat-msi-pro-h610m-e-ddr4"
    },
    "m2Slots": {
      "value": 1,
      "source": "icecat-msi-pro-h610m-e-ddr4"
    }
  },
  "asus-dual-geforce-rtx-5050-8gb-gddr6-oc": {
    "lengthMm": {
      "value": 203,
      "source": "asus-dual-rtx5050-o8g"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-dual-rtx5050-o8g"
    }
  },
  "asus-prime-geforce-rtx-5050-oc-8gb-gddr6": {
    "lengthMm": {
      "value": 268.3,
      "source": "asus-prime-rtx5050-o8g"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-prime-rtx5050-o8g"
    }
  },
  "asus-geforce-rtx-5060-prime-8gb-gddr7-oc": {
    "lengthMm": {
      "value": 268.3,
      "source": "asus-prime-rtx5060-o8g"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-prime-rtx5060-o8g"
    }
  },
  "asus-dual-geforce-rtx-5060-white-oc-8gb-gddr7": {
    "lengthMm": {
      "value": 228,
      "source": "asus-dual-rtx5060-o8g-white"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-dual-rtx5060-o8g-white"
    }
  },
  "asus-dual-geforce-rtx-5060-ti-8gb-gddr7-oc": {
    "lengthMm": {
      "value": 229,
      "source": "asus-dual-rtx5060ti-o8g"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-dual-rtx5060ti-o8g"
    }
  },
  "asus-radeon-rx-9060-xt-prime-16gb-oc": {
    "lengthMm": {
      "value": 304,
      "source": "asus-prime-rx9060xt-o16g"
    },
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "asus-prime-rx9060xt-o16g"
    }
  },
  "gigabyte-geforce-rtx-3050-windforce-oc-6g": {
    "lengthMm": {
      "value": 191,
      "source": "icecat-gv-n3050wf2oc-6gd"
    }
  },
  "pny-geforce-rtx-2060-xlr8-oc-6gb-gddr6": {
    "powerConnectors": {
      "value": "1x 8-pin",
      "source": "pny-rtx2060-xlr8-dual"
    }
  },
  "msi-mag-corefrozr-aa13": {
    "heightMm": {
      "value": 152,
      "source": "icecat-msi-mag-corefrozr-aa13"
    },
    "sockets": {
      "value": [
        "AM4",
        "AM5",
        "LGA1700",
        "LGA1851"
      ],
      "source": "icecat-msi-mag-corefrozr-aa13"
    }
  },
  "amd-ryzen-5-3500x": {
    "socket": {
      "value": "AM4",
      "source": "amd-specs-zh-cn"
    },
    "tdpW": {
      "value": 65,
      "source": "amd-specs-zh-cn"
    }
  }
};
