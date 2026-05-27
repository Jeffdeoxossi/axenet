export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          tenant_id: string
          title: string
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          tenant_id: string
          title: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          created_at: string
          gira_id: string
          id: string
          member_id: string
          present: boolean
        }
        Insert: {
          created_at?: string
          gira_id: string
          id?: string
          member_id: string
          present?: boolean
        }
        Update: {
          created_at?: string
          gira_id?: string
          id?: string
          member_id?: string
          present?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "attendance_gira_id_fkey"
            columns: ["gira_id"]
            isOneToOne: false
            referencedRelation: "giras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_categories: {
        Row: {
          color: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["finance_kind"]
          name: string
          tenant_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["finance_kind"]
          name: string
          tenant_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["finance_kind"]
          name?: string
          tenant_id?: string
        }
        Relationships: []
      }
      finance_transactions: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          created_by: string
          description: string
          id: string
          kind: Database["public"]["Enums"]["finance_kind"]
          member_id: string | null
          occurred_on: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          created_by: string
          description: string
          id?: string
          kind: Database["public"]["Enums"]["finance_kind"]
          member_id?: string | null
          occurred_on?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          kind?: Database["public"]["Enums"]["finance_kind"]
          member_id?: string | null
          occurred_on?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      giras: {
        Row: {
          altar_id: string | null
          cambone_id: string | null
          created_at: string
          date: string
          defumacao_id: string | null
          description: string | null
          dirigente_id: string | null
          fichas_id: string | null
          id: string
          name: string
          porteira1_id: string | null
          porteira2_id: string | null
          tenant_id: string
          time: string | null
        }
        Insert: {
          altar_id?: string | null
          cambone_id?: string | null
          created_at?: string
          date: string
          defumacao_id?: string | null
          description?: string | null
          dirigente_id?: string | null
          fichas_id?: string | null
          id?: string
          name: string
          porteira1_id?: string | null
          porteira2_id?: string | null
          tenant_id: string
          time?: string | null
        }
        Update: {
          altar_id?: string | null
          cambone_id?: string | null
          created_at?: string
          date?: string
          defumacao_id?: string | null
          description?: string | null
          dirigente_id?: string | null
          fichas_id?: string | null
          id?: string
          name?: string
          porteira1_id?: string | null
          porteira2_id?: string | null
          tenant_id?: string
          time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "giras_altar_id_fkey"
            columns: ["altar_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_cambone_id_fkey"
            columns: ["cambone_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_defumacao_id_fkey"
            columns: ["defumacao_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_dirigente_id_fkey"
            columns: ["dirigente_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_fichas_id_fkey"
            columns: ["fichas_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_porteira1_id_fkey"
            columns: ["porteira1_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_porteira2_id_fkey"
            columns: ["porteira2_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          created_by: string
          email: string | null
          expires_at: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          token: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          email?: string | null
          expires_at?: string
          full_name: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          token: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          email?: string | null
          expires_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
          token?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      member_fees: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          member_id: string
          paid_amount: number | null
          paid_on: string | null
          reference_month: string
          status: Database["public"]["Enums"]["fee_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          id?: string
          member_id: string
          paid_amount?: number | null
          paid_on?: string | null
          reference_month: string
          status?: Database["public"]["Enums"]["fee_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          member_id?: string
          paid_amount?: number | null
          paid_on?: string | null
          reference_month?: string
          status?: Database["public"]["Enums"]["fee_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_fees_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          address: string | null
          authorization_file_url: string | null
          birth_date: string | null
          cargo: Database["public"]["Enums"]["cargo_type"] | null
          cpf: string | null
          created_at: string
          email: string | null
          full_name: string
          guardian_name: string | null
          guardian_phone: string | null
          id: string
          is_minor: boolean
          notes: string | null
          orixa: string | null
          phone: string | null
          photo_url: string | null
          rg: string | null
          tenant_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          authorization_file_url?: string | null
          birth_date?: string | null
          cargo?: Database["public"]["Enums"]["cargo_type"] | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          is_minor?: boolean
          notes?: string | null
          orixa?: string | null
          phone?: string | null
          photo_url?: string | null
          rg?: string | null
          tenant_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          authorization_file_url?: string | null
          birth_date?: string | null
          cargo?: Database["public"]["Enums"]["cargo_type"] | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          is_minor?: boolean
          notes?: string | null
          orixa?: string | null
          phone?: string | null
          photo_url?: string | null
          rg?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      tenants: {
        Row: {
          address: string | null
          color_accent: string
          color_primary: string
          created_at: string
          id: string
          logo_url: string | null
          name: string
          owner_name: string | null
          phone: string | null
          slug: string
        }
        Insert: {
          address?: string | null
          color_accent?: string
          color_primary?: string
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          owner_name?: string | null
          phone?: string | null
          slug: string
        }
        Update: {
          address?: string | null
          color_accent?: string
          color_primary?: string
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          owner_name?: string | null
          phone?: string | null
          slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_assign_role: {
        Args: {
          _manager_id: string
          _role: Database["public"]["Enums"]["app_role"]
          _tenant_id: string
        }
        Returns: boolean
      }
      can_manage_user: {
        Args: { _manager_id: string; _target_user_id: string }
        Returns: boolean
      }
      finance_delinquency: {
        Args: { _tenant_id: string }
        Returns: {
          member_id: string
          member_name: string
          months_overdue: number
          total_due: number
        }[]
      }
      finance_expense_breakdown: {
        Args: { _month: string; _tenant_id: string }
        Returns: {
          category: string
          color: string
          total: number
        }[]
      }
      finance_forecast: {
        Args: { _months?: number; _tenant_id: string }
        Returns: {
          month: string
          projected_balance: number
          projected_expense: number
          projected_income: number
        }[]
      }
      finance_month_summary: {
        Args: { _month: string; _tenant_id: string }
        Returns: {
          balance: number
          expected: number
          expense: number
          income: number
          month: string
          profit: number
          received: number
        }[]
      }
      finance_monthly_series: {
        Args: { _months?: number; _tenant_id: string }
        Returns: {
          expense: number
          income: number
          month: string
          profit: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _tenant_id: string
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_tenant_admin: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      is_tenant_member: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      storage_object_tenant_id: { Args: { _name: string }; Returns: string }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "member"
      cargo_type:
        | "medium_desenvolvimento"
        | "cambone"
        | "medium_consagrado"
        | "oga"
        | "oga_consagrado"
        | "oga_desenvolvimento"
        | "cambone_responsavel"
        | "pai_santo_dirigente"
        | "pai_santo"
        | "pai_pequeno"
        | "mae_santo"
        | "mae_pequena"
      fee_status: "pending" | "paid" | "overdue"
      finance_kind: "income" | "expense"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "member"],
      cargo_type: [
        "medium_desenvolvimento",
        "cambone",
        "medium_consagrado",
        "oga",
        "oga_consagrado",
        "oga_desenvolvimento",
        "cambone_responsavel",
        "pai_santo_dirigente",
        "pai_santo",
        "pai_pequeno",
        "mae_santo",
        "mae_pequena",
      ],
      fee_status: ["pending", "paid", "overdue"],
      finance_kind: ["income", "expense"],
    },
  },
} as const
