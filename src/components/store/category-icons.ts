import { Box, Building2, CircuitBoard, Cpu, Fan, Gamepad2, HardDrive, Keyboard, Laptop, MemoryStick, Monitor, MousePointer2, PcCase, Plug, Smartphone, type LucideIcon } from "lucide-react";

/** One icon per department: the header nav, the category tiles and the category page header all use these. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "gaming-pcs": Gamepad2,
  laptops: Laptop,
  "pc-components": CircuitBoard,
  "graphics-cards": Box,
  processors: Cpu,
  motherboards: CircuitBoard,
  ram: MemoryStick,
  storage: HardDrive,
  "power-supplies": Plug,
  cases: PcCase,
  cooling: Fan,
  monitors: Monitor,
  peripherals: Keyboard,
  accessories: MousePointer2,
  "mobile-phones": Smartphone,
  "business-pcs": Building2,
};

/** The coloured disc behind each department's icon on the home page's category tiles. */
export const CATEGORY_TINTS: Record<string, string> = {
  "gaming-pcs": "from-[#ff8a2a] to-[#c26a0a]",
  laptops: "from-[#2f7dff] to-[#00a6d6]",
  "pc-components": "from-[#b45cff] to-[#8a3fd1]",
  "graphics-cards": "from-[#14b88a] to-[#0a8f6a]",
  processors: "from-[#ff6a3d] to-[#d9402a]",
  motherboards: "from-[#5b6bff] to-[#3d4fd9]",
  ram: "from-[#e8457a] to-[#b52a5a]",
  storage: "from-[#00a6d6] to-[#0080b0]",
  monitors: "from-[#e6a100] to-[#b37d00]",
  peripherals: "from-[#3fbf3f] to-[#2a962a]",
  accessories: "from-[#8a5cff] to-[#6a3fd9]",
  "mobile-phones": "from-[#2f7dff] to-[#3d4fd9]",
  "business-pcs": "from-[#6b7385] to-[#4a5163]",
  "power-supplies": "from-[#ffb347] to-[#d9861a]",
  cases: "from-[#6b7385] to-[#4a5163]",
  cooling: "from-[#00c2d6] to-[#0090a6]",
};

/** The departments on the header's category bar, in the store's order (Business PCs sits apart, at the end). */
export const NAV_CATEGORIES = ["gaming-pcs", "laptops", "pc-components", "graphics-cards", "processors", "motherboards", "ram", "storage"];
