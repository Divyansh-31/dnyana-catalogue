export type Category = "salon" | "makeup" | "jewellery";

export type JewelleryAvailability = "buy" | "rent";

export interface Item {
  id: string;
  category: Category;
  name: string;
  description: string;
  price: number;
  images: string[];
  tags: string[];
  /** Salon and makeup items only. */
  durationMins?: number;
  /** Jewellery items only. */
  availability?: JewelleryAvailability[];
  archived?: boolean;
  createdAt: string;
  order: number;
}
