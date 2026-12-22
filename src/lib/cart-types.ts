export type CoverageKey =
  | "top_lid"
  | "palm_rest"
  | "trackpad"
  | "keyboard_deck"
  | "bottom_cover"
  | "full";

export type CartItemInput = {
  key: string;
  kind: "product" | "custom";
  productId?: number;
  designId?: number;
  slug?: string;
  modelId: number;
  coverage: CoverageKey;
  materialId: number;
  quantity: number;
  customText?: string;
  artworkPath?: string;
};

export type CartItem = CartItemInput & {
  title: string;
  svg?: string;
  modelLabel: string;
  materialName: string;
  unitPrice: number;
};

export const MAX_QTY = 10;
