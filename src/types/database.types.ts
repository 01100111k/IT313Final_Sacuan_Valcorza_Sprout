export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      business_settings: {
        Row: {
          created_at: string;
          currency: string;
          default_low_stock_threshold: number;
          low_stock_enabled: boolean;
          notifications_enabled: boolean;
          out_of_stock_enabled: boolean;
          payment_method: string;
          receipt_footer: string;
          shop_id: string;
          show_contact_number: boolean;
          show_seller_name: boolean;
          show_shop_address: boolean;
          show_shop_email: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          currency?: string;
          default_low_stock_threshold?: number;
          low_stock_enabled?: boolean;
          notifications_enabled?: boolean;
          out_of_stock_enabled?: boolean;
          payment_method?: string;
          receipt_footer?: string;
          shop_id: string;
          show_contact_number?: boolean;
          show_seller_name?: boolean;
          show_shop_address?: boolean;
          show_shop_email?: boolean;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          default_low_stock_threshold?: number;
          low_stock_enabled?: boolean;
          notifications_enabled?: boolean;
          out_of_stock_enabled?: boolean;
          payment_method?: string;
          receipt_footer?: string;
          shop_id?: string;
          show_contact_number?: boolean;
          show_seller_name?: boolean;
          show_shop_address?: boolean;
          show_shop_email?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_settings_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: true;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      inventory_movements: {
        Row: {
          created_at: string;
          id: string;
          movement_type: string;
          notes: string | null;
          product_id: string;
          quantity_change: number;
          sale_id: string | null;
          shop_id: string;
          stock_after: number;
          stock_before: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          movement_type: string;
          notes?: string | null;
          product_id: string;
          quantity_change: number;
          sale_id?: string | null;
          shop_id: string;
          stock_after: number;
          stock_before: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          movement_type?: string;
          notes?: string | null;
          product_id?: string;
          quantity_change?: number;
          sale_id?: string | null;
          shop_id?: string;
          stock_after?: number;
          stock_before?: number;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_fkey";
            columns: ["shop_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["shop_id", "id"];
          },
          {
            foreignKeyName: "inventory_movements_sale_fkey";
            columns: ["shop_id", "sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["shop_id", "id"];
          },
          {
            foreignKeyName: "inventory_movements_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          is_read: boolean;
          is_resolved: boolean;
          product_id: string;
          product_name: string;
          resolved_at: string | null;
          shop_id: string;
          stock: number;
          threshold: number;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_read?: boolean;
          is_resolved?: boolean;
          product_id: string;
          product_name: string;
          resolved_at?: string | null;
          shop_id: string;
          stock: number;
          threshold: number;
          type: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_read?: boolean;
          is_resolved?: boolean;
          product_id?: string;
          product_name?: string;
          resolved_at?: string | null;
          shop_id?: string;
          stock?: number;
          threshold?: number;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_product_fkey";
            columns: ["shop_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["shop_id", "id"];
          },
          {
            foreignKeyName: "notifications_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_archived: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock: number;
          threshold: number;
          unit_cost: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_archived?: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock?: number;
          threshold?: number;
          unit_cost: number;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_archived?: boolean;
          name?: string;
          selling_price?: number;
          shop_id?: string;
          stock?: number;
          threshold?: number;
          unit_cost?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          id: string;
          name: string;
          onboarding_completed: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          id: string;
          name?: string;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      sale_items: {
        Row: {
          category: string;
          created_at: string;
          gross_profit: number | null;
          id: string;
          product_id: string;
          product_name: string;
          quantity: number;
          sale_id: string;
          selling_price: number;
          shop_id: string;
          subtotal: number | null;
          total_cost: number | null;
          unit_cost: number;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          gross_profit?: never;
          id?: string;
          product_id: string;
          product_name: string;
          quantity: number;
          sale_id: string;
          selling_price: number;
          shop_id: string;
          subtotal?: never;
          total_cost?: never;
          unit_cost: number;
        };
        Update: {
          category?: string;
          created_at?: string;
          gross_profit?: never;
          id?: string;
          product_id?: string;
          product_name?: string;
          quantity?: number;
          sale_id?: string;
          selling_price?: number;
          shop_id?: string;
          subtotal?: never;
          total_cost?: never;
          unit_cost?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sale_items_product_fkey";
            columns: ["shop_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["shop_id", "id"];
          },
          {
            foreignKeyName: "sale_items_sale_fkey";
            columns: ["shop_id", "sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["shop_id", "id"];
          },
        ];
      };
      sales: {
        Row: {
          cash_received: number;
          change_amount: number | null;
          created_at: string;
          gross_profit: number | null;
          id: string;
          payment_method: string;
          shop_id: string;
          total_amount: number;
          total_cost: number;
          total_items: number;
        };
        ComputedFields: never;
        Insert: {
          cash_received: number;
          change_amount?: never;
          created_at?: string;
          gross_profit?: never;
          id?: string;
          payment_method?: string;
          shop_id: string;
          total_amount: number;
          total_cost: number;
          total_items: number;
        };
        Update: {
          cash_received?: number;
          change_amount?: never;
          created_at?: string;
          gross_profit?: never;
          id?: string;
          payment_method?: string;
          shop_id?: string;
          total_amount?: number;
          total_cost?: number;
          total_items?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sales_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
        ];
      };
      shops: {
        Row: {
          address: string | null;
          contact_number: string | null;
          created_at: string;
          email: string | null;
          id: string;
          name: string;
          owner_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          contact_number?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          owner_id: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          contact_number?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          owner_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      sprout_complete_sale: {
        Args: {
          p_shop_id: string
          p_sale_id: string
          p_items: Json
          p_cash_received: number
        }
        Returns: {
          cash_received: number
          change_amount: number | null
          created_at: string
          gross_profit: number | null
          id: string
          payment_method: string
          shop_id: string
          total_amount: number
          total_cost: number
          total_items: number
        }
        SetofOptions: {
          from: "*"
          to: "sales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sprout_set_product_image: {
        Args: {
          p_shop_id: string
          p_product_id: string
          p_image_path?: string
          p_expected_image_path?: string
        }
        Returns: {
          category: string
          created_at: string
          id: string
          image_path: string | null
          is_archived: boolean
          name: string
          selling_price: number
          shop_id: string
          stock: number
          threshold: number
          unit_cost: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "products"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sprout_sync_stock_notifications: {
        Args: { p_shop_id: string }
        Returns: number
      }
      sprout_mark_notifications_read: {
        Args: {
          p_shop_id: string
          p_notification_id?: string
        }
        Returns: number
      }
      sprout_archive_product: {
        Args: { p_product_id: string; p_shop_id: string };
        Returns: {
          category: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_archived: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock: number;
          threshold: number;
          unit_cost: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sprout_create_product: {
        Args: {
          p_category: string;
          p_name: string;
          p_product_id: string;
          p_selling_price: number;
          p_shop_id: string;
          p_stock: number;
          p_threshold: number;
          p_unit_cost: number;
        };
        Returns: {
          category: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_archived: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock: number;
          threshold: number;
          unit_cost: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sprout_restock_product: {
        Args: {
          p_movement_id: string;
          p_notes?: string;
          p_product_id: string;
          p_quantity: number;
          p_shop_id: string;
        };
        Returns: {
          category: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_archived: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock: number;
          threshold: number;
          unit_cost: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sprout_update_product: {
        Args: {
          p_category: string;
          p_expected_stock?: number;
          p_name: string;
          p_new_stock?: number;
          p_product_id: string;
          p_selling_price: number;
          p_shop_id: string;
          p_threshold: number;
          p_unit_cost: number;
        };
        Returns: {
          category: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_archived: boolean;
          name: string;
          selling_price: number;
          shop_id: string;
          stock: number;
          threshold: number;
          unit_cost: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;



