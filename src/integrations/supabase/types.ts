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
      addon_group_targets: {
        Row: {
          category_id: string | null
          created_at: string
          group_id: string
          id: string
          product_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          group_id: string
          id?: string
          product_id?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          group_id?: string
          id?: string
          product_id?: string | null
        }
        Relationships: []
      }
      addon_groups: {
        Row: {
          active: boolean
          created_at: string
          description: string
          id: string
          kind: string
          max_select: number
          min_select: number
          name: string
          required: boolean
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          kind?: string
          max_select?: number
          min_select?: number
          name: string
          required?: boolean
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          kind?: string
          max_select?: number
          min_select?: number
          name?: string
          required?: boolean
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      addon_options: {
        Row: {
          active: boolean
          created_at: string
          group_id: string
          id: string
          name: string
          price: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          group_id: string
          id?: string
          name: string
          price?: number
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          group_id?: string
          id?: string
          name?: string
          price?: number
          sort_order?: number
        }
        Relationships: []
      }
      ai_agent_settings: {
        Row: {
          agent_name: string
          enabled: boolean
          extra_instructions: string
          greeting: string
          tenant_id: string
          tone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_name?: string
          enabled?: boolean
          extra_instructions?: string
          greeting?: string
          tenant_id: string
          tone?: string
          updated_at?: string
        }
        Update: {
          agent_name?: string
          enabled?: boolean
          extra_instructions?: string
          greeting?: string
          tenant_id?: string
          tone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "ai_agent_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          access_key: string
          created_at: string
          customer_location: Json | null
          customer_name: string | null
          customer_phone: string | null
          draft: Json | null
          handoff_accepted_at: string | null
          handoff_requested_at: string | null
          handoff_staff_name: string | null
          handoff_status: string
          id: string
          message_count: number
          order_id: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_key: string
          created_at?: string
          customer_location?: Json | null
          customer_name?: string | null
          customer_phone?: string | null
          draft?: Json | null
          handoff_accepted_at?: string | null
          handoff_requested_at?: string | null
          handoff_staff_name?: string | null
          handoff_status?: string
          id?: string
          message_count?: number
          order_id?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          access_key?: string
          created_at?: string
          customer_location?: Json | null
          customer_name?: string | null
          customer_phone?: string | null
          draft?: Json | null
          handoff_accepted_at?: string | null
          handoff_requested_at?: string | null
          handoff_staff_name?: string | null
          handoff_status?: string
          id?: string
          message_count?: number
          order_id?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_conversations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "ai_conversations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          ai_message_id: string | null
          conversation_id: string
          created_at: string
          id: string
          parts: NonNullable<Json>
          role: string
        }
        ComputedFields: never
        Insert: {
          ai_message_id?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          parts?: NonNullable<Json>
          role: string
        }
        Update: {
          ai_message_id?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          parts?: NonNullable<Json>
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_quick_replies: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string
          message: string
          sort_order: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label: string
          message?: string
          sort_order?: number
          tenant_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          message?: string
          sort_order?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_quick_replies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "ai_quick_replies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_driver_settlements: {
        Row: {
          amount: number
          driver_id: string | null
          driver_name: string | null
          id: string
          kind: string
          movement_id: string | null
          payment_method: string | null
          session_id: string
          settled_at: string
          settled_by: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          driver_id?: string | null
          driver_name?: string | null
          id?: string
          kind?: string
          movement_id?: string | null
          payment_method?: string | null
          session_id: string
          settled_at?: string
          settled_by?: string | null
          tenant_id: string
        }
        Update: {
          amount?: number
          driver_id?: string | null
          driver_name?: string | null
          id?: string
          kind?: string
          movement_id?: string | null
          payment_method?: string | null
          session_id?: string
          settled_at?: string
          settled_by?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_driver_settlements_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "cash_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_driver_settlements_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cash_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_driver_settlements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "cash_driver_settlements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_movements: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          kind: string
          reason: string | null
          session_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          reason?: string | null
          session_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          reason?: string | null
          session_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cash_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "cash_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_offshift_dismissals: {
        Row: {
          created_at: string
          day: string
          dismissed_by: string | null
          id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          dismissed_by?: string | null
          id?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          day?: string
          dismissed_by?: string | null
          id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_offshift_dismissals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "cash_offshift_dismissals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_sessions: {
        Row: {
          cash_sales: number | null
          closed_at: string | null
          closed_by: string | null
          counted_amount: number | null
          created_at: string
          difference: number | null
          expected_amount: number | null
          id: string
          opened_at: string
          opened_by: string | null
          opened_by_name: string | null
          opening_float: number
          status: string
          tenant_id: string
          withdrawals_total: number | null
        }
        ComputedFields: never
        Insert: {
          cash_sales?: number | null
          closed_at?: string | null
          closed_by?: string | null
          counted_amount?: number | null
          created_at?: string
          difference?: number | null
          expected_amount?: number | null
          id?: string
          opened_at?: string
          opened_by?: string | null
          opened_by_name?: string | null
          opening_float?: number
          status?: string
          tenant_id: string
          withdrawals_total?: number | null
        }
        Update: {
          cash_sales?: number | null
          closed_at?: string | null
          closed_by?: string | null
          counted_amount?: number | null
          created_at?: string
          difference?: number | null
          expected_amount?: number | null
          id?: string
          opened_at?: string
          opened_by?: string | null
          opened_by_name?: string | null
          opening_float?: number
          status?: string
          tenant_id?: string
          withdrawals_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "cash_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          kind: string
          name: string
          print_location_ids: string[]
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name: string
          print_location_ids?: string[]
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name?: string
          print_location_ids?: string[]
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      category_pizza_crusts: {
        Row: {
          active: boolean
          category_id: string
          created_at: string
          extra_price: number
          id: string
          name: string
          pdv_code: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id: string
          created_at?: string
          extra_price?: number
          id?: string
          name: string
          pdv_code?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string
          created_at?: string
          extra_price?: number
          id?: string
          name?: string
          pdv_code?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_pizza_crusts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_pizza_doughs: {
        Row: {
          active: boolean
          category_id: string
          created_at: string
          extra_price: number
          id: string
          name: string
          pdv_code: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id: string
          created_at?: string
          extra_price?: number
          id?: string
          name: string
          pdv_code?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string
          created_at?: string
          extra_price?: number
          id?: string
          name?: string
          pdv_code?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_pizza_doughs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_pizza_sizes: {
        Row: {
          active: boolean
          category_id: string
          created_at: string
          id: string
          max_flavors: number
          name: string
          pdv_code: string | null
          pieces: number
          price_rule: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id: string
          created_at?: string
          id?: string
          max_flavors?: number
          name: string
          pdv_code?: string | null
          pieces?: number
          price_rule?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string
          created_at?: string
          id?: string
          max_flavors?: number
          name?: string
          pdv_code?: string | null
          pieces?: number
          price_rule?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_pizza_sizes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      cep_ranges: {
        Row: {
          cep_end: string
          cep_start: string
          city: string
          created_at: string
          id: string
          neighborhood: string | null
          uf: string
        }
        ComputedFields: never
        Insert: {
          cep_end: string
          cep_start: string
          city: string
          created_at?: string
          id?: string
          neighborhood?: string | null
          uf: string
        }
        Update: {
          cep_end?: string
          cep_start?: string
          city?: string
          created_at?: string
          id?: string
          neighborhood?: string | null
          uf?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_type: Database["public"]["Enums"]["coupon_discount_type"]
          discount_value: number
          id: string
          max_uses: number | null
          min_order_total: number
          tenant_id: string
          updated_at: string
          used_count: number
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_type: Database["public"]["Enums"]["coupon_discount_type"]
          discount_value: number
          id?: string
          max_uses?: number | null
          min_order_total?: number
          tenant_id: string
          updated_at?: string
          used_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_type?: Database["public"]["Enums"]["coupon_discount_type"]
          discount_value?: number
          id?: string
          max_uses?: number | null
          min_order_total?: number
          tenant_id?: string
          updated_at?: string
          used_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "coupons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          cep: string | null
          city: string | null
          complement: string | null
          created_at: string
          customer_id: string
          id: string
          is_default: boolean
          label: string | null
          neighborhood: string | null
          number: string | null
          reference: string | null
          street: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cep?: string | null
          city?: string | null
          complement?: string | null
          created_at?: string
          customer_id: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          reference?: string | null
          street?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          cep?: string | null
          city?: string | null
          complement?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          reference?: string | null
          street?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          birthdate: string | null
          created_at: string
          device_token: string
          email: string | null
          id: string
          last_address: Json | null
          last_cep: string | null
          last_city: string | null
          last_neighborhood: string | null
          last_order_at: string | null
          last_uf: string | null
          name: string | null
          orders_count: number
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birthdate?: string | null
          created_at?: string
          device_token?: string
          email?: string | null
          id?: string
          last_address?: Json | null
          last_cep?: string | null
          last_city?: string | null
          last_neighborhood?: string | null
          last_order_at?: string | null
          last_uf?: string | null
          name?: string | null
          orders_count?: number
          phone: string
          updated_at?: string
        }
        Update: {
          birthdate?: string | null
          created_at?: string
          device_token?: string
          email?: string | null
          id?: string
          last_address?: Json | null
          last_cep?: string | null
          last_city?: string | null
          last_neighborhood?: string | null
          last_order_at?: string | null
          last_uf?: string | null
          name?: string | null
          orders_count?: number
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          active: boolean
          cep_end: string | null
          cep_start: string | null
          city: string | null
          created_at: string
          estimated_minutes: number | null
          fee: number
          id: string
          min_order_total: number
          neighborhood: string
          tenant_id: string
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cep_end?: string | null
          cep_start?: string | null
          city?: string | null
          created_at?: string
          estimated_minutes?: number | null
          fee?: number
          id?: string
          min_order_total?: number
          neighborhood: string
          tenant_id: string
          uf?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          cep_end?: string | null
          cep_start?: string | null
          city?: string | null
          created_at?: string
          estimated_minutes?: number | null
          fee?: number
          id?: string
          min_order_total?: number
          neighborhood?: string
          tenant_id?: string
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "delivery_zones_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_clicks: {
        Row: {
          category: string | null
          created_at: string
          destination: string
          id: string
          neighborhood: string | null
          product_id: string | null
          tenant_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          destination: string
          id?: string
          neighborhood?: string | null
          product_id?: string | null
          tenant_id: string
          user_agent?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          destination?: string
          id?: string
          neighborhood?: string | null
          product_id?: string | null
          tenant_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "directory_clicks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "directory_clicks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "directory_clicks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "directory_clicks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          phone: string
          tenant_id: string
          vehicle: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          phone: string
          tenant_id: string
          vehicle?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string
          tenant_id?: string
          vehicle?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "drivers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      guia_categories: {
        Row: {
          active: boolean
          city: string | null
          created_at: string
          emoji: string
          id: string
          image_fit: string
          image_url: string | null
          label: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city?: string | null
          created_at?: string
          emoji?: string
          id?: string
          image_fit?: string
          image_url?: string | null
          label: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          city?: string | null
          created_at?: string
          emoji?: string
          id?: string
          image_fit?: string
          image_url?: string | null
          label?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      guia_highlight_plans: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          duration_days: number
          id: string
          name: string
          price: number
          slot_kind: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          duration_days: number
          id: string
          name: string
          price?: number
          slot_kind: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          duration_days?: number
          id?: string
          name?: string
          price?: number
          slot_kind?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      guia_promo_requests: {
        Row: {
          amount: number
          created_at: string
          duration_days: number
          id: string
          note: string | null
          pix_code: string | null
          product_href: string | null
          product_id: string | null
          product_slug: string | null
          slot_kind: string
          status: string
          tenant_id: string | null
          tenant_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          duration_days?: number
          id?: string
          note?: string | null
          pix_code?: string | null
          product_href?: string | null
          product_id?: string | null
          product_slug?: string | null
          slot_kind: string
          status?: string
          tenant_id?: string | null
          tenant_name: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          duration_days?: number
          id?: string
          note?: string | null
          pix_code?: string | null
          product_href?: string | null
          product_id?: string | null
          product_slug?: string | null
          slot_kind?: string
          status?: string
          tenant_id?: string | null
          tenant_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guia_promo_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "guia_promo_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guia_promo_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "guia_promo_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      guia_sections: {
        Row: {
          active: boolean
          created_at: string
          id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      guia_slots: {
        Row: {
          active: boolean
          city: string | null
          created_at: string
          delivery_fee: number | null
          discount_pct: number | null
          emoji: string | null
          ends_at: string | null
          gradient: string | null
          href: string | null
          id: string
          image_fit: string
          image_url: string | null
          kind: string
          price: number | null
          product_id: string | null
          promo_price: number | null
          rating: number | null
          sort_order: number
          store_name: string | null
          subtitle: string | null
          tenant_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city?: string | null
          created_at?: string
          delivery_fee?: number | null
          discount_pct?: number | null
          emoji?: string | null
          ends_at?: string | null
          gradient?: string | null
          href?: string | null
          id?: string
          image_fit?: string
          image_url?: string | null
          kind: string
          price?: number | null
          product_id?: string | null
          promo_price?: number | null
          rating?: number | null
          sort_order?: number
          store_name?: string | null
          subtitle?: string | null
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          city?: string | null
          created_at?: string
          delivery_fee?: number | null
          discount_pct?: number | null
          emoji?: string | null
          ends_at?: string | null
          gradient?: string | null
          href?: string | null
          id?: string
          image_fit?: string
          image_url?: string | null
          kind?: string
          price?: number | null
          product_id?: string | null
          promo_price?: number | null
          rating?: number | null
          sort_order?: number
          store_name?: string | null
          subtitle?: string | null
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guia_slots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "guia_slots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guia_slots_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "guia_slots_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_config: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      mp_oauth_states: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          tenant_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          tenant_id: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          tenant_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mp_oauth_states_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "mp_oauth_states_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          addons: NonNullable<Json>
          created_at: string
          id: string
          name_snapshot: string
          note: string | null
          order_id: string
          product_id: string | null
          qty: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          addons?: NonNullable<Json>
          created_at?: string
          id?: string
          name_snapshot: string
          note?: string | null
          order_id: string
          product_id?: string | null
          qty?: number
          unit_price: number
        }
        Update: {
          addons?: NonNullable<Json>
          created_at?: string
          id?: string
          name_snapshot?: string
          note?: string | null
          order_id?: string
          product_id?: string | null
          qty?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_ratings: {
        Row: {
          comment: string | null
          created_at: string
          customer_phone: string | null
          id: string
          nps: number | null
          order_id: string
          stars: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_phone?: string | null
          id?: string
          nps?: number | null
          order_id: string
          stars: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_phone?: string | null
          id?: string
          nps?: number | null
          order_id?: string
          stars?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_ratings_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_ratings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "order_ratings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          changed_by_name: string | null
          created_at: string
          id: string
          new_status: Database["public"]["Enums"]["order_status"]
          note: string | null
          order_id: string
          previous_status: Database["public"]["Enums"]["order_status"] | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          id?: string
          new_status: Database["public"]["Enums"]["order_status"]
          note?: string | null
          order_id: string
          previous_status?: Database["public"]["Enums"]["order_status"] | null
        }
        Update: {
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["order_status"]
          note?: string | null
          order_id?: string
          previous_status?: Database["public"]["Enums"]["order_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          address: Json | null
          amount_due_on_delivery: number
          cancel_reason: string | null
          cancelled_at: string | null
          change_for: number | null
          completed_at: string | null
          coupon_code: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          delivery_fee: number
          delivery_fee_full: number | null
          delivery_fee_source: string | null
          delivery_fee_store_share: number
          delivery_neighborhood_snapshot: string | null
          discount_amount: number
          driver_id: string | null
          driver_name: string | null
          edit_count: number
          edited_at: string | null
          id: string
          idempotency_key: string | null
          mode: Database["public"]["Enums"]["order_mode"]
          mp_payment_id: string | null
          mp_status: string | null
          mp_status_detail: string | null
          no_change: boolean
          note: string | null
          number: number
          payment_label: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_location: Json | null
          pickup_time: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          table_label: string | null
          tenant_id: string
          total: number
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          address?: Json | null
          amount_due_on_delivery?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          change_for?: number | null
          completed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          delivery_fee?: number
          delivery_fee_full?: number | null
          delivery_fee_source?: string | null
          delivery_fee_store_share?: number
          delivery_neighborhood_snapshot?: string | null
          discount_amount?: number
          driver_id?: string | null
          driver_name?: string | null
          edit_count?: number
          edited_at?: string | null
          id?: string
          idempotency_key?: string | null
          mode: Database["public"]["Enums"]["order_mode"]
          mp_payment_id?: string | null
          mp_status?: string | null
          mp_status_detail?: string | null
          no_change?: boolean
          note?: string | null
          number: number
          payment_label?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pickup_location?: Json | null
          pickup_time?: string | null
          scheduled_for?: string | null
          source?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          table_label?: string | null
          tenant_id: string
          total?: number
          updated_at?: string
          whatsapp: string
        }
        Update: {
          accepted_at?: string | null
          address?: Json | null
          amount_due_on_delivery?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          change_for?: number | null
          completed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          delivery_fee?: number
          delivery_fee_full?: number | null
          delivery_fee_source?: string | null
          delivery_fee_store_share?: number
          delivery_neighborhood_snapshot?: string | null
          discount_amount?: number
          driver_id?: string | null
          driver_name?: string | null
          edit_count?: number
          edited_at?: string | null
          id?: string
          idempotency_key?: string | null
          mode?: Database["public"]["Enums"]["order_mode"]
          mp_payment_id?: string | null
          mp_status?: string | null
          mp_status_detail?: string | null
          no_change?: boolean
          note?: string | null
          number?: number
          payment_label?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pickup_location?: Json | null
          pickup_time?: string | null
          scheduled_for?: string | null
          source?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          table_label?: string | null
          tenant_id?: string
          total?: number
          updated_at?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string
          payment_method: string
          provider: string
          provider_payment_id: string | null
          raw_response: Json | null
          status: string
          status_detail: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_id: string
          payment_method: string
          provider?: string
          provider_payment_id?: string | null
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string
          payment_method?: string
          provider?: string
          provider_payment_id?: string | null
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          annual_price: number | null
          billing_periods: Database["public"]["Enums"]["subscription_billing_period"][]
          created_at: string
          description: string | null
          features: NonNullable<Json>
          id: string
          limits: NonNullable<Json>
          monthly_price: number
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          annual_price?: number | null
          billing_periods?: Database["public"]["Enums"]["subscription_billing_period"][]
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          limits?: NonNullable<Json>
          monthly_price?: number
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          annual_price?: number | null
          billing_periods?: Database["public"]["Enums"]["subscription_billing_period"][]
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          limits?: NonNullable<Json>
          monthly_price?: number
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      printer_settings: {
        Row: {
          auto_accept_orders: boolean
          auto_connect: boolean
          connection_type: string
          created_at: string
          cut_type: string
          escpos_profile: string
          feed_lines: number
          font_size: string
          id: string
          paper_width: string
          printer_model: string
          printer_name: string
          separator_char: string
          show_address: boolean
          show_document: boolean
          show_instagram: boolean
          show_pix: boolean
          show_store_name: boolean
          show_thank_message: boolean
          show_whatsapp: boolean
          tenant_id: string
          thank_message: string
          updated_at: string
          use_bold_titles: boolean
          use_double_total: boolean
        }
        ComputedFields: never
        Insert: {
          auto_accept_orders?: boolean
          auto_connect?: boolean
          connection_type?: string
          created_at?: string
          cut_type?: string
          escpos_profile?: string
          feed_lines?: number
          font_size?: string
          id?: string
          paper_width?: string
          printer_model?: string
          printer_name?: string
          separator_char?: string
          show_address?: boolean
          show_document?: boolean
          show_instagram?: boolean
          show_pix?: boolean
          show_store_name?: boolean
          show_thank_message?: boolean
          show_whatsapp?: boolean
          tenant_id: string
          thank_message?: string
          updated_at?: string
          use_bold_titles?: boolean
          use_double_total?: boolean
        }
        Update: {
          auto_accept_orders?: boolean
          auto_connect?: boolean
          connection_type?: string
          created_at?: string
          cut_type?: string
          escpos_profile?: string
          feed_lines?: number
          font_size?: string
          id?: string
          paper_width?: string
          printer_model?: string
          printer_name?: string
          separator_char?: string
          show_address?: boolean
          show_document?: boolean
          show_instagram?: boolean
          show_pix?: boolean
          show_store_name?: boolean
          show_thank_message?: boolean
          show_whatsapp?: boolean
          tenant_id?: string
          thank_message?: string
          updated_at?: string
          use_bold_titles?: boolean
          use_double_total?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "printer_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "printer_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_addons: {
        Row: {
          created_at: string
          id: string
          name: string
          price: number
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price?: number
          product_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price?: number
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_addons_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_addons_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_flavors: {
        Row: {
          available: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          price_delta: number
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          price_delta?: number
          product_id: string
          sort_order?: number
        }
        Update: {
          available?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          price_delta?: number
          product_id?: string
          sort_order?: number
        }
        Relationships: []
      }
      product_sizes: {
        Row: {
          category_size_id: string | null
          created_at: string
          fraction_prices: Json | null
          id: string
          name: string
          price: number
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category_size_id?: string | null
          created_at?: string
          fraction_prices?: Json | null
          id?: string
          name: string
          price?: number
          product_id: string
          sort_order?: number
        }
        Update: {
          category_size_id?: string | null
          created_at?: string
          fraction_prices?: Json | null
          id?: string
          name?: string
          price?: number
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_sizes_category_size_id_fkey"
            columns: ["category_size_id"]
            isOneToOne: false
            referencedRelation: "category_pizza_sizes"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allow_observations: boolean
          available: boolean
          bestseller: boolean
          category_id: string | null
          created_at: string
          description: string | null
          directory_category: string | null
          directory_featured_until: string | null
          directory_visible: boolean
          featured: boolean
          free_crust_mode: string
          free_gift_kind: string | null
          free_gift_ref_id: string | null
          id: string
          image_url: string | null
          listed_as_flavor: boolean | null
          max_flavors: number | null
          name: string
          offer_fixed_crust_id: string | null
          offer_fixed_flavor_ids: string[]
          offer_fixed_size_id: string | null
          offer_included_product_id: string | null
          offer_max_flavors: number | null
          offer_original_price: number | null
          offer_pieces: number | null
          prep_time: string | null
          price: number
          print_location_ids: string[]
          promo_price: number | null
          slug: string
          sort_order: number
          tenant_id: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_observations?: boolean
          available?: boolean
          bestseller?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          directory_category?: string | null
          directory_featured_until?: string | null
          directory_visible?: boolean
          featured?: boolean
          free_crust_mode?: string
          free_gift_kind?: string | null
          free_gift_ref_id?: string | null
          id?: string
          image_url?: string | null
          listed_as_flavor?: boolean | null
          max_flavors?: number | null
          name: string
          offer_fixed_crust_id?: string | null
          offer_fixed_flavor_ids?: string[]
          offer_fixed_size_id?: string | null
          offer_included_product_id?: string | null
          offer_max_flavors?: number | null
          offer_original_price?: number | null
          offer_pieces?: number | null
          prep_time?: string | null
          price: number
          print_location_ids?: string[]
          promo_price?: number | null
          slug?: string
          sort_order?: number
          tenant_id: string
          type?: string
          updated_at?: string
        }
        Update: {
          allow_observations?: boolean
          available?: boolean
          bestseller?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          directory_category?: string | null
          directory_featured_until?: string | null
          directory_visible?: boolean
          featured?: boolean
          free_crust_mode?: string
          free_gift_kind?: string | null
          free_gift_ref_id?: string | null
          id?: string
          image_url?: string | null
          listed_as_flavor?: boolean | null
          max_flavors?: number | null
          name?: string
          offer_fixed_crust_id?: string | null
          offer_fixed_flavor_ids?: string[]
          offer_fixed_size_id?: string | null
          offer_included_product_id?: string | null
          offer_max_flavors?: number | null
          offer_original_price?: number | null
          offer_pieces?: number | null
          prep_time?: string | null
          price?: number
          print_location_ids?: string[]
          promo_price?: number | null
          slug?: string
          sort_order?: number
          tenant_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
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
          email: string | null
          full_name: string | null
          id: string
          must_change_password: boolean
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          must_change_password?: boolean
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_modals: {
        Row: {
          created_at: string
          cta_label: string
          enabled: boolean
          ends_at: string | null
          id: string
          image_url: string
          product_id: string | null
          schedule_mode: string
          starts_at: string | null
          tenant_id: string
          time_end: string | null
          time_start: string | null
          updated_at: string
          weekdays: number[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cta_label?: string
          enabled?: boolean
          ends_at?: string | null
          id?: string
          image_url: string
          product_id?: string | null
          schedule_mode?: string
          starts_at?: string | null
          tenant_id: string
          time_end?: string | null
          time_start?: string | null
          updated_at?: string
          weekdays?: number[] | null
        }
        Update: {
          created_at?: string
          cta_label?: string
          enabled?: boolean
          ends_at?: string | null
          id?: string
          image_url?: string
          product_id?: string | null
          schedule_mode?: string
          starts_at?: string | null
          tenant_id?: string
          time_end?: string | null
          time_start?: string | null
          updated_at?: string
          weekdays?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "promo_modals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "promo_modals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_modals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "promo_modals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      push_campaigns: {
        Row: {
          body: string
          coupon_id: string | null
          created_at: string
          failed_count: number
          icon_url: string | null
          id: string
          image_url: string | null
          scheduled_at: string | null
          sent_at: string | null
          sent_count: number
          status: string
          success_count: number
          target_type: string
          tenant_id: string
          title: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          coupon_id?: string | null
          created_at?: string
          failed_count?: number
          icon_url?: string | null
          id?: string
          image_url?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          success_count?: number
          target_type?: string
          tenant_id: string
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          body?: string
          coupon_id?: string | null
          created_at?: string
          failed_count?: number
          icon_url?: string | null
          id?: string
          image_url?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          success_count?: number
          target_type?: string
          tenant_id?: string
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_campaigns_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_campaigns_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "push_campaigns_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          customer_id: string | null
          customer_phone: string | null
          endpoint: string
          id: string
          is_admin_device: boolean
          last_active_at: string
          p256dh: string
          tenant_id: string
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          customer_id?: string | null
          customer_phone?: string | null
          endpoint: string
          id?: string
          is_admin_device?: boolean
          last_active_at?: string
          p256dh: string
          tenant_id: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          customer_id?: string | null
          customer_phone?: string | null
          endpoint?: string
          id?: string
          is_admin_device?: boolean
          last_active_at?: string
          p256dh?: string
          tenant_id?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "push_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_payment_settings: {
        Row: {
          card_on_delivery_enabled: boolean
          cash_accepts_100: boolean
          cash_accepts_200: boolean
          cash_enabled: boolean
          created_at: string
          credit_card_enabled: boolean
          debit_card_enabled: boolean
          id: string
          mp_access_token_encrypted: string | null
          mp_account_kind: string | null
          mp_connected: boolean
          mp_connection_method: string
          mp_last_validated_at: string | null
          mp_live_mode: boolean
          mp_public_key: string | null
          mp_refresh_token_encrypted: string | null
          mp_token_expires_at: string | null
          mp_user_id: string | null
          pix_enabled: boolean
          pix_manual_enabled: boolean
          pix_manual_key: string | null
          pix_manual_key_type: string | null
          pix_manual_receiver: string | null
          provider: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_on_delivery_enabled?: boolean
          cash_accepts_100?: boolean
          cash_accepts_200?: boolean
          cash_enabled?: boolean
          created_at?: string
          credit_card_enabled?: boolean
          debit_card_enabled?: boolean
          id?: string
          mp_access_token_encrypted?: string | null
          mp_account_kind?: string | null
          mp_connected?: boolean
          mp_connection_method?: string
          mp_last_validated_at?: string | null
          mp_live_mode?: boolean
          mp_public_key?: string | null
          mp_refresh_token_encrypted?: string | null
          mp_token_expires_at?: string | null
          mp_user_id?: string | null
          pix_enabled?: boolean
          pix_manual_enabled?: boolean
          pix_manual_key?: string | null
          pix_manual_key_type?: string | null
          pix_manual_receiver?: string | null
          provider?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          card_on_delivery_enabled?: boolean
          cash_accepts_100?: boolean
          cash_accepts_200?: boolean
          cash_enabled?: boolean
          created_at?: string
          credit_card_enabled?: boolean
          debit_card_enabled?: boolean
          id?: string
          mp_access_token_encrypted?: string | null
          mp_account_kind?: string | null
          mp_connected?: boolean
          mp_connection_method?: string
          mp_last_validated_at?: string | null
          mp_live_mode?: boolean
          mp_public_key?: string | null
          mp_refresh_token_encrypted?: string | null
          mp_token_expires_at?: string | null
          mp_user_id?: string | null
          pix_enabled?: boolean
          pix_manual_enabled?: boolean
          pix_manual_key?: string | null
          pix_manual_key_type?: string | null
          pix_manual_receiver?: string | null
          provider?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_events: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          event_type: string
          id: string
          metadata: Json | null
          subscription_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          subscription_id?: string | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          subscription_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "tenant_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscription_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount: number
          billing_period: Database["public"]["Enums"]["subscription_billing_period"]
          created_at: string
          due_date: string | null
          id: string
          mercado_pago_external_reference: string | null
          mercado_pago_payment_id: string | null
          mercado_pago_preference_id: string | null
          paid_at: string | null
          payment_status: Database["public"]["Enums"]["subscription_payment_status"]
          pix_qr_code: string | null
          pix_qr_code_base64: string | null
          pix_ticket_url: string | null
          plan_id: string
          raw_response: Json | null
          reference_month: string | null
          subscription_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          billing_period: Database["public"]["Enums"]["subscription_billing_period"]
          created_at?: string
          due_date?: string | null
          id?: string
          mercado_pago_external_reference?: string | null
          mercado_pago_payment_id?: string | null
          mercado_pago_preference_id?: string | null
          paid_at?: string | null
          payment_status?: Database["public"]["Enums"]["subscription_payment_status"]
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          plan_id: string
          raw_response?: Json | null
          reference_month?: string | null
          subscription_id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_period?: Database["public"]["Enums"]["subscription_billing_period"]
          created_at?: string
          due_date?: string | null
          id?: string
          mercado_pago_external_reference?: string | null
          mercado_pago_payment_id?: string | null
          mercado_pago_preference_id?: string | null
          paid_at?: string | null
          payment_status?: Database["public"]["Enums"]["subscription_payment_status"]
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          plan_id?: string
          raw_response?: Json | null
          reference_month?: string | null
          subscription_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "tenant_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscription_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          internal_note: string | null
          ip: string | null
          message: string
          name: string
          source: string
          status: string
          subject: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          internal_note?: string | null
          ip?: string | null
          message: string
          name: string
          source?: string
          status?: string
          subject: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          internal_note?: string | null
          ip?: string | null
          message?: string
          name?: string
          source?: string
          status?: string
          subject?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tenant_printers: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          layout_overrides: Json | null
          name: string
          paper_width: string
          printer_name: string
          role: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          layout_overrides?: Json | null
          name: string
          paper_width?: string
          printer_name?: string
          role?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          layout_overrides?: Json | null
          name?: string
          paper_width?: string
          printer_name?: string
          role?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_printers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_printers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_subscriptions: {
        Row: {
          amount: number
          auto_block_enabled: boolean
          billing_period: Database["public"]["Enums"]["subscription_billing_period"]
          blocked_at: string | null
          created_at: string
          due_date: string | null
          grace_days: number
          id: string
          notes: string | null
          plan_id: string
          start_date: string
          status: Database["public"]["Enums"]["subscription_status"]
          tenant_id: string
          unblocked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          auto_block_enabled?: boolean
          billing_period?: Database["public"]["Enums"]["subscription_billing_period"]
          blocked_at?: string | null
          created_at?: string
          due_date?: string | null
          grace_days?: number
          id?: string
          notes?: string | null
          plan_id: string
          start_date?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          tenant_id: string
          unblocked_at?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          auto_block_enabled?: boolean
          billing_period?: Database["public"]["Enums"]["subscription_billing_period"]
          blocked_at?: string | null
          created_at?: string
          due_date?: string | null
          grace_days?: number
          id?: string
          notes?: string | null
          plan_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          tenant_id?: string
          unblocked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          accepts_delivery: boolean
          accepts_dinein: boolean
          accepts_takeout: boolean
          active: boolean
          address: string | null
          address_number: string | null
          address_reference: string | null
          business_types: string[]
          cep: string | null
          city: string | null
          cover_url: string | null
          created_at: string
          delivery_base_km: number | null
          delivery_fee: number
          delivery_fee_customer_pct: number
          delivery_fee_per_km: number | null
          delivery_free_km: number
          delivery_km_rounding: string
          delivery_max_km: number | null
          delivery_mode: string
          delivery_time_max: number | null
          delivery_time_min: number | null
          description: string | null
          directory_opt_in: boolean
          document: string | null
          geo_address: string | null
          geo_lat: number | null
          geo_lng: number | null
          geo_manual: boolean
          hours: string | null
          hours_schedule: NonNullable<Json>
          id: string
          logo_letter: string | null
          logo_url: string | null
          min_order: number
          name: string
          neighborhood: string | null
          notification_sound_name: string | null
          notification_sound_url: string | null
          open: boolean
          open_mode: string
          pickup_locations: NonNullable<Json>
          plan: string
          pos_paper_width: string
          prep_time: string | null
          scheduling_days_ahead: number
          scheduling_enabled: boolean
          scheduling_slot_minutes: number
          slug: string
          social: NonNullable<Json>
          state: string | null
          status: Database["public"]["Enums"]["tenant_status"]
          takeout_time_max: number | null
          takeout_time_min: number | null
          theme_from: string | null
          theme_to: string | null
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          accepts_delivery?: boolean
          accepts_dinein?: boolean
          accepts_takeout?: boolean
          active?: boolean
          address?: string | null
          address_number?: string | null
          address_reference?: string | null
          business_types?: string[]
          cep?: string | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          delivery_base_km?: number | null
          delivery_fee?: number
          delivery_fee_customer_pct?: number
          delivery_fee_per_km?: number | null
          delivery_free_km?: number
          delivery_km_rounding?: string
          delivery_max_km?: number | null
          delivery_mode?: string
          delivery_time_max?: number | null
          delivery_time_min?: number | null
          description?: string | null
          directory_opt_in?: boolean
          document?: string | null
          geo_address?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          geo_manual?: boolean
          hours?: string | null
          hours_schedule?: NonNullable<Json>
          id?: string
          logo_letter?: string | null
          logo_url?: string | null
          min_order?: number
          name: string
          neighborhood?: string | null
          notification_sound_name?: string | null
          notification_sound_url?: string | null
          open?: boolean
          open_mode?: string
          pickup_locations?: NonNullable<Json>
          plan?: string
          pos_paper_width?: string
          prep_time?: string | null
          scheduling_days_ahead?: number
          scheduling_enabled?: boolean
          scheduling_slot_minutes?: number
          slug: string
          social?: NonNullable<Json>
          state?: string | null
          status?: Database["public"]["Enums"]["tenant_status"]
          takeout_time_max?: number | null
          takeout_time_min?: number | null
          theme_from?: string | null
          theme_to?: string | null
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          accepts_delivery?: boolean
          accepts_dinein?: boolean
          accepts_takeout?: boolean
          active?: boolean
          address?: string | null
          address_number?: string | null
          address_reference?: string | null
          business_types?: string[]
          cep?: string | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          delivery_base_km?: number | null
          delivery_fee?: number
          delivery_fee_customer_pct?: number
          delivery_fee_per_km?: number | null
          delivery_free_km?: number
          delivery_km_rounding?: string
          delivery_max_km?: number | null
          delivery_mode?: string
          delivery_time_max?: number | null
          delivery_time_min?: number | null
          description?: string | null
          directory_opt_in?: boolean
          document?: string | null
          geo_address?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          geo_manual?: boolean
          hours?: string | null
          hours_schedule?: NonNullable<Json>
          id?: string
          logo_letter?: string | null
          logo_url?: string | null
          min_order?: number
          name?: string
          neighborhood?: string | null
          notification_sound_name?: string | null
          notification_sound_url?: string | null
          open?: boolean
          open_mode?: string
          pickup_locations?: NonNullable<Json>
          plan?: string
          pos_paper_width?: string
          prep_time?: string | null
          scheduling_days_ahead?: number
          scheduling_enabled?: boolean
          scheduling_slot_minutes?: number
          slug?: string
          social?: NonNullable<Json>
          state?: string | null
          status?: Database["public"]["Enums"]["tenant_status"]
          takeout_time_max?: number | null
          takeout_time_min?: number | null
          theme_from?: string | null
          theme_to?: string | null
          updated_at?: string
          whatsapp?: string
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
        ComputedFields: never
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
            referencedRelation: "directory_public"
            referencedColumns: ["tenant_id"]
          },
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
      directory_public: {
        Row: {
          category: string | null
          city: string | null
          description: string | null
          featured_until: string | null
          image_url: string | null
          name: string | null
          neighborhood: string | null
          plan: string | null
          price: number | null
          product_id: string | null
          promo_price: number | null
          tenant_id: string | null
          tenant_logo: string | null
          tenant_name: string | null
          tenant_slug: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_tenant_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _tenant_id: string
          _user_id: string
        }
        Returns: boolean
      }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      slugify: { Args: { _txt: string }; Returns: string }
      unaccent_fallback: { Args: { _txt: string }; Returns: string }
    }
    Enums: {
      app_role: "owner" | "admin" | "staff" | "platform_admin"
      coupon_discount_type: "fixed" | "percent"
      order_mode: "entrega" | "retirada" | "consumo_local"
      order_status:
        | "novo"
        | "aceito"
        | "preparo"
        | "saiu_entrega"
        | "pronto_retirada"
        | "servido"
        | "finalizado"
        | "cancelado"
      payment_status:
        | "pending"
        | "approved"
        | "rejected"
        | "refunded"
        | "manual"
      subscription_billing_period:
        | "mensal"
        | "trimestral"
        | "semestral"
        | "anual"
        | "personalizado"
      subscription_payment_status:
        | "pending"
        | "approved"
        | "rejected"
        | "cancelled"
        | "refunded"
        | "expired"
        | "manual"
      subscription_status:
        | "ativa"
        | "pendente"
        | "vencida"
        | "tolerancia"
        | "bloqueada"
        | "cancelada"
        | "teste"
        | "cortesia"
      tenant_status: "ativa" | "teste" | "suspensa"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["owner", "admin", "staff", "platform_admin"],
      coupon_discount_type: ["fixed", "percent"],
      order_mode: ["entrega", "retirada", "consumo_local"],
      order_status: [
        "novo",
        "aceito",
        "preparo",
        "saiu_entrega",
        "pronto_retirada",
        "servido",
        "finalizado",
        "cancelado",
      ],
      payment_status: ["pending", "approved", "rejected", "refunded", "manual"],
      subscription_billing_period: [
        "mensal",
        "trimestral",
        "semestral",
        "anual",
        "personalizado",
      ],
      subscription_payment_status: [
        "pending",
        "approved",
        "rejected",
        "cancelled",
        "refunded",
        "expired",
        "manual",
      ],
      subscription_status: [
        "ativa",
        "pendente",
        "vencida",
        "tolerancia",
        "bloqueada",
        "cancelada",
        "teste",
        "cortesia",
      ],
      tenant_status: ["ativa", "teste", "suspensa"],
    },
  },
} as const
